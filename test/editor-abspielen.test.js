// Fertig abspielen (ZUS-25) und nur einmal abspielen (ZUS-26)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const K = (t, x) => ({ o: 1, x, y: 0, s: 1, r: 0, e: 0, t });
async function anim(kf, opt) {
  const a = await neu(page, 'box');
  await page.evaluate(([id, kf, opt]) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id); S.doc.h = 3000; e.kf = kf; Object.assign(e, opt); S.guess(); S.commit(); S.renderAll(); }, [a.id, kf, opt]);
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

test('ZUS-25 ZUS-26 Häkchen am Element, gespeichert und exportiert', async () => {
  const a = await anim([K(0, 0), K(1, 100)], {});
  await page.check('#side [data-k="snap"]'); await page.check('#side [data-k="once"]');
  const e = await el(page, a.id);
  assert.deepStrictEqual([e.snap, e.once], [true, true]);
  const pk = await page.evaluate((id) => window.__sp.pack().a[id], a.id);
  assert.deepStrictEqual([pk.sn, pk.on], [1, 1]);
  await page.uncheck('#side [data-k="snap"]');
  assert.strictEqual((await page.evaluate((id) => window.__sp.pack().a[id], a.id)).sn, undefined);
});

test('ZUS-25 Fertig abspielen: angefangener Abschnitt läuft von selbst bis zum nächsten Keyframe, zurück ebenso', async () => {
  const a = await anim([K(0, 0), K(0.5, 200), K(1, 200)], { snap: true });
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
  const a = await anim([K(0, 0), K(1, 100)], { once: true });
  await vorschau();
  const vor = await xBei(a.id, 0.6, 200), hoch = await xBei(a.id, 0.2, 200), weiter = await xBei(a.id, 0.8, 200);
  assert.ok(Math.abs(vor - 60) < 2, `${vor}`);
  assert.ok(Math.abs(hoch - 60) < 2, `bleibt: ${hoch}`);
  assert.ok(Math.abs(weiter - 80) < 2, `weiter vorwärts: ${weiter}`);
  await page.click('#mClose');
  assert.deepStrictEqual(E.fehler, []);
});
