// Ende-zu-Ende: WordPress in der App gegen Mock-WordPress
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { startApp } = require('./app');

let A;
before(async () => { A = await startApp({ wordpress: true }); });
after(() => A && A.close());

test('WP-04 Verbinden, Seite ohne Szene verknüpfen, Senden, in WordPress geänderten Text zurückladen', async () => {
  const { w, wp, app } = A;
  await w.click('#openWp');
  await w.fill('#wpUrl', wp.url); await w.fill('#wpUser', 'anna'); await w.fill('#wpPass', 'abcd abcd abcd abcd');
  await w.click('#wpGo'); await w.waitForSelector('#wpList [data-pull="7"]');
  await w.click('#wpList [data-pull="7"]'); await w.waitForSelector('#wpPush');
  await w.waitForFunction(() => /Seite verknüpft/.test(document.querySelector('#wpMsg')?.textContent || ''));
  assert.strictEqual(await w.textContent('#wpMsg'), 'Seite verknüpft. Beim Senden wird die Szene unten an die Seite angefügt.');
  await w.click('#wpPush');
  await w.waitForFunction(() => /Gesendet|Fehler|nicht/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 20000 });
  assert.match(await w.textContent('#wpMsg'), /^Gesendet/);
  const raw = wp.pages[7].content.raw;
  assert.ok(raw.includes('Intro bleibt'), 'Rest der Seite bleibt');
  assert.ok(raw.includes('pl-data'), 'Szene angefügt');
  assert.ok(!/src="data:/.test(raw) && !raw.includes('file://'), 'Medien hochgeladen, keine lokalen Quellen');
  await A.shot('app-wordpress');

  const h = await w.evaluate(() => window.__sp.doc.els.find((e) => e.type === 'h').text);
  wp.pages[7].content.raw = raw.replace(h, 'In WordPress geändert');
  await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); });
  await w.click('#wpList [data-pull="7"]');
  await w.waitForFunction(() => window.__sp.doc.els.some((e) => e.text === 'In WordPress geändert'), null, { timeout: 10000 });
  assert.deepStrictEqual(A.fehler, []);
});
