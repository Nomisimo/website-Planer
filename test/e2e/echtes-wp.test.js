// Gegen ein echtes WordPress (FA-41, FA-64, WP-04). Läuft nur mit Zugangsdaten in der Umgebung:
//   WP_URL, WP_USER, WP_APP_PASSWORD   (REST, wie in der App)
//   WP_PASSWORD                        (Anmeldepasswort für den Block-Editor; ohne: Editor-Prüfung entfällt)
//   WP_PLUGIN_DIR                      (wp-content/plugins auf derselben Maschine; ohne: Plugin-Test nur, wenn schon aktiv)
// Legt nur Entwürfe mit dem Titel „Scrollplaner-Test …“ an und fasst nichts anderes an.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { startApp, ROOT } = require('./app');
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

let A, B, ctx, editorZugang = false;
const START = new Date(Date.now() - 60000).toISOString().slice(0, 19), seiten = [];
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
  for (const id of seiten) await rest(`/pages/${id}?force=true`, { method: 'DELETE' }).catch(() => {});
  const me = await rest('/users/me').catch(() => null);
  if (!me) return;
  const medien = await rest(`/media?author=${me.id}&after=${START}&per_page=100&context=edit`).catch(() => []);
  for (const m of medien) await rest(`/media/${m.id}?force=true`, { method: 'DELETE' }).catch(() => {}); // nur eigene, seit Teststart
  await rest('/plugins/scrollplaner/scrollplaner', { method: 'POST', body: JSON.stringify({ status: 'inactive' }) }).catch(() => {});
});

// App: verbinden, neue Szene als Entwurf senden; liefert die Seiten-ID
async function senden(titel, plugin) {
  const { w } = A;
  await w.evaluate((t) => { const S = window.__sp; S.scenes = null; S.sel = null; S.sample(); S.doc.name = t; S.commit(); S.renderAll(); }, titel);
  await w.click('#openWp');
  if (await w.locator('#wpUrl').count()) {
    await w.fill('#wpUrl', site); await w.fill('#wpUser', WP_USER); await w.fill('#wpPass', WP_APP_PASSWORD);
    await w.click('#wpGo');
  }
  await w.waitForSelector('#wpNew', { timeout: 30000 });
  await w.click('#wpNew');
  await w.waitForFunction(() => /Gesendet|Angelegt|Fehler|nicht/i.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 60000 });
  const msg = await w.textContent('#wpMsg');
  assert.ok(!/Fehler|nicht/i.test(msg), msg);
  if (plugin) assert.match(msg, /Scrollplaner-Block/);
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
  const id = await senden('Scrollplaner-Test Gutenberg ' + new Date().toISOString().slice(0, 16), false);
  const raw = (await rest(`/pages/${id}?context=edit`)).content.raw;
  assert.ok(raw.includes('pl-data') && !/src="data:|file:\/\//.test(raw), 'Szene gesendet, Medien hochgeladen');
  if (editorZugang) {
    const { p, r, fehler } = await editorPruefen(id);
    const schlecht = r.alle.filter((b) => !b.valid);
    assert.deepStrictEqual(schlecht, [], JSON.stringify(schlecht));
    assert.strictEqual(r.warnungen, 0);
    for (const n of ['core/group', 'core/heading', 'core/paragraph', 'core/html']) assert.ok(r.alle.some((b) => b.name === n), n);
    // im Block-Editor Text ändern und speichern (wie im Alltag)
    await p.evaluate(() => {
      const finde = (bs) => { for (const b of bs) { if (b.name === 'core/heading') return b; const f = finde(b.innerBlocks); if (f) return f; } };
      const h = finde(wp.data.select('core/block-editor').getBlocks());
      wp.data.dispatch('core/block-editor').updateBlockAttributes(h.clientId, { content: 'Im Block-Editor geändert' });
      return wp.data.dispatch('core/editor').savePost();
    });
    await p.waitForFunction(() => !wp.data.select('core/editor').isSavingPost() && !wp.data.select('core/editor').isEditedPostDirty(), null, { timeout: 30000 });
    assert.deepStrictEqual(fehler, []);
    await p.close();
    const v = await vorschauPruefen(id);
    assert.ok(v.bewegt, 'Scrollen bewegt die Elemente');
    assert.deepStrictEqual(v.fremd, [], 'keine externen Dienste');
    // in der App zurückladen
    await A.app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); });
    await A.w.click('#openWp');
    await A.w.waitForSelector(`#wpList [data-pull="${id}"]`, { timeout: 30000 });
    await A.w.click(`#wpList [data-pull="${id}"]`);
    await A.w.waitForFunction(() => window.__sp.doc.els.some((e) => e.text === 'Im Block-Editor geändert'), null, { timeout: 20000 });
    await A.w.keyboard.press('Escape');
  }
  assert.deepStrictEqual(A.fehler, []);
});

test('FA-64 Echtes WordPress mit Plugin: eigener Block gültig, Vorschau im Editor, Animation auf der Seite', { skip }, async () => {
  if (WP_PLUGIN_DIR) {
    fs.cpSync(path.join(ROOT, 'wordpress-plugin', 'scrollplaner'), path.join(WP_PLUGIN_DIR, 'scrollplaner'), { recursive: true });
  }
  // installiert (Ordner oder vorher hochgeladen): einschalten
  await rest('/plugins/scrollplaner/scrollplaner', { method: 'POST', body: JSON.stringify({ status: 'active' }) }).catch(() => {});
  const aktiv = await rest('/block-types/scrollplaner/szene').then(() => true, () => false);
  if (!aktiv) return test.skip?.('Plugin nicht aktiv');
  const id = await senden('Scrollplaner-Test Plugin ' + new Date().toISOString().slice(0, 16), true);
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
