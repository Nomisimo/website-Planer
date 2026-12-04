// Ende-zu-Ende-Test der Electron-App gegen einen nachgebauten WordPress-Server.
// Start: xvfb-run -a npm run test:e2e   (braucht: playwright, ffmpeg; Screenshots landen im ausgegebenen Temp-Ordner)
const { _electron } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { start } = require('./mockwp.js');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const SP = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-e2e-'));
const VIDEO = process.env.TEST_VIDEO || path.join(SP, 'testvideo.mp4');
if (!fs.existsSync(VIDEO)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=25:duration=6', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-g', '5', '-an', VIDEO]);
const log = (...a) => console.log('•', ...a);
(async () => {
  const wp = await start(); log('Screenshots:', SP);
  const cfg = fs.mkdtempSync(path.join(os.tmpdir(), 'spcfg-'));
  const app = await _electron.launch({ executablePath: require('electron'), args: [ROOT, '--no-sandbox'], env: { ...process.env, XDG_CONFIG_HOME: cfg } });
  const errs = [];
  const w = await app.firstWindow();
  w.on('pageerror', (e) => errs.push('PAGEERR ' + e.message)); w.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await w.waitForSelector('.el'); await w.setViewportSize?.({ width: 1440, height: 900 });
  await w.waitForTimeout(500);
  log('Titel:', await w.title(), '| App-Modus:', await w.evaluate(() => document.documentElement.classList.contains('is-app')));
  await w.screenshot({ path: SP + '/app1.png' });

  // Drehen per Maus
  const img = w.locator('.el.t-img').first(); await img.click(); await w.waitForTimeout(100);
  const rh = await w.locator('.selbox i.rot').boundingBox(); const ib = await img.boundingBox();
  await w.mouse.move(rh.x + rh.width / 2, rh.y + rh.height / 2); await w.mouse.down();
  await w.mouse.move(ib.x + ib.width + 200, ib.y + ib.height / 2 - 60, { steps: 8 }); await w.mouse.up();
  log('Drehung nach Maus-Drag:', await w.inputValue('[data-k="st.rot"]'));

  // Video hinzufügen
  w.on('filechooser', (fc) => fc.setFiles(VIDEO));
  await w.click('[data-add="vid"]'); await w.waitForTimeout(2000);
  const vid = await w.evaluate(() => { const v = document.querySelector('.el.t-vid video'); return v && { src: v.src.slice(0, 40), dur: v.duration, ready: v.readyState }; });
  log('Video auf der Fläche:', JSON.stringify(vid));
  log('Keyframes Video:', await w.locator('#kfSec .chips button').allTextContents());
  await w.screenshot({ path: SP + '/app2.png' });
  await w.click('#openPv'); await w.waitForTimeout(800);
  const times = [];
  for (const f of [0, .3, .5, .7, 1]) { await w.evaluate((f) => { const s = document.querySelector('#pvs'); s.scrollTop = f * (s.scrollHeight - s.clientHeight); }, f); await w.waitForTimeout(400); times.push(await w.evaluate(() => { const v = document.querySelector('#pvs video'); return v ? +v.currentTime.toFixed(2) : null; })); }
  log('Videozeit beim Scrollen 0/30/50/70/100 %:', times.join(' / '));
  await w.screenshot({ path: SP + '/app4.png' });
  await w.click('#mClose');

  // WordPress verbinden
  await w.click('#openWp'); await w.fill('#wpUrl', wp.url); await w.fill('#wpUser', 'anna'); await w.fill('#wpPass', 'abcd abcd abcd abcd');
  await w.click('#wpGo'); await w.waitForSelector('#wpList [data-pull]');
  log('Verbunden, Seitenliste:', (await w.locator('#wpList b').allTextContents()).join(', '));
  await w.click('#wpList [data-pull="7"]'); await w.waitForSelector('#wpPush'); await w.waitForTimeout(200);
  log('Nach Verknüpfen:', await w.textContent('#wpMsg'));
  await w.click('#wpPush'); await w.waitForFunction(() => /Gesendet|Fehler|nicht/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 20000 });
  log('Senden:', await w.textContent('#wpMsg'));
  log('Hochgeladen:', wp.media.map((m) => `${m.name} (${m.type}, ${Math.round(m.size / 1024)} KB)`).join(', '));
  const raw = wp.pages[7].content.raw;
  log('Seite: Intro erhalten', raw.includes('Intro bleibt'), '| Szene', raw.includes('pl-data'), '| Video-Block', raw.includes('wp:video'), '| keine data:-URIs', !/src="data:/.test(raw), '| keine file:-URIs', !raw.includes('file://'));
  await w.screenshot({ path: SP + '/app3.png' });

  // In WordPress Text ändern und zurückholen
  wp.pages[7].content.raw = raw.replace('Keramik, die man in der Hand spürt.', 'In WordPress geändert');
  await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); }); await w.click('#wpList [data-pull="7"]'); await w.waitForTimeout(1000);
  log('Nach Laden aus WP, Überschrift:', await w.locator('.el.t-h').first().textContent());

  // Speichern (Dialog ersetzt)
  const save = path.join(cfg, 'test.scrollplaner');
  await app.evaluate(({ dialog }, p) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: p }); }, save);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send('menu', 'save')); await w.waitForTimeout(500);
  const saved = JSON.parse(fs.readFileSync(save, 'utf8'));
  log('Gespeichert:', saved.app, saved.doc.els.length, 'Elemente, Titel:', await w.title());

  // Vorschau: Video wird per Scroll gespult
  log(errs.length ? errs.join('\n') : 'Keine Fehler in der Konsole');
  await app.close(); wp.srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
