// Timeline in px ab Szenenanfang (ZUS-22) und Anker am Bildschirmrand (ZUS-23)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const K = (t, x) => ({ o: 1, x, y: 0, s: 1, r: 0, e: 0, t });
async function mitKf(h, kf) {
  const a = await neu(page, 'box');
  await page.evaluate(([id, h, kf]) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id); S.doc.h = h; e.kf = kf; S.guess(); S.commit(); S.renderAll(); }, [a.id, h, kf]);
  return a;
}

test('ZUS-22 Keyframes und Lineal in px Scroll; Szene höher machen lässt die Keyframes an ihrer px-Stelle', async () => {
  const a = await mitKf(2400, [K(0, 0), K(0.5, 100)]); // Strecke 2400 − 800 = 1600 px, Keyframe bei 800 px
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="1"]`);
  assert.strictEqual(await page.inputValue('#side [data-k="k.t"]'), '800');
  assert.match(await page.textContent('#kfSec'), /800 px/);
  assert.strictEqual(await page.getAttribute(`#tlg .tt[data-id="${a.id}"] .kf[data-i="1"]`, 'title'), '800 px');
  // Höhe 2400 → 3200 (Strecke 2400 px): Keyframe bleibt bei 800 px
  await page.evaluate(() => { window.__sp.sel = null; window.__sp.renderAll(); });
  const h = page.locator('#side [data-k="doc.h"]'); await h.fill('3200'); await h.press('Tab');
  const e = await el(page, a.id);
  assert.strictEqual(e.kf[1].t, 0.33333);
  assert.strictEqual(Math.round(e.kf[1].t * 2400), 800);
  // Tippen zwischendurch (3, 32, 320 …) rechnet nichts um, erst die fertige Eingabe
  await h.fill('3'); await h.fill('32'); await h.fill('3200'); await h.press('Tab');
  assert.strictEqual((await el(page, a.id)).kf[1].t, 0.33333);
  // Keyframe per Eingabe auf 1200 px setzen
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="1"]`);
  const f = page.locator('#side [data-k="k.t"]'); await f.fill('1200'); await f.press('Tab');
  assert.strictEqual((await el(page, a.id)).kf[1].t, 0.5);
});

test('ZUS-22 Website (Vorschau): Animation folgt den gescrollten px, nicht dem Anteil der Fensterhöhe', async () => {
  const a = await mitKf(3000, [K(0, 0), K(1, 100)]); // Strecke 2200 px
  await page.click('#openPv');
  const pv = page.locator('#pvs');
  await page.waitForFunction(() => document.querySelector('#pvs .pl-scene'));
  const r = await pv.evaluate((n, id) => new Promise((ok) => {
    const sc = n.querySelector('.pl-scene'), u = Math.min(sc.clientWidth, 1280) / 1280;
    n.scrollTop = Math.round(sc.getBoundingClientRect().top - n.getBoundingClientRect().top + n.scrollTop + 600 * u);
    setTimeout(() => {
      const m = new DOMMatrix(getComputedStyle(n.querySelector('.pl-e' + id)).transform);
      ok({ x: m.m41, u, vh: n.clientHeight, top: sc.getBoundingClientRect().top - n.getBoundingClientRect().top, h: sc.offsetHeight });
    }, 150);
  }), a.id);
  const strecke = 3000 - Math.max(800, r.vh / r.u), soll = 100 * (600 / strecke) * r.u;
  assert.ok(Math.abs(r.x - soll) < 1.5, `x ${r.x} soll ${soll}`);
  await page.click('#mClose');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-23 Anker: links/rechts halten den Abstand zum Rand, mitwachsen wird breiter, Mitte bleibt beim Inhalt', async () => {
  const a = await neu(page, 'box');
  await page.evaluate((id) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id); Object.assign(e.d, { x: 1000, y: 100, w: 200, h: 100 }); S.commit(); S.renderAll(); }, a.id);
  assert.deepStrictEqual(await page.locator('#side [data-k="an"] option').allTextContents(), ['Mitte, mit dem Inhalt', 'Linker Rand', 'Rechter Rand', 'Mitwachsen']);
  assert.match(await page.textContent('#side'), /breiter als 1280 px/);
  const lage = async (an) => {
    await page.selectOption('#side [data-k="an"]', an);
    await page.click('#openPv');
    await page.locator('#pvW').fill('2000'); await page.locator('#pvW').dispatchEvent('change');
    await page.waitForFunction(() => document.querySelector('#pvs .pl-scene'));
    await page.waitForTimeout(150);
    const r = await page.locator('#pvs').evaluate((n, id) => { const sc = n.querySelector('.pl-scene'), e = sc.querySelector('.pl-e' + id); return { b: sc.clientWidth, l: e.offsetLeft, w: e.offsetWidth }; }, a.id);
    await page.click('#mClose');
    return r;
  };
  const c = await lage('c'), l = await lage('l'), rr = await lage('r'), s = await lage('s');
  assert.strictEqual(c.b, 2000);
  assert.deepStrictEqual([c.l, c.w], [360 + 1000, 200], 'Mitte: Inhalt mittig (Rand 360 px)');
  assert.deepStrictEqual([l.l, l.w], [1000, 200], 'Links: 1000 px vom linken Rand');
  assert.deepStrictEqual([rr.b - rr.l - rr.w, rr.w], [80, 200], 'Rechts: 80 px vom rechten Rand');
  assert.ok(Math.abs(s.l - 1562.5) < 1 && Math.abs(s.w - 312.5) < 1, `Mitwachsen: ${s.l} ${s.w}`);
  assert.strictEqual((await el(page, a.id)).an, 's');
  await page.selectOption('#side [data-k="an"]', 'c');
  assert.strictEqual((await el(page, a.id)).an, undefined);
  // Mobil: kein Anker (Mobil-Layout wächst mit der Breite)
  await page.click('#bpM');
  assert.strictEqual(await page.locator('#side [data-k="an"]').count(), 0);
  await page.click('#bpD');
  assert.deepStrictEqual(E.fehler, []);
});
