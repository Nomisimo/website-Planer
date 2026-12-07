// Startbildschirm mit Seiten und Szenen (ZUS-52): nach WordPress-Seite geordnet, Szene öffnen, Auswahl oben gruppiert,
// Vorschau merkt sich „Alle Szenen der Seite“.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());

async function dreiSeiten() {
  await page.evaluate(() => {
    const S = window.__sp, wp = (id, title) => ({ page: id, type: 'page', title, link: 'https://x.test/' + title.toLowerCase(), site: 'https://x.test', status: 'publish' });
    const a = JSON.parse(JSON.stringify(S.doc)); a.name = 'Kopf'; a.wp = wp(7, 'Startseite');
    const b = JSON.parse(JSON.stringify(S.doc)); b.name = 'Galerie'; b.wp = wp(7, 'Startseite'); b.id = b.id + 'b';
    const c = JSON.parse(JSON.stringify(S.doc)); c.name = 'Team'; c.wp = wp(9, 'Über uns'); c.id = c.id + 'c';
    const d = JSON.parse(JSON.stringify(S.doc)); d.name = 'Entwurf'; delete d.wp; d.id = d.id + 'd';
    S.scenes = [a, b, c, d]; S.doc = a; S.renderAll();
  });
}

test('ZUS-52 Startbildschirm: Szenen nach Seite geordnet, aktuelle markiert, Klick öffnet die Szene, Esc schließt', async () => {
  await dreiSeiten();
  assert.strictEqual(await page.locator('#start').count(), 0, 'Browser ohne App: nicht automatisch');
  await page.click('#home');
  const karten = await page.$$eval('#start .stk', (l) => l.map((k) => ({ h: k.querySelector('h4').textContent, sz: [...k.querySelectorAll('[data-st="szene"]')].map((b) => b.textContent), on: k.classList.contains('on') })));
  assert.deepStrictEqual(karten, [
    { h: 'Seite: Startseite', sz: ['1Szene: Kopf', '2Szene: Galerie'], on: true },
    { h: 'Seite: Über uns', sz: ['3Szene: Team'], on: false },
    { h: 'Nur in der App', sz: ['4Szene: Entwurf'], on: false },
  ]);
  assert.match(await page.textContent('#start .stk >> nth=0'), /\/startseite · veröffentlicht/);
  await page.click('#start [data-st="szene"][data-i="2"]');
  assert.strictEqual(await page.locator('#start').count(), 0);
  assert.strictEqual(await page.evaluate(() => window.__sp.doc.name), 'Team');
  assert.strictEqual(await page.textContent('#seiteLbl'), 'Seite: Über uns');
  await page.click('#home'); await page.keyboard.press('Escape');
  assert.strictEqual(await page.locator('#start').count(), 0);
});

test('ZUS-52 Auswahl oben gruppiert nach Seite; Vorschau merkt sich „Alle Szenen der Seite“', async () => {
  await dreiSeiten();
  await page.click('#scBtn');
  const gr = await page.$$eval('#scPop .scgh, #scPop [role=option] b', (l) => l.map((x) => x.textContent));
  assert.deepStrictEqual(gr, ['Seite: Startseite', 'Kopf', 'Galerie', 'Seite: Über uns', 'Team', 'Nur in der App', 'Entwurf']);
  assert.strictEqual(await page.getAttribute('#scPop [data-i="0"]', 'aria-selected'), 'true');
  await page.click('#home'); await page.keyboard.press('Escape');
  assert.strictEqual(await page.locator('#scPop').count(), 0, 'Klick daneben schließt die Liste');
  await page.click('#openPv');
  await page.click('#pvUmf [data-u="g"]');
  assert.strictEqual(await page.locator('#pvs .pl-scene').count(), 2, 'beide Szenen der Startseite');
  await page.keyboard.press('Escape');
  await page.click('#openPv');
  assert.strictEqual(await page.getAttribute('#pvUmf [data-u="g"]', 'aria-pressed'), 'true', 'gemerkt');
  assert.strictEqual(await page.locator('#pvs .pl-scene').count(), 2);
  await page.click('#pvUmf [data-u="s"]'); await page.keyboard.press('Escape');
});

test('ZUS-82 Seiten ordnen: zuletzt bearbeitet zuerst oder nach Aufbau (Eltern vor Unterseiten, Reihenfolge aus WordPress)', async () => {
  const r = await page.evaluate(() => {
    const l = [
      { id: 1, title: 'Start', parent: 0, order: 0, mod: '2026-12-01T10:00:00' },
      { id: 2, title: 'Team', parent: 3, order: 1, mod: '2026-12-05T10:00:00' },
      { id: 3, title: 'Über uns', parent: 0, order: 2, mod: '2026-11-01T10:00:00' },
      { id: 4, title: 'Kontakt', parent: 3, order: 0, mod: '2026-12-03T10:00:00' },
      { id: 5, title: 'Waise', parent: 99, order: 3, mod: '2026-10-01T10:00:00' },
    ];
    const f = (o) => window.__sp.seitenOrdnen(l, o).map((x) => x.p.title + ':' + x.tiefe);
    return { z: f('zuletzt'), a: f('aufbau') };
  });
  assert.deepStrictEqual(r.z, ['Team:0', 'Kontakt:0', 'Start:0', 'Über uns:0', 'Waise:0']);
  assert.deepStrictEqual(r.a, ['Start:0', 'Über uns:0', 'Kontakt:1', 'Team:1', 'Waise:0'], 'Unterseite einer fehlenden Seite steht oben');
});
