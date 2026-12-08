// Gemeinsamer Start für Ende-zu-Ende-Tests: echte Electron-App + nachgebautes WordPress.
// Start: xvfb-run -a npm run test:e2e
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { playwright } = require('../hilfe');
const { start: startWp } = require('../mockwp');

const ROOT = path.join(__dirname, '..', '..');
const ARTEFAKTE = path.join(ROOT, 'e2e', 'artefakte');

// Testvideo einmal je Lauf per ffmpeg erzeugen (6 s, Schlüsselbild alle 5 Bilder)
let video = process.env.TEST_VIDEO || null;
function testVideo() {
  if (video && fs.existsSync(video)) return video;
  video = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sp-vid-')), 'testvideo.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=25:duration=6', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-g', '5', '-an', video]);
  return video;
}

// exe: fertig gebaute App (FA-55) statt Quellordner.
// Startet App (eigener Konfig-Ordner, leerer Zwischenspeicher) und optional Mock-WordPress.
async function startApp({ wordpress = false, wpOptionen = {}, args = [], exe = null, env = {} } = {}) {
  const { _electron } = playwright();
  const wp = wordpress ? await startWp(wpOptionen) : null;
  const cfg = fs.mkdtempSync(path.join(os.tmpdir(), 'spcfg-'));
  const app = await _electron.launch({ executablePath: exe || require('electron'), args: [...(exe ? [] : [ROOT]), '--no-sandbox', ...args], env: { ...process.env, XDG_CONFIG_HOME: cfg, PLANER_KEIN_START: '1', PLANER_KEIN_UPDATE: '1', ...env } }); // Tests ohne Netz: Update-Prüfung aus, außer ein Test stellt sie ein
  const fehler = [];
  const w = await app.firstWindow();
  w.on('pageerror', (e) => fehler.push('PAGEERR ' + e.message));
  w.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  await w.waitForSelector('.el');
  await w.waitForFunction(() => window.__sp);
  const menu = (c) => app.evaluate(({ BrowserWindow }, c) => (BrowserWindow.getAllWindows().find((x) => !/bereich=/.test(x.webContents.getURL())) || BrowserWindow.getAllWindows()[0]).webContents.send('menu', c), c); // Seiten-Fenster, nicht „Blöcke“ (ZUS-134)
  const shot = async (name) => { fs.mkdirSync(ARTEFAKTE, { recursive: true }); await w.screenshot({ path: path.join(ARTEFAKTE, name + '.png') }); };
  const close = async () => { try { await app.evaluate(({ app }) => app.exit(0)); } catch (_) {} try { await app.close(); } catch (_) {} if (wp) wp.srv.close(); };
  return { app, w, wp, cfg, fehler, menu, shot, close };
}

module.exports = { startApp, testVideo, ROOT, ARTEFAKTE };
