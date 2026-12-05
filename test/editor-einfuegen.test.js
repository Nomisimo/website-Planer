// Block einfügen per Rechtsklick und „/“-Befehl (ZUS-35)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

test('ZUS-35 Rechtsklick auf eine freie Stelle: Menü „Block hier einfügen“ setzt den Block genau dort', async () => {
  const c = await page.locator('#canvas').boundingBox(), z = await page.evaluate(() => window.__sp.z);
  await page.locator('#stage').evaluate((n) => { n.scrollTop = 0; });
  const c2 = await page.locator('#canvas').boundingBox();
  await page.mouse.click(c2.x + 300 * z, c2.y + 200 * z, { button: 'right' });
  assert.match(await page.textContent('#ctx'), /Block hier einfügen.*Überschrift.*Text.*Fläche.*Bild.*Video.*Button/s);
  await page.click('#ctx button:has-text("Überschrift")');
  const els = await page.evaluate(() => window.__sp.doc.els);
  assert.strictEqual(els.length, 1);
  assert.strictEqual(els[0].type, 'h');
  assert.ok(Math.abs(els[0].d.x - 300) <= 2 && Math.abs(els[0].d.y - 200) <= 2, `an der Klickstelle: ${els[0].d.x}/${els[0].d.y}`);
  assert.strictEqual(await page.locator('#ctx').count(), 0);
  // Rechtsklick auf ein Element: Duplizieren, Löschen …
  await page.locator(`.el[data-id="${els[0].id}"]`).click({ button: 'right' });
  const t = await page.textContent('#ctx');
  assert.match(t, /Duplizieren/); assert.match(t, /Löschen/); assert.match(t, /Hier einfügen/);
  await page.click('#ctx button:has-text("Löschen")');
  assert.strictEqual((await page.evaluate(() => window.__sp.doc.els)).length, 0);
  // Esc schließt das Menü
  await page.mouse.click(c2.x + 100 * z, c2.y + 100 * z, { button: 'right' });
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.locator('#ctx').count(), 0);
  void c;
});

test('ZUS-35 „/“ in einem Text zeigt passende Blöcke, Enter ersetzt den Text durch den Block an derselben Stelle', async () => {
  const a = await neu(page, 'p');
  const g = (await el(page, a.id)).d;
  await page.locator(`.el[data-id="${a.id}"]`).scrollIntoViewIfNeeded();
  await page.dblclick(`.el[data-id="${a.id}"]`);
  await page.keyboard.type('/kno');
  assert.match(await page.textContent('#ctx'), /Button/);
  assert.doesNotMatch(await page.textContent('#ctx'), /Überschrift/);
  await page.keyboard.press('Enter');
  const els = await page.evaluate(() => window.__sp.doc.els);
  assert.deepStrictEqual(els.map((x) => [x.type, x.d.x, x.d.y]), [['btn', g.x, g.y]]);
  // Rückgängig bringt den Text zurück
  await page.keyboard.press('Control+z');
  assert.strictEqual((await page.evaluate(() => window.__sp.doc.els))[0].type, 'p');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-35 Normaler Text mit „/“ mittendrin bleibt Text', async () => {
  const a = await neu(page, 'p');
  await page.locator(`.el[data-id="${a.id}"]`).scrollIntoViewIfNeeded();
  await page.dblclick(`.el[data-id="${a.id}"]`);
  await page.keyboard.type('Öffnungszeiten 10/18');
  assert.strictEqual(await page.locator('#ctx').count(), 0);
  await page.keyboard.press('Escape');
  assert.strictEqual((await el(page, a.id)).text, 'Öffnungszeiten 10/18');
});
