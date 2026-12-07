// Gruppen mit eigenen Keyframes, Elemente darin zusätzlich animiert (ZUS-27)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const K = (t, x, extra = {}) => ({ o: 1, x, y: 0, s: 1, r: 0, e: 0, t, ...extra });
// Gruppe aus zwei Flächen (100/200 und 500/200, je 200 × 100), Gruppe fährt 0 → 300 px, Fläche b pulsiert zusätzlich
async function aufbau() {
  const a = await neu(page, 'box'), b = await neu(page, 'box');
  await page.evaluate(([a, b, K]) => {
    const S = window.__sp, A = S.doc.els.find((x) => x.id === a), B = S.doc.els.find((x) => x.id === b);
    S.doc.h = 3000; Object.assign(A.d, { x: 100, y: 200, w: 200, h: 100 }); Object.assign(B.d, { x: 500, y: 200, w: 200, h: 100 });
    A.grp = B.grp = 'gg'; S.doc.gruppen = [{ id: 'gg', name: 'Karte', kf: [K[0], K[1]] }];
    B.kf = [K[2], K[3]]; S.guess(); S.commit(); S.renderAll();
  }, [a.id, b.id, [K(0, 0), K(1, 300), K(0, 0, { s: 1 }), K(1, 0, { s: 2 })]]);
  return [a, b];
}

test('ZUS-27 ZUS-69 Timeline zeigt eine Zeile mit dem Namen der Gruppe (ohne „Gruppe:“) mit eigenen Keyframes; Klick wählt die Gruppe und zeigt ihre Animation', async () => {
  await aufbau();
  assert.match(await page.textContent('#tlg .tn.gr'), /Karte/); assert.doesNotMatch(await page.textContent('#tlg .tn.gr'), /Gruppe:/);
  assert.strictEqual(await page.locator('#tlg .tt.gr .gkf').count(), 2);
  await page.click('#tlg .tt.gr .gkf[data-i="1"]');
  assert.strictEqual((await page.evaluate(() => window.__sp.auswahl)).length, 2, 'ganze Gruppe gewählt');
  assert.ok(Math.abs((await page.evaluate(() => window.__sp.P)) - 1) < 0.01);
  assert.match(await page.textContent('#gkSec'), /Animation der Gruppe/);
  const f = page.locator('#side [data-k="gk.x"]'); assert.strictEqual(await f.inputValue(), '300');
  await f.fill('400'); await f.press('Tab');
  assert.strictEqual((await page.evaluate(() => window.__sp.doc.gruppen[0].kf[1].x)), 400);
  // Entf löscht den Gruppen-Keyframe, nicht die Elemente
  await page.click('#tlg .tt.gr .gkf[data-i="1"]'); await page.keyboard.press('Delete');
  assert.strictEqual((await page.evaluate(() => window.__sp.doc.gruppen[0].kf.length)), 1);
  assert.strictEqual((await page.evaluate(() => window.__sp.doc.els.length)), 2);
  // Rückgängig
  await page.keyboard.press('Control+z');
  assert.strictEqual((await page.evaluate(() => window.__sp.doc.gruppen[0].kf.length)), 2);
});

test('ZUS-27 Gruppe bewegt beide, das einzelne Element animiert zusätzlich (Fläche und Export gleich)', async () => {
  const [a, b] = await aufbau();
  const r = await page.evaluate(([a, b]) => { const S = window.__sp; S.setP(0.5); const A = S.doc.els.find((x) => x.id === a), B = S.doc.els.find((x) => x.id === b); return { pk: S.pack() }; }, [a.id, b.id]);
  assert.deepStrictEqual(r.pk.g.gg.c.d, [400, 250], 'Gruppenmitte');
  assert.strictEqual(r.pk.a[a.id].g, 'gg'); assert.deepStrictEqual(r.pk.a[a.id].d, [], 'Element ohne eigene Keyframes trotzdem in den Daten');
  // Vorschau: bei der halben Strecke ist a um 150 px verschoben, b ebenso plus Größe 1,5
  await page.click('#openPv');
  await page.waitForFunction(() => document.querySelector('#pvs .pl-scene'));
  const m = await page.locator('#pvs').evaluate((n, [a, b]) => new Promise((ok) => {
    const sc = n.querySelector('.pl-scene'), u = Math.min(sc.clientWidth, 1280) / 1280, span = (3000 - Math.max(800, n.clientHeight / u)) * u;
    n.scrollTop = Math.round(sc.getBoundingClientRect().top - n.getBoundingClientRect().top + n.scrollTop + 0.5 * span);
    setTimeout(() => { const M = (id) => { const x = new DOMMatrix(getComputedStyle(n.querySelector('.pl-e' + id)).transform); return { x: x.m41 / u, s: Math.hypot(x.a, x.b) }; }; ok({ a: M(a), b: M(b) }); }, 150);
  }), [a.id, b.id]);
  assert.ok(Math.abs(m.a.x - 150) < 1.5 && Math.abs(m.a.s - 1) < 0.01, JSON.stringify(m.a));
  assert.ok(Math.abs(m.b.x - 150) < 1.5 && Math.abs(m.b.s - 1.5) < 0.01, JSON.stringify(m.b));
  await page.click('#mClose');
  // Fläche im Editor zeigt dasselbe
  const v = await page.evaluate((b) => { const S = window.__sp; S.setP(0.5); return S.animAt(S.doc.els.find((x) => x.id === b)); }, b.id);
  assert.ok(Math.abs(v.x - 150) < 0.5 && Math.abs(v.s - 1.5) < 0.01, JSON.stringify(v));
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-27 Gruppe dreht um ihre Mitte; Gruppen-Keyframes überstehen Speichern und Laden', async () => {
  const [a] = await aufbau();
  await page.evaluate(() => { const S = window.__sp; S.doc.gruppen[0].kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0 }, { o: 0.5, x: 0, y: 0, s: 1, r: 180, e: 0, t: 1 }]; S.commit(); });
  const v = await page.evaluate((a) => { const S = window.__sp; S.setP(1); return S.animAt(S.doc.els.find((x) => x.id === a)); }, a.id);
  // a-Mitte (200/250) um Gruppenmitte (400/250) gedreht: 600/250 → Versatz 400
  assert.ok(Math.abs(v.x - 400) < 0.5 && Math.abs(v.y) < 0.5 && v.r === 180 && v.o === 0.5, JSON.stringify(v));
  const back = await page.evaluate(() => { const S = window.__sp, html = S.buildBlocks(); S.importText(html); return S.doc.gruppen; });
  assert.deepStrictEqual(back[0].kf.map((k) => [k.t, k.r, k.o]), [[0, 0, 1], [1, 180, 0.5]]);
});

test('ZUS-79 Eigene Handy-Keyframes für Gruppen: Häkchen weg, Mobil ändern, Desktop bleibt, Export und Laden behalten sie', async () => {
  await aufbau();
  await page.click('#bpM');
  await page.click('#tlg .tt.gr .gkf[data-i="0"]');
  const box = page.locator('#side [data-k="gkfmAuto"]');
  assert.ok(await box.isChecked(), 'Standard: vom Desktop übernehmen');
  await box.uncheck();
  assert.strictEqual(await page.evaluate(() => window.__sp.doc.gruppen[0].kfm.length), 2);
  await page.click('#tlg .tt.gr .gkf[data-i="1"]');
  const f = page.locator('#side [data-k="gk.x"]'); await f.fill('50'); await f.press('Tab');
  const r = await page.evaluate(() => { const S = window.__sp, G = S.doc.gruppen[0], p = S.pack().g.gg; return { kf: G.kf[1].x, kfm: G.kfm[1].x, m: p.m[1].x, d: p.d[1].x }; });
  assert.deepStrictEqual(r, { kf: 300, kfm: 50, m: 50, d: 300 });
  const n = await page.evaluate(() => { const S = window.__sp; S.loadProject(JSON.parse(JSON.stringify(S.projData()))); return (S.doc.gruppen[0].kfm || []).length; });
  assert.strictEqual(n, 2, 'Speichern und Laden behalten sie');
  await page.evaluate(() => window.__sp.renderAll());
  await page.click('#tlg .tt.gr .gkf[data-i="0"]');
  await page.locator('#side [data-k="gkfmAuto"]').check();
  assert.strictEqual(await page.evaluate(() => window.__sp.doc.gruppen[0].kfm), undefined, 'wieder automatisch');
  await page.click('#bpD');
  assert.deepStrictEqual(E.fehler, []);
});
