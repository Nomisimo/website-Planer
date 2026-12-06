// Gruppen (ZUS-17): mehrere Elemente auswählen, rechts „Gruppe erstellen“, Klick wählt die Gruppe, gemeinsam animieren
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el, ziehe, mitte } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

async function zwei() {
  const a = await neu(page, 'box'), b = await neu(page, 'p');
  await page.evaluate(([a, b]) => { const S = window.__sp; S.doc.els.find((x) => x.id === a).d.x = 100; S.doc.els.find((x) => x.id === b).d.x = 500; S.commit(); S.renderAll(); }, [a.id, b.id]);
  await page.click(`.el[data-id="${a.id}"]`); await page.click(`.el[data-id="${b.id}"]`, { modifiers: ['Shift'] });
  return [a, b];
}

test('ZUS-17 Mehrfachauswahl, rechts „Gruppe erstellen“, Klick wählt die ganze Gruppe, Strg-Klick ein einzelnes Element', async () => {
  const [a, b] = await zwei();
  await page.click('#side [data-act="grp"]');
  const [ea, eb] = [await el(page, a.id), await el(page, b.id)];
  assert.ok(ea.grp && ea.grp === eb.grp, 'gleiche Gruppe');
  assert.match(await page.textContent('#side h2'), /^Gruppe 1/);
  assert.match(await page.textContent('#note'), /Gruppe 1 erstellt/);
  await page.keyboard.press('Escape');
  await page.click(`.el[data-id="${a.id}"]`);
  assert.deepStrictEqual((await page.evaluate(() => window.__sp.auswahl)).sort(), [a.id, b.id].sort(), 'Klick wählt beide');
  assert.strictEqual(await page.locator('#tlg .tn.ing').count(), 2, 'Timeline zeigt die Gruppe');
  await page.keyboard.press('Escape');
  await page.click(`.el[data-id="${a.id}"]`, { modifiers: ['Control'] });
  assert.deepStrictEqual(await page.evaluate(() => window.__sp.auswahl), [a.id], 'Strg-Klick einzeln');
  // Name ändern, gemeinsam verschieben
  await page.click(`.el[data-id="${a.id}"]`);
  const f = page.locator('#side [data-k="grp.name"]'); await f.fill('Logo'); await f.press('Tab');
  assert.deepStrictEqual(await page.evaluate(() => window.__sp.doc.gruppen.map((g) => g.name)), ['Logo']);
  const box = await page.locator(`.el[data-id="${a.id}"]`).boundingBox();
  await ziehe(page, ...mitte(box), 40, 0);
  assert.deepStrictEqual([(await el(page, a.id)).d.x, (await el(page, b.id)).d.x], [144, 544], 'beide gemeinsam (8-px-Raster)');
  // Speichern und Laden behält die Gruppe
  const roh = await page.evaluate(() => JSON.stringify(window.__sp.cleanDoc(window.__sp.doc)));
  assert.ok(JSON.parse(roh).gruppen[0].name === 'Logo' && JSON.parse(roh).els.every((x) => x.grp));
  // Auflösen
  await page.click('#side [data-act="ungrp"]');
  assert.ok(!(await el(page, a.id)).grp && !(await el(page, b.id)).grp);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-17 Strg+G gruppiert, Strg+Umschalt+G löst auf, Duplizieren einer Gruppe ergibt eine neue Gruppe', async () => {
  const [a] = await zwei();
  await page.keyboard.press('Control+g');
  const g = (await el(page, a.id)).grp;
  assert.ok(g);
  await page.keyboard.press('Control+d');
  const gs = await page.evaluate(() => window.__sp.doc.els.map((x) => x.grp));
  assert.strictEqual(new Set(gs).size, 2, 'Kopie in eigener Gruppe');
  assert.match(await page.textContent('#side h2'), /Kopie/);
  await page.keyboard.press('Control+Shift+g');
  assert.strictEqual((await page.evaluate(() => window.__sp.doc.els.filter((x) => x.grp).length)), 2, 'nur die Kopie aufgelöst');
});

test('ZUS-17 ZUS-27 ZUS-59 Gruppe animieren: mit K gesetzter Gruppen-Keyframe nimmt das Verschieben auf, Export unverändert gültig', async () => {
  const [a, b] = await zwei();
  await page.keyboard.press('Control+g');
  await page.evaluate(() => { window.__sp.setP(0); window.__sp.renderAll(); });
  await page.keyboard.press('k');
  await page.evaluate(() => { window.__sp.setP(0.5); window.__sp.renderAll(); });
  await page.keyboard.press('k');
  await page.locator(`.el[data-id="${a.id}"]`).scrollIntoViewIfNeeded();
  const box = await page.locator(`.el[data-id="${a.id}"]`).boundingBox();
  await ziehe(page, ...mitte(box), 0, 80);
  // ZUS-27: die Bewegung landet in den Keyframes der Gruppe, die Elemente bleiben ohne eigene Keyframes
  const G = await page.evaluate(() => window.__sp.doc.gruppen[0]);
  assert.deepStrictEqual(G.kf.map((k) => [Math.round(k.t * 100), k.y]), [[0, 0], [50, 80]], 'Keyframes der Gruppe');
  for (const id of [a.id, b.id]) assert.deepStrictEqual((await el(page, id)).kf, [], `keine eigenen Keyframes bei ${id}`);
  assert.deepStrictEqual([(await el(page, a.id)).d.x, (await el(page, b.id)).d.x], [100, 500], 'Grundposition bleibt');
  const r = await page.evaluate(() => { const S = window.__sp, html = S.buildBlocks(); S.importText(html); return { html, g: S.doc.els.map((x) => x.grp), n: (S.doc.gruppen || []).map((x) => x.name) }; });
  assert.ok(!/class="[^"]*grp/.test(r.html), 'keine Gruppen-Klassen in den Blöcken');
  assert.ok(r.g.every((x) => x) && new Set(r.g).size === 1 && r.n.length === 1, 'Gruppe kommt beim Laden aus WordPress zurück');
  assert.deepStrictEqual(E.fehler, []);
});
