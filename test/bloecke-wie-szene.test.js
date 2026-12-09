// Blöcke wie Szenen bauen (ZUS-131 bis ZUS-134): eine Szene wird ein wiederverwendbarer WordPress-Block (wp_block),
// Inhalte je Einsatz änderbar (Vorlagen-Überschreibung), Block im Scroll-Editor wieder einfügen, eigenes Fenster „Blöcke“.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { editor } = require('./hilfe');
const wpjs = require('../wp');
const { start } = require('./mockwp');

const TOOL = path.join(__dirname, '..', 'tools', 'blockpruefung');
const da = fs.existsSync(path.join(TOOL, 'node_modules', '@wordpress', 'blocks'));
const skipBp = da ? false : (process.env.CI ? false : 'tools/blockpruefung nicht installiert (npm ci --prefix tools/blockpruefung)');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-bl-'));
function pruefe(markup) {
  const f = path.join(tmp, 'x.html'); fs.writeFileSync(f, markup);
  return JSON.parse(execFileSync(process.execPath, [path.join(TOOL, 'pruefe.cjs'), f], { encoding: 'utf8', maxBuffer: 64 << 20 }).trim().split('\n').pop());
}

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());

// Szene mit allen Inhalten, die WordPress je Einsatz überschreiben kann
async function szene() {
  return page.evaluate(() => {
    const S = window.__sp; S.sel = null; S.scenes = null; S.blank();
    const add = (t, o) => { const e = S.mk(t, 100, 100); Object.assign(e, o); S.doc.els.push(e); return e.id; };
    const ids = [add('h', { lvl: 2, text: 'Titel' }), add('p', { text: 'Text' }), add('p', { text: 'Noch ein Text' }), add('img', { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: 'Bild' }), add('btn', { text: 'Los', href: 'https://example.org/' }), add('box', {})];
    S.commit(); return ids;
  });
}

test('ZUS-133 Block-Export: Überschrift, Text, Bild, Button bekommen Name + pattern-overrides, sonst gleiches Markup', async () => {
  const ids = await szene();
  const [normal, vl, plNormal, plVl] = await page.evaluate(() => { const S = window.__sp; return [S.buildBlocks(), S.buildBlocksVL(), S.buildBlocks(true), S.buildBlocksVL(true)]; });
  assert.ok(!normal.includes('pattern-overrides'), 'Seiten-Export unverändert');
  const meta = [...vl.matchAll(/"metadata":\{"bindings":\{"__default":\{"source":"core\/pattern-overrides"\}\},"name":"([^"]+)"\}/g)].map((m) => m[1]);
  assert.deepStrictEqual(meta, ['Überschrift ' + ids[0], 'Text ' + ids[1], 'Text ' + ids[2], 'Bild ' + ids[3], 'Button ' + ids[4]], 'Namen eindeutig und mit Element-ID (stabil)');
  const ohne = (s) => s.replace(/"metadata":\{"bindings":\{"__default":\{"source":"core\/pattern-overrides"\}\},"name":"[^"]+"\},?/g, '');
  assert.strictEqual(ohne(vl), normal, 'nur der Block-Kommentar ändert sich');
  assert.strictEqual(ohne(plVl), plNormal, 'auch im Plugin-Format');
  // Der Block-Editor-Export (Abschnitt mit normalen Blöcken) bleibt unberührt
  assert.strictEqual(await page.evaluate(() => { const S = window.__sp; return typeof S.buildBlocksVL; }), 'function');
});

test('ZUS-133 Block-Export ist im Block-Editor gültig (Vorlagen-Überschreibung)', { skip: skipBp }, async () => {
  await szene();
  const out = await page.evaluate(() => window.__sp.buildBlocksVL());
  const r = pruefe(out);
  assert.deepStrictEqual(r.filter((b) => !b.valid || b.migrated), []);
  assert.ok(r.some((b) => b.name === 'core/heading'));
});

test('ZUS-131 wp.js: Szene als Block (wp_block) anlegen, veröffentlicht, auflisten, laden, ändern', async () => {
  const W = await start();
  try {
    const c = wpjs.client({ url: W.url, user: 'anna', pass: 'abcd abcd abcd abcd' });
    const block = '<!-- wp:group {"className":"pl-scene pl-sab1"} -->\n<div class="wp-block-group pl-scene pl-sab1"><!-- wp:html --><script type="application/json" class="pl-data">{}</script><!-- /wp:html --></div>\n<!-- /wp:group -->';
    const r = await c.push({ type: 'wp_block', title: 'Glas-Slider', block, sceneId: 'ab1' });
    assert.strictEqual(r.created, true); assert.strictEqual(r.type, 'wp_block');
    assert.strictEqual(W.blocks[r.id].status, 'publish', 'Blöcke sind sofort nutzbar, kein Entwurf');
    assert.strictEqual(W.pages[r.id], undefined, 'nicht als Seite');
    const l = await c.pages('wp_block');
    assert.deepStrictEqual(l.map((b) => [b.id, b.title, b.hasScene, b.type]), [[r.id, 'Glas-Slider', true, 'wp_block']]);
    const p = await c.pull(r.id, 'wp_block');
    assert.ok(p.raw.includes('pl-sab1'));
    await c.push({ pageId: r.id, type: 'wp_block', block: block.replace('{}', '{"v":2}'), sceneId: 'ab1' });
    assert.ok(W.blocks[r.id].content.raw.includes('{"v":2}'), 'Senden ersetzt die Szene im Block');
    assert.strictEqual(wpjs.typ('wp_block'), 'wp_block'); assert.strictEqual(wpjs.typ('irgendwas'), 'page');
  } finally { W.srv.close(); }
});

test('ZUS-132 Block im Scroll-Editor einfügen: Kopie als Szene hinter der aktuellen, neue Szenen-ID, gehört zur Seite', async () => {
  await szene();
  const r = await page.evaluate(async () => {
    const S = window.__sp;
    const raw = S.buildBlocksVL(), altId = S.doc.id;
    // aktuelle Szene gehört zu einer Seite; der Block kommt aus WordPress (NB nachgebaut)
    S.doc.wp = { page: 7, type: 'page', title: 'Startseite', site: 'https://x.test', ganz: true };
    window.__nbAlt = window.planer;
    const ok = await S.blockEinfuegenMit({ pull: async () => ({ raw, title: 'Glas-Slider', link: '', mod: '' }) }, 42);
    return { ok, n: S.scenes.length, cur: S.cur, name: S.doc.name, id: S.doc.id, altId, wp: S.doc.wp, els: S.doc.els.length, texte: S.doc.els.map((e) => e.text || e.alt || '') };
  });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.n, 2); assert.strictEqual(r.cur, 1, 'hinter der aktuellen Szene');
  assert.strictEqual(r.name, 'Glas-Slider');
  assert.notStrictEqual(r.id, r.altId, 'neue Szenen-ID');
  assert.strictEqual(r.wp.page, 7, 'gehört zur Seite der aktuellen Szene');
  assert.strictEqual(r.els, 6);
  assert.deepStrictEqual(r.texte.slice(0, 5), ['Titel', 'Text', 'Noch ein Text', 'Bild', 'Los']);
});

test('ZUS-134 Fenster „Blöcke“: eigener Zwischenspeicher, neue Szenen sind Blöcke, Leiste zeigt „Block:“', async () => {
  const p2 = await E.ctx.newPage();
  try {
    await p2.goto('file://' + path.join(__dirname, '..', 'renderer', 'index.html') + '?bereich=bloecke');
    await p2.waitForFunction(() => window.__sp && document.querySelector('#canvas'));
    const r = await p2.evaluate(() => { const S = window.__sp; return { b: S.BEREICH, name: S.doc.name, block: S.istBlock(), els: S.doc.els.length, ziel: S.doc.ziel }; });
    assert.deepStrictEqual(r, { b: 'bloecke', name: 'Neuer Block', block: true, els: 0, ziel: 'block' });
    assert.strictEqual(await p2.textContent('#seiteLbl'), 'Block: Neuer Block');
    assert.ok(await p2.evaluate(() => document.body.classList.contains('bereich-block')));
    // Zwischenspeicher getrennt: das Seiten-Fenster behält seine Szene
    await p2.evaluate(() => { const S = window.__sp; S.doc.name = 'Glas'; S.commit(); });
    const keys = await p2.evaluate(() => Object.keys(localStorage).filter((k) => /^scrollplaner-v1/.test(k)).sort());
    assert.ok(keys.includes('scrollplaner-v1-bloecke'));
    assert.notStrictEqual(await page.evaluate(() => window.__sp.doc.name), 'Glas');
    // ziel bleibt beim Speichern/Laden erhalten
    const z = await p2.evaluate(() => { const S = window.__sp; const d = JSON.parse(JSON.stringify(S.projData())); S.loadProject(d); return S.doc.ziel; });
    assert.strictEqual(z, 'block');
  } finally { await p2.close(); }
  assert.ok(await page.evaluate(() => !window.__sp.BEREICH), 'Hauptfenster bleibt Seiten');
  assert.deepStrictEqual(E.fehler, []);
});
