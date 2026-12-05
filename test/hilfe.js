// Gemeinsame Test-Hilfen: Playwright finden (lokal oder global vorinstalliert) und den Editor im Browser laden.
'use strict';
const path = require('path');
const { execSync } = require('child_process');

function playwright() {
  try { return require('playwright'); } catch (_) {}
  const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
  return require(path.join(root, 'playwright'));
}

const EDITOR = 'file://' + path.join(__dirname, '..', 'renderer', 'index.html');

// Startet Chromium, lädt den Editor (ohne window.planer = Browser-Version) und sammelt Konsolenfehler.
async function editor({ width = 1440, height = 900, colorScheme = 'light', reducedMotion = 'no-preference' } = {}) {
  const { chromium } = playwright();
  const opts = {};
  if (process.env.PW_CHROMIUM) opts.executablePath = process.env.PW_CHROMIUM;
  const browser = await chromium.launch(opts);
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, reducedMotion });
  const page = await ctx.newPage();
  const fehler = [];
  page.on('pageerror', (e) => fehler.push('PAGEERR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  page.on('dialog', (d) => { fehler.push('DIALOG ' + d.type() + ': ' + d.message()); d.dismiss(); });
  await page.goto(EDITOR);
  await page.waitForFunction(() => window.__sp && document.querySelector('.el'));
  return { browser, ctx, page, fehler, close: () => browser.close() };
}

// Leere Szene, nichts ausgewählt, Verlauf leer
async function leer(page) {
  await page.evaluate(() => { const S = window.__sp; S.sel = null; S.blank(); S.setP(0); S.commit(); S.renderAll(); });
}
// Element über die Werkzeugleiste anlegen, liefert das Modell-Element
async function neu(page, type) {
  await page.click(`[data-add="${type}"]`);
  return page.evaluate(() => JSON.parse(JSON.stringify(window.__sp.doc.els.at(-1))));
}
const el = (page, id) => page.evaluate((id) => JSON.parse(JSON.stringify(window.__sp.doc.els.find((e) => e.id === id) || null)), id);
// Zoom der Arbeitsfläche (Bildschirm-px je Design-px)
const zoom = (page) => page.evaluate(() => document.querySelector('#canvas').getBoundingClientRect().width / window.__sp.W[window.__sp.bp]);
// Maus von Punkt (x,y) um (dx,dy) Design-px ziehen; mods z. B. ['Shift'] oder ['Alt']
async function ziehe(page, x, y, dx, dy, mods = []) {
  const z = await zoom(page);
  await page.mouse.move(x, y);
  for (const m of mods) await page.keyboard.down(m);
  await page.mouse.down();
  await page.mouse.move(x + dx * z / 2, y + dy * z / 2, { steps: 4 });
  await page.mouse.move(x + dx * z, y + dy * z, { steps: 4 });
  await page.mouse.up();
  for (const m of mods) await page.keyboard.up(m);
}
const mitte = (b) => [b.x + b.width / 2, b.y + b.height / 2];
// PNG-Datei der Größe w×h im Browser erzeugen und auf die Platte schreiben
async function png(page, datei, w, h) {
  const b64 = await page.evaluate(([w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#c96'; x.fillRect(0, 0, w, h); x.fillStyle = '#246'; x.fillRect(0, 0, w / 2, h / 2); return c.toDataURL('image/png').split(',')[1]; }, [w, h]);
  require('fs').writeFileSync(datei, Buffer.from(b64, 'base64'));
  return datei;
}

module.exports = { playwright, editor, EDITOR, leer, neu, el, zoom, ziehe, mitte, png };
