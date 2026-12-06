// Slider-Block im echten WordPress (FA-70, FA-77, FA-79): Block-Editor einfügen, einstellen, speichern, gültig, auf der Seite bedienbar.
// Braucht WP_URL, WP_USER, WP_APP_PASSWORD und WP_PASSWORD (Anmeldung im Browser), z. B. aus scripts/wp-lokal.sh.
// Am Testserver mit Proxy-Anmeldung: NODE_USE_ENV_PROXY=1 WP_APP_PASSWORD=dummy, ohne WP_PASSWORD.
// Mit WP_PLUGIN_DIR (lokales WordPress) kopiert der Test das Plugin hinein. Ohne (fremder Server) läuft er nur, wenn der Slider dort schon installiert ist,
// und ändert keine Plugins. Angelegte Seiten tragen das Präfix „Website-Planer-Test Slider“ und werden danach gelöscht.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { playwright } = require('../hilfe');

const { WP_URL, WP_USER, WP_APP_PASSWORD, WP_PASSWORD, WP_PLUGIN_DIR } = process.env;
const skip = WP_URL && WP_USER && WP_APP_PASSWORD ? false : 'kein echtes WordPress (WP_URL, WP_USER, WP_APP_PASSWORD)';
const site = (WP_URL || '').replace(/\/+$/, '');
const auth = 'Basic ' + Buffer.from(`${WP_USER}:${String(WP_APP_PASSWORD || '').replace(/\s+/g, '')}`).toString('base64');
const rest = async (p, opt = {}) => {
  const [route, q] = p.split('?');
  const r = await fetch(`${site}/?rest_route=/wp/v2${route}${q ? '&' + q : ''}`, { ...opt, headers: { Authorization: auth, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  const j = await r.json(); if (!r.ok) throw new Error(`${p}: ${r.status} ${j.message}`); return j;
};
const PLUGIN = path.join(__dirname, '..', '..', 'wordpress-plugin', 'scrollplaner');

let B, ctx, sliderDa = false, kopiert = false, angemeldet = false;
const seiten = [];
before(async () => {
  if (skip) return;
  // Nur kopieren, wenn das Plugin dort noch nicht liegt; danach wieder entfernen (andere Tests installieren es per ZIP-Upload)
  if (WP_PLUGIN_DIR && !fs.existsSync(path.join(WP_PLUGIN_DIR, 'scrollplaner'))) {
    kopiert = true;
    fs.cpSync(PLUGIN, path.join(WP_PLUGIN_DIR, 'scrollplaner'), { recursive: true });
    await rest('/plugins/scrollplaner/scrollplaner', { method: 'POST', body: JSON.stringify({ status: 'active' }) });
  }
  sliderDa = !!(await rest('/block-types/scrollplaner/slider').catch(() => null));
  const { chromium } = playwright();
  const opt = process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {};
  if (process.env.HTTPS_PROXY) opt.proxy = { server: process.env.HTTPS_PROXY }; // Testserver: Proxy meldet den Browser an
  B = await chromium.launch(opt);
  ctx = await B.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route(/gravatar\.com/, (r) => r.abort());
  const p = await ctx.newPage();
  if (WP_PASSWORD) {
    await p.goto(`${site}/wp-login.php`);
    await p.fill('#user_login', WP_USER); await p.fill('#user_pass', WP_PASSWORD);
    await Promise.all([p.waitForURL(/wp-admin/), p.click('#wp-submit')]);
  } else await p.goto(`${site}/wp-admin/`, { waitUntil: 'domcontentloaded' });
  angemeldet = /\/wp-admin\//.test(p.url()) && !/wp-login\.php/.test(p.url());
  await p.close();
});
after(async () => {
  if (B) await B.close();
  for (const id of seiten) await rest(`/pages/${id}?force=true`, { method: 'DELETE' }).catch(() => {});
  if (kopiert) {
    await rest('/plugins/scrollplaner/scrollplaner', { method: 'POST', body: JSON.stringify({ status: 'inactive' }) }).catch(() => {});
    fs.rmSync(path.join(WP_PLUGIN_DIR, 'scrollplaner'), { recursive: true, force: true });
  }
});

async function editor(id) {
  const p = await ctx.newPage(), fehler = [];
  p.on('pageerror', (e) => fehler.push(e.message));
  await p.goto(`${site}/wp-admin/post.php?post=${id}&action=edit`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.wp && wp.data && wp.data.select('core/block-editor') && wp.data.select('core/editor').getCurrentPostId(), null, { timeout: 60000 });
  await p.evaluate(() => { try { const pr = wp.data.dispatch('core/preferences'); pr.set('core/edit-post', 'welcomeGuide', false); pr.set('core', 'enableChoosePatternModal', false); } catch (_) {} });
  // Ab WordPress 7 öffnet eine neue Seite das Fenster „Muster wählen“ und verdeckt die Seitenleiste
  await p.locator('.components-modal__screen-overlay').waitFor({ timeout: 3000 }).then(() => p.keyboard.press('Escape')).catch(() => {});
  await p.keyboard.press('Escape').catch(() => {});
  await p.locator('.components-modal__screen-overlay').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
  return { p, fehler };
}
const ungueltig = (p) => p.evaluate(() => {
  const alle = (bs) => bs.flatMap((b) => [b, ...alle(b.innerBlocks)]);
  return alle(wp.data.select('core/block-editor').getBlocks()).filter((b) => b.isValid === false).map((b) => b.name);
});

test('FA-79 Slider im echten Block-Editor einfügen, einstellen, speichern: gültig, normale Block-Einstellungen, Ausgabe auf der Seite', { skip }, async (t) => {
  if (!sliderDa) return t.skip('Slider-Block auf diesem WordPress nicht installiert (Plugin 1.1)');
  if (!angemeldet) return t.skip('keine Anmeldung im Browser (WP_PASSWORD oder Proxy)');
  const seite = await rest('/pages', { method: 'POST', body: JSON.stringify({ title: 'Website-Planer-Test Slider ' + new Date().toISOString().slice(0, 16), status: 'publish', content: '' }) });
  seiten.push(seite.id);
  let { p, fehler } = await editor(seite.id);
  // Neuer Slider wie über den Einfügen-Dialog: startet mit 3 Folien (Vorlage aus editor.js)
  await p.evaluate(() => wp.data.dispatch('core/block-editor').insertBlocks(wp.blocks.createBlock('scrollplaner/slider', {})));
  const fr = p.frameLocator('iframe[name="editor-canvas"]');
  const canvas = (await p.locator('iframe[name="editor-canvas"]').count()) ? fr : p;
  await canvas.locator('.spl-editor .spl-folie').first().waitFor({ timeout: 20000 });
  assert.strictEqual(await canvas.locator('.spl-editor .spl-folie').count(), 3);
  // Texte in die Folien, wie ein Redakteur
  const nr = await p.evaluate(() => {
    const be = wp.data.select('core/block-editor'), s = be.getBlocks().find((b) => b.name === 'scrollplaner/slider');
    s.innerBlocks.forEach((f, i) => { const h = f.innerBlocks[0]; wp.data.dispatch('core/block-editor').updateBlockAttributes(h.clientId, { content: 'Folie ' + (i + 1) }); });
    wp.data.dispatch('core/block-editor').selectBlock(s.clientId);
    return s.innerBlocks.length;
  });
  assert.strictEqual(nr, 3);
  // Seitenleiste: eigene Bereiche und die normalen WordPress-Einstellungen (Farbe, Abstände)
  await p.evaluate(() => { const d = wp.data.dispatch('core/edit-post'); if (d && d.openGeneralSidebar) d.openGeneralSidebar('edit-post/block'); });
  const leiste = p.locator('.block-editor-block-inspector');
  await leiste.waitFor();
  const text = await leiste.innerText();
  for (const w of ['Verhalten', 'Übergang', 'Ansicht', 'Pfeile', 'Navigation', 'Alle Folien', 'Barrierefreiheit']) assert.ok(text.includes(w), `Bereich ${w}`);
  // Übergang über die Oberfläche auf Blenden stellen
  try { await leiste.getByRole('button', { name: 'Übergang' }).click({ timeout: 15000 }); } catch (e) {
    // Hilfe bei der Fehlersuche (CI): welche Knöpfe hat die Seitenleiste, Bild nach e2e/artefakte
    console.log('# Knöpfe der Seitenleiste:', JSON.stringify(await leiste.locator('button').evaluateAll((l) => l.map((x) => (x.getAttribute('aria-label') || x.textContent || '').trim().slice(0, 40) + (x.offsetParent ? '' : ' (versteckt)')))));
    fs.mkdirSync(path.join(__dirname, '..', '..', 'e2e', 'artefakte'), { recursive: true });
    await p.screenshot({ path: path.join(__dirname, '..', '..', 'e2e', 'artefakte', 'fehler-fa79.png') });
    throw e;
  }
  await leiste.getByLabel('Art').first().selectOption('blenden');
  // Standard-Einstellungen: Hintergrundfarbe aus der Theme-Palette, Innenabstand (über die Block-Attribute, wie die Steuerelemente sie setzen)
  const stilTabs = await p.locator('.block-editor-block-inspector [role="tab"]').evaluateAll((l) => l.map((x) => (x.getAttribute('aria-label') || '') + ' ' + x.textContent));
  const hatFarbe = /Farbe|Color/i.test(text) || stilTabs.some((x) => /Stile|Styles/i.test(x));
  assert.ok(hatFarbe, 'Farb-Einstellungen von WordPress vorhanden');
  await p.evaluate(() => {
    const s = wp.data.select('core/block-editor').getBlocks().find((b) => b.name === 'scrollplaner/slider');
    wp.data.dispatch('core/block-editor').updateBlockAttributes(s.clientId, { backgroundColor: 'base', style: { spacing: { padding: { top: '24px', bottom: '24px' } } } });
    wp.data.dispatch('core/block-editor').updateBlockAttributes(s.innerBlocks[1].clientId, { textColor: 'contrast', style: { border: { radius: '10px' } } });
  });
  assert.strictEqual(await p.evaluate(() => wp.data.select('core/block-editor').getBlocks()[0].attributes.uebergang), 'blenden');
  await p.evaluate(() => wp.data.dispatch('core/editor').savePost());
  await p.waitForFunction(() => !wp.data.select('core/editor').isSavingPost() && !wp.data.select('core/editor').isEditedPostDirty(), null, { timeout: 30000 });
  assert.deepStrictEqual(fehler, []);
  await p.close();

  // Gespeichert: normale Block-Kommentare, Inhalte als Core-Blöcke, keine Scripte
  const raw = (await rest(`/pages/${seite.id}?context=edit`)).content.raw;
  assert.match(raw, /<!-- wp:scrollplaner\/slider \{"uebergang":"blenden",.*"backgroundColor":"base"\} -->/);
  assert.match(raw, /<div class="wp-block-scrollplaner-slider has-base-background-color has-background" style="padding-top:24px;padding-bottom:24px">/);
  assert.strictEqual((raw.match(/<!-- wp:scrollplaner\/folie/g) || []).length, 3);
  assert.match(raw, /<h3 class="wp-block-heading">Folie 2<\/h3>/);
  assert.ok(!/<script|<style/.test(raw));

  // Neu öffnen: alles gültig
  ({ p, fehler } = await editor(seite.id));
  await p.waitForFunction(() => wp.data.select('core/block-editor').getBlocks().length > 0);
  assert.deepStrictEqual(await ungueltig(p), []);
  await p.close();

  // Website: Slider läuft, Standard-Einstellungen und eigene greifen zusammen
  const w = await ctx.newPage(), wf = [];
  w.on('pageerror', (e) => wf.push(e.message));
  await w.goto(seite.link);
  await w.waitForSelector('.spl.spl-an');
  const st = await w.evaluate(() => {
    const r = document.querySelector('.spl'), f = r.querySelectorAll('.spl-folie');
    return { k: r.className, pad: getComputedStyle(r).paddingTop, n: f.length, rad: getComputedStyle(f[1]).borderTopLeftRadius, rolle: r.getAttribute('aria-roledescription'), skripte: [...document.scripts].some((s) => /slider\/laufzeit\.js/.test(s.src)) };
  });
  assert.match(st.k, /wp-block-scrollplaner-slider/); assert.match(st.k, /has-base-background-color/); assert.match(st.k, /spl-u-blenden/);
  assert.deepStrictEqual([st.pad, st.n, st.rad, st.rolle, st.skripte], ['24px', 3, '10px', 'Karussell', true]);
  await w.click('.spl-weiter');
  await w.waitForFunction(() => document.querySelectorAll('.spl-folie')[1].classList.contains('spl-aktiv'));
  assert.deepStrictEqual(wf, []);
  await w.close();
});
