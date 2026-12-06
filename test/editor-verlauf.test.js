// Ebenen, Duplizieren, Löschen, Rückgängig/Wiederholen, Zwischenspeicher (FA-07, FA-08, FA-09)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));
const ids = () => page.evaluate(() => window.__sp.doc.els.map((e) => e.id));
const klick = (id) => page.click(`#tlg .tn[data-id="${id}"]`);

test('FA-07 Nach vorn/hinten, Duplizieren (Strg+D, +24 px), Löschen (Entf/Rücktaste), Timeline zeigt unten vorn (ZUS-65)', async () => {
  const a = await neu(page, 'box'), b = await neu(page, 'p'), c = await neu(page, 'h');
  assert.deepStrictEqual(await page.locator('#tlg .tn').evaluateAll((l) => l.map((n) => n.dataset.id)), [a.id, b.id, c.id], 'unten liegt vorn');
  await klick(a.id); await page.click('#side [data-act="fwd"]');
  assert.deepStrictEqual(await ids(), [b.id, a.id, c.id]);
  await page.click('#side [data-act="back"]'); await page.click('#side [data-act="back"]');
  assert.deepStrictEqual(await ids(), [a.id, b.id, c.id], 'nicht unter die unterste Ebene');
  await klick(a.id); await page.keyboard.press('Control+d');
  const all = await ids(); assert.strictEqual(all.length, 4);
  const d = await el(page, all[3]);
  assert.deepStrictEqual([d.type, d.d.x, d.d.y], ['box', a.d.x + 24, a.d.y + 24]);
  assert.strictEqual(await page.evaluate(() => window.__sp.sel), d.id, 'Kopie ausgewählt');
  await page.click('#side [data-act="dup"]'); assert.strictEqual((await ids()).length, 5);
  await page.keyboard.press('Delete'); assert.strictEqual((await ids()).length, 4);
  await klick(b.id); await page.keyboard.press('Backspace');
  assert.ok(!(await ids()).includes(b.id));
  await klick(c.id); await page.click('#side [data-act="del"]');
  assert.deepStrictEqual(await ids(), [a.id, d.id]);
});

test('FA-08 Rückgängig/Wiederholen per Knopf und Tasten, mindestens 60 Schritte', async () => {
  const e = await neu(page, 'box');
  await page.evaluate(() => { window.__sp.hist.length = 0; });
  for (let i = 0; i < 65; i++) await page.keyboard.press('ArrowRight');
  assert.strictEqual((await el(page, e.id)).d.x, e.d.x + 65);
  for (let i = 0; i < 60; i++) await page.keyboard.press('Control+z');
  assert.strictEqual((await el(page, e.id)).d.x, e.d.x + 5, '60 Schritte zurück');
  assert.strictEqual(await page.isDisabled('#undo'), true, 'Verlauf hält 60 Schritte');
  await page.keyboard.press('Control+Shift+z');
  assert.strictEqual((await el(page, e.id)).d.x, e.d.x + 6);
  await page.keyboard.press('Control+y');
  assert.strictEqual((await el(page, e.id)).d.x, e.d.x + 7);
  await page.click('#undo'); assert.strictEqual((await el(page, e.id)).d.x, e.d.x + 6);
  await page.click('#redo'); assert.strictEqual((await el(page, e.id)).d.x, e.d.x + 7);
});

test('FA-09 Stand wird zwischengespeichert und beim Neuladen wiederhergestellt', async () => {
  const e = await neu(page, 'h');
  await page.fill('#side [data-k="text"]', 'Bleibt erhalten'); await page.press('#side [data-k="text"]', 'Tab');
  await page.reload();
  await page.waitForFunction(() => window.__sp && window.__sp.doc);
  assert.strictEqual((await el(page, e.id)).text, 'Bleibt erhalten');
  assert.match(await page.textContent('#note'), /^Dein letzter Stand wurde geladen\./);
  assert.deepStrictEqual(E.fehler, []);
});
