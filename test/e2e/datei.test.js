// Ende-zu-Ende: Speichern/Öffnen, Titel-Punkt, Schließen-Nachfrage, Menü, Datei-Doppelklick (FA-50 bis FA-53)
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');
const { startApp, ROOT } = require('./app');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-datei-'));
const projekt = (name, n = 1) => {
  const els = Array.from({ length: n }, (_, i) => ({ id: 'e' + i, type: 'p', text: name + ' ' + i, d: { x: 100, y: 100 + i * 120, w: 400, h: 60, fs: 18 }, st: { color: '#111111', bg: '', ff: 'theme', fw: 400, al: 'left', rad: 0, rot: 0 }, kf: [] }));
  return JSON.stringify({ app: 'scrollplaner', v: 1, doc: { id: 'p' + n, name, bg: '#ffffff', h: 1600, els } });
};
const apps = [];
after(async () => { for (const a of apps) await a.close(); });
const start = async (o) => { const a = await startApp(o); apps.push(a); return a; };
const docName = (w) => w.evaluate(() => window.__sp.doc.name);

test('FA-50 Öffnen, Speichern, Speichern unter (.scrollplaner), Öffnen nimmt auch Gutenberg-Code (.html)', async () => {
  const A = await start();
  const f1 = path.join(tmp, 'eins.scrollplaner'); fs.writeFileSync(f1, projekt('Eins', 2));
  await A.app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }); }, f1);
  await A.menu('open'); await A.w.waitForFunction(() => window.__sp.doc.name === 'Eins');
  assert.strictEqual(await A.w.evaluate(() => window.__sp.doc.els.length), 2);
  assert.match(await A.w.title(), /^Eins\s+·\s+eins\.scrollplaner – Website Planer$/);
  // ändern und speichern (gleiche Datei, ohne Dialog)
  await A.w.evaluate(() => { const S = window.__sp; S.doc.name = 'Eins geändert'; S.commit(); });
  await A.app.evaluate(({ dialog }) => { dialog.showSaveDialog = async () => { throw new Error('kein Dialog erwartet'); }; });
  await A.menu('save'); await A.w.waitForFunction(() => !window.__sp.dirty);
  assert.strictEqual(JSON.parse(fs.readFileSync(f1, 'utf8')).scenes[0].name, 'Eins geändert');
  // Speichern unter
  const f2 = path.join(tmp, 'zwei.scrollplaner');
  await A.app.evaluate(({ dialog }, p) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: p }); }, f2);
  await A.menu('saveAs'); await A.w.waitForFunction(() => /zwei\.scrollplaner/.test(document.title));
  assert.deepStrictEqual(Object.keys(JSON.parse(fs.readFileSync(f2, 'utf8'))), ['app', 'v', 'cur', 'scenes']);
  // Gutenberg-Code-Datei öffnen
  const code = await A.w.evaluate(() => { const S = window.__sp, alt = JSON.stringify(S.doc); S.doc.name = 'Aus Code'; S.doc.els.push(S.mk('h', 10, 900)); const b = S.buildBlocks(); S.doc = JSON.parse(alt); return b; });
  const f3 = path.join(tmp, 'seite.html'); fs.writeFileSync(f3, code);
  await A.app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }); }, f3);
  await A.menu('open'); await A.w.waitForFunction(() => window.__sp.doc.name === 'Aus Code');
  assert.strictEqual(await A.w.evaluate(() => window.__sp.doc.els.length), 3);
  assert.ok(!/\.html/.test(await A.w.title()), 'Code-Datei wird nicht zur Projektdatei');
  assert.deepStrictEqual(A.fehler, []);
});

test('FA-51 Punkt im Titel bei ungesicherten Änderungen, Nachfrage beim Schließen mit drei Knöpfen', async () => {
  const A = await start();
  await A.w.evaluate(() => { const S = window.__sp; S.doc.name = 'Titeltest'; S.commit(); });
  assert.match(await A.w.title(), /^• Titeltest/);
  const fenster = await A.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getTitle());
  assert.match(fenster, /^• Titeltest/);
  // Abbrechen: Fenster bleibt
  await A.app.evaluate(({ dialog }) => { global.__opts = null; dialog.showMessageBoxSync = (_w, o) => { global.__opts = o; return 2; }; });
  await A.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await A.w.waitForTimeout(300);
  const o = await A.app.evaluate(() => global.__opts);
  assert.strictEqual(o.message, 'Änderungen an der Szene speichern?');
  assert.deepStrictEqual(o.buttons, ['Speichern', 'Nicht speichern', 'Abbrechen']);
  assert.strictEqual(await A.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length), 1);
  // Speichern, aber Dialog abgebrochen: Fenster bleibt offen
  await A.app.evaluate(({ dialog }) => { dialog.showMessageBoxSync = () => 0; dialog.showSaveDialog = async () => ({ canceled: true }); });
  await A.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await A.w.waitForTimeout(500);
  assert.strictEqual(await A.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length), 1, 'Speichern abgebrochen: bleibt offen');
  // Speichern: speichert und schließt
  const f = path.join(tmp, 'beim-schliessen.scrollplaner');
  await A.app.evaluate(({ dialog }, p) => { dialog.showMessageBoxSync = () => 0; dialog.showSaveDialog = async () => ({ canceled: false, filePath: p }); }, f);
  const zu = A.app.waitForEvent('close').catch(() => {});
  await A.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await Promise.race([zu, new Promise((r) => setTimeout(r, 5000))]);
  assert.strictEqual(JSON.parse(fs.readFileSync(f, 'utf8')).scenes[0].name, 'Titeltest');
});

test('FA-51 „Nicht speichern“ schließt ohne Speichern', async () => {
  const A = await start();
  await A.w.evaluate(() => { const S = window.__sp; S.doc.name = 'Weg damit'; S.commit(); });
  await A.app.evaluate(({ dialog }) => { dialog.showMessageBoxSync = () => 1; dialog.showSaveDialog = async () => { throw new Error('darf nicht speichern'); }; });
  const zu = A.app.waitForEvent('close').catch(() => {});
  await A.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await Promise.race([zu, new Promise((r) => setTimeout(r, 5000))]);
  assert.strictEqual(fs.readdirSync(tmp).filter((f) => /weg/i.test(f)).length, 0);
});

test('FA-52 Deutsches Menü mit üblichen Tastenkürzeln', async () => {
  const A = await start();
  const m = await A.app.evaluate(({ Menu }) => Menu.getApplicationMenu().items.map((i) => ({ l: i.label, sub: (i.submenu ? i.submenu.items : []).map((s) => [s.label, s.accelerator || '']) })));
  const titel = m.map((x) => x.l).filter((l) => l !== 'Website Planer');
  assert.deepStrictEqual(titel, ['Datei', 'Bearbeiten', 'WordPress', 'Ansicht', 'Fenster', 'Hilfe']);
  const alle = Object.fromEntries(m.flatMap((x) => x.sub).filter(([l]) => l));
  for (const [l, k] of [['Neue Szene', 'CmdOrCtrl+N'], ['Öffnen …', 'CmdOrCtrl+O'], ['Speichern …', 'CmdOrCtrl+S'], ['Projekt lokal speichern', 'CmdOrCtrl+Alt+S'], ['Startbildschirm: alle Seiten', 'CmdOrCtrl+Shift+H'], ['Speichern unter …', 'CmdOrCtrl+Shift+S'], ['Gutenberg-Code als Datei exportieren …', 'CmdOrCtrl+E'], ['Vorschau', 'CmdOrCtrl+P'], ['Rückgängig', 'CmdOrCtrl+Z']]) assert.strictEqual(alle[l], k, l);
  for (const l of Object.keys(alle)) assert.ok(!/^(File|Edit|View|Window|Help|Undo|Redo|Save|Open|Quit)\b/.test(l), `deutsch: ${l}`);
});

test('FA-53 Datei per Doppelklick öffnen: beim Start und bei laufender App', async () => {
  const f1 = path.join(tmp, 'start.scrollplaner'); fs.writeFileSync(f1, projekt('Beim Start'));
  const A = await start({ args: [f1] });
  await A.w.waitForFunction(() => window.__sp.doc.name === 'Beim Start', null, { timeout: 10000 });
  // zweiter Start mit Datei → läuft schon: erste Instanz öffnet sie
  const f2 = path.join(tmp, 'zweit.scrollplaner'); fs.writeFileSync(f2, projekt('Zweite Datei'));
  const p = spawn(require('electron'), [ROOT, '--no-sandbox', f2], { env: { ...process.env, XDG_CONFIG_HOME: A.cfg }, stdio: 'ignore' });
  const ende = new Promise((r) => p.on('exit', r));
  await A.w.waitForFunction(() => window.__sp.doc.name === 'Zweite Datei', null, { timeout: 15000 });
  await Promise.race([ende, new Promise((r) => setTimeout(r, 5000))]);
  assert.notStrictEqual(p.exitCode, null, 'zweite Instanz beendet sich');
});

test('FA-63 Portables Projekt: Speichern legt <name>-medien/ an, Öffnen zeigt Bilder und Videos von dort', async () => {
  const A = await start();
  const { testVideo } = require('./app');
  A.w.once('filechooser', (fc) => fc.setFiles(testVideo()));
  await A.w.click('[data-add="vid"]');
  await A.w.waitForFunction(() => window.__sp.doc.els.some((e) => e.type === 'vid' && e.src && e.dur > 0), null, { timeout: 15000 });
  await A.w.waitForTimeout(300);
  const ordner = fs.mkdtempSync(path.join(tmp, 'port-'));
  const f = path.join(ordner, 'portabel.scrollplaner');
  await A.app.evaluate(({ dialog }, p) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: p }); }, f);
  await A.menu('saveAs'); await A.w.waitForFunction(() => !window.__sp.dirty);
  const gespeichert = JSON.parse(fs.readFileSync(f, 'utf8'));
  const srcs = gespeichert.scenes[0].els.filter((e) => e.src).map((e) => e.src);
  assert.ok(srcs.every((s) => s.startsWith('portabel-medien/')), srcs.join(', '));
  assert.ok(fs.statSync(f).size < 20000, 'Projektdatei ohne eingebettete Bilder');
  const dateien = fs.readdirSync(path.join(ordner, 'portabel-medien'));
  assert.ok(dateien.includes('testvideo.mp4') && dateien.some((d) => /\.svg$/.test(d)), dateien.join(', '));
  // ganzen Ordner verschieben und dort öffnen
  const neu = ordner + '-verschoben'; fs.renameSync(ordner, neu);
  await A.app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }); }, path.join(neu, 'portabel.scrollplaner'));
  await A.app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); }); // falls die Videolänge nachträglich als Änderung zählt
  await A.menu('open');
  await A.w.waitForFunction((n) => window.__sp.doc.els.some((e) => e.src && e.src.includes(n)), path.basename(neu));
  await A.w.waitForFunction(() => { const v = document.querySelector('.el.t-vid video'); return v && v.readyState >= 1; }, null, { timeout: 10000 });
  const ok = await A.w.evaluate(() => [...document.querySelectorAll('.el.t-img img')].every((i) => i.complete && i.naturalWidth > 0));
  assert.ok(ok, 'Bilder aus dem Medienordner geladen');
  assert.deepStrictEqual(A.fehler, []);
});

test('FA-65 Projekt mit mehreren Szenen speichern und wieder öffnen (Electron)', async () => {
  const A = await start();
  const f = path.join(tmp, 'szenen.scrollplaner'); fs.writeFileSync(f, projekt('Start', 1));
  await A.app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }); }, f);
  await A.menu('open'); await A.w.waitForFunction(() => window.__sp.doc.name === 'Start');
  await A.w.click('#scAdd');
  await A.w.evaluate(() => { const S = window.__sp; S.doc.name = 'Zweite'; S.doc.els.push(S.mk('h', 100, 100)); S.commit(); });
  await A.menu('save'); await A.w.waitForFunction(() => !window.__sp.dirty);
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  assert.deepStrictEqual([j.v, j.cur, j.scenes.map((d) => d.name), j.scenes.map((d) => d.els.length)], [2, 1, ['Start', 'Zweite'], [1, 1]]);
  // neues Projekt, dann wieder öffnen
  await A.app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 1 }); dialog.showMessageBoxSync = () => 1; });
  await A.menu('new'); await A.w.waitForFunction(() => window.__sp.scenes.length === 1 && window.__sp.doc.els.length === 0);
  await A.menu('open'); await A.w.waitForFunction(() => window.__sp.scenes.length === 2);
  assert.deepStrictEqual(await A.w.evaluate(() => [window.__sp.cur, window.__sp.doc.name]), [1, 'Zweite']);
  assert.ok(await A.w.locator('#scBtn').isVisible());
  await A.w.click('#scBtn'); await A.w.click('#scPop [data-i="0"]');
  assert.strictEqual(await A.w.evaluate(() => window.__sp.doc.name), 'Start');
});
