// Ende-zu-Ende: App-Grundfunktionen (Start, Sicherheit, Video, Speichern)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { startApp, testVideo } = require('./app');

let A;
before(async () => { A = await startApp(); });
after(() => A && A.close());

test('NFA-01 App startet sicher eingestellt (contextIsolation, sandbox, kein nodeIntegration) ohne Konsolenfehler', async () => {
  const prefs = await A.app.evaluate(({ BrowserWindow }) => {
    const p = BrowserWindow.getAllWindows()[0].webContents.getLastWebPreferences();
    return { ci: p.contextIsolation, sb: p.sandbox, ni: p.nodeIntegration };
  });
  assert.deepStrictEqual(prefs, { ci: true, sb: true, ni: false });
  const r = await A.w.evaluate(() => ({ app: document.documentElement.classList.contains('is-app'), require: typeof window.require, planer: typeof window.planer }));
  assert.deepStrictEqual(r, { app: true, require: 'undefined', planer: 'object' });
  await A.shot('app-start');
  assert.deepStrictEqual(A.fehler, []);
});

test('FA-54 FA-37 Video als Dateipfad, Vorschau spult die Videozeit beim Scrollen', async () => {
  const { w } = A;
  w.once('filechooser', (fc) => fc.setFiles(testVideo()));
  await w.click('[data-add="vid"]');
  await w.waitForFunction(() => { const v = document.querySelector('.el.t-vid video'); return v && v.readyState >= 1; }, null, { timeout: 15000 });
  const src = await w.evaluate(() => window.__sp.doc.els.find((e) => e.type === 'vid').src);
  assert.match(src, /^file:\/\//);
  await w.click('#openPv'); await w.waitForTimeout(800);
  const times = [];
  for (const f of [0, 0.5, 1]) {
    await w.evaluate((f) => { const s = document.querySelector('#pvs'); s.scrollTop = f * (s.scrollHeight - s.clientHeight); }, f);
    await w.waitForTimeout(500);
    times.push(await w.evaluate(() => { const v = document.querySelector('#pvs video'); return v ? v.currentTime : null; }));
  }
  await A.shot('app-vorschau-video');
  await w.click('#mClose');
  assert.ok(times.every((t) => t !== null), 'Video in der Vorschau');
  assert.ok(times[2] > times[0], `Videozeit steigt beim Scrollen: ${times.join(' / ')}`);
});

test('FA-50 Speichern schreibt eine .scrollplaner-Datei, Titel ohne Punkt', async () => {
  const save = path.join(A.cfg, 'test.scrollplaner');
  await A.app.evaluate(({ dialog }, p) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: p }); }, save);
  await A.menu('save');
  await A.w.waitForFunction(() => !window.__sp.dirty);
  const saved = JSON.parse(fs.readFileSync(save, 'utf8'));
  assert.strictEqual(saved.app, 'scrollplaner');
  assert.strictEqual(saved.v, 1);
  assert.ok(saved.doc.els.length > 0);
  assert.ok(!(await A.w.title()).startsWith('•'));
});
