// Ende-zu-Ende: WordPress in der App gegen Mock-WordPress
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { startApp } = require('./app');
const { start } = require('../mockwp');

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
  assert.ok(!wp.posts[9].content.raw.includes('Intro bleibt'), 'Blöcke der zuvor verknüpften Seite landen nicht im Beitrag');
  assert.deepStrictEqual(await w.evaluate(() => window.__sp.doc.wp.type), 'post');
  await w.click('#mClose');
});

test('WP-08 Passwort verschlüsselt gespeichert, „Trennen“ löscht es, Adresse und Benutzer bleiben vorausgefüllt', async () => {
  const { w, app, cfg, wp } = A;
  const datei = path.join(cfg, 'Scrollplaner', 'wordpress.json');
  const c = JSON.parse(fs.readFileSync(datei, 'utf8')).sites[0];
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
  const n = JSON.parse(fs.readFileSync(datei, 'utf8')).sites[0];
  assert.deepStrictEqual(Object.keys(n).sort(), ['name', 'url', 'user'], 'kein Passwort mehr');
  await w.click('#mClose');
});

// Mehrere Websites, Status, gleichzeitiges Bearbeiten (ZUS-08 bis ZUS-10). Zweite Website mit Website-Planer-Plugin.
let W2;
after(() => W2 && W2.srv.close());
const msg = (w, re) => w.waitForFunction((q) => new RegExp(q).test(document.querySelector('#wpMsg')?.textContent || ''), re.source, { timeout: 20000 });

test('ZUS-09 Mehrere Websites verbinden, wählen, verknüpfte Website wird vorausgewählt, entfernen', async () => {
  const { w, wp, app, cfg } = A;
  W2 = await start({ plugin: true });
  await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); });
  await w.click('#openWp'); await w.waitForSelector('#wpGo');
  assert.match(await w.textContent('#wpSite'), /\(getrennt\)/, 'getrennte Website bleibt in der Liste');
  await w.fill('#wpPass', 'abcd abcd abcd abcd'); await w.click('#wpGo');
  await w.waitForSelector('#wpKind'); await w.click('#wpKind [data-k="page"]'); await w.waitForSelector('#wpList [data-pull="7"]');
  // zweite Website hinzufügen
  await w.selectOption('#wpSite', ''); await w.waitForSelector('#wpGo');
  assert.strictEqual(await w.inputValue('#wpUrl'), '', 'neues Formular ist leer');
  await w.fill('#wpUrl', W2.url); await w.fill('#wpUser', 'anna'); await w.fill('#wpPass', 'abcd abcd abcd abcd');
  await w.click('#wpGo'); await w.waitForFunction((u) => document.querySelector('#wpBody')?.textContent.includes('Verbunden mit ' + u), W2.url);
  await w.waitForSelector('#wpList [data-pull="7"]');
  const datei = path.join(cfg, 'Scrollplaner', 'wordpress.json'), c = JSON.parse(fs.readFileSync(datei, 'utf8'));
  assert.deepStrictEqual([c.aktiv, c.sites.map((x) => x.url)], [W2.url, [wp.url, W2.url]]);
  assert.strictEqual(await w.locator('#wpSite option').count(), 3);
  // Website wechseln und dort eine Seite laden
  await w.selectOption('#wpSite', wp.url); await w.waitForFunction((u) => document.querySelector('#wpBody').textContent.includes('Verbunden mit ' + u), wp.url);
  await w.waitForSelector('#wpList [data-pull="7"]'); await w.click('#wpList [data-pull="7"]');
  await w.waitForFunction(() => window.__sp.doc.wp && window.__sp.doc.wp.mod, null, { timeout: 10000 });
  assert.strictEqual(await w.evaluate(() => window.__sp.doc.wp.site), wp.url, 'Verknüpfung merkt sich die Website');
  // andere Website wählen, Dialog schließen: beim nächsten Öffnen ist die Website der Szene gewählt
  await w.click('#openWp'); await w.waitForSelector('#wpSite');
  await w.selectOption('#wpSite', W2.url); await w.waitForFunction((u) => document.querySelector('#wpBody').textContent.includes('Verbunden mit ' + u), W2.url);
  await w.click('#mClose'); await w.click('#openWp');
  await w.waitForFunction((u) => document.querySelector('#wpBody')?.textContent.includes('Verbunden mit ' + u), wp.url);
  assert.strictEqual(await w.inputValue('#wpSite'), wp.url);
  await w.click('#mClose');
  assert.deepStrictEqual(A.fehler, []);
});

test('ZUS-08 Status aus der App: planen, veröffentlichen, Entwurf; Zeitpunkt in der Vergangenheit abgelehnt', async () => {
  const { w, wp } = A;
  await w.click('#openWp'); await w.waitForSelector('#wpStatus');
  assert.deepStrictEqual(await w.locator('#wpStatus option').allTextContents(), ['Entwurf', 'Veröffentlichen', 'Planen']);
  assert.ok(await w.locator('#wpWannF').isHidden(), 'Zeitpunkt nur beim Planen');
  await w.selectOption('#wpStatus', 'future'); assert.ok(await w.locator('#wpWannF').isVisible());
  await w.fill('#wpWann', '2020-01-01T10:00'); await w.click('#wpSetStatus');
  await msg(w, /liegt nicht in der Zukunft/);
  assert.match(await w.getAttribute('#wpMsg', 'class'), /bad/);
  const morgen = new Date(Date.now() + 2 * 864e5), lokal = new Date(morgen - morgen.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  await w.fill('#wpWann', lokal); await w.click('#wpSetStatus');
  await msg(w, /^Geplant für \d\d\.\d\d\.\d{4}, \d\d:\d\d\.$/);
  assert.strictEqual(wp.pages[7].status, 'future');
  assert.strictEqual(wp.pages[7].anfragen.at(-1).date_gmt, morgen.toISOString().slice(0, 17) + '00', 'lokale Zeit als UTC gesendet');
  assert.match(await w.textContent('#wpStNow'), /^Geplant für /);
  await w.waitForFunction(() => /Geplant für/.test(document.querySelector('#wpList').textContent));
  await A.shot('app-wordpress-status');
  await w.selectOption('#wpStatus', 'publish'); await w.click('#wpSetStatus'); await msg(w, /^Veröffentlicht\.$/);
  assert.strictEqual(wp.pages[7].status, 'publish');
  await w.selectOption('#wpStatus', 'draft'); await w.click('#wpSetStatus'); await msg(w, /^Als Entwurf gespeichert\.$/);
  assert.strictEqual(wp.pages[7].status, 'draft');
  await w.click('#mClose');
});

test('ZUS-10 Gleichzeitig bearbeitet: Warnung vor dem Senden, Abbrechen, Trotzdem senden; Sperre mit Plugin', async () => {
  const { w, wp } = A;
  await w.click('#openWp'); await w.waitForSelector('#wpPush');
  const vorher = wp.pages[7].content.raw;
  wp.pages[7].modified_gmt = wp.stempel(); // jemand speichert in WordPress
  await w.click('#wpPush'); await msg(w, /seit dem Laden in WordPress geändert/);
  assert.match(await w.textContent('#wpMsg'), /^Die Seite wurde seit dem Laden in WordPress geändert \(.+\)\. Wenn du jetzt sendest, gehen die dortigen Änderungen an der Szene verloren\.$/);
  assert.deepStrictEqual(await w.locator('#wpKonf button').allTextContents(), ['Trotzdem senden', 'Zuerst neu laden', 'Abbrechen']);
  assert.strictEqual(wp.pages[7].content.raw, vorher, 'nichts überschrieben');
  await w.click('#wpAbbr'); assert.ok(await w.locator('#wpKonf').isHidden());
  await w.click('#wpPush'); await w.waitForSelector('#wpForce');
  await w.click('#wpForce'); await msg(w, /^Gesendet/);
  // danach ohne Warnung, weil die App die neue Änderungszeit kennt
  await w.click('#wpPush'); await msg(w, /^Gesendet|geändert/);
  assert.match(await w.textContent('#wpMsg'), /^Gesendet/);
  // zweite Website mit Plugin: jemand hat die Seite im Block-Editor offen
  W2.sperren[7] = { gesperrt: true, von: 'Bernd', zuletzt: { von: 'Bernd', am: '2026-12-05T08:00:00' } };
  await w.selectOption('#wpSite', W2.url); await w.waitForSelector('#wpList [data-pull="7"]');
  assert.ok(await w.locator('#wpFremd').isVisible(), 'Hinweis: Szene gehört zu einer anderen Website');
  assert.strictEqual(await w.locator('#wpPush').count(), 0, 'nicht auf die falsche Website senden');
  await w.click('#wpList [data-pull="7"]'); await w.waitForSelector('#wpPush');
  await w.waitForSelector('#wpSperre:not([hidden])');
  assert.strictEqual(await w.textContent('#wpSperre'), 'Bernd bearbeitet die Seite gerade im Block-Editor. Sprecht euch ab: wer zuletzt speichert, überschreibt die Szene.');
  W2.pages[7].modified_gmt = W2.stempel();
  await w.click('#wpPush'); await msg(w, /geändert von Bernd/);
  await w.click('#wpForce'); await msg(w, /^Gesendet.*Website-Planer-Block/);
  assert.ok(W2.sperren[7].app >= 1, 'App fragt die Sperre an');
  // Website trennen und aus der Liste entfernen
  await w.click('#wpOut'); await w.waitForSelector('#wpForget'); await w.click('#wpForget');
  await w.waitForSelector('#wpList [data-pull="7"]');
  assert.strictEqual(await w.locator('#wpSite option').count(), 2);
  await w.click('#mClose');
  assert.deepStrictEqual(A.fehler, []);
});

test('ZUS-13 Ganze Seite in der App: normale Blöcke neben der Szene laden, in der App ändern, ganze Seite senden', async () => {
  const { w, wp, app } = A;
  await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); });
  wp.pages[7].content.raw = '<!-- wp:heading -->\n<h2 class="wp-block-heading">Willkommen</h2>\n<!-- /wp:heading -->\n\n' + wp.pages[7].content.raw + '\n\n<!-- wp:gallery {"linkTo":"none"} -->\n<figure class="wp-block-gallery has-nested-images columns-default"></figure>\n<!-- /wp:gallery -->';
  wp.pages[7].modified_gmt = wp.stempel();
  await w.click('#openWp'); await w.waitForSelector('#wpKind'); await w.click('#wpKind [data-k="page"]');
  await w.waitForSelector('#wpList [data-pull="7"]'); await w.click('#wpList [data-pull="7"]');
  await w.waitForFunction(() => window.__sp.scenes.some((d) => d.kind === 'bloecke'), null, { timeout: 10000 });
  const arten = await w.evaluate(() => window.__sp.scenes.map((d) => (d.kind || 'szene') + ':' + (d.bl ? d.bl.map((b) => b.t).join(',') : '')));
  assert.deepStrictEqual(arten, ['bloecke:h,p', 'szene:', 'bloecke:raw']);
  assert.match(await w.textContent('#scSel'), /Blöcke: Willkommen/);
  // ersten Abschnitt öffnen, Absatz ändern
  await w.selectOption('#scSel', '0');
  // Desktop-App: normale Blöcke im Block-Editor von WordPress (ZUS-37)
  await w.waitForSelector('#canvas .block-editor-block-list__layout [data-type="core/paragraph"]');
  await w.click('#canvas [data-type="core/paragraph"]');
  await w.keyboard.press('Control+A'); await w.keyboard.type('In der App geändert');
  await w.waitForFunction(() => window.__sp.doc.bl.some((b) => b.text === 'In der App geändert'));
  await w.click('#openWp'); await w.waitForSelector('#wpPush'); await w.click('#wpPush');
  await w.waitForFunction(() => /^Gesendet|geändert|Fehler/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 20000 });
  assert.match(await w.textContent('#wpMsg'), /^Gesendet/);
  const raw = wp.pages[7].content.raw;
  assert.ok(raw.startsWith('<!-- wp:heading -->\n<h2 class="wp-block-heading">Willkommen</h2>'), 'Reihenfolge der Seite bleibt');
  assert.ok(raw.includes('<p>In der App geändert</p>') && !raw.includes('Intro bleibt'), 'Änderung aus der App');
  assert.strictEqual((raw.match(/class="pl-data"/g) || []).length, 1, 'Szene genau einmal');
  assert.ok(raw.trim().endsWith('<!-- /wp:gallery -->'), 'unbekannter Block unverändert am Ende');
  await A.shot('app-normale-bloecke');
  await w.click('#mClose');
  assert.deepStrictEqual(A.fehler, []);
});

test('ZUS-37 Block-Editor in der App: Tabelle per /-Befehl, Bild per Drag and Drop, Senden lädt das Bild hoch', async () => {
  const { w, wp, app } = A;
  await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); });
  wp.pages[7].content.raw = '<!-- wp:paragraph -->\n<p>Start</p>\n<!-- /wp:paragraph -->';
  wp.pages[7].modified_gmt = wp.stempel();
  await w.click('#openWp'); await w.waitForSelector('#wpKind'); await w.click('#wpKind [data-k="page"]');
  await w.waitForSelector('#wpList [data-pull="7"]'); await w.click('#wpList [data-pull="7"]');
  await w.waitForFunction(() => window.__sp.doc.kind === 'bloecke' || window.__sp.scenes.some((d) => d.kind === 'bloecke'), null, { timeout: 10000 });
  await w.click('#mClose').catch(() => {});
  await w.evaluate(() => { const S = window.__sp, i = S.scenes.findIndex((d) => d.kind === 'bloecke'); document.querySelector('#scSel').value = String(i); document.querySelector('#scSel').dispatchEvent(new Event('change', { bubbles: true })); });
  await w.waitForSelector('#canvas [data-type="core/paragraph"]');
  // neuer Absatz, / für Tabelle
  await w.click('#canvas [data-type="core/paragraph"]'); await w.keyboard.press('End'); await w.keyboard.press('Enter');
  await w.waitForFunction(() => document.querySelectorAll('#canvas [data-type="core/paragraph"]').length === 2 && document.activeElement?.closest('[data-type="core/paragraph"]:last-of-type'));
  await w.keyboard.type('/tabelle', { delay: 30 });
  try { await w.click('.components-autocomplete__result:has-text("Tabelle")', { timeout: 10000 }); } catch (e) { await A.shot('fehler-zus36-slash'); throw e; }
  await w.click('#canvas button:has-text("Tabelle erstellen")');
  await w.waitForSelector('#canvas [data-type="core/table"] td');
  await w.click('#canvas [data-type="core/table"] td >> nth=0'); await w.keyboard.type('Zelle eins');
  // Bild per Drag and Drop auf den Absatz
  await w.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d').fillRect(0, 0, 60, 40);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png')), dt = new DataTransfer();
    dt.items.add(new File([blob], 'gezogen.png', { type: 'image/png' }));
    const z = document.querySelector('#canvas [data-type="core/paragraph"]'), b = z.getBoundingClientRect();
    for (const t of ['dragenter', 'dragover', 'drop']) z.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: dt, clientX: b.x + 10, clientY: b.y + b.height - 2 }));
  });
  await w.waitForFunction(() => window.__sp.doc.bl.some((b) => b.name === 'core/image' && /data:image/.test(b.raw)) && window.__sp.doc.bl.some((b) => /Zelle eins/.test(b.raw || '')), null, { timeout: 10000 });
  await A.shot('app-alle-bloecke');
  const vorher = wp.media.length;
  await w.click('#openWp'); await w.waitForSelector('#wpPush'); await w.click('#wpPush');
  await w.waitForFunction(() => /^Gesendet|geändert|Fehler/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 20000 });
  assert.match(await w.textContent('#wpMsg'), /^Gesendet/);
  const raw = wp.pages[7].content.raw;
  assert.strictEqual(wp.media.length, vorher + 1, 'Bild hochgeladen');
  assert.ok(!/data:image/.test(raw), 'keine data-URL in WordPress');
  assert.match(raw, /<!-- wp:image[\s\S]*\/wp-content\/uploads\//);
  assert.match(raw, /<!-- wp:table[\s\S]*Zelle eins/);
  await w.click('#mClose');
  // Ein noch nicht hochgeladenes Bild ist eine data-URL; Chromium meldet sie im srcset der Vorschau (Komma in der URL) als ungültig, harmlos.
  assert.deepStrictEqual(A.fehler.filter((f) => !/ERR_INVALID_URL/.test(f)), []);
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

