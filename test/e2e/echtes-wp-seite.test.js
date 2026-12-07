// Seite aus einem echten WordPress originalgetreu im Block-Editor der App (ZUS-86, ZUS-87).
// Läuft nur mit Zugangsdaten wie test/e2e/echtes-wp.test.js: WP_URL, WP_USER, WP_APP_PASSWORD
// (am Testserver mit Proxy-Anmeldung: NODE_USE_ENV_PROXY=1 WP_APP_PASSWORD=dummy …). WP_BEHALTEN=1 lässt die Testseite stehen.
// Legt nur einen Entwurf „Website-Planer-Test Seite wie auf der Website“ an (Inhalt: test/daten/gutenberg-test-seite.html,
// Vorlagen von Twenty Twenty-Five) und löscht ihn danach.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { startApp } = require('./app');

const { WP_URL, WP_USER, WP_APP_PASSWORD } = process.env;
const skip = WP_URL && WP_USER && WP_APP_PASSWORD ? false : 'kein echtes WordPress (WP_URL, WP_USER, WP_APP_PASSWORD)';
const site = (WP_URL || '').replace(/\/+$/, '');
const auth = 'Basic ' + Buffer.from(`${WP_USER}:${String(WP_APP_PASSWORD || '').replace(/\s+/g, '')}`).toString('base64');
const rest = async (p, opt = {}) => {
  const [route, q] = p.split('?');
  const r = await fetch(`${site}/?rest_route=/wp/v2${route}${q ? '&' + q : ''}`, { ...opt, headers: { Authorization: auth, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  const j = await r.json(); if (!r.ok) throw new Error(`${p}: ${r.status} ${j.message}`); return j;
};
const INHALT = fs.readFileSync(path.join(__dirname, '..', 'daten', 'gutenberg-test-seite.html'), 'utf8');

let A, id;
before(async () => {
  if (skip) return;
  const p = await rest('/pages', { method: 'POST', body: JSON.stringify({ title: 'Website-Planer-Test Seite wie auf der Website', content: INHALT, status: 'draft' }) });
  id = p.id;
  A = await startApp();
});
after(async () => {
  if (A) await A.close();
  if (id && process.env.WP_BEHALTEN !== '1') await rest(`/pages/${id}?force=true`, { method: 'DELETE' }).catch(() => {});
});

const serverInhalt = async () => (await rest(`/pages/${id}?context=edit`)).content.raw;
async function senden(w) {
  // Knopf WordPress gibt es nicht mehr (D-105), Dialog über das Menü
  await A.menu('wp'); await w.waitForSelector('#wpPush', { timeout: 30000 }); await w.click('#wpPush');
  await w.waitForFunction(() => /^Gesendet|geändert|Fehler|nicht/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 60000 });
  assert.match(await w.textContent('#wpMsg'), /^Gesendet/);
  await w.click('#mClose');
}

test('ZUS-86 Seite aus WordPress sieht im Block-Editor aus wie auf der Website (Stile, Schriften, Abschnitts-Stile, keine ungültigen Blöcke)', { skip, timeout: 240000 }, async () => {
  const { w } = A;
  await A.menu('wp'); await w.waitForSelector('#wpUrl, #wpList', { timeout: 30000 });
  if (await w.locator('#wpUrl').count()) {
    await w.fill('#wpUrl', site); await w.fill('#wpUser', WP_USER); await w.fill('#wpPass', WP_APP_PASSWORD);
    await w.click('#wpGo');
  }
  await w.waitForSelector(`#wpList [data-pull="${id}"]`, { timeout: 60000 });
  await w.click(`#wpList [data-pull="${id}"]`);
  await w.waitForFunction(() => /Seite verknüpft/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 30000 });
  await w.click('#mClose');
  // nur die Seite bearbeiten (wie „Seite öffnen“ auf dem Startbildschirm): Beispiel-Szene des leeren Projekts weg
  await w.evaluate(() => { const S = window.__sp; S.scenes = S.scenes.filter((d) => d.kind === 'bloecke'); S.doc = S.scenes[0]; S.renderAll(); });
  await w.waitForSelector('#canvas .plg-mit-rahmen iframe', { timeout: 60000 });
  const fr = w.frameLocator('#canvas .plg-mit-rahmen iframe');
  await fr.locator('.is-root-container [data-type="core/columns"]').first().waitFor({ timeout: 30000 });
  await w.waitForFunction(() => { const d = document.querySelector('#canvas .plg-mit-rahmen iframe').contentDocument; return d.fonts.status === 'loaded' && d.querySelector('.is-style-section-2'); }, null, { timeout: 30000 });
  const r = await w.evaluate(() => {
    const f = document.querySelector('#canvas .plg-mit-rahmen iframe'), d = f.contentDocument, g = d.querySelector('[data-type="core/group"].alignfull');
    return { css: [...d.querySelectorAll('style')].some((s) => s.textContent.includes('--wp--preset--')), warn: d.querySelectorAll('.has-warning').length,
      breit: g ? Math.round(g.getBoundingClientRect().width) : 0, rahmen: Math.round(f.getBoundingClientRect().width), hoehe: f.offsetHeight,
      schrift: getComputedStyle(d.body).fontFamily, geladen: [...d.fonts].filter((x) => x.status === 'loaded').length };
  });
  assert.ok(r.css, 'globale Stile der Website im Editor');
  assert.strictEqual(r.warn, 0, 'kein Block als ungültig markiert');
  assert.ok(r.breit >= r.rahmen - 2, `volle Breite (${r.breit} von ${r.rahmen} px)`);
  assert.ok(r.hoehe > 1500, 'Rahmen so hoch wie die Seite: ' + r.hoehe);
  assert.ok(r.geladen > 0, 'Schriften der Website geladen: ' + r.schrift);
  await A.shot('seite-wie-website');
  await w.evaluate(() => window.__sp.setBp('m'));
  await w.waitForFunction(() => { const c = document.querySelector('#canvas .plg-mit-rahmen iframe')?.contentDocument?.querySelector('.wp-block-columns'); return c && getComputedStyle(c).flexWrap === 'wrap'; }, null, { timeout: 20000 });
  await A.shot('seite-wie-website-mobil');
  await w.evaluate(() => window.__sp.setBp('d'));
  assert.deepStrictEqual(A.fehler, []);
});

test('ZUS-87 Senden ohne Änderung lässt die Seite Zeichen für Zeichen gleich, eine Änderung ändert nur diese Stelle', { skip, timeout: 240000 }, async () => {
  const { w } = A;
  await senden(w);
  assert.strictEqual(await serverInhalt(), INHALT, 'unverändert gesendet = unverändert in WordPress');
  const fr = w.frameLocator('#canvas .plg-mit-rahmen iframe');
  await fr.locator('[data-type="core/paragraph"]').first().click();
  await w.keyboard.press('End'); await w.keyboard.type(' Aus der App.');
  await w.waitForFunction(() => window.__sp.doc.bl.some((b) => /Aus der App\./.test(b.raw || b.text || '')), null, { timeout: 10000 });
  await senden(w);
  const neu = (await serverInhalt()).split('\n'), alt = INHALT.split('\n');
  assert.strictEqual(neu.length, alt.length, 'gleich viele Zeilen');
  const anders = alt.map((z, i) => (z === neu[i] ? null : i)).filter((i) => i !== null);
  assert.strictEqual(anders.length, 1, 'genau eine Zeile anders: ' + anders.map((i) => neu[i]).join(' | '));
  assert.match(neu[anders[0]], /^<p>.*Aus der App\..*<\/p>$/);
  assert.deepStrictEqual(A.fehler, []);
});
