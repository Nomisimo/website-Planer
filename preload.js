// Sichere Brücke zwischen Editor (Renderer) und Hauptprozess
const { contextBridge, ipcRenderer, webUtils } = require('electron');
// Im Sandbox-Modus gibt es kein Node-„url“-Modul, daher selbst gebaut (funktioniert für macOS, Linux und Windows-Pfade)
const toFileURL = (p) => {
  let s = String(p).replace(/\\/g, '/');
  if (!s.startsWith('/')) s = '/' + s;
  return 'file://' + s.split('/').map((seg) => encodeURIComponent(seg).replace(/^([A-Za-z])%3A$/, '$1:')).join('/');
};

contextBridge.exposeInMainWorld('planer', {
  isApp: true,
  kontextmenue: (plan) => ipcRenderer.invoke('ctx:menue', plan),
  platform: process.platform,
  openProject: () => ipcRenderer.invoke('project:open'),
  openPath: (p) => ipcRenderer.invoke('project:openPath', p),
  saveProject: (text, p, name) => ipcRenderer.invoke('project:save', text, p, name),
  saveText: (name, text) => ipcRenderer.invoke('file:saveText', name, text),
  exportSite: (html, name) => ipcRenderer.invoke('site:export', html, name),
  ask: (message) => ipcRenderer.invoke('dlg:ask', message),
  setDirty: (b) => ipcRenderer.send('state:dirty', b),
  setTitle: (t) => ipcRenderer.send('state:title', t),
  closeNow: () => ipcRenderer.send('app:closeNow'),
  blockFenster: () => ipcRenderer.send('app:blockFenster'),
  openExternal: (url) => ipcRenderer.send('shell:open', url),
  setTheme: (t) => ipcRenderer.send('theme:set', t),
  app: { info: () => ipcRenderer.invoke('app:info'), update: () => ipcRenderer.invoke('app:update') },
  fileURL: (file) => toFileURL(webUtils.getPathForFile(file)),
  onMenu: (cb) => {
    ipcRenderer.on('menu', (_e, cmd) => cb(cmd));
    ipcRenderer.on('open-file', (_e, f) => cb('openFile', f));
  },
  bausteine: {
    liste: () => ipcRenderer.invoke('bausteine:liste'),
    senden: (b) => ipcRenderer.invoke('bausteine:senden', b),
    loeschen: (name) => ipcRenderer.invoke('bausteine:loeschen', name),
    theme: () => ipcRenderer.invoke('bausteine:theme'),
    oeffnen: () => ipcRenderer.invoke('bausteine:oeffnen'),
    speichern: (name, text) => ipcRenderer.invoke('bausteine:speichern', name, text),
  },
  wp: {
    config: () => ipcRenderer.invoke('wp:config'),
    connect: (c) => ipcRenderer.invoke('wp:connect', c),
    disconnect: () => ipcRenderer.invoke('wp:disconnect'),
    pages: (type) => ipcRenderer.invoke('wp:pages', type),
    alleSeiten: () => ipcRenderer.invoke('wp:alleSeiten'),
    vorschau: (d) => ipcRenderer.invoke('wp:vorschau', d),
    pull: (id, type, site) => ipcRenderer.invoke('wp:pull', id, type, site),
    push: (d) => ipcRenderer.invoke('wp:push', d),
    hasPlugin: () => ipcRenderer.invoke('wp:hasPlugin'),
    lesen: (pfad) => ipcRenderer.invoke('wp:lesen', pfad),
    stile: (link) => ipcRenderer.invoke('wp:stile', link),
    upload: (d) => ipcRenderer.invoke('wp:upload', d),
    use: (url) => ipcRenderer.invoke('wp:use', url),
    forget: (url) => ipcRenderer.invoke('wp:forget', url),
    setStatus: (d) => ipcRenderer.invoke('wp:setStatus', d),
    sperre: (id, was) => ipcRenderer.invoke('wp:sperre', id, was),
    authStart: (url) => ipcRenderer.invoke('wp:authStart', url),
    authCancel: () => ipcRenderer.invoke('wp:authCancel'),
    onAuth: (cb) => ipcRenderer.on('wp-auth', (_e, r) => cb(r)),
  },
});
