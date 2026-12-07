// Startbildschirm mit allen Seiten der verbundenen Websites (ZUS-82) und Speichern-Dialog mit Cmd/Strg+S (ZUS-83)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { startApp } = require('./app');

let A;
before(async () => {
  A = await startApp({ wordpress: true });
  const { w, wp } = A;
  // Seiten wie in WordPress: veröffentlichte Startseite (mit echter Adresse für das Vorschaubild), Unterseite als Entwurf
  wp.pages[7].link = wp.url + '/start/';
  wp.pages[7].parent = 0;
  wp.pages[8] = { id: 8, title: { raw: 'Team' }, status: 'draft', link: wp.url + '/?page_id=8', parent: 7, menu_order: 0, date: '2026-12-02T09:00:00', modified_gmt: '2026-12-06T08:30:00',
    content: { raw: '<!-- wp:heading -->\n<h2 class="wp-block-heading">Unser Team</h2>\n<!-- /wp:heading -->\n\n<!-- wp:paragraph -->\n<p>Wir sind drei.</p>\n<!-- /wp:paragraph -->' } };
  await A.menu('wp');
  await w.fill('#wpUrl', wp.url); await w.fill('#wpUser', 'anna'); await w.fill('#wpPass', 'abcd abcd abcd abcd');
  await w.click('#wpGo'); await w.waitForSelector('#wpList [data-pull="7"]');
  await w.click('#mClose');
});
after(() => A && A.close());

test('ZUS-82 ZUS-84 Startbildschirm zeigt alle Seiten der Website mit Vorschau (veröffentlicht von der Website, Entwurf aus der App), Status, letzter Änderung und Aufbau; Klick öffnet die Seite', async () => {
  const { w, wp } = A;
  await A.menu('start');
  await w.waitForSelector('#stWeb .stp[data-id="8"]');
  const karten = await w.$$eval('#stWeb .stp', (l) => l.map((b) => b.querySelector('b').textContent + ' | ' + b.querySelector('.tip').textContent + ' | ' + b.querySelector('.stmk').textContent));
  assert.strictEqual(karten.length, 2);
  assert.match(karten[0], /^Team \| Bearbeitet am 06\.12\.2026, \d\d:30 \| EntwurfUnter „Startseite“$/, 'zuletzt bearbeitet zuerst, Unterseite benannt');
  assert.match(karten[1], /^Startseite \| Bearbeitet am 01\.12\.2026/);
  assert.match(await w.textContent('#stWeb .stsite h4'), /127\.0\.0\.1:\d+ Anna Beispiel/);
  // Vorschaubild der veröffentlichten Seite (Entwurf bleibt beim Anfangsbuchstaben)
  await w.waitForSelector('#stWeb .stp[data-id="7"] img:not([hidden])', { timeout: 30000 });
  assert.match(await w.getAttribute('#stWeb .stp[data-id="7"] img', 'src'), /^data:image\/jpeg;base64,/);
  // Entwurf: Bild aus der Vorschau der App (die Website zeigt Entwürfe ohne Anmeldung nicht)
  await w.waitForSelector('#stWeb .stp[data-id="8"] img:not([hidden])', { timeout: 30000 });
  assert.match(await w.getAttribute('#stWeb .stp[data-id="8"] img', 'src'), /^data:image\/jpeg;base64,/);
  assert.notStrictEqual(await w.getAttribute('#stWeb .stp[data-id="8"] img', 'src'), await w.getAttribute('#stWeb .stp[data-id="7"] img', 'src'));
  assert.strictEqual(await w.evaluate(() => window.__sp.scenes.length), 1, 'offenes Projekt bleibt unberührt');
  await A.shot('zus82-startbildschirm-seiten');
  // Aufbau: Eltern vor Unterseite, eingerückt
  await w.click('#stWeb [data-o="aufbau"]');
  assert.deepStrictEqual(await w.$$eval('#stWeb .stp b', (l) => l.map((b) => b.textContent)), ['Startseite', 'Team']);
  assert.strictEqual(await w.$eval('#stWeb .stp[data-id="8"]', (b) => b.style.getPropertyValue('--tiefe')), '1');
  await w.click('#stWeb [data-o="zuletzt"]');
  // Seite öffnen: Projekt wird die Seite, ohne Rückfrage, da nichts ungesichert ist
  // ungesicherte Änderungen: Rückfrage wird bejaht
  await A.app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); });
  await w.click('#stWeb .stp[data-id="8"]');
  await w.waitForFunction(() => !document.querySelector('#start'));
  const s = await w.evaluate(() => ({ n: window.__sp.scenes.length, wp: window.__sp.doc.wp, txt: JSON.stringify(window.__sp.scenes) }));
  assert.strictEqual(s.wp.page, 8); assert.strictEqual(s.wp.site, wp.url);
  assert.ok(s.txt.includes('Wir sind drei.'));
  // Szenen-Auswahl als Liste mit Art und Umfang (ZUS-84)
  await w.evaluate(() => { const S = window.__sp; S.addScene(); S.doc.name = 'Intro-Animation'; S.renderAll(); });
  await w.click('#scBtn'); await w.waitForSelector('#scPop');
  assert.match(await w.textContent('#scPop'), /Seite: Team.*Unser Team.*Normale Blöcke · 2 Blöcke.*Intro-Animation.*Szene · 0 Elemente/s);
  await A.shot('zus84-szenen-auswahl');
  await w.click('#scPop [data-i="0"]');
  // nochmal: Seite ist geöffnet und markiert
  await A.menu('start');
  await w.waitForSelector('#stWeb .stp.on[data-id="8"]');
  assert.match(await w.textContent('#stWeb .stp[data-id="8"] .stmk'), /Geöffnet/);
  await w.keyboard.press('Escape');
  assert.deepStrictEqual(A.fehler, []);
});

test('ZUS-83 Cmd/Strg+S öffnet den Speichern-Dialog: auf Website speichern, veröffentlichen, lokal speichern', async () => {
  const { w, wp, app } = A;
  await w.click('#openSp');
  await w.waitForSelector('#spd');
  const eintraege = await w.$$eval('#spd button b', (l) => l.map((b) => b.textContent));
  assert.deepStrictEqual(eintraege, ['Auf Website speichern', 'Veröffentlichen', 'Projekt lokal speichern', 'Speichern unter …', 'Gutenberg-Code als Datei', 'Als Website-Ordner', 'Code anzeigen und kopieren']);
  assert.strictEqual(await w.isVisible('#openEx'), false, 'Export steckt im Speichern-Dialog');
  assert.strictEqual(await w.isVisible('#openWp'), false);
  assert.strictEqual(await w.evaluate(() => document.activeElement.dataset.sp), 'web', 'verknüpfte Seite: Website ist Standard');
  assert.match(await w.textContent('#spd [data-sp="web"]'), /„Team“.*Der Status bleibt: Entwurf\./);
  await A.shot('zus83-speichern-dialog');
  // 1 = Auf Website speichern
  await w.evaluate(() => { const S = window.__sp; S.doc.name = S.doc.name + ' neu'; S.commit(); });
  await w.keyboard.press('1');
  await w.waitForFunction(() => /Gesendet|Fehler|nicht/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 20000 });
  assert.match(await w.textContent('#wpMsg'), /^Gesendet/);
  assert.ok(wp.pages[8].content.raw.includes('Wir sind drei.'));
  assert.strictEqual(wp.pages[8].status, 'draft');
  await w.click('#mClose');
  // Veröffentlichen
  await A.menu('speichern'); await w.waitForSelector('#spd');
  await w.click('#spd [data-sp="pub"]');
  await w.waitForFunction(() => /Veröffentlicht\.|Fehler/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 20000 });
  assert.strictEqual(wp.pages[8].status, 'publish');
  assert.strictEqual(await w.evaluate(() => window.__sp.doc.wp.status), 'publish');
  await w.click('#mClose');
  // Projekt lokal speichern (Ort über den Systemdialog)
  const ziel = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sp-sd-')), 'Team.scrollplaner');
  await app.evaluate(({ dialog }, ziel) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: ziel }); }, ziel);
  await A.menu('speichern'); await w.waitForSelector('#spd');
  assert.match(await w.textContent('#spd [data-sp="lokal"]'), /Du wählst den Ort/);
  await w.keyboard.press('3');
  await w.waitForFunction(() => document.querySelector('#modal').hidden && !window.__sp.dirty);
  assert.ok(fs.existsSync(ziel));
  await A.menu('speichern'); await w.waitForSelector('#spd');
  assert.match(await w.textContent('#spd [data-sp="lokal"]'), /Speichert in „Team\.scrollplaner“/);
  await w.keyboard.press('7');
  await w.waitForSelector('#exTabs');
  await w.click('#mClose');
  await A.menu('speichern'); await w.waitForSelector('#spd');
  await w.keyboard.press('Escape');
  assert.strictEqual(await w.isHidden('#modal'), true);
  assert.deepStrictEqual(A.fehler, []);
});
