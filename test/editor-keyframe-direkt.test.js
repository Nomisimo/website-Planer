// Keyframes zeigen und ändern die direkte Lage statt eines Versatzes (ZUS-21)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const wert = (k) => page.inputValue(`#side [data-k="${k}"]`);
const setze = async (k, v) => { const f = page.locator(`#side [data-k="${k}"]`); await f.fill(String(v)); await f.press('Tab'); };

async function animiert() {
  const a = await neu(page, 'box');
  await page.evaluate((id) => {
    const S = window.__sp, e = S.doc.els.find((x) => x.id === id), K = (t, x, y, s, r) => ({ o: 1, x, y, s, r, e: 0, t });
    Object.assign(e.d, { x: 100, y: 200, w: 200, h: 100 }); e.st.rot = 10;
    e.kf = [K(0, 0, 0, 1, 0), K(1, 40, -20, 0.5, 30)]; S.commit(); S.renderAll();
  }, a.id);
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="1"]`);
  return a;
}

test('ZUS-21 Keyframe zeigt X, Y, Breite, Höhe, Drehung und Deckkraft als sichtbare Lage, kein Feld „Verschieben“ oder „Größe %“', async () => {
  await animiert();
  // halbe Größe um die Mitte: links 100 + 40 + 50 = 190, oben 200 − 20 + 25 = 205
  assert.deepStrictEqual([await wert('k.x'), await wert('k.y'), await wert('k.w'), await wert('k.h'), await wert('k.r'), await wert('k.o')], ['190', '205', '100', '50', '40', '100']);
  const text = await page.textContent('#kfSec');
  assert.doesNotMatch(text, /Verschieben|Größe %/);
});

test('ZUS-21 ZUS-60 Eingaben werden zur Lage: Breite ändert die Größe um die Mitte, X/Y/Drehung setzen den Keyframe', async () => {
  const a = await animiert();
  await setze('k.w', 200);
  let k = (await el(page, a.id)).kf[1];
  assert.deepStrictEqual([k.s, await wert('k.x'), await wert('k.y'), await wert('k.h')], [1, '140', '180', '100'], 'Mitte bleibt (240, 230)');
  await setze('k.x', 300); await setze('k.y', 50); await setze('k.r', 0);
  k = (await el(page, a.id)).kf[1];
  assert.deepStrictEqual([k.x, k.y, k.r], [200, -150, -10], 'gespeichert als Versatz zur Grundposition');
  // Fläche zeigt das Element an dieser Stelle (Abspielkopf steht auf dem Keyframe)
  const v = await page.evaluate((id) => { const S = window.__sp; return window.plInterp(S.doc.els.find((x) => x.id === id).kf, 1); }, a.id);
  assert.strictEqual(100 + v.x, 300);
});

test('ZUS-59 Grundposition ändern nimmt die Keyframes mit (Versatz), Breite um die Mitte, Drehung addiert sich', async () => {
  const a = await animiert();
  await setze('g.x', 160); await setze('g.w', 100); await setze('st.rot', 0);
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="1"]`);
  assert.deepStrictEqual([await wert('k.x'), await wert('k.y'), await wert('k.w'), await wert('k.h'), await wert('k.r')], ['275', '205', '50', '50', '30'], 'Animation wandert mit der Grundposition (x 160 → 210 durch Breite 100 um die Mitte)');
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="0"]`);
  assert.deepStrictEqual([await wert('k.x'), await wert('k.w')], ['210', '100'], 'erster Keyframe = Grundposition');
  assert.match(await page.textContent('#side'), /Keyframes sind Versatz dazu/);
});

test('ZUS-21 Mehrere Keyframes: gleiche Lage steht da, verschiedene „gemischt“, X setzt alle auf dieselbe Stelle', async () => {
  const a = await animiert();
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="0"]`, { modifiers: ['Shift'] });
  assert.strictEqual(await wert('k.x'), '');
  assert.strictEqual(await wert('k.o'), '100');
  await setze('k.x', 120);
  const e = await el(page, a.id);
  assert.deepStrictEqual(e.kf.map((k) => k.x), [20, -30]);
});
