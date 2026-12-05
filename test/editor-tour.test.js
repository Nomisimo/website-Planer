// Tour durch die App (ZUS-15)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E, page;
before(async () => { E = await editor({ reducedMotion: 'reduce' }); page = E.page; });
after(() => E && E.close());

const karte = () => page.evaluate(() => {
  const k = document.querySelector('.tourkarte'), s = document.querySelector('.tourspot');
  if (!k) return null;
  const r = k.getBoundingClientRect();
  return { titel: k.querySelector('h2').textContent, zahl: k.querySelector('.tz').textContent, r: [r.left, r.top, r.right, r.bottom], spot: s.getBoundingClientRect().toJSON(), mitte: s.classList.contains('mitte') };
});

test('ZUS-15 Tour startet über den Knopf, zeigt jeden Bereich mit Rahmen und Karte im Fenster, Weiter/Zurück, Esc beendet', async () => {
  assert.ok(await page.locator('#tour.neu').count(), 'Hinweis-Punkt beim ersten Start');
  await page.click('#tour');
  let k = await karte();
  assert.strictEqual(k.titel, 'Willkommen im Website Planer');
  assert.ok(k.mitte, 'erster Schritt ohne Ziel in der Mitte');
  const n = +k.zahl.split(' von ')[1];
  assert.strictEqual(n, 13, 'Browser-Version: WordPress-Schritt fällt weg');
  assert.strictEqual(await page.locator('#tour.neu').count(), 0, 'Punkt weg');
  assert.strictEqual(await page.evaluate(() => localStorage.getItem('scrollplaner-v1-tour')), '1');
  const titel = [k.titel];
  const vw = 1440, vh = 900;
  for (let i = 1; i < n; i++) {
    await page.keyboard.press('ArrowRight');
    k = await karte();
    titel.push(k.titel);
    assert.ok(k.r[0] >= 0 && k.r[1] >= 0 && k.r[2] <= vw && k.r[3] <= vh, `Karte „${k.titel}“ im Fenster: ${k.r.map(Math.round)}`);
    assert.ok(!k.mitte && k.spot.width > 20, `Rahmen um das Ziel bei „${k.titel}“`);
  }
  assert.deepStrictEqual(titel.slice(0, 6), ['Willkommen im Website Planer', 'Elemente hinzufügen', 'Die Fläche', 'Eigenschaften', 'Die Timeline', 'Animieren mit Keyframes']);
  assert.strictEqual(titel.at(-1), 'Fertig');
  // Rahmen sitzt auf dem Ziel
  const ziel = await page.locator('#tour').boundingBox();
  assert.ok(Math.abs(k.spot.x + 6 - ziel.x) < 2 && Math.abs(k.spot.y + 6 - ziel.y) < 2, 'Rahmen um den Tour-Knopf');
  await page.click('.tourkarte [data-t="zurueck"]');
  assert.strictEqual((await karte()).titel, 'Export');
  // Tasten gehen nicht an den Editor
  const vorher = await page.evaluate(() => window.__sp.doc.els.length);
  await page.evaluate(() => { window.__sp.sel = window.__sp.doc.els[0].id; });
  await page.keyboard.press('Delete');
  assert.strictEqual(await page.evaluate(() => window.__sp.doc.els.length), vorher, 'Entf löscht während der Tour nichts');
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.locator('.tourlay').count(), 0, 'Esc beendet');
  await page.click('#tour'); await page.click('.tourkarte [data-t="ende"]');
  assert.strictEqual(await page.locator('.tourlay').count(), 0, '„Tour beenden“');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-15 Tour auf schmalem Fenster: Karte bleibt im Fenster, Ziel wird hineingescrollt', async () => {
  await page.setViewportSize({ width: 800, height: 700 });
  await page.click('#tour');
  const n = +(await karte()).zahl.split(' von ')[1];
  for (let i = 1; i < n; i++) {
    await page.click('.tourkarte [data-t="weiter"]');
    const k = await karte();
    assert.ok(k.r[0] >= 0 && k.r[1] >= 0 && k.r[2] <= 800 && k.r[3] <= 700, `Karte „${k.titel}“ im Fenster: ${k.r.map(Math.round)}`);
  }
  await page.click('.tourkarte [data-t="weiter"]');
  assert.strictEqual(await page.locator('.tourlay').count(), 0, '„Fertig“ schließt');
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.deepStrictEqual(E.fehler, []);
});
