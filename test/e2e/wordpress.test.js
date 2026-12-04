// Ende-zu-Ende: WordPress in der App gegen Mock-WordPress
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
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
  // ungesicherte Änderungen: Nachfrage, „Abbrechen“ lässt alles, wie es ist
  await w.evaluate(() => { const S = window.__sp; S.doc.name = 'Ungesichert'; S.commit(); });
  await app.evaluate(({ dialog }) => { global.__frage = null; dialog.showMessageBox = async (_w, o) => { global.__frage = o.message; return { response: 1 }; }; });
  await w.click('#wpList [data-pull="7"]'); await w.waitForTimeout(500);
  assert.strictEqual(await app.evaluate(() => global.__frage), 'Ungesicherte Änderungen verwerfen und die Szene aus WordPress laden?');
  assert.strictEqual(await w.evaluate(() => window.__sp.doc.name), 'Ungesichert');
  await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); });
  await w.click('#wpList [data-pull="7"]');
  await w.waitForFunction(() => window.__sp.doc.els.some((e) => e.text === 'In WordPress geändert'), null, { timeout: 10000 });
  assert.deepStrictEqual(A.fehler, []);
});

test('WP-09 Beiträge in der App: umschalten, verknüpfen, senden', async () => {
  const { w, wp } = A;
  await w.click('#openWp'); await w.waitForSelector('#wpKind');
  await w.click('#wpKind [data-k="post"]');
  await w.waitForSelector('#wpList [data-pull="9"][data-type="post"]');
  assert.match(await w.textContent('#wpList'), /Neuigkeiten.*Entwurf/s);
  await w.click('#wpList [data-pull="9"]');
  await w.waitForFunction(() => /Beitrag verknüpft/.test(document.querySelector('#wpMsg')?.textContent || ''));
  assert.match(await w.textContent('#wpBody'), /mit dem Beitrag Neuigkeiten verknüpft/);
  await w.click('#wpPush');
  await w.waitForFunction(() => /Gesendet|Fehler/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 20000 });
  assert.match(await w.textContent('#wpMsg'), /^Gesendet: „Neuigkeiten“\.$/);
  assert.ok(wp.posts[9].content.raw.includes('pl-data') && wp.posts[9].content.raw.includes('Beitrag bleibt'));
  assert.deepStrictEqual(await w.evaluate(() => window.__sp.doc.wp.type), 'post');
  await w.click('#mClose');
});

test('WP-08 Passwort verschlüsselt gespeichert, „Trennen“ löscht es, Adresse und Benutzer bleiben vorausgefüllt', async () => {
  const { w, app, cfg, wp } = A;
  const datei = path.join(cfg, 'Scrollplaner', 'wordpress.json');
  const c = JSON.parse(fs.readFileSync(datei, 'utf8'));
  const enc = await app.evaluate(({ safeStorage }) => safeStorage.isEncryptionAvailable());
  assert.strictEqual(c.enc, enc);
  assert.ok(!fs.readFileSync(datei, 'utf8').includes('abcd'), 'nicht im Klartext');
  if (enc) assert.notStrictEqual(c.pass, Buffer.from('abcd abcd abcd abcd').toString('base64'), 'verschlüsselt, nicht nur base64');
  else {
    // ohne Schlüsselbund (z. B. Linux ohne Keyring, CI): Passwort gar nicht auf der Platte, Hinweis im Dialog
    assert.strictEqual(c.pass, undefined, 'kein Passwort ohne Verschlüsselung');
    await w.click('#openWp'); await w.waitForSelector('#wpOut');
    assert.match(await w.textContent('#wpBody'), /keinen Schlüsselbund\. Das Passwort wird deshalb nicht gespeichert und gilt nur, bis du die App schließt\./);
    await w.click('#mClose');
  }
  assert.strictEqual((fs.statSync(datei).mode & 0o777).toString(8), '600');
  await w.click('#openWp'); await w.waitForSelector('#wpOut');
  await w.click('#wpOut'); await w.waitForSelector('#wpGo');
  assert.deepStrictEqual([await w.inputValue('#wpUrl'), await w.inputValue('#wpUser'), await w.inputValue('#wpPass')], [wp.url, 'anna', '']);
  const n = JSON.parse(fs.readFileSync(datei, 'utf8'));
  assert.deepStrictEqual(Object.keys(n).sort(), ['url', 'user']);
  await w.click('#mClose');
});

test('NFA-01 Navigation im Fenster gesperrt, externe Links öffnen im Browser', async () => {
  const { w, app } = A;
  await app.evaluate(({ shell }) => { global.__extern = []; shell.openExternal = async (u) => { global.__extern.push(u); }; });
  const vorher = w.url();
  await w.evaluate(() => { location.href = 'https://example.org/weg'; });
  await w.waitForTimeout(400);
  await w.evaluate(() => { window.open('https://example.org/neu'); });
  await w.waitForTimeout(400);
  assert.strictEqual(w.url(), vorher, 'Fenster bleibt beim Editor');
  assert.strictEqual(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length), 1, 'kein neues Fenster');
  assert.deepStrictEqual(await app.evaluate(() => global.__extern), ['https://example.org/weg', 'https://example.org/neu']);
  await w.evaluate(() => { location.href = 'file:///etc/passwd'; }); await w.waitForTimeout(300);
  assert.strictEqual(w.url(), vorher, 'auch keine lokalen Dateien');
});
