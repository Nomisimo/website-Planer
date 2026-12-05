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
  assert.strictEqual(saved.v, 2);
  assert.ok(saved.scenes[0].els.length > 0);
  assert.ok(!(await A.w.title()).startsWith('•'));
});

test('FA-45 Als Website-Ordner exportieren: index.html, lokale Medien nach media/ kopiert (gleiche Datei einmal)', async () => {
  const ziel = path.join(A.cfg, 'export');
  fs.mkdirSync(ziel, { recursive: true });
  // zweites Element mit demselben Video
  await A.w.evaluate(() => { const S = window.__sp, v = S.doc.els.find((e) => e.type === 'vid'); S.sel = v.id; S.dup(); });
  await A.app.evaluate(({ dialog, shell }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }); shell.showItemInFolder = () => {}; }, ziel);
  await A.menu('exportHTML');
  await A.w.waitForFunction(() => /Website-Ordner erstellt/.test(document.querySelector('#note').textContent), null, { timeout: 10000 });
  const dir = path.join(ziel, fs.readdirSync(ziel)[0]);
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.ok(!html.includes('file://'), 'keine file://-Adressen');
  assert.deepStrictEqual(fs.readdirSync(path.join(dir, 'media')), ['testvideo.mp4']);
  assert.strictEqual((html.match(/src="media\/testvideo\.mp4"/g) || []).length, 2);
});

test('ZUS-06 Dark Mode in der App: Menü Ansicht → Erscheinungsbild, Fenster und Menüs folgen, Wahl bleibt beim Neustart', async () => {
  const { w, app, menu } = A;
  const menuePunkte = () => app.evaluate(({ Menu }) => { const a = Menu.getApplicationMenu().items.find((i) => i.label === 'Ansicht'); const e = a.submenu.items.find((i) => i.label === 'Erscheinungsbild'); return e.submenu.items.map((i) => [i.label, i.checked]); });
  assert.deepStrictEqual((await menuePunkte()).map((x) => x[0]), ['Wie System', 'Hell', 'Dunkel']);
  await menu('themeDark');
  await w.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  await app.evaluate(async ({ nativeTheme }) => { for (let i = 0; i < 20 && nativeTheme.themeSource !== 'dark'; i++) await new Promise((r) => setTimeout(r, 50)); });
  assert.strictEqual(await app.evaluate(({ nativeTheme }) => nativeTheme.themeSource), 'dark');
  assert.deepStrictEqual(await menuePunkte(), [['Wie System', false], ['Hell', false], ['Dunkel', true]]);
  await A.shot('app-dunkel');
  await w.reload(); await w.waitForFunction(() => window.__sp);
  assert.strictEqual(await w.evaluate(() => document.documentElement.dataset.theme), 'dark', 'bleibt nach Neustart');
  await w.click('#theme');
  await app.evaluate(async ({ nativeTheme }) => { for (let i = 0; i < 20 && nativeTheme.themeSource !== 'system'; i++) await new Promise((r) => setTimeout(r, 50)); });
  assert.strictEqual(await app.evaluate(({ nativeTheme }) => nativeTheme.themeSource), 'system');
  assert.deepStrictEqual(A.fehler, []);
});

test('ZUS-16 Versionsnummer oben zeigt „Was ist neu?“, Hinweis bei neuerer Version auf GitHub mit Herunterladen', async () => {
  const http = require('http');
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify([{ tag_name: 'v9.9.9', html_url: 'https://github.com/Nomisimo/website-Planer/releases/tag/v9.9.9' }])); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const B = await startApp({ env: { PLANER_KEIN_UPDATE: '0', PLANER_UPDATE_URL: `http://127.0.0.1:${srv.address().port}/releases` } });
  try {
    const { w, app } = B, v = require('../../package.json').version;
    await w.waitForSelector('#upd:not([hidden])', { timeout: 10000 });
    assert.match(await w.textContent('#upd'), new RegExp(`Version 9\\.9\\.9 ist verfügbar \\(du hast ${v.replace(/\./g, '\\.')}\\)`));
    await app.evaluate(({ shell }) => { global.__extern = []; shell.openExternal = async (u) => { global.__extern.push(u); }; });
    await w.click('#updLaden');
    await w.waitForTimeout(200);
    assert.deepStrictEqual(await app.evaluate(() => global.__extern), ['https://github.com/Nomisimo/website-Planer/releases/tag/v9.9.9']);
    await w.click('#updZu');
    assert.ok(await w.locator('#upd[hidden]').count());
    assert.strictEqual(await w.textContent('#ver'), 'Version ' + v);
    await w.click('#ver');
    assert.match(await w.textContent('#mhd'), new RegExp('Was ist neu in Version'));
    assert.ok(await w.locator('.neu li').count() >= 1);
    await w.click('#mClose');
    assert.deepStrictEqual(B.fehler, []);
  } finally { await B.close(); srv.close(); }
});

test('ZUS-16 Ohne neuere Version oder offline kein Hinweis', async () => {
  assert.ok(await A.w.locator('#upd[hidden]').count());
});
