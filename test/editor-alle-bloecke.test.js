// Alle Core-Blöcke mit dem echten Gutenberg-Editor (ZUS-37)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const { editor } = require('./hilfe');

let E, page;
before(async () => {
  E = await editor();
  page = E.page;
  // In der Desktop-App lädt der Editor das Bundle selbst; im Test wird es im Browser eingeschaltet.
  // Baupläne wie zuletzt von der Website geladen (ohne Verbindung liest die App sie aus dem Speicher)
  const zeit = require('../renderer/bauplan.js').VORLAGEN.zeitstrahl;
  await page.evaluate((b) => { localStorage.setItem('scrollplaner-bausteine', JSON.stringify([b])); window.plMitGutenberg = true; return window.__sp.gbLaden(); }, zeit);
});
after(() => E && E.close());

const BEISPIELE = fs.readFileSync(path.join(__dirname, 'daten', 'core-bloecke.html'), 'utf8');

test('ZUS-37 Bundle lädt offline alle Core-Blöcke mit deutschen Namen', async () => {
  const r = await page.evaluate(() => { const t = window.PlGutenberg.blockTypen(); return { n: t.length, namen: t.map((x) => x.name), titel: Object.fromEntries(t.map((x) => [x.name, x.title])) }; });
  assert.ok(r.n >= 100, 'mindestens 100 Block-Typen, gefunden ' + r.n);
  for (const n of ['core/paragraph', 'core/heading', 'core/list', 'core/quote', 'core/table', 'core/columns', 'core/gallery', 'core/cover', 'core/media-text', 'core/details', 'core/embed', 'core/latest-posts', 'core/code', 'core/separator', 'core/spacer', 'core/group', 'core/buttons', 'core/audio', 'core/file', 'core/pullquote', 'core/verse', 'core/preformatted', 'core/social-links', 'core/html', 'core/shortcode'])
    assert.ok(r.namen.includes(n), n + ' fehlt');
  assert.strictEqual(r.titel['core/paragraph'], 'Absatz');
  assert.strictEqual(r.titel['core/heading'], 'Überschrift');
  assert.strictEqual(r.titel['core/table'], 'Tabelle');
});

test('ZUS-37 Jeder Beispiel-Block ist gültig und bleibt beim Speichern Zeichen für Zeichen gleich', async () => {
  const r = await page.evaluate((html) => {
    const G = window.PlGutenberg, S = window.__sp;
    return S.teile(html).map((b) => ({ name: b.name, ungueltig: G.pruefen(b.raw), gleich: G.normalisieren(b.raw) === b.raw, aus: G.normalisieren(b.raw) }));
  }, BEISPIELE);
  assert.ok(r.length >= 30, 'Beispiele: ' + r.length);
  for (const b of r) {
    assert.deepStrictEqual(b.ungueltig, [], b.name + ' ungültig');
    assert.ok(b.gleich, b.name + ' ändert sich beim Speichern:\n' + b.aus);
  }
});

test('ZUS-37 Abschnitt mit normalen Blöcken öffnet den Block-Editor, Tippen landet im Modell und im Export', async () => {
  const r = await page.evaluate(async (html) => {
    const S = window.__sp; S.scenes = null; S.sel = null;
    const items = S.ladeSeite(html, { page: 7, type: 'page', site: 'https://example.org', ganz: true });
    S.doc = items[0]; S.commit(); S.renderAll();
    await new Promise((ok) => setTimeout(ok, 300));
    return { editor: !!document.querySelector('#canvas .block-editor-block-list__layout'), inspektor: !!document.querySelector('#side .plg-insp'), bloecke: document.querySelectorAll('#canvas [data-type]').length };
  }, BEISPIELE);
  assert.ok(r.editor, 'Block-Editor auf der Fläche');
  assert.ok(r.inspektor, 'Block-Einstellungen rechts');
  assert.ok(r.bloecke >= 30, 'Blöcke sichtbar: ' + r.bloecke);
  await page.click('#canvas [data-type="core/paragraph"] >> nth=0');
  await page.keyboard.press('End');
  await page.keyboard.type(' plus Test');
  await page.waitForTimeout(500);
  const aus = await page.evaluate(() => window.__sp.buildBlocks());
  assert.match(aus, /plus Test<\/p>/);
  const ung = await page.evaluate((a) => window.PlGutenberg.pruefen(a), aus);
  assert.deepStrictEqual(ung, [], 'Export bleibt gültig');
  assert.deepStrictEqual(E.fehler.filter((f) => !/favicon|fonts\.g|ERR_TUNNEL|ERR_NAME|ERR_INTERNET/.test(f)), []);
});

test('ZUS-37 Rückgängig nach Tippen im Block-Editor stellt den alten Stand her', async () => {
  const r = await page.evaluate(() => { const vorher = window.__sp.buildBlocks(); window.__sp.undo(); return { vorher, nachher: window.__sp.buildBlocks() }; });
  assert.notStrictEqual(r.vorher, r.nachher);
  assert.doesNotMatch(r.nachher, /plus Test/);
  await page.waitForTimeout(200);
  assert.ok(await page.$('#canvas .block-editor-block-list__layout'), 'Editor nach Rückgängig wieder da');
});

test('ZUS-37 Eigene Blöcke (Baupläne aus „Blöcke bauen“, Slider) sind im Block-Editor der App einfügbar und bleiben gültig', async () => {
  const r = await page.evaluate(() => {
    const G = window.PlGutenberg, namen = G.blockTypen().map((t) => t.name);
    const bs = G.erzeuge('scrollplaner-baustein/zeitstrahl', {}, [['core/heading', { content: 'Start', className: 'plb-zeitstrahl__kopf' }]]);
    const sl = G.erzeuge('scrollplaner/slider', { modus: 'manuell' }, [['scrollplaner/folie', {}, [['core/paragraph', { content: 'Folie 1' }]]]]);
    return { namen, bs, sl, fehler: G.pruefen(bs + '\n\n' + sl), gleich: G.normalisieren(bs) === bs && G.normalisieren(sl) === sl,
      css: (document.getElementById('plPluginCss') || {}).textContent || '' };
  });
  for (const n of ['scrollplaner-baustein/zeitstrahl', 'scrollplaner/slider', 'scrollplaner/folie']) assert.ok(r.namen.includes(n), n + ' fehlt');
  assert.deepStrictEqual(r.fehler, []);
  assert.ok(r.gleich, 'Speichern ändert nichts');
  assert.match(r.css, /\.plb-zeitstrahl/, 'Gestaltung des Bauplans geladen');
  assert.match(r.css, /\.spl-editor/, 'Slider-CSS geladen');
});

test('ZUS-37 plugin-bloecke.js ist aktuell (node scripts/plugin-bloecke.js nach Änderungen am Plugin)', () => {
  const { inhalt } = require('../scripts/plugin-bloecke.js');
  assert.strictEqual(fs.readFileSync(path.join(__dirname, '..', 'renderer', 'vendor', 'plugin-bloecke.js'), 'utf8'), inhalt());
});
