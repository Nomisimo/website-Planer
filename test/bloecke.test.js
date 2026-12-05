// Fenster „Blöcke bauen“ (FA-87, FA-88, FA-89): Vorlagen, Aufbau ändern, Gestaltung, Vorschau, Senden an WordPress, Fehlertexte
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { playwright } = require('./hilfe');
const B = require('../renderer/bauplan.js');

const SEITE = 'file://' + path.join(__dirname, '..', 'renderer', 'bloecke.html');
let BR;
before(async () => {
  const { chromium } = playwright();
  BR = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
});
after(() => BR && BR.close());

// nachgebaute App-Brücke: speichert gesendete Baupläne, liefert Theme und Fehler wie der Server
const BRUECKE = () => {
  window.__gesendet = []; window.__fragen = [];
  window.planer = { isApp: true, ask: (m) => { window.__fragen.push(m); return Promise.resolve(true); }, bausteine: {
    liste: () => Promise.resolve(window.__gesendet.slice()),
    theme: () => Promise.resolve({ farben: [{ slug: 'primary', name: 'Akzent', farbe: '#ff0066' }, { slug: 'base', name: 'Grund', farbe: '#fafafa' }, { slug: 'evil', name: 'X', farbe: 'url(x)' }], schriften: [{ slug: 'small', name: 'Klein' }] }),
    senden: (b) => (window.__rechte === false ? Promise.reject(new Error("Error invoking remote method 'bausteine:senden': Error: Nur Administratoren dürfen Blöcke anlegen, ändern oder löschen. Mit einem Administrator-Konto verbinden."))
      : (window.__gesendet = window.__gesendet.filter((x) => x.name !== b.name).concat([b]), Promise.resolve(b))),
    loeschen: (n) => { window.__gesendet = window.__gesendet.filter((x) => x.name !== n); return Promise.resolve({ geloescht: n }); },
    oeffnen: () => Promise.resolve(null), speichern: () => Promise.resolve('/tmp/x.json'),
  } };
};
async function seite({ app = false, width = 1360 } = {}) {
  const c = await BR.newContext({ viewport: { width, height: 880 } });
  if (app) await c.addInitScript(BRUECKE);
  const p = await c.newPage();
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  await p.goto(SEITE); await p.waitForFunction(() => window.__bloecke);
  return { p, fehler, close: () => c.close() };
}
const vorschau = (p, fn) => p.frameLocator('#vorschau').locator('body').evaluate(fn);

test('FA-88 Fenster Blöcke bauen: Vorlage Zeitstrahl mit Vorschau, Aufbau als Baum, in der Browser-Version ohne WordPress-Knöpfe', async () => {
  const S = await seite();
  const baum = await S.p.$$eval('#baum li', (l) => l.map((x) => x.textContent));
  assert.strictEqual(baum.length, 6);
  assert.match(baum[2], /Station\s*Wiederholung ×4/);
  assert.strictEqual(await vorschau(S.p, (b) => b.querySelectorAll('.plb-eintrag').length), 4);
  assert.deepStrictEqual(await S.p.$$eval('#laden, #senden, #loeschen', (l) => l.map((x) => x.disabled)), [true, true, true]);
  for (const v of ['karten', 'faq', 'zahlen', 'leer']) {
    await S.p.selectOption('#vorlage', v); await S.p.click('#neu');
    assert.ok(await vorschau(S.p, (b) => !!b.querySelector('.plb')), v);
  }
  assert.deepStrictEqual(S.fehler, []);
  await S.close();
});

test('FA-87 FA-88 Aufbau ändern: Teil hinzufügen, verschieben, entfernen, Gestaltung ändern, Vorschau folgt sofort', async () => {
  const S = await seite();
  // Station (Wiederholung) auswählen, Bild hinzufügen: kommt in die Wiederholung
  await S.p.click('#baum li:nth-child(3)');
  await S.p.selectOption('#neuTyp', 'bild'); await S.p.click('#hinzu');
  let plan = await S.p.evaluate(() => window.__bloecke.plan());
  assert.deepStrictEqual(plan.wurzel.kinder[1].kinder.map((k) => k.typ), ['text', 'ueberschrift', 'text', 'bild']);
  assert.strictEqual(await vorschau(S.p, (b) => b.querySelectorAll('.plb-eintrag img').length), 4);
  // keine Wiederholung in der Wiederholung anbietbar
  assert.ok(!(await S.p.$$eval('#neuTyp option', (o) => o.map((x) => x.value))).includes('wiederholung'));
  // Bild nach oben schieben
  await S.p.click('#hoch'); await S.p.click('#hoch'); await S.p.click('#hoch');
  plan = await S.p.evaluate(() => window.__bloecke.plan());
  assert.strictEqual(plan.wurzel.kinder[1].kinder[0].typ, 'bild');
  // Gestaltung der Station: Raster mit 2 Spalten, eigene Hintergrundfarbe
  await S.p.click('#baum li:nth-child(3)');
  await S.p.locator('label.feld', { hasText: 'Anordnung' }).locator('select').selectOption('raster');
  await S.p.locator('label.feld', { hasText: 'Schmuck an Einträgen' }).locator('select').selectOption('keine');
  await S.p.locator('label.feld', { hasText: 'Spalten' }).locator('input').fill('2');
  await S.p.locator('label.feld', { hasText: 'Spalten' }).locator('input').dispatchEvent('change');
  const hg = S.p.locator('label.feld', { hasText: 'Hintergrund' });
  await hg.locator('select').selectOption('#'); await hg.locator('input').fill('#123456'); await hg.locator('input').dispatchEvent('change');
  const v = await vorschau(S.p, (b) => { const e = [...b.querySelectorAll('.plb-eintrag')].map((x) => x.getBoundingClientRect()); return { reihe1: Math.abs(e[0].top - e[1].top) < 1, reihe2: e[2].top > e[0].bottom, hg: getComputedStyle(b.querySelector('.plb-eintrag')).backgroundColor }; });
  assert.deepStrictEqual(v, { reihe1: true, reihe2: true, hg: 'rgb(18, 52, 86)' });
  // ungültige Farbe: Fehlertext mit Ursache und nächstem Schritt, Plan unverändert
  await hg.locator('input').fill('url(x)'); await hg.locator('input').dispatchEvent('change');
  assert.match(await S.p.textContent('#msg'), /ungültig\. Als #rrggbb/);
  // Teil entfernen
  await S.p.click('#baum li:nth-child(4)'); await S.p.click('#entfernen');
  plan = await S.p.evaluate(() => window.__bloecke.plan());
  assert.strictEqual(plan.wurzel.kinder[1].kinder.length, 3);
  // Handy-Ansicht: Vorschau 390 px breit, Raster untereinander
  await S.p.click('#v-handy');
  const h = await vorschau(S.p, (b) => { const e = [...b.querySelectorAll('.plb-eintrag')].map((x) => x.getBoundingClientRect()); return e[1].top > e[0].bottom; });
  assert.ok(h);
  assert.deepStrictEqual(S.fehler, []);
  await S.close();
});

test('FA-89 Fehlertexte: ungültiger Name wird abgelehnt und zurückgesetzt, Ursache und nächster Schritt', async () => {
  const S = await seite();
  await S.p.fill('#b-name', 'Mein Block!'); await S.p.dispatchEvent('#b-name', 'change');
  assert.match(await S.p.textContent('#msg'), /Der Name darf nur Kleinbuchstaben/);
  assert.strictEqual(await S.p.inputValue('#b-name'), 'zeitstrahl');
  assert.ok(await S.p.$eval('#msg', (m) => m.classList.contains('bad')));
  await S.close();
});

test('FA-81 FA-88 App: Theme-Farben laden, Bauplan senden, erneut senden fragt nach, Fehler ohne Rechte, löschen', async () => {
  const S = await seite({ app: true });
  await S.p.click('#laden'); await S.p.waitForFunction(() => /Website/.test(document.getElementById('msg').textContent));
  // Theme-Farben stehen zur Wahl, ungültige fallen weg; Vorschau nutzt sie
  const farben = await S.p.locator('label.feld', { hasText: 'Hintergrund' }).first().locator('option').allTextContents().catch(() => []);
  await S.p.click('#baum li:nth-child(3)');
  const wahl = await S.p.locator('label.feld', { hasText: 'Hintergrund' }).locator('option').allTextContents();
  assert.ok(wahl.includes('Akzent (Theme)') && !wahl.some((x) => /^X /.test(x)), wahl.join('|') + farben.length);
  const deko = S.p.locator('label.feld', { hasText: 'Farbe Schmuck' });
  await deko.locator('select').selectOption('var(--wp--preset--color--primary)');
  assert.strictEqual(await vorschau(S.p, (b) => getComputedStyle(b.querySelector('.plb-liste'), '::before').backgroundColor), 'rgb(255, 0, 102)');
  await S.p.evaluate(() => window.__bloecke.setzePlan(JSON.parse(JSON.stringify(window.Bauplan.VORLAGEN.zeitstrahl))));
  // senden
  await S.p.click('#senden'); await S.p.waitForFunction(() => window.__gesendet.length === 1);
  const g = await S.p.evaluate(() => window.__gesendet[0]);
  assert.deepStrictEqual(g, B.pruefen(B.VORLAGEN.zeitstrahl));
  assert.match(await S.p.textContent('#msg'), /ist auf der Website/);
  assert.strictEqual(await S.p.inputValue('#online'), 'zeitstrahl');
  // erneut senden: Rückfrage (Seiten übernehmen die neue Gestaltung)
  await S.p.click('#senden'); await S.p.waitForFunction(() => window.__fragen.length === 1);
  assert.match(await S.p.evaluate(() => window.__fragen[0]), /ersetzen\? Seiten mit diesem Block übernehmen die neue Gestaltung, ihre Inhalte bleiben/);
  // ohne Administrator-Rechte: Fehler des Servers ohne technischen Vorspann
  await S.p.evaluate(() => { window.__rechte = false; });
  await S.p.click('#senden'); await S.p.waitForFunction(() => document.getElementById('msg').classList.contains('bad'));
  assert.strictEqual(await S.p.textContent('#msg'), 'Nur Administratoren dürfen Blöcke anlegen, ändern oder löschen. Mit einem Administrator-Konto verbinden.');
  // löschen
  await S.p.click('#loeschen'); await S.p.waitForFunction(() => window.__gesendet.length === 0);
  assert.match(await S.p.textContent('#msg'), /gelöscht/);
  assert.deepStrictEqual(S.fehler, []);
  await S.close();
});
