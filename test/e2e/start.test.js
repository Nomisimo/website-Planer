// Startbildschirm in der App (ZUS-52): erscheint beim Öffnen, zuletzt geöffnete Projekte ohne Dialog öffnen,
// fehlende Datei mit verständlichem Fehler.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { startApp } = require('./app');

test('ZUS-52 App: Startbildschirm beim Öffnen, zuletzt geöffnetes Projekt öffnen, fehlende Datei fällt aus der Liste', async () => {
  const A = await startApp({ env: { PLANER_KEIN_START: '0' } });
  try {
    const { w } = A;
    await w.waitForSelector('#start', { timeout: 10000 });
    assert.ok(await w.isVisible('#start [data-st="oeffnen"]'));
    // Projektdatei anlegen (wie gespeichert) und in die Liste setzen
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-start-')), p = path.join(dir, 'Kunde.scrollplaner'), weg = path.join(dir, 'Weg.scrollplaner');
    const daten = await w.evaluate(() => { const S = window.__sp, d = JSON.parse(JSON.stringify(S.doc)); d.name = 'Kundenseite'; return { app: 'scrollplaner', v: 2, scenes: [d] }; });
    fs.writeFileSync(p, JSON.stringify(daten));
    await w.evaluate(([p, weg]) => localStorage.setItem('scrollplaner-zuletzt', JSON.stringify([{ p, name: 'Kunde', seiten: ['Startseite'] }, { p: weg, name: 'Weg' }])), [p, weg]);
    await w.click('#start [data-st="zu"]'); await w.click('#home');
    assert.deepStrictEqual(await w.$$eval('#start [data-st="zl"] b', (l) => l.map((b) => b.textContent)), ['Kunde', 'Weg']);
    await w.click('#start [data-st="zl"][data-i="0"]');
    await w.waitForFunction(() => !document.querySelector('#start'));
    assert.strictEqual(await w.evaluate(() => window.__sp.doc.name), 'Kundenseite');
    await w.click('#home');
    await w.click('#start [data-st="zl"]:has-text("Weg")');
    await w.waitForFunction(() => /gibt es nicht mehr/.test(document.querySelector('#note').textContent));
    assert.deepStrictEqual(await w.$$eval('#start [data-st="zl"] b', (l) => l.map((b) => b.textContent)), ['Kundenseite'], 'fehlende Datei entfernt, Name aktualisiert');
    // Einstellung: nicht mehr beim Öffnen zeigen
    await w.uncheck('#stImmer');
    assert.strictEqual(await w.evaluate(() => localStorage.getItem('scrollplaner-start')), '0');
    assert.deepStrictEqual(A.fehler, []);
  } finally { await A.close(); }
});
