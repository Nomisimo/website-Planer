// Import von Gutenberg-Code und Projektdatei, reiner Text, Schutz vor eingeschleustem HTML (FA-43, FA-44, FA-47, NFA-02)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E, page, beispiel;
before(async () => {
  E = await editor(); page = E.page;
  beispiel = await page.evaluate(() => { const S = window.__sp; S.sel = null; S.sample(); S.commit(); S.renderAll(); return { out: S.buildBlocks(), doc: JSON.parse(JSON.stringify(S.doc)) }; });
});
after(() => E && E.close());
async function importiere(text) {
  await page.click('#openIm');
  await page.fill('#imTa', text);
  await page.click('#imGo');
  const msg = await page.textContent('#imMsg'), bad = await page.locator('#imMsg.bad').count();
  await page.click('#mClose');
  return { msg, bad, doc: await page.evaluate(() => JSON.parse(JSON.stringify(window.__sp.doc))) };
}
const blockVon = (out, id) => { const i = out.indexOf(`pl-e${id}"`); const a = out.lastIndexOf('<!-- wp:', i), b = out.indexOf('<!-- /wp:', i); return out.slice(a, out.indexOf('-->', b) + 3); };

test('FA-43 Import: Inhalte aus dem Markup, Layout/Animation aus pl-data, gelöschte fallen weg, neue unten angefügt', async () => {
  const d = beispiel.doc, [h1, t1, b1, i1] = d.els;
  let s = beispiel.out
    .replace('Keramik, die man in der Hand spürt.', 'In WordPress geändert')
    .replace(blockVon(beispiel.out, t1.id), '')
    .replace('alt="Terrakotta-Vase"', 'alt="Neue Vase"').replace(/src="data:image\/svg[^"]*"/, 'src="https://example.org/vase.jpg"')
    .replace('>Kollektion ansehen<', '>Zum Shop<');
  s = s.replace('<!-- wp:html -->', '<!-- wp:paragraph -->\n<p>Neu aus WordPress</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:html -->');
  const r = await importiere(s);
  assert.strictEqual(r.bad, 0);
  assert.strictEqual(r.msg, `${d.els.length} Elemente übernommen, 1 neue aus WordPress unten angefügt, 1 in WordPress gelöschte entfernt.`);
  const by = (id) => r.doc.els.find((e) => e.id === id);
  assert.strictEqual(by(h1.id).text, 'In WordPress geändert');
  assert.deepStrictEqual([by(h1.id).d, by(h1.id).kf], [h1.d, h1.kf], 'Layout und Animation aus pl-data');
  assert.strictEqual(by(t1.id), undefined, 'gelöscht');
  assert.deepStrictEqual([by(i1.id).alt, by(i1.id).src], ['Neue Vase', 'https://example.org/vase.jpg']);
  assert.strictEqual(by(b1.id).text, 'Zum Shop');
  const neu = r.doc.els.at(-1);
  assert.deepStrictEqual([neu.type, neu.text], ['p', 'Neu aus WordPress']);
  assert.ok(neu.d.y > Math.max(...r.doc.els.slice(0, -1).map((e) => e.d.y)), 'unten angefügt');
  // ganze Seite mit anderen Blöcken drumherum geht auch, fremde Absätze außerhalb der Szene werden ignoriert
  const r2 = await importiere('<!-- wp:paragraph -->\n<p>Intro außerhalb</p>\n<!-- /wp:paragraph -->\n\n' + beispiel.out);
  assert.strictEqual(r2.msg, `${d.els.length} Elemente übernommen.`);
  const r3 = await importiere('<p>gar keine Szene</p>');
  assert.deepStrictEqual([r3.bad, r3.msg], [1, 'Keine Website-Planer-Szene gefunden. Bitte den Code aus dem Code-Editor von WordPress einfügen.']);
});

test('FA-44 Import einer Projektdatei mit und ohne Hülle {app, v, doc}', async () => {
  const d = { ...beispiel.doc, name: 'Mit Hülle' };
  let r = await importiere(JSON.stringify({ app: 'scrollplaner', v: 1, doc: d }));
  assert.strictEqual(r.msg, `Projekt „Mit Hülle“ mit ${d.els.length} Elementen geladen.`);
  r = await importiere(JSON.stringify({ ...d, name: 'Ohne Hülle' }));
  assert.strictEqual(r.doc.name, 'Ohne Hülle');
  assert.strictEqual(r.doc.els.length, d.els.length);
});

test('FA-47 NFA-02 Inline-Formatierung wird reiner Text, eingeschleustes HTML wird nie ausgeführt, Werte geprüft', async () => {
  const h1 = beispiel.doc.els[0];
  const boese = '&lt;img src=x onerror="window.__hack=1"&gt;';
  let s = beispiel.out.replace('Keramik, die man in der Hand spürt.', `<strong>Fett</strong> und <a href="https://x.org">Link</a> ${boese}<img src=x onerror="window.__hack=2">`);
  const r = await importiere(s);
  const t = r.doc.els.find((e) => e.id === h1.id).text;
  assert.strictEqual(t, 'Fett und Link <img src=x onerror="window.__hack=1">');
  await page.waitForTimeout(200);
  assert.strictEqual(await page.evaluate(() => window.__hack), undefined, 'nichts ausgeführt');
  assert.strictEqual(await page.locator('#canvas img[src="x"]').count(), 0, 'kein eingeschleustes Element auf der Fläche');
  assert.match(await page.locator(`.el[data-id="${h1.id}"]`).innerHTML(), /&lt;img src=x/);
  // Projektdatei mit bösartigen Werten
  const d = JSON.parse(JSON.stringify(beispiel.doc));
  Object.assign(d.els[0], { id: 'a"><script>', text: '<b>x</b>' });
  d.els[0].st.color = 'red;background:url(https://evil)';
  d.els[0].d.x = 'NaN"><img>';
  d.bg = '#fff;}</style><script>window.__hack=3</script>';
  const r2 = await importiere(JSON.stringify(d));
  const e = r2.doc.els[0];
  assert.match(e.id, /^[a-z0-9]+$/i);
  assert.match(e.st.color, /^#[0-9a-f]{3,8}$/i);
  assert.strictEqual(typeof e.d.x, 'number');
  assert.match(r2.doc.bg, /^#[0-9a-f]{3,8}$/i);
  assert.strictEqual(e.text, '<b>x</b>', 'bleibt Text');
  const out = await page.evaluate(() => window.__sp.buildBlocks());
  assert.ok(!out.includes('evil') && !out.includes('__hack=3') && !out.includes('<b>x</b>'), 'nichts davon im Export');
  assert.deepStrictEqual(E.fehler.filter((f) => !/ERR_FILE_NOT_FOUND|net::/.test(f)), []);
});
