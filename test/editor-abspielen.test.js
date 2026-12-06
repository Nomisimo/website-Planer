// Fertig abspielen (ZUS-25) und nur einmal abspielen (ZUS-26)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const K = (t, x, extra = {}) => ({ o: 1, x, y: 0, s: 1, r: 0, e: 0, t, ...extra });
async function anim(kf, opt, szene = {}) {
  const a = await neu(page, 'box');
  await page.evaluate(([id, kf, opt, szene]) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id); S.doc.h = 3000; delete S.doc.sn; delete S.doc.on; delete S.doc.du; Object.assign(S.doc, szene); e.kf = kf; Object.assign(e, opt); S.guess(); S.commit(); S.renderAll(); }, [a.id, kf, opt, szene]);
  return a;
}
// Vorschau auf Scroll-Anteil p stellen und nach ms die x-Verschiebung (in Design-px) lesen
async function vorschau() {
  await page.click('#openPv');
  await page.waitForFunction(() => document.querySelector('#pvs .pl-scene'));
}
const xBei = (id, p, ms) => page.locator('#pvs').evaluate((n, [id, p, ms]) => new Promise((ok) => {
  const sc = n.querySelector('.pl-scene'), u = Math.min(sc.clientWidth, 1280) / 1280, span = (3000 - Math.max(800, n.clientHeight / u)) * u;
  n.scrollTop = Math.round(sc.getBoundingClientRect().top - n.getBoundingClientRect().top + n.scrollTop + p * span);
  setTimeout(() => ok(new DOMMatrix(getComputedStyle(n.querySelector('.pl-e' + id)).transform).m41 / u), ms);
}), [id, p, ms]);

test('ZUS-25 ZUS-26 Häkchen gelten für die ganze Szene, gespeichert und exportiert', async () => {
  await anim([K(0, 0), K(1, 100)], {});
  await page.evaluate(() => { window.__sp.sel = null; window.__sp.renderAll(); });
  await page.check('#side [data-k="doc.sn"]'); await page.check('#side [data-k="doc.on"]');
  const d = await page.evaluate(() => window.__sp.doc);
  assert.deepStrictEqual([d.sn, d.on], [true, true]);
  const pk = await page.evaluate(() => window.__sp.pack());
  assert.deepStrictEqual([pk.sn, pk.on], [1, 1]);
  await page.uncheck('#side [data-k="doc.sn"]');
  assert.strictEqual((await page.evaluate(() => window.__sp.pack())).sn, undefined);
});

test('ZUS-25 Fertig abspielen: angefangener Abschnitt läuft von selbst bis zum nächsten Keyframe, zurück ebenso', async () => {
  const a = await anim([K(0, 0), K(0.5, 200), K(1, 200)], {}, { sn: true });
  await vorschau();
  await xBei(a.id, 0, 300);
  const sofort = await xBei(a.id, 0.1, 30), spaeter = await xBei(a.id, 0.1, 900);
  assert.ok(sofort < 150, `gleitet, springt nicht: ${sofort}`);
  assert.ok(Math.abs(spaeter - 200) < 2, `bis zum Keyframe fertig: ${spaeter}`);
  const zurueck = await xBei(a.id, 0, 900);
  assert.ok(Math.abs(zurueck) < 2, `zurück: ${zurueck}`);
  await page.click('#mClose');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-26 Nur einmal: beim Hochscrollen bleibt die Animation, wo sie war', async () => {
  const a = await anim([K(0, 0), K(1, 100)], {}, { on: true });
  await vorschau();
  const vor = await xBei(a.id, 0.6, 200), hoch = await xBei(a.id, 0.2, 200), weiter = await xBei(a.id, 0.8, 200);
  assert.ok(Math.abs(vor - 60) < 2, `${vor}`);
  assert.ok(Math.abs(hoch - 60) < 2, `bleibt: ${hoch}`);
  assert.ok(Math.abs(weiter - 80) < 2, `weiter vorwärts: ${weiter}`);
  await page.click('#mClose');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-29 Ohne Scrollen läuft der Abschnitt in der eingestellten Dauer (Szene, Keyframe), schnelles Scrollen hält mit', async () => {
  const a = await anim([K(0, 0, { du: 2 }), K(0.5, 200), K(1, 200)], {}, { sn: true, du: 0.3 });
  // Keyframe-Dauer 2 s geht vor der Szenen-Dauer 0,3 s
  await page.evaluate(() => { window.__sp.sel = null; window.__sp.renderAll(); });
  assert.strictEqual(await page.inputValue('#side [data-k="doc.du"]'), '0.3');
  await vorschau();
  await xBei(a.id, 0, 300);
  const halb = await xBei(a.id, 0.02, 900), fertig = await xBei(a.id, 0.02, 1600);
  assert.ok(halb > 40 && halb < 160, `nach ~0,9 s etwa die Hälfte: ${halb}`);
  assert.ok(Math.abs(fertig - 200) < 2, `nach ~2,5 s fertig: ${fertig}`);
  // schnelles Scrollen in den nächsten Abschnitt und zurück: die Animation hält mit, statt 2 s zu brauchen
  await xBei(a.id, 0, 2500);
  const mit = await page.locator('#pvs').evaluate((n, id) => new Promise((ok) => {
    const sc = n.querySelector('.pl-scene'), u = Math.min(sc.clientWidth, 1280) / 1280, span = (3000 - Math.max(800, n.clientHeight / u)) * u, top0 = sc.getBoundingClientRect().top - n.getBoundingClientRect().top + n.scrollTop;
    let i = 0; const iv = setInterval(() => { i++; n.scrollTop = Math.round(top0 + (i / 15) * 0.45 * span); if (i === 15) { clearInterval(iv); setTimeout(() => ok(new DOMMatrix(getComputedStyle(n.querySelector('.pl-e' + id)).transform).m41 / u), 50); } }, 16);
  }), a.id);
  assert.ok(mit > 120, `hält mit dem Scrollen mit: ${mit}`);
  await page.click('#mClose');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-29 Dauer-Feld am Keyframe nur mit „Fertig abspielen“, leer heißt wie Szene', async () => {
  const a = await anim([K(0, 0), K(1, 100)], {}, {});
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="0"]`);
  assert.strictEqual(await page.locator('#side [data-k="k.du"]').count(), 0);
  await page.evaluate(() => { const S = window.__sp; S.doc.sn = true; S.renderAll(); });
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="0"]`);
  const f = page.locator('#side [data-k="k.du"]'); await f.fill('1.5'); await f.press('Tab');
  assert.strictEqual((await el(page, a.id)).kf[0].du, 1.5);
  await f.fill(''); await f.press('Tab');
  assert.strictEqual((await el(page, a.id)).kf[0].du, undefined);
});
