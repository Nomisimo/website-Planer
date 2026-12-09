// Ende-zu-Ende (ZUS-131, ZUS-132, ZUS-134): Fenster „Blöcke“ parallel zum Seiten-Fenster, Block wie eine Szene bauen,
// als WordPress-Block anlegen, im Seiten-Fenster als Szene einfügen.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { startApp } = require('./app');

let A;
before(async () => { A = await startApp({ wordpress: true }); });
after(() => A && A.close());

const fertig = (w) => w.waitForFunction(() => /Als Block angelegt|Block gesendet|Gesendet|Fehler|nicht|Bitte/.test(document.querySelector('#wpMsg')?.textContent || ''), null, { timeout: 20000 });

test('ZUS-134 Menü „Blöcke bauen …“ öffnet ein zweites Fenster mit demselben Editor, beide bleiben benutzbar', async () => {
  const { app, w, wp } = A;
  // zuerst im Seiten-Fenster verbinden
  await A.menu('wp');
  await w.fill('#wpUrl', wp.url); await w.fill('#wpUser', 'anna'); await w.fill('#wpPass', 'abcd abcd abcd abcd');
  await w.click('#wpGo'); await w.waitForSelector('#wpKind');
  await w.click('#mClose');
  const seitenName = await w.evaluate(() => window.__sp.doc.name);

  const neu = app.waitForEvent('window');
  await app.evaluate(({ Menu }) => { const finde = (m) => { for (const i of m.items) { if (i.label === 'Blöcke bauen …') return i; if (i.submenu) { const x = finde(i.submenu); if (x) return x; } } }; finde(Menu.getApplicationMenu()).click(); });
  const b = await neu;
  b.on('pageerror', (e) => A.fehler.push('BLOCK ' + e.message));
  await b.waitForFunction(() => window.__sp && document.querySelector('#canvas'));
  assert.strictEqual(await b.evaluate(() => window.__sp.BEREICH), 'bloecke');
  assert.strictEqual(await b.evaluate(() => document.title), 'Blöcke: Neuer Block – Website Planer');
  assert.strictEqual(await b.evaluate(() => window.__sp.doc.name), 'Neuer Block');
  // ein zweiter Aufruf öffnet kein drittes Fenster
  await app.evaluate(({ Menu }) => { const finde = (m) => { for (const i of m.items) { if (i.label === 'Blöcke bauen …') return i; if (i.submenu) { const x = finde(i.submenu); if (x) return x; } } }; finde(Menu.getApplicationMenu()).click(); });
  assert.strictEqual(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length), 2);
  // Seiten-Fenster unverändert
  assert.strictEqual(await w.evaluate(() => window.__sp.doc.name), seitenName);
  A.block = b;
});

test('ZUS-131 Im Fenster „Blöcke“ bauen und als Block in WordPress anlegen', async () => {
  const b = A.block, { wp } = A;
  await b.evaluate(() => { const S = window.__sp; const e = S.mk('h', 100, 100); e.text = 'Glas-Titel'; S.doc.els.push(e); S.doc.name = 'Glas-Slider'; S.commit(); S.renderAll(); });
  await b.evaluate(() => window.__sp.speichernDialog());
  await b.waitForSelector('#spd [data-sp="web"]');
  assert.match(await b.textContent('#spd [data-sp="web"]'), /neuen Block an/);
  assert.strictEqual(await b.locator('#spd [data-sp="pub"]').count(), 0, 'Blöcke haben keinen Status');
  await b.click('#spd [data-sp="web"]');
  await fertig(b);
  assert.match(await b.textContent('#wpMsg'), /^Als Block angelegt: „Glas-Slider“/);
  const ids = Object.keys(wp.blocks);
  assert.strictEqual(ids.length, 1);
  const x = wp.blocks[ids[0]];
  assert.strictEqual(x.status, 'publish');
  assert.ok(x.content.raw.includes('core/pattern-overrides') && x.content.raw.includes('Glas-Titel'));
  assert.deepStrictEqual(await b.evaluate(() => ({ t: window.__sp.doc.wp.type, l: document.querySelector('#seiteLbl').textContent })), { t: 'wp_block', l: 'Block: Glas-Slider' });
  await b.click('#mClose');
  A.blockId = +ids[0];
});

test('ZUS-132 Im Seiten-Fenster: WordPress → Blöcke → „Als Szene einfügen“', async () => {
  const { w } = A;
  const vorher = await w.evaluate(() => window.__sp.scenes.length);
  await A.menu('wp'); await w.waitForSelector('#wpKind');
  await w.click('#wpKind [data-k="wp_block"]');
  await w.waitForSelector(`#wpList [data-ein="${A.blockId}"]`);
  assert.match(await w.textContent('#wpList'), /Glas-Slider/);
  await w.click(`#wpList [data-ein="${A.blockId}"]`);
  await w.waitForFunction((n) => window.__sp.scenes.length === n + 1, vorher);
  const r = await w.evaluate(() => ({ name: window.__sp.doc.name, h: window.__sp.doc.els.map((e) => e.text) }));
  assert.strictEqual(r.name, 'Glas-Slider');
  assert.deepStrictEqual(r.h, ['Glas-Titel']);
  await A.shot('bloecke-als-szene');
  assert.deepStrictEqual(A.fehler, []);
});
