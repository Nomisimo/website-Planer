// Ein Editor: WordPress-Blöcke als freie Elemente in Szenen (ZUS-54)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E, page;
before(async () => {
  E = await editor();
  page = E.page;
  await page.evaluate(() => { window.plMitGutenberg = true; return window.__sp.gbLaden(); });
});
after(() => E && E.close());

async function bloeckeSetzen(liste) {
  await page.waitForFunction(() => window.__sp.wpEd && window.__sp.wpEd.daten());
  await page.evaluate((liste) => {
    const R = window.__sp.wpEd.daten(), B = window.wp.blocks;
    const mk = ([n, a, i]) => B.createBlock(n, a || {}, (i || []).map(mk));
    R.dispatch('core/block-editor').resetBlocks(liste.map(mk));
  }, liste);
  await page.waitForTimeout(100);
}

test('ZUS-54 Block einfügen: Liste als freies Element, Anzeige auf der Fläche, Export gültig, Laden aus WordPress behält den Block', async () => {
  const vorher = await page.evaluate(() => window.__sp.doc.els.length);
  await page.click('#adds [data-add="wp"]');
  await page.waitForSelector('#mbd .wped');
  await bloeckeSetzen([['core/list', {}, [['core/list-item', { content: 'Eins' }], ['core/list-item', { content: 'Zwei' }]]]]);
  await page.click('#wpFertig');
  const e = await page.evaluate(() => { const d = window.__sp.doc, e = d.els[d.els.length - 1]; return { n: d.els.length, type: e.type, name: e.name, raw: e.raw, id: e.id }; });
  assert.strictEqual(e.n, vorher + 1);
  assert.strictEqual(e.type, 'wp'); assert.strictEqual(e.name, 'core/list');
  assert.match(e.raw, /<!-- wp:list -->/);
  // Fläche: Rahmen zeigt die Liste
  await page.waitForFunction((id) => { const f = document.querySelector(`.el[data-id="${id}"] iframe.wpf`); return f && f.contentDocument && /Zwei/.test(f.contentDocument.body.textContent); }, e.id);
  assert.match(await page.textContent('#side'), /Liste/);
  // Export: Gruppe mit Element-Klasse, Block unverändert drin, Gutenberg hält alles für gültig
  const x = await page.evaluate((id) => { const S = window.__sp, html = S.buildBlocks(); return { html, fehler: window.PlGutenberg.pruefen(html), daten: JSON.stringify(S.pack().doc.els.find((o) => o.id === id)) }; }, e.id);
  assert.ok(x.html.includes(`<!-- wp:group {"className":"pl-el pl-e${e.id} pl-wp","layout":{"type":"default"}} -->\n<div class="wp-block-group pl-el pl-e${e.id} pl-wp">\n${e.raw}\n</div>\n<!-- /wp:group -->`));
  assert.deepStrictEqual(x.fehler, []);
  assert.ok(!/Eins/.test(x.daten), 'Inhalt steht im Markup, nicht doppelt in den Daten');
  assert.match(x.html, /img:not\(\.pl-wp img\),/);
  // Laden aus WordPress
  const back = await page.evaluate(({ html, id }) => { const S = window.__sp; S.importText(html); const o = S.doc.els.find((q) => q.id === id); return o && { type: o.type, raw: o.raw, name: o.name }; }, { html: x.html, id: e.id });
  assert.deepStrictEqual(back, { type: 'wp', raw: e.raw, name: 'core/list' });
});

test('ZUS-54 Doppelklick bearbeitet den Block, verschachtelte Gruppen bleiben beim Laden heil, leerer Block wird nicht eingefügt', async () => {
  const id = await page.evaluate(() => { const d = window.__sp.doc; return d.els[d.els.length - 1].id; });
  await page.dblclick(`.el[data-id="${id}"]`, { force: true });
  await page.waitForSelector('#mbd .wped');
  await bloeckeSetzen([['core/group', {}, [['core/group', {}, [['core/paragraph', { content: 'Innen' }]]], ['core/quote', {}, [['core/paragraph', { content: 'Zitat' }]]]]]]);
  await page.click('#wpFertig');
  const r = await page.evaluate((id) => { const S = window.__sp, o = S.doc.els.find((q) => q.id === id); const html = S.buildBlocks(); return { raw: o.raw, name: o.name, innen: S.wpInnen(html, id), fehler: window.PlGutenberg.pruefen(html) }; }, id);
  assert.strictEqual(r.name, 'core/group');
  assert.strictEqual(r.innen, r.raw);
  assert.deepStrictEqual(r.fehler, []);
  // Rückgängig nimmt die Änderung zurück
  await page.keyboard.press('Control+z');
  assert.match(await page.evaluate((id) => window.__sp.doc.els.find((q) => q.id === id).raw, id), /wp:list/);
  // leer einfügen: nichts bleibt
  const n = await page.evaluate(() => window.__sp.doc.els.length);
  await page.click('#adds [data-add="wp"]');
  await page.waitForSelector('#mbd .wped');
  await page.click('#wpFertig');
  assert.strictEqual(await page.evaluate(() => window.__sp.doc.els.length), n);
  assert.deepStrictEqual(E.fehler.filter((f) => !/Blocked script execution/.test(f)), []);
});
