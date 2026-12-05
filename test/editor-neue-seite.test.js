// Neue Seite aus der App: nimmt nie die Inhalte einer geladenen Seite mit (ZUS-24)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const teile = () => page.evaluate(() => window.__sp.neueSeiteTeile().map((d) => d.name));

test('ZUS-24 Geladene Seite plus neue Szene: „Als neue Seite anlegen“ nimmt nur die neue Szene, nicht die Blöcke der geladenen Seite', async () => {
  await page.evaluate(() => {
    const S = window.__sp, l = { site: 'https://x.test', page: 7, type: 'page', ganz: true };
    S.doc.name = 'Szene der Seite'; S.doc.wp = { ...l };
    S.scenes = [{ ...JSON.parse(JSON.stringify(S.doc)), id: 'bl1', kind: 'bloecke', name: 'Blöcke', bl: [], wp: { ...l } }, S.doc];
    S.addScene(); S.doc.name = 'Meine neue Szene';
  });
  assert.deepStrictEqual(await teile(), ['Meine neue Szene']);
  // aktueller Abschnitt gehört schon zu einer Seite: nur er kommt als Kopie auf die neue Seite
  await page.evaluate(() => window.__sp.goScene(1));
  assert.deepStrictEqual(await teile(), ['Szene der Seite']);
});

test('ZUS-24 Neues Projekt ohne Verknüpfung: alle Abschnitte kommen auf die neue Seite', async () => {
  await page.evaluate(() => { const S = window.__sp; S.scenes = [S.doc]; delete S.doc.wp; S.doc.name = 'Eins'; S.addScene(); S.doc.name = 'Zwei'; });
  assert.deepStrictEqual(await teile(), ['Eins', 'Zwei']);
});
