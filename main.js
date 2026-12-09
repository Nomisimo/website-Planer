const { app, BrowserWindow, ipcMain, dialog, Menu, shell, safeStorage, nativeTheme, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { fileURLToPath } = require('url');
const wp = require('./wp');
const projekt = require('./projekt');
const verbinden = require('./verbinden');
const update = require('./update');
const { vorschau } = require('./vorschau');

let win = null, blockWin = null, authWin = null, pendingOpen = null; // ZUS-134: Hauptfenster (Seiten) und Fenster „Blöcke“, gleicher Editor
const memPass = new Map(); // Passwörter ohne Schlüsselbund nur im Speicher, je Website
let offen = null; // laufende Verbindungsanfrage im Browser (ZUS-02): {site, state, bis} // ohne Schlüsselbund: Passwort nur im Speicher bis zum Beenden (WP-08)
const isMac = process.platform === 'darwin';
const cfgFile = () => path.join(app.getPath('userData'), 'wordpress.json');
// Menübefehle gehen an das Fenster im Vordergrund (Seiten oder Blöcke)
const editorFenster = () => [win, blockWin].filter((w) => w && !w.isDestroyed());
const send = (cmd) => { const f = BrowserWindow.getFocusedWindow(), w = editorFenster().includes(f) ? f : win; if (w) w.webContents.send('menu', cmd); };

/* ---------- Fenster ---------- */
function createWindow() {
  win = editorFenster_({});
  win.once('ready-to-show', () => { if (pendingOpen) { openPath(pendingOpen); pendingOpen = null; } });
  win.on('closed', () => { win = null; });
}
// ZUS-134: Blöcke in einem eigenen Fenster, parallel zu den Seiten. Derselbe Editor (index.html?bereich=bloecke) mit eigenem Zwischenspeicher
function openBlockFenster() {
  if (blockWin && !blockWin.isDestroyed()) { if (blockWin.isMinimized()) blockWin.restore(); blockWin.focus(); return; }
  blockWin = editorFenster_({ bereich: 'bloecke' });
  blockWin.on('closed', () => { blockWin = null; });
}
function editorFenster_(query) {
  const w = new BrowserWindow({
    width: 1480, height: 940, minWidth: 960, minHeight: 620, title: query.bereich ? 'Blöcke – Website Planer' : 'Website Planer', backgroundColor: nativeTheme.shouldUseDarkColors ? '#0d0e10' : '#e3e1dc', show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true },
  });
  w.__dirty = false; w.__force = false;
  w.loadFile(path.join(__dirname, 'renderer', 'index.html'), { query });
  w.once('ready-to-show', () => w.show());
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); });
  w.on('close', (e) => {
    if (!w.__dirty || w.__force) return;
    const r = dialog.showMessageBoxSync(w, { type: 'question', buttons: ['Speichern', 'Nicht speichern', 'Abbrechen'], defaultId: 0, cancelId: 2,
      message: query.bereich ? 'Änderungen am Block speichern?' : 'Änderungen an der Szene speichern?', detail: 'Ohne Speichern gehen die Änderungen seit dem letzten Sichern verloren.' });
    if (r === 2) return e.preventDefault();
    if (r === 0) { e.preventDefault(); w.webContents.send('menu', 'saveThenClose'); }
  });
  return w;
}

/* Fenster „Blöcke bauen“ (FA-88): eigene Gutenberg-Blöcke aus Bauplänen */
let bloeckeWin = null;
function openBloecke() {
  if (bloeckeWin) { bloeckeWin.focus(); return; }
  bloeckeWin = new BrowserWindow({
    width: 1360, height: 880, minWidth: 960, minHeight: 600, title: 'Blöcke bauen – Website Planer', backgroundColor: nativeTheme.shouldUseDarkColors ? '#0d0e10' : '#e3e1dc', show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true },
  });
  bloeckeWin.loadFile(path.join(__dirname, 'renderer', 'bloecke.html'));
  bloeckeWin.once('ready-to-show', () => bloeckeWin.show());
  bloeckeWin.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  bloeckeWin.webContents.on('will-navigate', (e, url) => { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); });
  bloeckeWin.on('closed', () => { bloeckeWin = null; });
}

function openPath(p) {
  try { win.webContents.send('open-file', { path: p, text: projekt.aufloesen(fs.readFileSync(p, 'utf8'), p) }); }
  catch (e) { dialog.showErrorBox('Datei konnte nicht geöffnet werden', String(e.message)); }
}

/* ---------- Menü ---------- */
function buildMenu() {
  const item = (label, cmd, accelerator) => ({ label, accelerator, click: () => send(cmd) });
  const tpl = [
    ...(isMac ? [{ label: app.name, submenu: [{ role: 'about', label: 'Über Website Planer' }, { type: 'separator' }, { role: 'hide', label: 'Ausblenden' }, { role: 'hideOthers', label: 'Andere ausblenden' }, { type: 'separator' }, { role: 'quit', label: 'Beenden' }] }] : []),
    { label: 'Datei', submenu: [
      item('Neue Szene', 'new', 'CmdOrCtrl+N'), item('Öffnen …', 'open', 'CmdOrCtrl+O'), { type: 'separator' },
      item('Speichern …', 'speichern', 'CmdOrCtrl+S'), item('Projekt lokal speichern', 'save', 'CmdOrCtrl+Alt+S'), item('Speichern unter …', 'saveAs', 'CmdOrCtrl+Shift+S'), { type: 'separator' },
      item('Gutenberg-Code als Datei exportieren …', 'exportWP', 'CmdOrCtrl+E'), item('Als Website-Ordner exportieren …', 'exportHTML', 'CmdOrCtrl+Shift+E'),
      item('Code einfügen (Import) …', 'import', 'CmdOrCtrl+I'),
      ...(isMac ? [] : [{ type: 'separator' }, { role: 'quit', label: 'Beenden' }]),
    ] },
    { label: 'Bearbeiten', submenu: [
      item('Rückgängig', 'undo', 'CmdOrCtrl+Z'), item('Wiederholen', 'redo', isMac ? 'Cmd+Shift+Z' : 'Ctrl+Y'), { type: 'separator' },
      { role: 'cut', label: 'Ausschneiden' }, { role: 'copy', label: 'Kopieren' }, { role: 'paste', label: 'Einfügen' }, { role: 'selectAll', label: 'Alles auswählen' },
    ] },
    { label: 'WordPress', submenu: [item('Startbildschirm: alle Seiten', 'start', 'CmdOrCtrl+Shift+H'), item('Verbindung und Senden …', 'wp', 'CmdOrCtrl+Shift+W'), item('Code-Export anzeigen …', 'export'), { type: 'separator' }, { label: 'Blöcke bauen …', accelerator: 'CmdOrCtrl+Shift+B', click: () => openBlockFenster() }, { label: 'Feld-Vorlagen bauen …', click: () => openBloecke() }] },
    { label: 'Ansicht', submenu: [
      item('Startbildschirm', 'start'), item('Vorschau', 'preview', 'CmdOrCtrl+P'), item('Lineal ein/aus', 'lineal', 'CmdOrCtrl+Shift+R'), { type: 'separator' },
      { label: 'Erscheinungsbild', submenu: [['themeSystem', 'Wie System', 'system'], ['themeLight', 'Hell', 'light'], ['themeDark', 'Dunkel', 'dark']].map(([c, l, t]) => ({ label: l, type: 'radio', checked: nativeTheme.themeSource === t, click: () => send(c) })) },
      { type: 'separator' },
      { role: 'resetZoom', label: 'Originalgröße' }, { role: 'zoomIn', label: 'Vergrößern' }, { role: 'zoomOut', label: 'Verkleinern' }, { type: 'separator' },
      { role: 'togglefullscreen', label: 'Vollbild' }, { role: 'toggleDevTools', label: 'Entwicklerwerkzeuge' },
    ] },
    { role: 'windowMenu', label: 'Fenster' },
    { label: 'Hilfe', submenu: [item('Tour durch die App', 'tour'), { type: 'separator' }, { label: 'Anwendungspasswörter in WordPress', click: () => shell.openExternal('https://wordpress.org/documentation/article/application-passwords/') }] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl));
}

/* ---------- Zugangsdaten ---------- */
/* Mehrere Websites (ZUS-09): { aktiv: url, sites: [{ url, user, name, enc, pass }] }; alte Form { url, user, … } wird übernommen */
function readCfg() {
  let c; try { c = JSON.parse(fs.readFileSync(cfgFile(), 'utf8')); } catch { c = {}; }
  if (!Array.isArray(c.sites)) { const { url, user, name, enc, pass } = c; c = { aktiv: url || '', sites: url ? [{ url, user: user || '', name: name || '', enc: !!enc, ...(pass ? { pass } : {}) }] : [] }; }
  c.sites = c.sites.filter((x) => x && typeof x.url === 'string' && x.url);
  return c;
}
function writeCfg(c) { fs.mkdirSync(path.dirname(cfgFile()), { recursive: true }); fs.writeFileSync(cfgFile(), JSON.stringify(c, null, 1), { mode: 0o600 }); }
const aktivSite = (c) => c.sites.find((x) => x.url === c.aktiv) || null;
const verbunden_ = (x) => !!(x && x.url && x.user && (x.pass || memPass.get(x.url)));
function getPass(x) {
  if (!x.pass) return memPass.get(x.url) || '';
  if (x.enc) { try { return safeStorage.decryptString(Buffer.from(x.pass, 'base64')); } catch { return ''; } }
  return Buffer.from(x.pass, 'base64').toString('utf8');
}
function wpClient() {
  const x = aktivSite(readCfg());
  if (!verbunden_(x)) throw new Error('Noch nicht mit WordPress verbunden.');
  return wp.client({ url: x.url, user: x.user, pass: getPass(x) });
}

/* ---------- IPC ---------- */
const filters = [{ name: 'Website-Planer-Projekt', extensions: ['scrollplaner'] }, { name: 'JSON', extensions: ['json'] }];
/* ---------- Version, „Was ist neu?“, Update-Hinweis (Planer-Familie, REL-02/03) ---------- */
ipcMain.handle('app:info', () => {
  let md = ''; try { md = fs.readFileSync(path.join(__dirname, 'CHANGELOG.md'), 'utf8'); } catch (_) {}
  return { version: app.getVersion(), neu: update.changelogAbschnitt(md, app.getVersion()), start: process.env.PLANER_KEIN_START !== '1' };
});
ipcMain.handle('app:update', () => (process.env.PLANER_KEIN_UPDATE === '1' ? null : update.pruefen(app.getVersion(), fetch, process.env.PLANER_UPDATE_URL || update.RELEASES)));

ipcMain.handle('project:open', async (_e) => {
  const r = await dialog.showOpenDialog(fensterVon(_e), { properties: ['openFile'], filters: [...filters, { name: 'Gutenberg-Code', extensions: ['html', 'htm', 'txt'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const p = r.filePaths[0];
  const istProjekt = /\.(scrollplaner|json)$/i.test(p), text = fs.readFileSync(p, 'utf8');
  return { path: istProjekt ? p : null, text: istProjekt ? projekt.aufloesen(text, p) : text };
});
// ZUS-52: zuletzt geöffnetes Projekt ohne Dialog öffnen (nur Projektdateien, die es noch gibt)
/* Native Kontextmenüs (Wunsch Momo): der Editor schickt die Einträge, zurück kommt die Nummer des gewählten Eintrags oder null */
ipcMain.handle('ctx:menue', (e, plan) => new Promise((ok) => {
  let fertig = false;
  const fertigMit = (i) => { if (!fertig) { fertig = true; ok(i); } };
  const bau = (l) => (Array.isArray(l) ? l : []).slice(0, 80).map((x) => {
    if (!x || x.sep) return { type: 'separator' };
    if (x.kopf) return { label: String(x.kopf).slice(0, 120), enabled: false };
    if (x.sub) return { label: String(x.t || '').slice(0, 120), submenu: bau(x.sub) };
    return { label: String(x.t || '').slice(0, 120), enabled: !x.aus, click: () => fertigMit(Number.isInteger(x.i) ? x.i : null) };
  });
  const win = BrowserWindow.fromWebContents(e.sender);
  Menu.buildFromTemplate(bau(plan)).popup({ window: win || undefined, callback: () => setTimeout(() => fertigMit(null), 50) });
}));

ipcMain.handle('project:openPath', async (_e, p) => {
  if (typeof p !== 'string' || !path.isAbsolute(p) || !/\.(scrollplaner|json)$/i.test(p)) throw new Error('Das ist keine Projektdatei.');
  if (!fs.existsSync(p)) throw new Error('Die Datei gibt es nicht mehr.');
  return { path: p, text: projekt.aufloesen(fs.readFileSync(p, 'utf8'), p) };
});
ipcMain.handle('project:save', async (_e, text, p, name) => {
  if (!p) {
    const r = await dialog.showSaveDialog(fensterVon(_e), { defaultPath: `${name || 'Szene'}.scrollplaner`, filters });
    if (r.canceled || !r.filePath) return null;
    p = r.filePath;
  }
  fs.writeFileSync(p, projekt.portabel(text, p), 'utf8'); // Medien nach <name>-medien/ (FA-63)
  app.addRecentDocument(p);
  return p;
});
/* Baupläne eigener Blöcke (FA-81, FA-88): nur über das Plugin, Prüfung macht der Server */
const fensterVon = (e) => BrowserWindow.fromWebContents(e.sender) || win;
ipcMain.handle('bausteine:liste', async () => wpClient().bausteine());
ipcMain.handle('bausteine:senden', async (_e, b) => wpClient().bausteinSenden(b));
ipcMain.handle('bausteine:loeschen', async (_e, name) => wpClient().bausteinLoeschen(String(name)));
ipcMain.handle('bausteine:theme', async () => wpClient().theme());
ipcMain.handle('bausteine:oeffnen', async (e) => {
  const r = await dialog.showOpenDialog(fensterVon(e), { properties: ['openFile'], filters: [{ name: 'Bauplan', extensions: ['json'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const st = fs.statSync(r.filePaths[0]);
  if (st.size > 200000) throw new Error('Die Datei ist zu groß für einen Bauplan. Eine andere Datei wählen.');
  return fs.readFileSync(r.filePaths[0], 'utf8');
});
ipcMain.handle('bausteine:speichern', async (e, name, text) => {
  const r = await dialog.showSaveDialog(fensterVon(e), { defaultPath: String(name).replace(/[^a-z0-9-]/gi, '') + '.json', filters: [{ name: 'Bauplan', extensions: ['json'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, String(text), 'utf8');
  return r.filePath;
});
ipcMain.handle('file:saveText', async (_e, name, text) => {
  const r = await dialog.showSaveDialog(fensterVon(_e), { defaultPath: name, filters: [{ name: 'HTML', extensions: ['html'] }, { name: 'Text', extensions: ['txt'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, text, 'utf8');
  return r.filePath;
});
ipcMain.handle('site:export', async (_e, html, name) => {
  const r = await dialog.showOpenDialog(fensterVon(_e), { title: 'Zielordner wählen', properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  const dir = path.join(r.filePaths[0], wp.slug(name) || 'szene');
  fs.mkdirSync(path.join(dir, 'media'), { recursive: true });
  const used = new Set(), done = new Map();
  html = html.replace(/file:\/\/[^"'\s)<>]+/g, (u) => {
    if (done.has(u)) return done.get(u); // dieselbe Datei nur einmal kopieren
    try {
      const src = fileURLToPath(u);
      let base = path.basename(src), n = 1;
      while (used.has(base)) base = `${path.parse(src).name}-${n++}${path.extname(src)}`;
      used.add(base);
      fs.copyFileSync(src, path.join(dir, 'media', base));
      done.set(u, 'media/' + encodeURIComponent(base));
      return done.get(u);
    } catch { return u; }
  });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
  shell.showItemInFolder(path.join(dir, 'index.html'));
  return dir;
});
ipcMain.handle('dlg:ask', async (_e, message) => {
  const r = await dialog.showMessageBox(fensterVon(_e), { type: 'question', buttons: ['Ja', 'Abbrechen'], defaultId: 0, cancelId: 1, message });
  return r.response === 0;
});
ipcMain.on('state:dirty', (e, b) => { const w = fensterVon(e); if (w) { w.__dirty = !!b; w.setDocumentEdited(!!b); } });
ipcMain.on('state:title', (e, t) => { const w = fensterVon(e); if (w) w.setTitle(String(t)); });
ipcMain.on('app:closeNow', (e) => { const w = fensterVon(e); if (w) { w.__force = true; w.close(); } });
ipcMain.on('app:blockFenster', () => openBlockFenster());
// Erscheinungsbild (ZUS-06): Fenster, Menüs und Dialoge folgen der Wahl im Editor
ipcMain.on('theme:set', (_e, t) => { if (['system', 'light', 'dark'].includes(t) && nativeTheme.themeSource !== t) { nativeTheme.themeSource = t; buildMenu(); } });
ipcMain.on('shell:open', (_e, url) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); });

ipcMain.handle('wp:config', () => {
  const c = readCfg(), x = aktivSite(c) || {};
  return { url: x.url || '', user: x.user || '', name: x.name || '', connected: verbunden_(x), keyring: !!x.enc,
    sites: c.sites.map((s) => ({ url: s.url, user: s.user, name: s.name, connected: verbunden_(s) })) };
});
ipcMain.handle('wp:use', (_e, url) => { const c = readCfg(); if (!c.sites.some((x) => x.url === url)) return false; c.aktiv = url; writeCfg(c); return true; });
ipcMain.handle('wp:forget', (_e, url) => { const c = readCfg(); c.sites = c.sites.filter((x) => x.url !== url); memPass.delete(url); if (c.aktiv === url) c.aktiv = (c.sites[0] || {}).url || ''; writeCfg(c); return true; });
ipcMain.handle('wp:connect', (_e, { url, user, pass }) => speichern({ url, user, pass }));
async function speichern({ url, user, pass }) {
  const cl = wp.client({ url, user, pass });
  const me = await cl.me();
  const enc = safeStorage.isEncryptionAvailable();
  // Passwort nur verschlüsselt auf die Platte; ohne Schlüsselbund bleibt es im Speicher (strengere Lesart von WP-08, D-34)
  if (enc) memPass.delete(cl.site); else memPass.set(cl.site, pass);
  const c = readCfg(), x = { url: cl.site, user, name: me.name || user, enc, ...(enc ? { pass: safeStorage.encryptString(pass).toString('base64') } : {}) };
  c.sites = [...c.sites.filter((s) => s.url !== cl.site), x]; c.aktiv = cl.site;
  writeCfg(c);
  return { name: me.name };
}
// Direkt verbinden (ZUS-02): Freigabe-Seite der Website im Browser öffnen
ipcMain.handle('wp:authStart', async (_e, url) => {
  authWin = fensterVon(_e);
  const { site, auth } = await verbinden.finden(url);
  const a = verbinden.anfrage(site, auth, Date.now(), require('os').hostname());
  offen = a.offen;
  await shell.openExternal(a.url);
  return { site };
});
ipcMain.handle('wp:authCancel', () => { offen = null; return true; });
// Rückmeldung scrollplaner://… aus dem Browser (ZUS-03). Zugangsdaten nie protokollieren.
async function rueckmeldung(link) {
  const w = authWin && !authWin.isDestroyed() ? authWin : win;
  if (w) { if (w.isMinimized()) w.restore(); w.show(); w.focus(); }
  let r;
  try { r = verbinden.rueckmeldung(link, offen); } catch (e) {
    // fremde oder alte Rückmeldungen ändern die laufende Anfrage nicht; Ablehnen/Ablauf beendet sie
    if (offen && /abgelehnt|abgelaufen/.test(e.message)) offen = null;
    if (w) w.webContents.send('wp-auth', { error: e.message });
    return;
  }
  offen = null;
  try { const me = await speichern({ url: r.site, user: r.user, pass: r.pass }); if (w) w.webContents.send('wp-auth', { ok: true, name: me.name || r.user }); }
  catch (e) { if (w) w.webContents.send('wp-auth', { error: e.message }); }
}
// Trennen: Passwort der aktiven Website löschen, Adresse und Benutzer bleiben in der Liste
ipcMain.handle('wp:disconnect', () => { const c = readCfg(), x = aktivSite(c); if (x) { memPass.delete(x.url); delete x.pass; delete x.enc; } writeCfg(c); return true; });
ipcMain.handle('wp:pages', (_e, type) => wpClient().pages(wp.typ(type)));
/* ZUS-82: Startbildschirm – Seiten aller verbundenen Websites, je Website eigene Anfrage, Fehler je Website */
ipcMain.handle('wp:alleSeiten', async () => {
  const c = readCfg();
  return Promise.all(c.sites.map(async (x) => {
    const kopf = { url: x.url, name: x.name || x.user || '', aktiv: x.url === c.aktiv, connected: verbunden_(x) };
    if (!kopf.connected) return { ...kopf, seiten: [] };
    try {
      const c2 = wp.client({ url: x.url, user: x.user, pass: getPass(x) });
      // ZUS-131: dazu die Blöcke aus Szenen (synchronisierte Vorlagen mit Szene); fehlt die Route, bleibt die Liste leer
      const [seiten, bloecke] = await Promise.all([c2.pages('page'), c2.pages('wp_block').catch(() => [])]);
      return { ...kopf, seiten, bloecke: bloecke.filter((b) => b.hasScene) };
    }
    catch (e) { return { ...kopf, seiten: [], fehler: e.message }; }
  }));
});
let vorschauHolen = null;
ipcMain.handle('wp:vorschau', (_e, d) => {
  if (!vorschauHolen) vorschauHolen = vorschau({ BrowserWindow, ordner: path.join(app.getPath('userData'), 'vorschau') });
  const x = d || {};
  if (!readCfg().sites.some((s) => s.url === x.site)) return ''; // nur Seiten verbundener Websites
  return vorschauHolen({ site: x.site, link: x.link, status: x.status, mod: x.mod, html: x.html, nurCache: !!x.nurCache });
});
// site: Seite einer anderen verbundenen Website lesen, ohne die aktive Website zu wechseln (Vorschau im Startbildschirm, ZUS-82)
function clientFuer(url) {
  if (!url) return wpClient();
  const x = readCfg().sites.find((s) => s.url === url);
  if (!verbunden_(x)) throw new Error('Diese Website ist nicht verbunden. Im Startbildschirm über „Verbindung verwalten …“ neu verbinden.');
  return wp.client({ url: x.url, user: x.user, pass: getPass(x) });
}
ipcMain.handle('wp:pull', (_e, id, type, site) => clientFuer(site).pull(id, wp.typ(type)));
ipcMain.handle('wp:push', (_e, data) => wpClient().push(data));
ipcMain.handle('wp:hasPlugin', () => wpClient().hasPlugin());
ipcMain.handle('wp:lesen', (_e, pfad) => wpClient().lesen(pfad));
/* Seite wie auf der Website: Stile der Website und Theme-Einstellungen für den Block-Editor */
/* Schriften der Website: Browser laden Webfonts nur mit CORS-Freigabe. Die App (file://) bekommt sie für die verbundenen Websites,
   damit der Editor dieselbe Schrift zeigt wie die Website. Nur Schriften, nur diese Websites. */
const schriftQuellen = new Set();
let schriftFilter = false;
function schriftenErlauben(site) {
  try { schriftQuellen.add(new URL(site).origin); } catch (_) { return; }
  if (schriftFilter) return;
  schriftFilter = true;
  session.defaultSession.webRequest.onHeadersReceived({ urls: ['https://*/*', 'http://*/*'] }, (d, cb) => {
    let o = '';
    try { o = new URL(d.url).origin; } catch (_) {}
    if (d.resourceType !== 'font' || !schriftQuellen.has(o)) return cb({});
    const h = { ...d.responseHeaders };
    if (!Object.keys(h).some((k) => k.toLowerCase() === 'access-control-allow-origin')) h['Access-Control-Allow-Origin'] = ['*'];
    cb({ responseHeaders: h });
  });
}
ipcMain.handle('wp:stile', async (_e, link) => { const cl = wpClient(); schriftenErlauben(cl.site); const [st, features] = await Promise.all([cl.stile(link), cl.themeEinstellungen()]); return { ...st, features, site: cl.site }; });
ipcMain.handle('wp:upload', (_e, data) => wpClient().upload(data));
ipcMain.handle('wp:setStatus', (_e, data) => wpClient().setStatus(data));
ipcMain.handle('wp:sperre', (_e, id, was) => { const cl = wpClient(); return was === 'setzen' ? cl.sperreSetzen(id) : was === 'frei' ? cl.sperreFrei(id) : cl.sperre(id); });

/* ---------- Start ---------- */
app.setName('Website Planer');
// Ordner der Einstellungen bleibt beim alten Namen, damit gespeicherte Verbindungen nach der Umbenennung erhalten bleiben (D-55)
app.setPath('userData', path.join(app.getPath('appData'), 'Scrollplaner'));
app.on('open-url', (e, link) => { e.preventDefault(); if (app.isReady() && win) rueckmeldung(link); else app.once('browser-window-created', () => setTimeout(() => rueckmeldung(link), 500)); }); // macOS
app.on('open-file', (e, p) => { e.preventDefault(); if (win && win.isVisible()) openPath(p); else pendingOpen = p; }); // macOS: Doppelklick auf .scrollplaner
const argFile = process.argv.slice(1).find((a) => /\.scrollplaner$/i.test(a));
if (argFile) pendingOpen = argFile;

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_e, argv) => {
    const f = argv.find((a) => /\.scrollplaner$/i.test(a)), link = verbinden.ausArgs(argv);
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); if (f) openPath(f); }
    if (link) rueckmeldung(link); // Windows/Linux: Link startet eine zweite Instanz
  });
  // scrollplaner:// als Link-Schema anmelden (nur in der installierten App; Entwicklung braucht es nicht)
  if (app.isPackaged) app.setAsDefaultProtocolClient(verbinden.SCHEMA);
  app.whenReady().then(() => { buildMenu(); createWindow(); app.on('activate', () => { if (!win) createWindow(); }); });
  app.on('window-all-closed', () => { if (!isMac) app.quit(); });
}
