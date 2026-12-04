// Ausbau Bedienung: Mehrfachauswahl, Hilfslinien, Größe an gedrehten Elementen (FA-60, FA-61, FA-62)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, el, ziehe, mitte, zoom } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));
const boxen = (liste) => page.evaluate((liste) => {
  const S = window.__sp; S.doc.els = [];
  for (const [id, x, y, w, h, rot] of liste) { const e = S.mk('box', x, y); e.id = id; Object.assign(e.d, { w, h }); e.st.rot = rot || 0; S.doc.els.push(e); }
  S.sel = null; S.commit(); S.renderAll();
}, liste);
const bb = (id) => page.locator(`.el[data-id="${id}"]`).boundingBox();
const ids = () => page.evaluate(() => window.__sp.doc.els.map((e) => e.id));
// Design-Koordinaten → Bildschirm
async function punkt(x, y) { const r = await page.locator('#canvas').boundingBox(), z = await zoom(page); return [r.x + x * z, r.y + y * z]; }

test('FA-60 Mehrfachauswahl per Umschalt+Klick und Rahmen: gemeinsam verschieben, duplizieren, löschen', async () => {
  await boxen([['a', 96, 200, 160, 120], ['b', 400, 200, 160, 120], ['c', 800, 600, 160, 120]]);
  await page.click('.el[data-id="a"]');
  await page.click('.el[data-id="b"]', { modifiers: ['Shift'] });
  assert.strictEqual(await page.locator('.msel').count(), 2);
  assert.match(await page.textContent('#side'), /^2 Elemente ausgewählt/);
  assert.strictEqual(await page.locator('#tlg .tn.on').count(), 2, 'Timeline markiert beide');
  // gemeinsam verschieben (Raster) und per Pfeiltaste
  await ziehe(page, ...mitte(await bb('b')), 64, 32);
  let a = await el(page, 'a'), b = await el(page, 'b');
  assert.deepStrictEqual([a.d.x, a.d.y, b.d.x, b.d.y], [96 + 64, 200 + 32, 400 + 64, 200 + 32]);
  await page.keyboard.press('ArrowLeft');
  a = await el(page, 'a'); b = await el(page, 'b');
  assert.deepStrictEqual([a.d.x, b.d.x], [159, 463]);
  // Umschalt+Klick nimmt wieder heraus
  await page.click('.el[data-id="a"]', { modifiers: ['Shift'] });
  assert.strictEqual(await page.locator('.msel').count(), 0);
  assert.strictEqual(await page.evaluate(() => window.__sp.sel), 'b');
  // Rahmen aufziehen über a und b (von leerer Stelle oben links)
  await page.keyboard.press('Escape');
  const [x0, y0] = await punkt(20, 100), [x1, y1] = await punkt(700, 400);
  await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x1, y1, { steps: 6 }); await page.mouse.up();
  assert.strictEqual(await page.locator('.msel').count(), 2, 'Rahmen wählt a und b');
  // duplizieren und löschen
  await page.keyboard.press('Control+d');
  assert.strictEqual((await ids()).length, 5);
  assert.strictEqual(await page.locator('.msel').count(), 2, 'Kopien sind ausgewählt');
  await page.keyboard.press('Delete');
  assert.deepStrictEqual(await ids(), ['a', 'b', 'c']);
  await page.click('.el[data-id="a"]'); await page.click('.el[data-id="c"]', { modifiers: ['Shift'] });
  await page.click('#side [data-act="del"]');
  assert.deepStrictEqual(await ids(), ['b']);
  await page.keyboard.press('Control+z');
  assert.deepStrictEqual(await ids(), ['a', 'b', 'c'], 'ein Schritt zurück stellt beide her');
});

test('FA-61 Magnetische Hilfslinien an Kanten und Mitten anderer Elemente und der Fläche, Alt schaltet ab', async () => {
  await boxen([['a', 300, 300, 200, 100], ['b', 700, 500, 100, 100]]);
  // b nahe an die linke Kante von a: 300 − 703 = −403 → ohne Linie würde das Raster auf 296/304 gehen
  await page.click('.el[data-id="b"]');
  const z = await zoom(page);
  const [sx, sy] = mitte(await bb('b'));
  await page.mouse.move(sx, sy); await page.mouse.down();
  await page.mouse.move(sx - 200 * z, sy, { steps: 3 }); await page.mouse.move(sx - 398 * z, sy + 7 * z, { steps: 3 });
  assert.ok(await page.locator('.guide.v').count() >= 1, 'senkrechte Hilfslinie sichtbar');
  await page.mouse.up();
  assert.strictEqual(await page.locator('.guide').count(), 0, 'Linien verschwinden nach dem Loslassen');
  let b = await el(page, 'b');
  assert.strictEqual(b.d.x, 300, `an linker Kante von a: ${b.d.x}`);
  // Mitte der Fläche (640): b-Mitte = x + 50
  await ziehe(page, ...mitte(await bb('b')), 640 - 50 - 300 + 3, 0);
  b = await el(page, 'b'); assert.strictEqual(b.d.x + 50, 640, 'Mitte der Fläche');
  // untere Kante von a (400) an obere von b
  await ziehe(page, ...mitte(await bb('b')), 0, 400 - b.d.y + 3);
  b = await el(page, 'b'); assert.strictEqual(b.d.y, 400, 'obere Kante an unterer Kante von a');
  // mit Alt frei
  await ziehe(page, ...mitte(await bb('b')), 0, 5, ['Alt']);
  b = await el(page, 'b'); assert.ok(Math.abs(b.d.y - 405) <= 1, `Alt frei: ${b.d.y}`);
});

test('FA-62 Größe ändern an gedrehten Elementen folgt der Drehung, Gegenseite bleibt stehen', async () => {
  await boxen([['r', 400, 300, 200, 100, 90]]);
  await page.click('.el[data-id="r"]');
  const vorher = await bb('r');
  // bei 90° zeigt der Griff „e“ (lokal rechts) nach unten: nach unten ziehen macht breiter
  const g = await page.locator('.selbox i[data-h="e"]').boundingBox();
  await ziehe(page, ...mitte(g), 0, 60);
  const r = await el(page, 'r');
  assert.ok(Math.abs(r.d.w - 260) <= 1 && r.d.h === 100, `Breite folgt der Drehung: ${r.d.w}×${r.d.h}`);
  const nach = await bb('r');
  assert.ok(Math.abs(nach.y - vorher.y) < 2, `Gegenseite (oben auf dem Bildschirm) bleibt: ${vorher.y} → ${nach.y}`);
  assert.ok(nach.height > vorher.height + 40, 'wächst nach unten');
  // 45°: Eckgriff se entlang der Diagonale
  await boxen([['q', 400, 300, 200, 200, 45]]);
  await page.click('.el[data-id="q"]');
  const c0 = await bb('q');
  const se = await page.locator('.selbox i[data-h="se"]').boundingBox();
  await ziehe(page, ...mitte(se), 0, 50 * Math.SQRT2);
  const q = await el(page, 'q');
  assert.ok(Math.abs(q.d.w - 250) <= 2 && Math.abs(q.d.h - 250) <= 2, `beide Seiten wachsen: ${q.d.w}×${q.d.h}`);
  const c1 = await bb('q');
  assert.ok(Math.abs(c1.y - c0.y) < 3, 'obere Spitze (Gegenecke nw) bleibt');
  assert.deepStrictEqual(E.fehler, []);
});

test('FA-61 Gruppe rastet mit ihrer Gesamt-Box, Ränder der Fläche fangen', async () => {
  await boxen([['a', 100, 300, 100, 100], ['b', 260, 300, 100, 100]]);
  await page.click('.el[data-id="a"]'); await page.click('.el[data-id="b"]', { modifiers: ['Shift'] });
  // Gruppe 100…360 nach links an den Rand 0 (−103 → fängt bei −100)
  await ziehe(page, ...mitte(await bb('a')), -103, 0);
  let a = await el(page, 'a'), b = await el(page, 'b');
  assert.deepStrictEqual([a.d.x, b.d.x], [0, 160], 'linke Kante der Gruppe am Rand der Fläche');
  // rechte Kante der Gruppe (260) an rechten Rand 1280
  await ziehe(page, ...mitte(await bb('a')), 1280 - 260 - 3, 0);
  a = await el(page, 'a'); b = await el(page, 'b');
  assert.strictEqual(b.d.x + 100, 1280);
});

test('FA-62 Gedrehter Text: Breite folgt der Drehung, Höhe bleibt automatisch', async () => {
  await page.evaluate(() => { const S = window.__sp, e = S.mk('p', 300, 300); e.id = 't'; e.text = 'Ein Absatz mit etwas Text, der umbricht.'; e.d.w = 300; e.st.rot = 90; S.doc.els = [e]; S.sel = 't'; S.commit(); S.renderAll(); });
  const g = await page.locator('.selbox i[data-h="e"]').boundingBox();
  await ziehe(page, ...mitte(g), 0, 80);
  const t = await el(page, 't');
  assert.ok(Math.abs(t.d.w - 380) <= 1, `Breite ${t.d.w}`);
  assert.strictEqual(await page.locator('.selbox i[data-h]:not(.rot)').count(), 2, 'Text weiter nur Breiten-Griffe');
});
