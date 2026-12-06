// Klick trifft das sichtbare Element (ZUS-38), Abspielkopf baut die Fläche nicht neu auf (ZUS-44)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const K = (t, o) => ({ o, x: 0, y: 0, s: 1, r: 0, e: 0, t });
async function zwei() {
  const unten = await neu(page, 'box'), oben = await neu(page, 'box');
  await page.evaluate(([u, o, K]) => {
    const S = window.__sp, U = S.doc.els.find((x) => x.id === u), O = S.doc.els.find((x) => x.id === o);
    Object.assign(U.d, { x: 100, y: 100, w: 300, h: 200 }); Object.assign(O.d, { x: 100, y: 100, w: 300, h: 200 });
    O.kf = K; S.sel = null; S.setP(0.1); S.commit(); S.renderAll();
  }, [unten.id, oben.id, [K(0, 0), K(0.5, 0), K(0.6, 1)]]);
  return [unten, oben];
}

test('ZUS-38 Unsichtbares Element (Deckkraft 0) lässt den Klick zum sichtbaren darunter durch', async () => {
  const [unten, oben] = await zwei();
  assert.strictEqual(await page.locator(`.el[data-id="${oben.id}"].unsicht`).count(), 1);
  await page.click(`.el[data-id="${unten.id}"]`, { position: { x: 50, y: 50 } });
  assert.deepStrictEqual(await page.evaluate(() => window.__sp.auswahl), [unten.id]);
  // sichtbar geworden: jetzt trifft der Klick das obere
  await page.evaluate(() => { window.__sp.sel = null; window.__sp.setP(0.8); window.__sp.renderAll(); });
  assert.strictEqual(await page.locator(`.el[data-id="${oben.id}"].unsicht`).count(), 0);
  await page.click(`.el[data-id="${unten.id}"]`, { position: { x: 50, y: 50 }, force: true });
  assert.deepStrictEqual(await page.evaluate(() => window.__sp.auswahl), [oben.id]);
  // per Timeline bleibt das unsichtbare Element wählbar
  await page.evaluate(() => { window.__sp.setP(0.1); });
  await page.click(`#tlg .tn[data-id="${oben.id}"]`);
  assert.deepStrictEqual(await page.evaluate(() => window.__sp.auswahl), [oben.id]);
});

test('ZUS-44 Abspielkopf bewegt die vorhandenen Knoten (kein Neuaufbau), Auswahlrahmen folgt', async () => {
  const [, oben] = await zwei();
  await page.evaluate((id) => { const S = window.__sp; S.sel = id; S.renderAll(); document.querySelector(`.el[data-id="${id}"]`)._merk = 1; }, oben.id);
  const r = await page.evaluate((id) => { const S = window.__sp, out = []; for (const p of [0.2, 0.55, 0.9]) { S.setP(p); const n = document.querySelector(`.el[data-id="${id}"]`); out.push([n._merk, +n.style.opacity, document.querySelectorAll('#canvas .selbox').length]); } return out; }, oben.id);
  assert.deepStrictEqual(r.map((x) => x[0]), [1, 1, 1], 'derselbe Knoten');
  assert.deepStrictEqual(r.map((x) => x[1]), [0, 0.5, 1]);
  assert.deepStrictEqual(r.map((x) => x[2]), [1, 1, 1], 'genau ein Auswahlrahmen');
  assert.deepStrictEqual(E.fehler, []);
});
