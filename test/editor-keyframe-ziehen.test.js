// Timeline-Bedienung (ZUS-14): Bildschirm-Rahmen bleibt im Blick, Ziehen am animierten Element ändert den Keyframe am Abspielkopf
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el, ziehe, mitte } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

async function anStelle(sel, f) {
  const b = await page.locator(sel).boundingBox();
  await page.mouse.click(b.x + 8 + f * (b.width - 16), b.y + b.height / 2);
}
// Element mit zwei Keyframes (0 % und 100 %) bei x/y = 0
async function animiert(type = 'box') {
  const a = await neu(page, type);
  await page.evaluate((id) => {
    const S = window.__sp, e = S.doc.els.find((x) => x.id === id);
    e.d.x = 200; e.d.y = 200;
    e.kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0 }, { o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 1 }];
    S.doc.h = 4000; S.guess(); S.commit(); S.renderAll();
  }, a.id);
  return a;
}

test('ZUS-14 Bildschirm-Rahmen bleibt beim Schieben der Timeline im Blick', async () => {
  await animiert();
  const stage = await page.locator('#stage').boundingBox();
  for (const f of [0.1, 0.6, 0.95, 0.3]) {
    await anStelle('#tlg .ruler', f);
    const v = await page.locator('.vpf').boundingBox();
    assert.ok(v.y >= stage.y - 1 && v.y < stage.y + stage.height - 40, `Rahmen bei ${f * 100} % sichtbar: ${Math.round(v.y)} in ${Math.round(stage.y)}–${Math.round(stage.y + stage.height)}`);
  }
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-14 Klick auf Keyframe setzt den Abspielkopf, Verschieben ändert x/y dieses Keyframes statt der Position', async () => {
  const a = await animiert();
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="1"]`);
  assert.ok(Math.abs((await page.evaluate(() => window.__sp.P)) - 1) < 0.01, 'Abspielkopf auf dem Keyframe');
  await page.locator(`.el[data-id="${a.id}"]`).scrollIntoViewIfNeeded();
  const b = await page.locator(`.el[data-id="${a.id}"]`).boundingBox();
  await ziehe(page, ...mitte(b), 80, 40);
  const e = await el(page, a.id);
  assert.deepStrictEqual([e.d.x, e.d.y], [200, 200], 'Grundposition bleibt');
  assert.deepStrictEqual([e.kf[1].x, e.kf[1].y], [80, 40], 'Keyframe bei 100 % verschoben');
  assert.deepStrictEqual([e.kf[0].x, e.kf[0].y], [0, 0], 'anderer Keyframe bleibt');
  assert.strictEqual(await page.inputValue('#side [data-k="k.x"]'), '280', 'Panel zeigt die direkte Lage (ZUS-21)');
  // Rahmen sitzt am sichtbaren Element
  const box = await page.locator('.selbox').boundingBox(), sichtbar = await page.locator(`.el[data-id="${a.id}"]`).boundingBox();
  assert.ok(Math.abs(box.x - sichtbar.x) < 2 && Math.abs(box.y - sichtbar.y) < 2, 'Griffe am sichtbaren Element');
  await page.keyboard.press('Control+z');
  assert.strictEqual((await el(page, a.id)).kf[1].x, 0, 'rückgängig');
});

test('ZUS-59 Ohne gewählten Keyframe verschiebt Ziehen die Grundposition samt Animation; mit K gesetzter Keyframe nimmt Ziehen, Griffe und Drehung auf', async () => {
  const a = await animiert();
  await anStelle('#tlg .ruler', 0.5);
  await page.locator(`.el[data-id="${a.id}"]`).scrollIntoViewIfNeeded();
  let b = await page.locator(`.el[data-id="${a.id}"]`).boundingBox();
  await ziehe(page, ...mitte(b), 0, 48);
  let e = await el(page, a.id);
  assert.deepStrictEqual(e.kf.map((k) => Math.round(k.t * 100)), [0, 100], 'kein Keyframe von selbst');
  assert.strictEqual(e.d.y, 248, 'Grundposition samt Animation verschoben');
  await page.keyboard.press('k');
  e = await el(page, a.id);
  assert.deepStrictEqual(e.kf.map((k) => Math.round(k.t * 100)), [0, 50, 100], 'K legt den Keyframe bei 50 % an');
  assert.ok(Math.abs((await page.evaluate(() => window.__sp.selK.t)) - 0.5) < 0.01, 'neuer Keyframe ausgewählt');
  b = await page.locator(`.el[data-id="${a.id}"]`).boundingBox();
  await ziehe(page, ...mitte(b), 0, 48);
  e = await el(page, a.id);
  assert.deepStrictEqual([e.kf[1].x, e.kf[1].y, e.d.y], [0, 48, 248]);
  // Griff rechts: Kante folgt dem Zeiger, Mitte bleibt (Größe des Keyframes)
  const w = e.d.w, g = await page.locator('.selbox i[data-h="e"]').boundingBox();
  await ziehe(page, ...mitte(g), w / 2, 0);
  e = await el(page, a.id);
  assert.ok(Math.abs(e.kf[1].s - 2) < 0.05, `Größe ${e.kf[1].s}`);
  assert.strictEqual(e.d.w, w, 'Breite bleibt');
  // Drehgriff
  const r = await page.locator('.selbox .rot').boundingBox(), sb = await page.locator('.selbox').boundingBox();
  const [cx, cy] = mitte(sb), [rx, ry] = mitte(r), z = await page.evaluate(() => document.querySelector('#canvas').getBoundingClientRect().width / window.__sp.W[window.__sp.bp]);
  const d = Math.hypot(rx - cx, ry - cy);
  await page.mouse.move(rx, ry); await page.mouse.down();
  await page.mouse.move(cx + d * 0.7, cy - d * 0.7, { steps: 4 }); await page.mouse.move(cx + d, cy, { steps: 4 }); await page.mouse.up();
  e = await el(page, a.id);
  assert.ok(Math.abs(e.kf[1].r - 90) <= 2 && !e.st.rot, `Drehung im Keyframe: ${e.kf[1].r}, Grund ${e.st.rot}`);
  assert.ok(z > 0);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-59 Element ohne Animation: Ziehen verschiebt immer die Position, Keyframes entstehen nur mit K', async () => {
  const a = await neu(page, 'box');
  await page.evaluate(() => window.__sp.setP(0));
  let b = await page.locator(`.el[data-id="${a.id}"]`).boundingBox();
  await ziehe(page, ...mitte(b), 40, 0);
  let e = await el(page, a.id);
  assert.strictEqual(e.d.x, a.d.x + 40);
  assert.strictEqual(e.kf.length, 0, 'bei 0 % keine Animation');
  await page.evaluate(() => { window.__sp.setP(0.6); window.__sp.renderAll(); });
  await page.locator(`.el[data-id="${a.id}"]`).scrollIntoViewIfNeeded();
  b = await page.locator(`.el[data-id="${a.id}"]`).boundingBox();
  await ziehe(page, ...mitte(b), 0, 64);
  e = await el(page, a.id);
  assert.deepStrictEqual([e.d.x, e.d.y, e.kf.length], [a.d.x + 40, a.d.y + 64, 0], 'auch bei 60 % nur die Position');
  await page.keyboard.press('k');
  e = await el(page, a.id);
  assert.deepStrictEqual(e.kf.map((k) => [Math.round(k.t * 100), k.x, k.y]), [[60, 0, 0]], 'K legt genau einen Keyframe an');
  assert.deepStrictEqual(E.fehler, []);
});
