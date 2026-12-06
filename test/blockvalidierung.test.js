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
    // ZUS-54: WordPress-Block als freies Element (Liste mit Bild-Block in einer Gruppe)
    add('wp', { name: 'core/list', raw: '<!-- wp:list -->\n<ul class="wp-block-list"><!-- wp:list-item -->\n<li>Eins</li>\n<!-- /wp:list-item --></ul>\n<!-- /wp:list -->\n\n<!-- wp:group {"layout":{"type":"constrained"}} -->\n<div class="wp-block-group"><!-- wp:image -->\n<figure class="wp-block-image"><img src="https://example.org/b.jpg" alt=""/></figure>\n<!-- /wp:image --></div>\n<!-- /wp:group -->' });
    return S.buildBlocks();
  });
  const r = pruefe(out);
  const typen = new Set(r.map((b) => b.name));
  for (const n of ['core/list', 'core/list-item', 'core/group', 'core/heading', 'core/paragraph', 'core/image', 'core/video', 'core/buttons', 'core/button', 'core/html']) assert.ok(typen.has(n), n);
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

test('ZUS-07 Native Block-Einstellungen (Farbe, Hintergrund, Stärke, Ausrichtung, Ecken) sind gültig und bleiben erhalten', { skip }, async () => {
  const out = await E.page.evaluate(() => {
    const S = window.__sp; S.scenes = null; S.sel = null; S.doc.els = [];
    const add = (t, o, st) => { const e = S.mk(t, 100, 100); Object.assign(e, o); Object.assign(e.st, st); S.doc.els.push(e); };
    add('h', { lvl: 1, text: 'Mitte' }, { al: 'center', color: '#112233', bg: '#ffeedd', fw: 800 });
    add('h', { lvl: 2, text: 'Links' }, { al: 'left', bg: '' });
    add('p', { text: 'Rechts' }, { al: 'right', color: '#445566', bg: '#abcdef', fw: 400 });
    add('btn', { text: 'Los', href: 'https://example.org' }, { color: '#ffffff', bg: '#b4532a', rad: 12 });
    add('btn', { text: 'Eckig', href: '' }, { rad: 0 });
    add('box', {}, { bg: '#e5d5c0', rad: 24 }); add('box', {}, { bg: '', rad: 0 }); add('box', {}, { bg: '', rad: 8 });
    add('img', { src: 'https://example.org/b.jpg', alt: 'B' }, { rad: 16 }); add('img', { src: 'https://example.org/c.jpg', alt: 'C' }, { rad: 0 });
    return S.buildBlocks();
  });
  const r = pruefe(out);
  assert.deepStrictEqual(r.filter((b) => !b.valid), [], JSON.stringify(r.filter((b) => !b.valid)).slice(0, 800));
  const h = r.filter((b) => b.name === 'core/heading');
  assert.deepStrictEqual(h[0].style.color, { text: '#112233', background: '#ffeedd' });
  assert.strictEqual(h[0].style.typography.fontWeight, '800');
  assert.strictEqual(h[0].style.typography.textAlign, 'center', 'Ausrichtung übersteht die Migration im aktuellen Gutenberg');
  const p = r.find((b) => b.name === 'core/paragraph');
  assert.strictEqual(p.style.typography.textAlign, 'right');
  assert.deepStrictEqual(r.find((b) => b.name === 'core/button').style.border, { radius: '12px' });
  assert.deepStrictEqual(r.find((b) => b.name === 'core/image').style.border, { radius: '16px' });
});

test('ZUS-12 Angeheftete Szene mit Bühne ist gültig (Gutenberg und Plugin)', { skip }, async () => {
  const [wp, pl] = await E.page.evaluate(() => {
    const S = window.__sp; S.scenes = null; S.sel = null; S.sample(); S.doc.pin = true; S.commit();
    return [S.buildBlocks(), S.buildBlocks(true)];
  });
  for (const out of [wp]) {
    const r = pruefe(out);
    assert.deepStrictEqual(r.filter((b) => !b.valid), []);
    assert.strictEqual(r.filter((b) => b.name === 'core/group').length >= 2, true, 'Szene und Bühne');
  }
  assert.ok(pl.includes('pl-buehne'));
});

test('ZUS-13 Normale Blöcke aus der App sind gültige Core-Blöcke (mit und ohne Einstellungen)', { skip }, async () => {
  const out = await E.page.evaluate(() => {
    const S = window.__sp; S.scenes = null; S.sel = null; S.sample(); S.commit(); S.addFlow();
    S.doc.bl = S.cleanBl([
      { t: 'h', text: 'Schlicht', lvl: 2 }, { t: 'h', text: 'Bunt', lvl: 4, st: { al: 'right', color: '#112233', bg: '#ffeedd', fw: 700 } },
      { t: 'p', text: 'Zeile 1\nZeile 2 & "Zitat" <tag>' }, { t: 'p', text: 'Mitte', st: { al: 'center', fw: 600 } }, { t: 'p', text: 'Nur Hintergrund', st: { bg: '#eeeeee' } },
      { t: 'img', src: 'https://example.org/b.jpg', alt: 'Ein "Bild"' }, { t: 'vid', src: 'https://example.org/v.mp4' },
      { t: 'btn', text: 'Los', href: 'https://example.org/?a=1&b=2' }, { t: 'btn', text: 'Bunt', st: { color: '#ffffff', bg: '#b4532a' } },
    ]);
    return S.buildAll();
  });
  const r = pruefe(out);
  for (const n of ['core/heading', 'core/paragraph', 'core/image', 'core/video', 'core/button']) assert.ok(r.some((b) => b.name === n), n);
  assert.deepStrictEqual(r.filter((b) => !b.valid), [], JSON.stringify(r.filter((b) => !b.valid)).slice(0, 800));
});
