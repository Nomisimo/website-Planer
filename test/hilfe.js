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

module.exports = { playwright, editor, EDITOR };
