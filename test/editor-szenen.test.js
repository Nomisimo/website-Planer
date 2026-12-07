// Mehrere Szenen in einem Projekt bzw. auf einer Seite (FA-65)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(async () => {
  await page.evaluate(() => { const S = window.__sp; S.scenes = null; });
  await leer(page);
});
const zustand = () => page.evaluate(() => { const S = window.__sp; S.projData(); return { cur: S.cur, namen: S.scenes.map((d) => d.name), els: S.scenes.map((d) => d.els.length), hist: S.hist.length }; });

test('FA-65 Szene hinzufügen, umschalten, umbenennen: jede Szene behält ihre Elemente und ihren eigenen Verlauf', async () => {
  assert.ok(await page.locator('#scGrp').evaluate((g) => g.classList.contains('one')), 'bei einer Szene markiert');
  assert.ok(await page.locator('#scBtn').isVisible(), 'Auswahl bleibt an ihrem Platz, auch mit nur einer Szene (ruhige Leiste)');
  await page.click('[data-add="h"]');
  await page.click('#scAdd');
  let z = await zustand();
  assert.deepStrictEqual([z.cur, z.namen.length, z.els], [1, 2, [1, 0]]);
  assert.strictEqual(z.namen[1], 'Szene 2');
  assert.ok(await page.locator('#scBtn').isVisible());
  assert.match(await page.textContent('#side'), /Abschnitt 2 von 2/);
  await page.click('[data-add="p"]'); await page.click('[data-add="box"]');
  await page.fill('#docName', 'Galerie'); await page.locator('#docName').dispatchEvent('change');
  // zurück zu Szene 1: Verlauf beginnt neu, Rückgängig verändert Szene 2 nicht
  await page.click('#scBtn'); await page.click('#scPop [data-i="0"]');
  z = await zustand();
  assert.deepStrictEqual([z.cur, z.els, z.hist], [0, [1, 2], 0]);
  assert.strictEqual(z.namen[1], 'Galerie');
  await page.click('#scBtn');
  assert.match(await page.locator('#scPop [data-i="1"]').textContent(), /^2.*Galerie.*Szene · 2 Elemente$/);
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.locator('#scPop').count(), 0);
  assert.strictEqual(await page.locator('#undo').isDisabled(), true);
  assert.strictEqual(await page.locator('.el').count(), 1);
  await page.click('#scBtn'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  assert.match(await page.textContent('#scBtn'), /^2\.Galerie$/);
  assert.strictEqual(await page.locator('.el').count(), 2);
  assert.deepStrictEqual(E.fehler, []);
});

test('FA-65 Szenen verschieben und löschen (zweistufig, letzte Szene bleibt)', async () => {
  await page.evaluate(() => { const S = window.__sp; S.doc.name = 'A'; S.addScene(); S.doc.name = 'B'; S.addScene(); S.doc.name = 'C'; S.renderAll(); });
  await page.click('[data-act="scUp"]');
  assert.deepStrictEqual((await zustand()).namen, ['A', 'C', 'B']);
  assert.strictEqual((await zustand()).cur, 1);
  await page.click('[data-act="scDown"]');
  assert.deepStrictEqual((await zustand()).namen, ['A', 'B', 'C']);
  assert.ok(await page.locator('[data-act="scDown"]').isDisabled(), 'letzte Szene kann nicht weiter nach unten');
  await page.click('[data-act="scDel"]');
  assert.strictEqual(await page.textContent('[data-act="scDel"]'), 'Wirklich löschen?');
  assert.strictEqual((await zustand()).namen.length, 3, 'erster Klick löscht noch nicht');
  await page.click('[data-act="scDel"]');
  assert.deepStrictEqual((await zustand()).namen, ['A', 'B']);
  await page.evaluate(() => window.__sp.delScene());
  await page.evaluate(() => window.__sp.delScene());
  assert.deepStrictEqual((await zustand()).namen, ['A'], 'die letzte Szene bleibt');
  assert.strictEqual(await page.locator('[data-act="scDel"]').isDisabled(), true);
});

test('FA-65 Projektdatei enthält alle Szenen; Laden stellt sie her, alte Dateien mit einer Szene gehen weiter', async () => {
  await page.evaluate(() => { const S = window.__sp; S.sample(); S.commit(); S.addScene(); S.doc.els.push(S.mk('h', 100, 100)); S.commit(); });
  const j = await page.evaluate(() => JSON.parse(JSON.stringify(window.__sp.projData())));
  assert.strictEqual(j.app, 'scrollplaner'); assert.strictEqual(j.v, 2);
  assert.strictEqual(j.scenes.length, 2); assert.strictEqual(j.cur, 1);
  assert.notStrictEqual(j.scenes[0].id, j.scenes[1].id);
  // Laden: Szenen und aktive Szene zurück, doppelte IDs werden neu vergeben
  j.scenes[1].id = j.scenes[0].id; j.cur = 0;
  const r = await page.evaluate((t) => { const S = window.__sp; const m = S.importText(t); S.renderAll(); return { m, ids: S.scenes.map((d) => d.id), cur: S.cur }; }, JSON.stringify(j));
  assert.match(r.m, /2 Szenen\.$/);
  assert.strictEqual(r.cur, 0); assert.notStrictEqual(r.ids[0], r.ids[1]);
  // altes Format {doc}
  const alt = await page.evaluate(() => { const S = window.__sp; S.importText(JSON.stringify({ app: 'scrollplaner', v: 1, doc: { id: 'alt1', name: 'Alt', els: [] } })); return { n: S.scenes.length, name: S.doc.name }; });
  assert.deepStrictEqual(alt, { n: 1, name: 'Alt' });
});

test('FA-65 Stand mit mehreren Szenen übersteht Neuladen (Browser-Speicher)', async () => {
  await page.evaluate(() => { const S = window.__sp; S.doc.name = 'Eins'; S.commit(); S.addScene(); S.doc.name = 'Zwei'; S.commit(); });
  await page.reload();
  await page.waitForFunction(() => window.__sp && window.__sp.scenes);
  assert.deepStrictEqual(await page.evaluate(() => [window.__sp.cur, window.__sp.scenes.map((d) => d.name)]), [1, ['Eins', 'Zwei']]);
});

test('FA-65 Export: „Alle Szenen untereinander“ liefert alle Szenen auf einer Seite, jede mit eigener Animation', async () => {
  await page.evaluate(() => { const S = window.__sp; S.sample(); S.commit(); S.addScene(); S.sample(); S.doc.name = 'Zweite'; S.commit(); });
  await page.click('#openEx');
  assert.ok(await page.locator('#exAll').isVisible());
  const eins = await page.inputValue('#exTa');
  await page.check('#exAll');
  const alle = await page.inputValue('#exTa');
  const ids = await page.evaluate(() => window.__sp.scenes.map((d) => d.id));
  assert.strictEqual((eins.match(/class="[^"]*pl-scene/g) || []).length, 1);
  assert.strictEqual((alle.match(/class="[^"]*pl-scene/g) || []).length, 2);
  for (const id of ids) assert.ok(alle.includes(id), 'Szene ' + id + ' im Export');
  assert.ok(alle.indexOf(ids[0]) < alle.indexOf(ids[1]), 'Reihenfolge wie im Projekt');
  // Plugin-Reiter und HTML folgen der Checkbox
  await page.click('#exTabs [data-t="plugin"]');
  assert.strictEqual((await page.inputValue('#exTa')).match(/<!-- wp:scrollplaner\/szene /g).length, 2);
  await page.click('#exTabs [data-t="html"]');
  const html = await page.inputValue('#exTa');
  await page.keyboard.press('Escape');
  // eigenständiges HTML: beide Szenen starten ihre Laufzeit
  const p2 = await E.ctx.newPage();
  await p2.setContent(html);
  await p2.waitForFunction(() => document.querySelectorAll('.pl-scene[data-pl-on]').length === 2);
  await p2.close();
});
