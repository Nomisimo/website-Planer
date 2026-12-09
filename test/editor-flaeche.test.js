// Arbeitsfläche: Elemente anlegen, verschieben, Größe, Drehen (FA-01 bis FA-04)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el, ziehe, mitte } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));
const box = (id) => page.locator(`.el[data-id="${id}"]`).boundingBox();

test('FA-01 Werkzeugleiste legt Überschrift, Text, Fläche, Bild, Video, Button an, neues Element ist ausgewählt', async () => {
  const typen = await page.locator('#adds [data-add]').evaluateAll((b) => b.map((x) => x.dataset.add));
  assert.deepStrictEqual(typen.sort(), ['btn', 'box', 'h', 'img', 'p', 'svg', 'vid', 'wp'].sort());
  for (const t of ['h', 'p', 'box', 'btn', 'img']) {
    const e = await neu(page, t);
    assert.strictEqual(e.type, t);
    assert.strictEqual(await page.evaluate(() => window.__sp.sel), e.id, `${t} ausgewählt`);
    assert.strictEqual(await page.locator(`.el[data-id="${e.id}"]`).count(), 1);
    assert.strictEqual(await page.locator('.selbox').count(), 1);
  }
  // Bild ist ein leerer Rahmen (ZUS-42); Video und SVG öffnen die Dateiauswahl
  assert.strictEqual(await page.locator('.el.t-img .leerbild').count(), 1);
  for (const t of ['vid', 'svg']) {
    const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click(`[data-add="${t}"]`)]);
    assert.ok(fc, `${t}: Dateiauswahl`);
  }
});

test('FA-02 Verschieben rastet im 8-px-Raster, Alt frei, Pfeiltasten 1 px und mit Umschalt 10 px', async () => {
  const e = await neu(page, 'box');
  let [x, y] = mitte(await box(e.id));
  await ziehe(page, x, y, 37, 21);
  let g = (await el(page, e.id)).d;
  assert.strictEqual(g.x % 8, 0); assert.strictEqual(g.y % 8, 0);
  assert.ok(Math.abs(g.x - (e.d.x + 37)) <= 4 && Math.abs(g.y - (e.d.y + 21)) <= 4, `gerastert nahe Ziel: ${g.x},${g.y}`);
  const g1 = g;
  [x, y] = mitte(await box(e.id));
  await ziehe(page, x, y, 13, 5, ['Alt']);
  g = (await el(page, e.id)).d;
  assert.ok(Math.abs(g.x - (g1.x + 13)) <= 1 && Math.abs(g.y - (g1.y + 5)) <= 1, `frei: ${g.x},${g.y}`);
  assert.ok(g.x % 8 !== 0 || g.y % 8 !== 0, 'ohne Raster');
  const g2 = g;
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Shift+ArrowLeft');
  g = (await el(page, e.id)).d;
  assert.deepStrictEqual([g.x, g.y], [g2.x + 1 - 10, g2.y + 1]);
});

test('FA-03 Größe über 8 Griffe, Text nur Breite, Mindestgröße 16 px, Umschalt hält Seitenverhältnis bei Bild', async () => {
  const b = await neu(page, 'box');
  assert.strictEqual(await page.locator('.selbox i[data-h]:not(.rot)').count(), 8);
  let hb = await page.locator('.selbox i[data-h="se"]').boundingBox();
  await ziehe(page, ...mitte(hb), -1000, -1000);
  let g = (await el(page, b.id)).d;
  assert.deepStrictEqual([g.w, g.h], [16, 16], 'Mindestgröße');
  hb = await page.locator('.selbox i[data-h="e"]').boundingBox();
  await ziehe(page, ...mitte(hb), 100, 0);
  g = (await el(page, b.id)).d;
  assert.ok(g.w >= 112 && g.w <= 120 && g.h === 16, `Breite ${g.w}`);

  // übrige Griffe: nw verschiebt die linke obere Ecke, n/s/w ändern nur ihre Seite
  let g0 = (await el(page, b.id)).d;
  hb = await page.locator('.selbox i[data-h="s"]').boundingBox();
  await ziehe(page, ...mitte(hb), 0, 80);
  g = (await el(page, b.id)).d;
  assert.ok(g.h >= 88 && g.h <= 104 && g.w === g0.w && g.y === g0.y, `s: ${g.w}×${g.h}`);
  g0 = g;
  for (const [h, dx, dy] of [['nw', -40, -40], ['n', 0, -40], ['w', -40, 0], ['ne', 40, -40], ['sw', -40, 40]]) {
    hb = await page.locator(`.selbox i[data-h="${h}"]`).boundingBox();
    await ziehe(page, ...mitte(hb), dx, dy);
    g = (await el(page, b.id)).d;
    const rechts = g.x + g.w, unten = g.y + g.h, r0 = g0.x + g0.w, u0 = g0.y + g0.h;
    if (h.includes('n')) assert.ok(g.y < g0.y && unten === u0, `${h}: oben`); else if (h.includes('s')) assert.ok(unten > u0 && g.y === g0.y, `${h}: unten`); else assert.strictEqual(g.h, g0.h, `${h}: Höhe gleich`);
    if (h.includes('w')) assert.ok(g.x < g0.x && rechts === r0, `${h}: links`); else if (h.includes('e')) assert.ok(rechts > r0 && g.x === g0.x, `${h}: rechts`); else assert.strictEqual(g.w, g0.w, `${h}: Breite gleich`);
    g0 = g;
  }

  const t = await neu(page, 'p');
  const griffe = await page.locator('.selbox i[data-h]:not(.rot)').evaluateAll((l) => l.map((i) => i.dataset.h).sort());
  assert.deepStrictEqual(griffe, ['e', 'w'], 'Text nur Breiten-Griffe');
  const h0 = await page.evaluate((id) => window.__sp.textH(window.__sp.doc.els.find((e) => e.id === id), 420, 18), t.id);
  hb = await page.locator('.selbox i[data-h="e"]').boundingBox();
  await ziehe(page, ...mitte(hb), -200, 0);
  const h1 = await page.evaluate(() => document.querySelector('.selbox').offsetHeight);
  assert.ok(h1 > h0, 'Höhe wächst automatisch bei schmalerem Text');

  // Bild ohne Datei anlegen (Dateiauswahl wird übersprungen), Seitenverhältnis mit Umschalt
  const img = await page.evaluate(() => { const S = window.__sp; const d = S.doc; const e = { ...JSON.parse(JSON.stringify(d.els.at(-1))), id: 'imgx', type: 'img', text: '', d: { x: 100, y: 100, w: 400, h: 300, fs: 18 }, m: null, kf: [] }; d.els.push(e); S.sel = 'imgx'; S.commit(); S.renderAll(); return e; });
  hb = await page.locator('.selbox i[data-h="se"]').boundingBox();
  await ziehe(page, ...mitte(hb), 120, 10, ['Shift']);
  g = (await el(page, img.id)).d;
  assert.ok(Math.abs(g.w / g.h - 4 / 3) < 0.02, `Seitenverhältnis ${g.w}×${g.h}`);
});

test('FA-04 Drehen per Griff in 15°-Schritten mit Umschalt, Feld „Drehung °“ von −180 bis 180', async () => {
  const b = await neu(page, 'box');
  const rh = await page.locator('.selbox i.rot').boundingBox();
  const bb = await box(b.id);
  const z = await page.evaluate(() => document.querySelector('#canvas').getBoundingClientRect().width / 1280);
  await ziehe(page, ...mitte(rh), (bb.width / 2 + 160) / z, (bb.height / 2 - 23) / z, ['Shift']);
  let r = (await el(page, b.id)).st.rot;
  assert.ok(r !== 0 && r % 15 === 0, `15°-Schritt: ${r}`);
  assert.strictEqual(await page.inputValue('[data-k="st.rot"]'), String(r));
  const f = page.locator('[data-k="st.rot"]');
  assert.strictEqual(await f.getAttribute('min'), '-180'); assert.strictEqual(await f.getAttribute('max'), '180');
  for (const [ein, aus] of [['200', -160], ['-190', 170], ['180', 180], ['-45', -45]]) {
    await page.fill('[data-k="st.rot"]', ein); await page.press('[data-k="st.rot"]', 'Tab');
    r = (await el(page, b.id)).st.rot;
    assert.strictEqual(r, aus, `Eingabe ${ein}`);
  }
  assert.match(await page.locator(`.el[data-id="${b.id}"]`).getAttribute('style'), /rotate:\s*-45deg/);
  assert.deepStrictEqual(E.fehler, []);
});

test('FA-01 Neue Elemente landen nicht genau übereinander', async () => {
  const a = await neu(page, 'h'), b = await neu(page, 'p'), c = await neu(page, 'box');
  assert.deepStrictEqual([b.d.x - a.d.x, b.d.y - a.d.y, c.d.x - b.d.x], [24, 24, 24]);
});

test('ZUS-140 Neue Fläche wird weiß angelegt', async () => {
  const e = await neu(page, 'box');
  assert.strictEqual(e.st.bg, '#ffffff');
});
