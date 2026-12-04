// Block-Validierung wie im WordPress-Block-Editor (FA-41): @wordpress/blocks + Core-Blöcke in tools/blockpruefung.
// Einmalig: npm ci --prefix tools/blockpruefung   (in der CI immer; lokal ohne Installation wird der Test übersprungen)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { editor } = require('./hilfe');

const TOOL = path.join(__dirname, '..', 'tools', 'blockpruefung');
const da = fs.existsSync(path.join(TOOL, 'node_modules', '@wordpress', 'blocks'));
const skip = da ? false : (process.env.CI ? false : 'tools/blockpruefung nicht installiert (npm ci --prefix tools/blockpruefung)');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-bv-'));
function pruefe(markup) {
  const f = path.join(tmp, 'x.html'); fs.writeFileSync(f, markup);
  return JSON.parse(execFileSync(process.execPath, [path.join(TOOL, 'pruefe.cjs'), f], { encoding: 'utf8', maxBuffer: 64 << 20 }).trim().split('\n').pop());
}

let E;
before(async () => { if (!skip) E = await editor(); });
after(() => E && E.close());

test('FA-41 Exportierte Blöcke sind im Block-Editor gültig (keine Meldung „unerwarteter oder ungültiger Inhalt“)', { skip }, async () => {
  // Gegenprobe: der Prüfer erkennt ungültige Blöcke
  const kaputt = pruefe('<!-- wp:image -->\n<figure><img src="a.jpg"/></figure>\n<!-- /wp:image -->');
  assert.strictEqual(kaputt[0].valid, false, 'Gegenprobe muss ungültig sein');
  // Beispiel plus alle Varianten: H1–H3, Text mit Zeilenumbruch und Sonderzeichen, Button mit/ohne Link, Bild, Video in allen drei Arten, Fläche
  const out = await E.page.evaluate(() => {
    const S = window.__sp; S.sel = null; S.sample();
    const add = (t, o) => { const e = S.mk(t, 100, 3000); Object.assign(e, o); S.doc.els.push(e); };
    add('h', { lvl: 1, text: 'Eins & „zwei“ <drei>' }); add('h', { lvl: 3, text: 'Drei' });
    add('p', { text: 'Zeile 1\nZeile 2 mit "Anführung" & Ampersand' });
    add('btn', { text: 'Ohne Link', href: '' }); add('btn', { text: 'Mit Link', href: 'https://example.org/?a=1&b=2' });
    add('img', { src: 'https://example.org/bild.jpg', alt: 'Ein "Bild"' });
    for (const vmode of ['scroll', 'loop', 'controls']) add('vid', { src: 'https://example.org/v.mp4', vmode });
    add('box', {});
    return S.buildBlocks();
  });
  const r = pruefe(out);
  const typen = new Set(r.map((b) => b.name));
  for (const n of ['core/group', 'core/heading', 'core/paragraph', 'core/image', 'core/video', 'core/buttons', 'core/button', 'core/html']) assert.ok(typen.has(n), n);
  const schlecht = r.filter((b) => !b.valid || b.migrated);
  assert.deepStrictEqual(schlecht, [], JSON.stringify(schlecht).slice(0, 800));
});

test('FA-65 Alle Szenen untereinander sind gültige Blöcke (Gutenberg und Plugin)', { skip }, async () => {
  const [wp, pl] = await E.page.evaluate(() => {
    const S = window.__sp; S.scenes = null; S.sample(); S.commit(); S.addScene(); S.sample(); S.commit();
    return [S.buildAll(), S.buildAll(true)];
  });
  const r = pruefe(wp);
  assert.strictEqual(r.filter((b) => b.name === 'core/html').length, 2, 'ein Laufzeit-Block je Szene');
  assert.deepStrictEqual(r.filter((b) => !b.valid || b.migrated), []);
  assert.strictEqual((pl.match(/<!-- wp:scrollplaner\/szene /g) || []).length, 2);
});
