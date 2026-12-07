// Eigenständiges HTML, keine externen Quellen im Export, Bewegung reduzieren (FA-45, NFA-03, NFA-04)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E, page, html;
before(async () => {
  E = await editor(); page = E.page;
  html = await page.evaluate(() => { const S = window.__sp; S.sel = null; S.sample(); S.commit(); S.renderAll(); return null; });
  await page.click('#openEx'); await page.click('#exTabs [data-t="html"]');
  html = await page.inputValue('#exTa');
  await page.click('#mClose');
});
after(() => E && E.close());

test('FA-45 Export „Eigenständiges HTML“: vollständige Seite mit Szene und Laufzeit', async () => {
  assert.match(html, /^<!DOCTYPE html>\n<html lang="de">/);
  assert.match(html, /<meta name="viewport" content="width=device-width,initial-scale=1">/);
  assert.match(html, /<title>Atelier Nord<\/title>/);
  assert.ok(html.includes('class="pl-data"') && html.includes('var plRun='));
  const p = await E.ctx.newPage(); const f = []; p.on('pageerror', (e) => f.push(e.message));
  await p.setContent(html); await p.waitForTimeout(150);
  assert.strictEqual(await p.evaluate(() => document.querySelector('.pl-scene').getAttribute('data-pl-on')), '1');
  assert.deepStrictEqual(f, []); await p.close();
});

test('NFA-03 Export lädt keine externen Dienste oder Schriften', async () => {
  const wp = await page.evaluate(() => window.__sp.buildBlocks());
  for (const s of [html, wp]) {
    assert.ok(!/<link\b|@import|@font-face|fonts\.googleapis|fonts\.gstatic|<iframe|<script[^>]+src=/i.test(s), 'keine Fremdquellen');
    assert.deepStrictEqual(s.match(/https?:\/\/[^\s"'<>)]+/g) || [], [], 'keine externen Adressen im Beispiel');
  }
  // alle Schriftarten und ein Bild mit eigener Adresse: einzige Adresse im Export ist die des Nutzers
  const mit = await page.evaluate(() => { const S = window.__sp, alt = JSON.stringify(S.doc); ['theme', 'sans', 'serif', 'mono'].forEach((ff, i) => { S.doc.els[i].st.ff = ff; }); const im = S.mk('img', 10, 10); im.src = 'https://example.org/eigen.jpg'; S.doc.els.push(im); const b = S.buildBlocks(); S.doc = JSON.parse(alt); return b; });
  assert.ok(!/<link\b|@import|@font-face|fonts\.googleapis|fonts\.gstatic/i.test(mit), 'Schriften nur aus dem System bzw. Theme');
  assert.deepStrictEqual([...new Set(mit.match(/https?:\/\/[^\s"'<>)]+/g))], ['https://example.org/eigen.jpg']);
  // tatsächlich keine Netzanfragen beim Anzeigen
  const p = await E.ctx.newPage(); const req = [];
  p.on('request', (r) => { if (!/^(data|blob|about):/.test(r.url())) req.push(r.url()); });
  await p.setContent(html); await p.waitForTimeout(300);
  assert.deepStrictEqual(req, []); await p.close();
});

test('NFA-04 Bei „Bewegung reduzieren“ zeigt die Website die Szene ohne Animation', async () => {
  const ctx = await E.browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  await p.setContent(html); await p.waitForTimeout(150);
  await p.evaluate(() => window.scrollTo(0, 900)); await p.waitForTimeout(200);
  const r = await p.evaluate(() => [...document.querySelectorAll('.pl-el')].map((n) => n.style.transform + n.style.opacity).join(''));
  assert.strictEqual(r, '', 'keine Animationswerte gesetzt');
  assert.strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector('.pl-el')).opacity), '1', 'sichtbar');
  await ctx.close();
  // Gegenprobe ohne Einstellung: Animation läuft
  const p2 = await E.ctx.newPage(); await p2.setContent(html); await p2.waitForTimeout(150);
  assert.ok(await p2.evaluate(() => [...document.querySelectorAll('.pl-el')].some((n) => n.style.transform || n.getAnimations().length)));
  await p2.close();
});
