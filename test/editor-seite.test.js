// Ganze Seite in der App: Szenen und normale Blöcke (ZUS-13)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());

const SEITE = [
  '<!-- wp:paragraph -->\n<p>Hallo "Welt" &amp; Co</p>\n<!-- /wp:paragraph -->',
  '<!-- wp:heading {"textAlign":"center","style":{"color":{"text":"#aa0000"}}} -->\n<h2 class="wp-block-heading has-text-align-center has-text-color" style="color:#aa0000">Über uns</h2>\n<!-- /wp:heading -->',
  '<!-- wp:paragraph -->\n<p>Mit <strong>fett</strong> und <a href="https://example.org">Link</a></p>\n<!-- /wp:paragraph -->',
  '<!-- wp:image {"id":12,"sizeSlug":"large"} -->\n<figure class="wp-block-image size-large"><img src="https://example.org/a.jpg" alt="A" class="wp-image-12"/></figure>\n<!-- /wp:image -->',
  'SZENE',
  '<!-- wp:columns -->\n<div class="wp-block-columns"><!-- wp:column -->\n<div class="wp-block-column"><!-- wp:paragraph -->\n<p>Spalte</p>\n<!-- /wp:paragraph --></div>\n<!-- /wp:column --></div>\n<!-- /wp:columns -->',
  '<!-- wp:latest-posts /-->',
  '<p>Klassischer Inhalt ohne Block</p>',
];

test('ZUS-13 Seite laden: Szenen und alle anderen Blöcke in Reihenfolge, Zurücksenden ohne Änderung ist Zeichen für Zeichen gleich', async () => {
  const r = await page.evaluate((teile) => {
    const S = window.__sp; S.scenes = null; S.sel = null; S.sample(); S.commit();
    const szene = S.buildBlocks(), roh = teile.map((t) => (t === 'SZENE' ? szene : t)).join('\n\n');
    const items = S.ladeSeite(roh, { page: 5, type: 'page', site: 'https://example.org', ganz: true });
    const keep = S.doc; let aus;
    try { aus = items.map((d) => { S.doc = d; return S.buildBlocks(); }).join('\n\n'); } finally { S.doc = keep; }
    const ohneSzene = (t) => S.teile(t).map((b) => (b.name === 'core/group' && /pl-scene/.test(b.attrs.className || '') ? 'SZENE' : b.raw)).join('\n\n');
    return { roh: ohneSzene(roh), aus: ohneSzene(aus), szeneEls: items[1].els.length, vorher: keep.els.length, arten: items.map((d) => d.kind || 'szene'), bl: items.filter((d) => d.kind).map((d) => d.bl.map((b) => [b.t, b.name || b.text])), links: items.map((d) => d.wp && d.wp.ganz) };
  }, SEITE);
  assert.deepStrictEqual(r.arten, ['bloecke', 'szene', 'bloecke']);
  assert.deepStrictEqual(r.bl[0], [['p', 'Hallo "Welt" & Co'], ['h', 'Über uns'], ['raw', 'core/paragraph'], ['raw', 'core/image']], 'einfache Texte bearbeitbar, alles andere bleibt unverändert');
  assert.deepStrictEqual(r.bl[1], [['raw', 'core/columns'], ['raw', 'core/latest-posts'], ['raw', 'core/freeform']]);
  assert.deepStrictEqual(r.links, [true, true, true]);
  const norm = (s) => s.replace(/&quot;/g, '"');
  assert.strictEqual(norm(r.aus), norm(r.roh), 'alle Blöcke außerhalb der Szene Zeichen für Zeichen unverändert zurück');
  assert.strictEqual(r.szeneEls, r.vorher, 'Szene vollständig');
});

test('ZUS-13 Normale Blöcke in der App: hinzufügen, bearbeiten, verschieben, löschen; Export sind normale Core-Blöcke', async () => {
  await page.evaluate(() => { const S = window.__sp; S.scenes = null; S.sel = null; S.sample(); S.commit(); S.renderAll(); });
  await page.click('#side [data-act="flAdd"]');
  assert.strictEqual(await page.evaluate(() => window.__sp.doc.kind), 'bloecke');
  assert.match(await page.textContent('#tlg'), /Scroll-Animationen für normale Blöcke gibt es im Block-Editor der App/);
  await page.click('[data-add="h"]'); await page.click('[data-add="p"]'); await page.click('[data-add="btn"]');
  await page.click('[data-add="box"]');
  assert.match(await page.textContent('#note'), /Flächen gibt es nur in Szenen/);
  // Absatz auswählen und bearbeiten
  const ids = await page.evaluate(() => window.__sp.doc.bl.map((b) => b.id));
  await page.click(`.fb[data-fb="${ids[1]}"]`);
  await page.fill('#side [data-k="b.text"]', 'Öffnungszeiten:\nMo bis Fr');
  await page.selectOption('#side [data-k="b.al"]', 'center');
  await page.check('#side [data-k="b.colorOn"]');
  await page.fill('#side [data-k="b.color"]', '#225533');
  await page.click('#side [data-act="fbUp"]');
  let out = await page.evaluate(() => window.__sp.buildBlocks());
  assert.match(out, /^<!-- wp:paragraph \{"align":"center","style":\{"color":\{"text":"#225533"\}\}\} -->\n<p class="has-text-align-center has-text-color" style="color:#225533">Öffnungszeiten:<br>Mo bis Fr<\/p>\n<!-- \/wp:paragraph -->/);
  assert.match(out, /<!-- wp:heading -->\n<h2 class="wp-block-heading">Neue Überschrift<\/h2>\n<!-- \/wp:heading -->/);
  assert.match(out, /<!-- wp:buttons -->\n<div class="wp-block-buttons"><!-- wp:button -->\n<div class="wp-block-button"><a class="wp-block-button__link wp-element-button">Mehr erfahren<\/a><\/div>\n<!-- \/wp:button --><\/div>\n<!-- \/wp:buttons -->/);
  assert.ok(!/pl-el|pl-scene|wp:html/.test(out), 'keine Szene, kein HTML-Block');
  // Entf löscht den gewählten Block, Rückgängig holt ihn zurück
  await page.locator('#stage').focus().catch(() => {});
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('Delete');
  assert.strictEqual(await page.evaluate(() => window.__sp.doc.bl.length), 2);
  await page.keyboard.press('Control+z');
  assert.strictEqual(await page.evaluate(() => window.__sp.doc.bl.length), 3);
  // Projektdatei behält den Abschnitt
  const p = await page.evaluate(() => { const S = window.__sp; const j = JSON.stringify(S.projData()); S.loadProject(JSON.parse(j)); return S.scenes.map((d) => d.kind || 'szene'); });
  assert.deepStrictEqual(p, ['szene', 'bloecke']);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-13 Sicherheit: fremde Blöcke aus WordPress laufen in der App nie (abgeschotteter Rahmen ohne Script)', async () => {
  const boese = '<!-- wp:html -->\n<script>window.top.__boese=1</script><img src="x" onerror="window.top.__boese=2"><a href="javascript:window.top.__boese=3">x</a>\n<!-- /wp:html -->';
  await page.evaluate((b) => { const S = window.__sp; const it = S.ladeSeite(b, { page: 1, type: 'page', ganz: true }); S.scenes = it; S.loadProject({ scenes: it, cur: 0 }); S.renderAll(); }, boese);
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => { const f = document.querySelector('#canvas iframe'); return { boese: window.__boese, sandbox: f && f.getAttribute('sandbox'), csp: f && /default-src 'none'/.test(f.srcdoc), pe: f && getComputedStyle(f).pointerEvents, text: document.querySelector('#canvas').textContent }; });
  assert.strictEqual(r.boese, undefined, 'nichts ausgeführt');
  assert.strictEqual(r.sandbox, 'allow-same-origin', 'ohne allow-scripts');
  assert.ok(r.csp, 'Content-Security-Policy im Rahmen');
  assert.strictEqual(r.pe, 'none', 'Links im Rahmen nicht klickbar');
  assert.match(r.text, /core\/html · aus WordPress, dort bearbeiten/);
  // Export gibt den Block unverändert zurück (WordPress filtert selbst nach Rechten)
  assert.ok((await page.evaluate(() => window.__sp.buildBlocks())).includes('<script>window.top.__boese=1</script>'));
});
