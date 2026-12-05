// Ende-zu-Ende: App erkennt das Website-Planer-Plugin und sendet den eigenen Block (FA-64)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { startApp } = require('./app');

let A;
before(async () => { A = await startApp({ wordpress: true, wpOptionen: { plugin: true } }); });
after(() => A && A.close());

test('FA-64 Mit aktivem Plugin sendet die App den Block scrollplaner/szene statt HTML-Block und lädt ihn zurück', async () => {
  const { w, wp, app } = A;
  await w.click('#openWp');
  await w.fill('#wpUrl', wp.url); await w.fill('#wpUser', 'anna'); await w.fill('#wpPass', 'abcd abcd abcd abcd');
  await w.click('#wpGo'); await w.waitForSelector('#wpList [data-pull="7"]');
  await w.click('#wpList [data-pull="7"]'); await w.waitForSelector('#wpPush');
  await w.click('#wpPush');
  await w.waitForFunction(() => /Gesendet|Fehler/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 20000 });
  assert.match(await w.textContent('#wpMsg'), /^Gesendet: „Startseite“\. Mit dem Website-Planer-Block\.$/);
  const raw = wp.pages[7].content.raw;
  assert.ok(raw.includes('<!-- wp:scrollplaner/szene {') && !raw.includes('wp:html') && !raw.includes('<script'), 'Plugin-Block ohne Script');
  assert.ok(raw.includes('Intro bleibt'));
  // zurückladen
  wp.pages[7].content.raw = raw.replace('Keramik, die man in der Hand spürt.', 'Über das Plugin geändert');
  await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); });
  await w.click('#wpList [data-pull="7"]');
  await w.waitForFunction(() => window.__sp.doc.els.some((e) => e.text === 'Über das Plugin geändert'), null, { timeout: 10000 });
  // erneut senden ersetzt den Plugin-Block, statt einen zweiten anzufügen
  await w.click('#openWp'); await w.waitForSelector('#wpPush'); await w.click('#wpPush');
  await w.waitForFunction(() => /Gesendet|Fehler/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 20000 });
  assert.strictEqual((wp.pages[7].content.raw.match(/<!-- wp:scrollplaner\/szene /g) || []).length, 1);
  assert.deepStrictEqual(A.fehler, []);
});
