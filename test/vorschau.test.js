// Vorschaubilder für den Startbildschirm (ZUS-82): nur veröffentlichte Seiten der eigenen Website, neues Bild nach jeder Änderung.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { erlaubt, schluessel, aufraeumen } = require('../vorschau');

test('ZUS-82 Vorschau nur für veröffentlichte Seiten derselben Website', () => {
  assert.strictEqual(erlaubt('https://a.de/wp', 'https://a.de/wp/start/', 'publish'), true);
  assert.strictEqual(erlaubt('https://a.de', 'https://a.de/?page_id=3', 'draft'), false, 'Entwurf ist ohne Anmeldung nicht sichtbar');
  assert.strictEqual(erlaubt('https://a.de', 'https://boese.de/', 'publish'), false, 'fremde Adresse');
  assert.strictEqual(erlaubt('https://a.de', 'file:///etc/passwd', 'publish'), false);
  assert.strictEqual(erlaubt('https://a.de', 'kein link', 'publish'), false);
});

test('ZUS-82 Vorschau-Schlüssel ändert sich mit der letzten Änderung, alte Bilder werden aufgeräumt', () => {
  assert.strictEqual(schluessel('https://a.de/x', '2026-12-01T10:00:00'), schluessel('https://a.de/x', '2026-12-01T10:00:00'));
  assert.notStrictEqual(schluessel('https://a.de/x', '2026-12-01T10:00:00'), schluessel('https://a.de/x', '2026-12-02T10:00:00'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-vs-'));
  for (let i = 0; i < 5; i++) { const f = path.join(dir, i + '.jpg'); fs.writeFileSync(f, 'x'); fs.utimesSync(f, 1000 + i, 1000 + i); }
  aufraeumen(dir, 3);
  assert.deepStrictEqual(fs.readdirSync(dir).sort(), ['2.jpg', '3.jpg', '4.jpg']);
});
