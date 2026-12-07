// Gegen ein echtes WordPress (FA-41, FA-64, WP-04). Läuft nur mit Zugangsdaten in der Umgebung:
//   WP_URL, WP_USER, WP_APP_PASSWORD   (REST, wie in der App)
//   WP_PASSWORD                        (Anmeldepasswort für den Block-Editor; ohne: nur wenn der Browser schon angemeldet ist, z. B. per Proxy)
// Am Testserver mit Proxy-Anmeldung: NODE_USE_ENV_PROXY=1 WP_APP_PASSWORD=dummy …
// WP_BEHALTEN=1: nichts aufräumen (Seiten, Medien, Plugin bleiben zum Ansehen)
// Legt nur Entwürfe mit dem Titel „Website-Planer-Test …“ an und fasst nichts anderes an.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const { startApp, ROOT } = require('./app');
const { playwright } = require('../hilfe');

const { WP_URL, WP_USER, WP_APP_PASSWORD, WP_PASSWORD } = process.env;
const skip = WP_URL && WP_USER && WP_APP_PASSWORD ? false : 'kein echtes WordPress (WP_URL, WP_USER, WP_APP_PASSWORD)';
const site = (WP_URL || '').replace(/\/+$/, '');
const VERSION = /Version:\s+([\d.]+)/.exec(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'wordpress-plugin', 'scrollplaner', 'scrollplaner.php'), 'utf8'))[1];
const auth = 'Basic ' + Buffer.from(`${WP_USER}:${String(WP_APP_PASSWORD || '').replace(/\s+/g, '')}`).toString('base64');
const rest = async (p, opt = {}) => {
  const [route, q] = p.split('?');
  const r = await fetch(`${site}/?rest_route=/wp/v2${route}${q ? '&' + q : ''}`, { ...opt, headers: { Authorization: auth, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  const j = await r.json(); if (!r.ok) throw new Error(`${p}: ${r.status} ${j.message}`); return j;
};

let A, B, ctx, editorZugang = false;
const START = new Date(Date.now() - 60000).toISOString().slice(0, 19), seiten = [], beitraege = [], nutzer = [];
before(async () => {
  if (skip) return;
  A = await startApp();
  const { chromium } = playwright();
  B = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  ctx = await B.newContext({ viewport: { width: 1440, height: 900 } });
  if (WP_PASSWORD) {
    const p = await ctx.newPage();
    await p.goto(`${site}/wp-login.php`);
    await p.fill('#user_login', WP_USER); await p.fill('#user_pass', WP_PASSWORD);
    await Promise.all([p.waitForURL(/wp-admin/), p.click('#wp-submit')]);
    await p.close();
    editorZugang = true;
  } else {
    // Ohne Passwort: vielleicht meldet ein Proxy/SSO den Browser schon an (Testserver mit Bearer-Token)
    const p = await ctx.newPage();
    await p.goto(`${site}/wp-admin/`);
    editorZugang = /\/wp-admin\//.test(p.url()) && !/wp-login\.php/.test(p.url());
    await p.close();
  }
});
// Aufräumen: angelegte Seiten und in dieser Zeit hochgeladene Medien endgültig löschen
after(async () => {
  if (A) await A.close(); if (B) await B.close();
  if (skip) return;
  const me = await rest('/users/me').catch(() => null);
  // Angriffs-Beiträge und Test-Mitarbeiter (mit Anwendungspasswort) immer löschen, auch mit WP_BEHALTEN
  for (const id of beitraege) await rest(`/posts/${id}?force=true`, { method: 'DELETE' }).catch(() => {});
  if (me) for (const id of nutzer) await rest(`/users/${id}?force=true&reassign=${me.id}`, { method: 'DELETE' }).catch(() => {});
  if (process.env.WP_BEHALTEN === '1' || !me) return; // WP_BEHALTEN=1: Testseiten, Medien und Plugin zum Ansehen stehen lassen
  for (const id of seiten) await rest(`/pages/${id}?force=true`, { method: 'DELETE' }).catch(() => {});
  const medien = await rest(`/media?author=${me.id}&after=${START}&per_page=100&context=edit`).catch(() => []);
  for (const m of medien) await rest(`/media/${m.id}?force=true`, { method: 'DELETE' }).catch(() => {}); // nur eigene, seit Teststart
  await rest('/plugins/scrollplaner/scrollplaner', { method: 'POST', body: JSON.stringify({ status: 'inactive' }) }).catch(() => {});
});

// App: verbinden, neue Szene als Entwurf senden; liefert die Seiten-ID
async function senden(titel, plugin) {
  const { w } = A;
  await w.evaluate((t) => { const S = window.__sp; S.scenes = null; S.sel = null; S.sample(); S.doc.name = t; S.commit(); S.renderAll(); }, titel);
  await A.menu('wp'); await w.waitForSelector('#wpUrl, #wpNew', { timeout: 30000 }); // Menü kommt über den Hauptprozess, Dialog erst danach
  if (await w.locator('#wpUrl').count()) {
    await w.fill('#wpUrl', site); await w.fill('#wpUser', WP_USER); await w.fill('#wpPass', WP_APP_PASSWORD);
    await w.click('#wpGo');
  }
  await w.waitForSelector('#wpNew', { timeout: 30000 });
  await w.click('#wpNew');
  await w.waitForFunction(() => /Gesendet|Angelegt|Fehler|nicht/i.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 60000 });
  const msg = await w.textContent('#wpMsg');
  assert.ok(!/Fehler|nicht/i.test(msg), msg);
  if (plugin) assert.match(msg, /Website-Planer-Block/);
  await w.keyboard.press('Escape');
  const id = await w.evaluate(() => window.__sp.doc.wp.page);
  seiten.push(id);
  return id;
}

// Block-Editor: alle Blöcke gültig, keine Warnung „unerwarteter oder ungültiger Inhalt“
async function editorPruefen(id) {
  const p = await ctx.newPage(), fehler = [];
  p.on('pageerror', (e) => fehler.push(e.message));
  await p.goto(`${site}/wp-admin/post.php?post=${id}&action=edit`);
  await p.waitForFunction(() => window.wp && wp.data && wp.data.select('core/block-editor').getBlocks().length > 0, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const alle = [], lauf = (bs) => bs.forEach((b) => { alle.push({ name: b.name, valid: b.isValid }); lauf(b.innerBlocks); });
    lauf(wp.data.select('core/block-editor').getBlocks());
    const doc = document.querySelector('iframe[name="editor-canvas"]')?.contentDocument || document;
    return { alle, warnungen: doc.querySelectorAll('.block-editor-warning').length, version: window.wp?.editor ? 1 : 0 };
  });
  console.log('# Block-Editor:', r.alle.map((b) => b.name + (b.valid ? '' : ' UNGÜLTIG')).join(', '), '| Warnungen', r.warnungen);
  return { p, r, fehler };
}

// Vorschau: Laufzeit startet, Scrollen bewegt animierte Elemente, keine fremden Hosts
async function vorschauPruefen(id) {
  const p = await ctx.newPage(), fremd = [];
  const host = new URL(site).host;
  // Werkzeugleiste angemeldeter Nutzer lädt Gravatar (WordPress selbst, nicht der Export)
  p.on('request', (q) => { const u = new URL(q.url()); if (/^https?:/.test(u.protocol) && u.host !== host && !/(^|\.)gravatar\.com$/.test(u.host)) fremd.push(u.host); });
  await p.goto(`${site}/?page_id=${id}&preview=true`);
  await p.waitForSelector('.pl-scene[data-pl-on]', { timeout: 30000 });
  const lage = () => p.evaluate(() => [...document.querySelectorAll('.pl-scene [class*="pl-e"]')].map((e) => getComputedStyle(e).transform + getComputedStyle(e).opacity).join('|'));
  const vorher = await lage();
  await p.mouse.wheel(0, 900); await p.waitForTimeout(800);
  const nachher = await lage();
  await p.close();
  return { bewegt: vorher !== nachher, fremd: [...new Set(fremd)] };
}

test('FA-41 WP-04 Echtes WordPress: Szene senden, Block-Editor ohne ungültige Blöcke, Animation in der Vorschau, Rückladen', { skip }, async () => {
  // Plugin aus (falls installiert), damit die App das Format ohne Plugin sendet
  await rest('/plugins/scrollplaner/scrollplaner', { method: 'POST', body: JSON.stringify({ status: 'inactive' }) }).catch(() => {});
  const id = await senden('Website-Planer-Test Gutenberg ' + new Date().toISOString().slice(0, 16), false);
  const raw = (await rest(`/pages/${id}?context=edit`)).content.raw;
  assert.ok(raw.includes('pl-data') && !/src="data:|file:\/\//.test(raw), 'Szene gesendet, Medien hochgeladen');
  if (editorZugang) {
    const { p, r, fehler } = await editorPruefen(id);
    const schlecht = r.alle.filter((b) => !b.valid);
    assert.deepStrictEqual(schlecht, [], JSON.stringify(schlecht));
    assert.strictEqual(r.warnungen, 0);
    for (const n of ['core/group', 'core/heading', 'core/paragraph', 'core/html']) assert.ok(r.alle.some((b) => b.name === n), n);
    // im Block-Editor Text, Farbe und Ausrichtung ändern und speichern (wie im Alltag, ZUS-07: normale Block-Einstellungen)
    const nativ = await p.evaluate(() => {
      const finde = (bs) => { for (const b of bs) { if (b.name === 'core/heading') return b; const f = finde(b.innerBlocks); if (f) return f; } };
      const h = finde(wp.data.select('core/block-editor').getBlocks()), st = h.attributes.style || {};
      const vorher = { farbe: st.color && st.color.text, staerke: st.typography && st.typography.fontWeight, ausrichtung: h.attributes.textAlign || (st.typography && st.typography.textAlign) };
      const neu = { content: 'Im Block-Editor geändert', style: { ...st, color: { ...st.color, text: '#aa0000' } } };
      if ('textAlign' in h.attributes || !(st.typography && st.typography.textAlign)) neu.textAlign = 'center'; else neu.style.typography = { ...st.typography, textAlign: 'center' };
      wp.data.dispatch('core/block-editor').updateBlockAttributes(h.clientId, neu);
      wp.data.dispatch('core/editor').savePost();
      return vorher;
    });
    assert.match(String(nativ.farbe), /^#[0-9a-f]{3,8}$/i, 'Textfarbe ist eine normale Block-Einstellung');
    assert.ok(nativ.staerke && nativ.ausrichtung, `Schriftstärke und Ausrichtung nativ: ${JSON.stringify(nativ)}`);
    await p.waitForFunction(() => !wp.data.select('core/editor').isSavingPost() && !wp.data.select('core/editor').isEditedPostDirty(), null, { timeout: 30000 });
    assert.deepStrictEqual(fehler, []);
    await p.close();
    const v = await vorschauPruefen(id);
    assert.ok(v.bewegt, 'Scrollen bewegt die Elemente');
    assert.deepStrictEqual(v.fremd, [], 'keine externen Dienste');
    // in der App zurückladen
    await A.app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); });
    await A.menu('wp');
    await A.w.waitForSelector(`#wpList [data-pull="${id}"]`, { timeout: 30000 });
    await A.w.click(`#wpList [data-pull="${id}"]`);
    await A.w.waitForFunction(() => window.__sp.doc.els.some((e) => e.text === 'Im Block-Editor geändert'), null, { timeout: 20000 });
    const st = await A.w.evaluate(() => window.__sp.doc.els.find((e) => e.text === 'Im Block-Editor geändert').st);
    assert.deepStrictEqual([st.color, st.al], ['#aa0000', 'center'], 'in WordPress geänderte Einstellungen in der App');
    await A.w.keyboard.press('Escape');
  }
  assert.deepStrictEqual(A.fehler, []);
});

test('ZUS-01 Plugin als ZIP über „Plugin hochladen“ installieren, aktivieren, Einstellungsseite zeigt Status', { skip }, async (t) => {
  if (!editorZugang) return t.skip('keine Anmeldung im Browser (WP_PASSWORD oder Proxy)');
  execFileSync('bash', [path.join(ROOT, 'scripts', 'plugin-zip.sh')], { stdio: 'ignore' });
  // Ältere Version vorher entfernen: WordPress bietet „Ersetzen“ nicht immer an („Der Zielordner existiert bereits“)
  const alt = await rest('/plugins/scrollplaner/scrollplaner').catch(() => null);
  if (alt && alt.version !== VERSION) {
    await rest('/plugins/scrollplaner/scrollplaner', { method: 'POST', body: JSON.stringify({ status: 'inactive' }) });
    await rest('/plugins/scrollplaner/scrollplaner', { method: 'DELETE' });
  }
  const p = await ctx.newPage();
  await p.goto(`${site}/wp-admin/plugin-install.php?tab=upload`);
  await p.setInputFiles('#pluginzip', path.join(ROOT, 'dist', 'scrollplaner-wordpress-plugin.zip'));
  await Promise.all([p.waitForLoadState('load'), p.click('#install-plugin-submit')]);
  const ersetzen = p.locator('a.update-from-upload-overwrite');
  if (await ersetzen.count()) await Promise.all([p.waitForNavigation(), ersetzen.click()]);
  assert.match(await p.textContent('#wpbody-content'), /Plugin (installed|updated) successfully|Plugin (wurde )?erfolgreich (installiert|aktualisiert)/);
  await rest('/plugins/scrollplaner/scrollplaner', { method: 'POST', body: JSON.stringify({ status: 'active' }) });
  const plug = await rest('/plugins/scrollplaner/scrollplaner');
  assert.strictEqual(plug.version, VERSION);
  await p.goto(`${site}/wp-admin/plugins.php`);
  assert.ok(await p.locator('tr[data-plugin="scrollplaner/scrollplaner.php"] a[href*="options-general.php?page=scrollplaner"]').count(), 'Link „Einstellungen“');
  await p.goto(`${site}/wp-admin/options-general.php?page=scrollplaner`);
  const text = await p.textContent('#scrollplaner-seite');
  assert.ok(new RegExp('Plugin-Version\\s*' + VERSION.replace(/\./g, '\\.')).test(text), 'Version auf der Einstellungsseite');
  assert.match(text, /Anwendungspasswörter\s*verfügbar/);
  assert.match(text, /HTTPS\s*(aktiv|lokale Testumgebung)/);
  await p.close();
});

test('FA-64 Echtes WordPress mit Plugin: eigener Block gültig, Vorschau im Editor, Animation auf der Seite', { skip }, async (t) => {
  await rest('/plugins/scrollplaner/scrollplaner', { method: 'POST', body: JSON.stringify({ status: 'active' }) }).catch(() => {});
  const aktiv = await rest('/block-types/scrollplaner/szene').then(() => true, () => false);
  if (!aktiv) return t.skip('Plugin nicht installiert');
  const id = await senden('Website-Planer-Test Plugin ' + new Date().toISOString().slice(0, 16), true);
  const raw = (await rest(`/pages/${id}?context=edit`)).content.raw;
  assert.ok(raw.includes('<!-- wp:scrollplaner/szene {') && !raw.includes('<script'));
  if (editorZugang) {
    const { p, r, fehler } = await editorPruefen(id);
    assert.deepStrictEqual(r.alle.filter((b) => !b.valid), []);
    assert.ok(r.alle.some((b) => b.name === 'scrollplaner/szene'));
    const vorschau = await p.evaluate(() => {
      const doc = document.querySelector('iframe[name="editor-canvas"]')?.contentDocument || document;
      const s = doc.querySelector('.wp-block-scrollplaner-szene'); return s ? s.getBoundingClientRect().height : 0;
    });
    assert.ok(vorschau > 200, 'Szene im Editor mit Layout sichtbar, Höhe ' + vorschau);
    assert.deepStrictEqual(fehler, []);
    await p.close();
    const v = await vorschauPruefen(id);
    assert.ok(v.bewegt); assert.deepStrictEqual(v.fremd, []);
  }
  assert.deepStrictEqual(A.fehler, []);
});

test('ZUS-08 ZUS-10 Echtes WordPress: Status planen/veröffentlichen/Entwurf, Änderung seit dem Laden erkannt, Sperre über das Plugin', { skip }, async () => {
  const c = require('../../wp').client({ url: site, user: WP_USER, pass: WP_APP_PASSWORD });
  const neu = await c.push({ pageId: null, title: 'Website-Planer-Test Status ' + new Date().toISOString().slice(0, 16), block: '<!-- wp:paragraph -->\n<p>Status</p>\n<!-- /wp:paragraph -->', sceneId: 'stx' });
  seiten.push(neu.id);
  assert.strictEqual(neu.status, 'draft');
  const morgen = new Date(Date.now() + 2 * 864e5).toISOString();
  let r = await c.setStatus({ pageId: neu.id, status: 'future', gmt: morgen });
  assert.strictEqual(r.status, 'future');
  assert.strictEqual((await rest(`/pages/${neu.id}?context=edit`)).date_gmt, morgen.slice(0, 19));
  r = await c.setStatus({ pageId: neu.id, status: 'publish' });
  assert.strictEqual(r.status, 'publish', 'geplante Seite sofort veröffentlicht');
  r = await c.setStatus({ pageId: neu.id, status: 'draft' });
  assert.strictEqual(r.status, 'draft');
  // jemand ändert die Seite nach dem Laden
  const geladen = await c.pull(neu.id);
  await new Promise((ok) => setTimeout(ok, 1100)); // modified_gmt hat Sekunden-Auflösung
  await rest(`/pages/${neu.id}`, { method: 'POST', body: JSON.stringify({ content: geladen.raw + '\n\n<!-- wp:paragraph -->\n<p>In WordPress ergänzt</p>\n<!-- /wp:paragraph -->' }) });
  r = await c.push({ pageId: neu.id, title: 'x', block: '<!-- wp:paragraph -->\n<p>App</p>\n<!-- /wp:paragraph -->', sceneId: 'stx', seit: geladen.mod });
  assert.ok(r.konflikt && r.konflikt.am, 'Konflikt erkannt');
  assert.ok((await c.pull(neu.id)).raw.includes('In WordPress ergänzt'), 'nichts überschrieben');
  // Plugin aktiv: Sperre lesen und setzen (eigene Sperre sperrt einen selbst nicht)
  await rest('/plugins/scrollplaner/scrollplaner', { method: 'POST', body: JSON.stringify({ status: 'active' }) });
  const s = await c.sperre(neu.id);
  assert.strictEqual(s.gesperrt, false); assert.ok(s.zuletzt && s.zuletzt.am, JSON.stringify(s));
  assert.deepStrictEqual(await c.sperreSetzen(neu.id), { gesetzt: true });
  assert.strictEqual((await c.sperre(neu.id)).gesperrt, false);
  assert.deepStrictEqual(await c.sperreFrei(neu.id), { frei: true });
});

test('ZUS-12 Echtes WordPress: angeheftete Szene steht beim Scrollen im Theme, Blöcke gültig, danach normaler Scroll', { skip }, async () => {
  const c = require('../../wp').client({ url: site, user: WP_USER, pass: WP_APP_PASSWORD });
  const block = await A.w.evaluate(() => {
    const S = window.__sp; S.scenes = null; S.sel = null; S.blank(); S.doc.pin = true; S.doc.h = 2400; S.doc.bg = '#203040';
    const h = S.mk('h', 100, 300); h.text = 'Angeheftet'; h.kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0 }, { o: 1, x: 400, y: 0, s: 1, r: 0, e: 0, t: 1 }];
    S.doc.els.push(h); S.guess(); S.commit(); return S.buildBlocks();
  });
  const davor = '<!-- wp:paragraph -->\n<p>Davor</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:spacer {"height":"900px"} -->\n<div style="height:900px" aria-hidden="true" class="wp-block-spacer"></div>\n<!-- /wp:spacer -->';
  const danach = '<!-- wp:spacer {"height":"1500px"} -->\n<div style="height:1500px" aria-hidden="true" class="wp-block-spacer"></div>\n<!-- /wp:spacer -->';
  const neu = await c.push({ pageId: null, title: 'Website-Planer-Test Angeheftet ' + new Date().toISOString().slice(0, 16), block: davor + '\n\n' + block + '\n\n' + danach, sceneId: 'x' });
  seiten.push(neu.id);
  await c.setStatus({ pageId: neu.id, status: 'publish' });
  if (editorZugang) {
    const { p, r } = await editorPruefen(neu.id);
    assert.deepStrictEqual(r.alle.filter((b) => !b.valid), []);
    await p.close();
  }
  const p = await ctx.newPage();
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.goto(`${site}/?page_id=${neu.id}`);
  await p.waitForSelector('.pl-scene[data-pl-on]', { timeout: 30000 });
  const oben = await p.evaluate(() => document.querySelector('.pl-scene').getBoundingClientRect().top + scrollY);
  const lage = async (y) => { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(200);
    return p.evaluate(() => ({ b: Math.round(document.querySelector('.pl-buehne').getBoundingClientRect().top), x: new DOMMatrix(getComputedStyle(document.querySelector('.pl-buehne .pl-el')).transform).m41 })); };
  const mitte = await lage(oben + 800), ende = await lage(oben + 1500), nach = await lage(oben + 2000);
  await p.close();
  assert.ok(Math.abs(mitte.b) <= 32 && Math.abs(ende.b) <= 32, `Bühne steht (Theme, Admin-Leiste): ${mitte.b}, ${ende.b}`);
  assert.ok(ende.x > mitte.x && mitte.x > 0, `Animation läuft mit: ${mitte.x}, ${ende.x}`);
  assert.ok(nach.b < -300, `danach normaler Scroll: ${nach.b}`);
});

test('ZUS-13 Echtes WordPress: ganze Seite mit normalen Blöcken und Szene laden, Absatz in der App ändern, ganze Seite senden, alles gültig', { skip }, async () => {
  const c = require('../../wp').client({ url: site, user: WP_USER, pass: WP_APP_PASSWORD });
  const szene = await A.w.evaluate(() => { const S = window.__sp; S.scenes = null; S.sel = null; S.sample(); S.guess(); return S.buildBlocks(); });
  const spalten = '<!-- wp:columns -->\n<div class="wp-block-columns"><!-- wp:column -->\n<div class="wp-block-column"><!-- wp:paragraph -->\n<p>Linke Spalte</p>\n<!-- /wp:paragraph --></div>\n<!-- /wp:column -->\n\n<!-- wp:column -->\n<div class="wp-block-column"><!-- wp:paragraph -->\n<p>Rechte Spalte</p>\n<!-- /wp:paragraph --></div>\n<!-- /wp:column --></div>\n<!-- /wp:columns -->';
  const start = '<!-- wp:heading -->\n<h2 class="wp-block-heading">Ganze Seite</h2>\n<!-- /wp:heading -->\n\n<!-- wp:paragraph -->\n<p>Vorher</p>\n<!-- /wp:paragraph -->\n\n' + szene + '\n\n' + spalten;
  const neu = await c.push({ pageId: null, title: 'Website-Planer-Test Ganze Seite ' + new Date().toISOString().slice(0, 16), inhalt: start });
  seiten.push(neu.id);
  const roh = (await rest(`/pages/${neu.id}?context=edit`)).content.raw;
  // in der App: Seite laden wie „Laden“, Absatz ändern, ganze Seite bauen wie „Senden“
  const r = await A.w.evaluate((raw) => {
    const S = window.__sp, items = S.ladeSeite(raw, { page: 1 });
    S.scenes = items; S.doc = items[0];
    const p = S.doc.bl.find((b) => b.t === 'p'); p.text = 'In der App geändert';
    const keep = S.doc, html = items.map((d) => { S.doc = d; S.guess(); return S.buildBlocks(); }).join('\n\n'); S.doc = keep; S.guess();
    return { arten: items.map((d) => (d.kind || 'szene') + ':' + (d.bl ? d.bl.map((b) => b.t).join(',') : '')), html };
  }, roh);
  assert.deepStrictEqual(r.arten, ['bloecke:h,p', 'szene:', 'bloecke:raw']);
  await c.push({ pageId: neu.id, inhalt: r.html });
  const zurueck = (await rest(`/pages/${neu.id}?context=edit`)).content.raw;
  assert.ok(zurueck.includes('<p>In der App geändert</p>') && !zurueck.includes('<p>Vorher</p>'), 'Änderung aus der App angekommen');
  assert.ok(zurueck.trim().endsWith(spalten), 'Spalten-Block Zeichen für Zeichen unverändert');
  assert.strictEqual((zurueck.match(/class="pl-data"/g) || []).length, 1, 'Szene genau einmal');
  if (editorZugang) {
    const { p, r: e } = await editorPruefen(neu.id);
    await p.close();
    assert.deepStrictEqual(e.alle.filter((b) => !b.valid), []);
    assert.strictEqual(e.warnungen, 0);
    assert.ok(['core/heading', 'core/paragraph', 'core/group', 'core/columns'].every((n) => e.alle.some((b) => b.name === n)), e.alle.map((b) => b.name).join(','));
  }
});

test('ZUS-37 Echtes WordPress: alle Core-Blöcke aus dem Block-Editor der App senden, zurückladen, im Block-Editor von WordPress gültig', { skip }, async () => {
  const c = require('../../wp').client({ url: site, user: WP_USER, pass: WP_APP_PASSWORD });
  const bloecke = fs.readFileSync(path.join(__dirname, '..', 'daten', 'core-bloecke.html'), 'utf8').trim();
  // wie in der App: Seite laden, Abschnitt bauen wie „Senden“
  const html = await A.w.evaluate((raw) => { const S = window.__sp, items = S.ladeSeite(raw, { page: 1 }), keep = S.doc; try { return items.map((d) => { S.doc = d; S.guess(); return S.buildBlocks(); }).join('\n\n'); } finally { S.doc = keep; S.guess(); } }, bloecke);
  assert.strictEqual(html, bloecke, 'App sendet alle Blöcke unverändert');
  const neu = await c.push({ pageId: null, title: 'Website-Planer-Test Alle Blöcke ' + new Date().toISOString().slice(0, 16), inhalt: html });
  seiten.push(neu.id);
  const zurueck = (await rest(`/pages/${neu.id}?context=edit`)).content.raw.trim();
  assert.strictEqual(zurueck, bloecke, 'WordPress speichert die Blöcke Zeichen für Zeichen');
  if (editorZugang) {
    const { p, r: e } = await editorPruefen(neu.id);
    const wpv = /(?:^|\s)branch-(\d+)-(\d+)/.exec(await p.evaluate(() => document.body.className));
    await p.close();
    // Der Block-Editor der App speichert wie WordPress 7.0. Ältere Versionen erwarten beim Cover anderes Markup (D-75);
    // alle anderen Blöcke müssen auch dort gültig sein.
    const alt = wpv ? +wpv[1] < 7 : false, erlaubt = alt ? ['core/cover'] : [];
    const ungueltig = e.alle.filter((b) => !b.valid).map((b) => b.name);
    assert.deepStrictEqual(ungueltig.filter((n) => !erlaubt.includes(n)), [], 'keine ungültigen Blöcke');
    assert.strictEqual(e.warnungen, ungueltig.length);
    for (const n of ['core/table', 'core/cover', 'core/gallery', 'core/details', 'core/media-text', 'core/query']) assert.ok(e.alle.some((b) => b.name === n), n + ' fehlt im Editor');
  }
});

test('ZUS-05 Mitarbeiter ohne Admin-Rechte kann über Plugin-Block kein Script und kein fremdes CSS einschleusen, Einstellungen gesperrt', { skip }, async (t) => {
  if (!editorZugang) return t.skip('keine Anmeldung im Browser (WP_PASSWORD oder Proxy)');
  await rest('/plugins/scrollplaner/scrollplaner', { method: 'POST', body: JSON.stringify({ status: 'active' }) });
  const name = 'scrollplaner-test-autor-' + Date.now(), pw = crypto.randomBytes(12).toString('base64url') + 'Aa1!';
  const u = await rest('/users', { method: 'POST', body: JSON.stringify({ username: name, email: name + '@example.org', password: pw, roles: ['contributor'] }) });
  nutzer.push(u.id);
  const ap = await rest(`/users/${u.id}/application-passwords`, { method: 'POST', body: JSON.stringify({ name: 'scrollplaner-test' }) });
  const autor = 'Basic ' + Buffer.from(`${name}:${ap.password}`).toString('base64');
  // Ein Proxy, der selbst anmeldet (Testserver mit Bearer-Token), ersetzt den Authorization-Header: dann ist kein Mitarbeiter-Test möglich
  const wer = await (await fetch(`${site}/?rest_route=/wp/v2/users/me`, { headers: { Authorization: autor } })).json();
  if (wer.id !== u.id) return t.skip('Anmeldung als Mitarbeiter nicht möglich (Proxy ersetzt den Authorization-Header)');
  const attrs = { sceneId: 'evil1', css: '.pl-sevil1{color:red;position:fixed;inset:0;z-index:2147483647}body{display:none}@import url(https://evil.example/x.css);.pl-sevil1 .x{background:url(https://evil.example/p.png)}</style><script>window.__xss=1</script>', data: { v: 1, bp: 768, d: { w: 1280, h: 800 }, m: { w: 390, h: 800 }, a: {}, t: '</script><script>window.__xss=2</script>' } };
  const inhalt = `<!-- wp:scrollplaner/szene ${JSON.stringify(attrs).replace(/--/g, '\\u002d\\u002d').replace(/</g, '\\u003c').replace(/>/g, '\\u003e')} -->\n<div class="wp-block-scrollplaner-szene alignfull pl-scene pl-sevil1"><!-- wp:paragraph -->\n<p>Harmlos</p>\n<!-- /wp:paragraph --></div>\n<!-- /wp:scrollplaner/szene -->\n\n<!-- wp:html -->\n<script>window.__xss=3</script><img src=x onerror="window.__xss=4">\n<!-- /wp:html -->`;
  const r = await fetch(`${site}/?rest_route=/wp/v2/posts`, { method: 'POST', headers: { Authorization: autor, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Website-Planer-Test Angriff', content: inhalt, status: 'pending' }) });
  const post = await r.json();
  assert.strictEqual(r.status, 201, JSON.stringify(post).slice(0, 300));
  beitraege.push(post.id);
  // WordPress selbst entfernt Script aus dem HTML-Block eines Mitarbeiters (kein unfiltered_html)
  const roh = (await rest(`/posts/${post.id}?context=edit`)).content.raw;
  assert.ok(!/<script>window.__xss=3|onerror/.test(roh), 'wp:html ohne Script gespeichert');
  // Admin sieht die Vorschau und den Block-Editor: nichts wird ausgeführt, nichts Fremdes geladen, Seite bleibt sichtbar
  for (const url of [`${site}/?p=${post.id}&preview=true`, `${site}/wp-admin/post.php?post=${post.id}&action=edit`]) {
    const p = await ctx.newPage(), fremd = [];
    p.on('request', (q) => { if (q.url().includes('evil.example')) fremd.push(q.url()); });
    p.on('dialog', (d) => d.dismiss());
    await p.goto(url); await p.waitForTimeout(3000);
    const st = await p.evaluate(() => {
      const docs = [document, ...[...document.querySelectorAll('iframe')].map((f) => { try { return f.contentDocument; } catch (_) { return null; } }).filter(Boolean)];
      const szenen = docs.flatMap((d) => [...d.querySelectorAll('.pl-sevil1')]);
      return { xss: [window.__xss, ...docs.map((d) => d.defaultView && d.defaultView.__xss)].filter((x) => x !== undefined), versteckt: docs.some((d) => d.body && getComputedStyle(d.body).display === 'none'), ueberdeckt: szenen.some((n) => getComputedStyle(n).position === 'fixed') };
    });
    assert.deepStrictEqual(st, { xss: [], versteckt: false, ueberdeckt: false }, url);
    assert.deepStrictEqual(fremd, [], url);
    await p.close();
  }
  // Einstellungsseite für Mitarbeiter gesperrt
  const c2 = await B.newContext(), p2 = await c2.newPage();
  await p2.goto(`${site}/wp-login.php`);
  await p2.fill('#user_login', name); await p2.fill('#user_pass', pw);
  await Promise.all([p2.waitForURL(/wp-admin/), p2.click('#wp-submit')]);
  const antw = await p2.goto(`${site}/wp-admin/options-general.php?page=scrollplaner`);
  assert.ok(antw.status() >= 400 || !(await p2.locator('#scrollplaner-seite').count()), 'Mitarbeiter sieht die Einstellungsseite nicht');
  await c2.close();
});

// Freigabe-Seite im angemeldeten Browser öffnen, Knopf drücken, den scrollplaner://-Link abfangen
async function freigeben(url, knopf) {
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  await cdp.send('Page.enable');
  const link = new Promise((ok) => cdp.on('Page.frameRequestedNavigation', (e) => { if (e.url.startsWith('scrollplaner://')) ok(e.url); }));
  await p.goto(url);
  assert.match(await p.textContent('#wpbody-content'), /Website Planer/);
  await p.click(knopf);
  const l = await Promise.race([link, new Promise((_, nein) => setTimeout(async () => nein(new Error('kein Rücksprung: ' + (await p.textContent('#wpbody-content').catch(() => '')).replace(/\s+/g, ' ').slice(0, 600))), 20000))]);
  await p.close();
  return l;
}

test('ZUS-02 ZUS-03 App verbindet sich direkt: Im Browser genehmigen, Rücksprung in die App, Einmal-Code, Ablehnen', { skip }, async (t) => {
  if (!editorZugang) return t.skip('keine Anmeldung im Browser (WP_PASSWORD oder Proxy)');
  const C = await startApp();
  try {
    const { w, app } = C;
    await app.evaluate(({ shell }) => { global.__extern = []; shell.openExternal = async (u) => { global.__extern.push(u); }; });
    await C.menu('wp');
    await w.fill('#wpUrl', site + '/');
    await w.click('#wpAuth');
    await w.waitForFunction(() => /genehmigen/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 20000 });
    const url = (await app.evaluate(() => global.__extern)).at(-1);
    assert.ok(url.startsWith(site + '/wp-admin/authorize-application.php?'), url);
    // gefälschte Rückmeldung (falscher Code) während der Anfrage: ignoriert, Anfrage läuft weiter
    await app.evaluate(({ app }) => app.emit('second-instance', {}, ['/x', 'scrollplaner://verbunden?state=falsch&site_url=https%3A%2F%2Fevil.example&user_login=a&password=b']));
    await w.waitForFunction(() => /nicht zur aktuellen Anfrage/.test(document.querySelector('#wpMsg')?.textContent || ''));
    // echte Genehmigung in WordPress
    const link = await freigeben(url, '#approve');
    assert.match(link, /^scrollplaner:\/\/verbunden\?state=[\w-]{32,}&site_url=.+&user_login=.+&password=.+/);
    await app.evaluate(({ app }, l) => app.emit('second-instance', {}, ['/x', '--', l]), link);
    await w.waitForSelector('#wpList [data-pull]', { timeout: 20000 });
    assert.match(await w.textContent('#wpBody'), new RegExp('Verbunden mit ' + site.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    // Zugangsdaten nicht im Klartext auf der Platte
    const pw = decodeURIComponent(new URL(link).searchParams.get('password'));
    const datei = path.join(C.cfg, 'Scrollplaner', 'wordpress.json');
    assert.ok(!fs.existsSync(datei) || !fs.readFileSync(datei, 'utf8').includes(pw.replace(/\s/g, '').slice(0, 8)), 'kein Klartext-Passwort');
    // WordPress kennt die App mit fester App-ID und Namen
    const liste = await rest('/users/me/application-passwords');
    const eintrag = liste.find((x) => x.app_id === require('../../verbinden').APP_ID);
    assert.ok(eintrag && /^Website Planer \(/.test(eintrag.name), JSON.stringify(liste.map((x) => x.name)));
    // Wiederholen derselben Rückmeldung: wirkungslos
    await app.evaluate(({ app }, l) => app.emit('open-url', { preventDefault() {} }, l), link);
    await w.waitForFunction(() => /keine Verbindungsanfrage/.test(document.querySelector('#wpMsg')?.textContent || ''));
    // Ablehnen
    await w.click('#wpOut'); await w.waitForSelector('#wpAuth');
    await w.click('#wpAuth');
    await w.waitForFunction(() => /genehmigen/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 20000 });
    const nein = await freigeben((await app.evaluate(() => global.__extern)).at(-1), '#reject');
    assert.match(nein, /^scrollplaner:\/\/abgelehnt\?state=/);
    await app.evaluate(({ app }, l) => app.emit('open-url', { preventDefault() {} }, l), nein);
    await w.waitForFunction(() => /abgelehnt/.test(document.querySelector('#wpMsg')?.textContent || ''));
    assert.strictEqual(await w.locator('#wpList').count(), 0, 'nicht verbunden');
    // Zugang wieder entfernen (Aufräumen)
    await rest(`/users/me/application-passwords/${eintrag.uuid}`, { method: 'DELETE' });
    assert.deepStrictEqual(C.fehler, []);
  } finally { await C.close(); }
});
