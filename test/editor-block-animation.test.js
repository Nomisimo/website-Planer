// Ebenen-Manager (ZUS-46) und Scroll-Animation für normale Blöcke (ZUS-45) im Block-Editor der App
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync, execFileSync } = require('child_process');
const { editor } = require('./hilfe');

const PLUGIN = path.join(__dirname, '..', 'wordpress-plugin', 'scrollplaner');
let E, page;
const GRUPPE = '<!-- wp:heading -->\n<h2 class="wp-block-heading">Titel</h2>\n<!-- /wp:heading -->\n\n<!-- wp:paragraph -->\n<p>Ein Absatz zum Animieren</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:group {"layout":{"type":"constrained"}} -->\n<div class="wp-block-group"><!-- wp:paragraph -->\n<p>Innen eins</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:paragraph -->\n<p>Innen zwei</p>\n<!-- /wp:paragraph --></div>\n<!-- /wp:group -->';
before(async () => {
  E = await editor();
  page = E.page;
  await page.evaluate(() => { window.plMitGutenberg = true; return window.__sp.gbLaden(); });
  await page.evaluate((html) => {
    const S = window.__sp; S.scenes = null; S.sel = null;
    S.doc = S.ladeSeite(html, { page: 7, type: 'page', site: 'https://example.org', ganz: true })[0];
    S.commit(); S.renderAll();
  }, GRUPPE);
  await page.waitForSelector('#tlg .tn.eb');
});
after(() => E && E.close());

const md = () => page.evaluate(async () => { await new Promise((ok) => setTimeout(ok, 400)); return window.__sp.buildBlocks(); });
const zeile = (text) => page.locator('#tlg .tn.eb', { hasText: text });
const kfs = () => page.evaluate(() => { const m = /<!-- wp:scrollplaner\/animation (\{.*?\}) \/-->/.exec(window.__sp.gbInst.ed.html()); return m ? JSON.parse(m[1]).k : null; });

test('ZUS-46 Ebenen: alle Blöcke verschachtelt in der Timeline, einklappbar, Klick wählt den Block', async () => {
  const namen = await page.$$eval('#tlg .tn.eb .ebn', (n) => n.map((x) => x.textContent));
  assert.deepStrictEqual(namen, ['Überschrift: Titel', 'Absatz: Ein Absatz zum Animieren', 'Gruppe', 'Absatz: Innen eins', 'Absatz: Innen zwei']);
  await page.click('#tlg [data-eb]');
  assert.strictEqual(await page.locator('#tlg .tn.eb').count(), 3, 'Gruppe eingeklappt');
  await page.click('#tlg [data-eb]');
  await zeile('Innen zwei').click();
  assert.ok(await page.evaluate(() => { const S = window.__sp.gbInst.ed.daten().select('core/block-editor'); return S.getBlock(S.getSelectedBlockClientId()).attributes.content.toString() === 'Innen zwei'; }));
});

test('ZUS-46 Doppelklick benennt eine Ebene um; Name steht im Block (metadata.name) und bleibt gültig', async () => {
  await zeile('Innen eins').dblclick();
  await page.fill('#tlg .ebin', 'Einleitung'); await page.press('#tlg .ebin', 'Enter');
  assert.ok(await zeile('Einleitung').count());
  const aus = await md();
  assert.match(aus, /<!-- wp:paragraph \{"metadata":\{"name":"Einleitung"\}\} -->\n<p>Innen eins<\/p>/);
  assert.deepStrictEqual(await page.evaluate((h) => window.PlGutenberg.pruefen(h), aus), []);
  // leer = Name entfernen
  await zeile('Einleitung').dblclick(); await page.fill('#tlg .ebin', ''); await page.press('#tlg .ebin', 'Enter');
  assert.ok(await zeile('Absatz: Innen eins').count());
});

test('ZUS-45 Scroll-Animation hinzufügen: Markierung vor dem Block (auch in einer Gruppe), gültig, Spur in den Ebenen', async () => {
  await zeile('Ein Absatz zum Animieren').click();
  await page.waitForSelector('#faSec [data-fa="neu"]');
  await page.click('#faSec [data-fa="neu"]');
  const aus = await md();
  assert.match(aus, /<!-- wp:scrollplaner\/animation \{"k":\[\{"t":0,"o":0,"x":0,"y":60,"s":1,"r":0,"e":0\},\{"t":0\.3,"o":1,"x":0,"y":0,"s":1,"r":0,"e":0\}\]\} \/-->\n\n<!-- wp:paragraph -->\n<p>Ein Absatz zum Animieren/);
  const r = await page.evaluate((h) => ({ f: window.PlGutenberg.pruefen(h), g: window.PlGutenberg.normalisieren(h) === h }), aus);
  assert.deepStrictEqual(r.f, []); assert.ok(r.g, 'Zeichen für Zeichen gleich');
  assert.strictEqual(await page.locator('#tlg .fkf').count(), 2);
  assert.strictEqual(await zeile('Ein Absatz').locator('.fa-i').count(), 1);
  // in der Gruppe
  await zeile('Innen zwei').click(); await page.click('#faSec [data-fa="neu"]');
  assert.match(await md(), /Innen eins<\/p>\n<!-- \/wp:paragraph -->\n\n<!-- wp:scrollplaner\/animation \{"k":\[[^\]]*\]\} \/-->\n\n<!-- wp:paragraph -->\n<p>Innen zwei/);
  await page.click('#faSec [data-fa="weg"]');
});

test('ZUS-45 Abspielkopf zeigt die Animation; Keyframe ziehen, Werte, Keyframe am Abspielkopf', async () => {
  await zeile('Ein Absatz zum Animieren').click();
  const op = async (p) => { await page.evaluate((p) => window.__sp.setP(p), p); return page.evaluate(() => { const S = window.__sp.gbInst.ed.daten().select('core/block-editor'), o = S.getBlockOrder(); return +document.querySelector(`[data-block="${o[2]}"]`).style.opacity; }); };
  assert.strictEqual(await op(0), 0); assert.strictEqual(await op(0.5), 1);
  const tr = await page.locator('#tlg .tt[data-m]').first().boundingBox(), d = await page.locator('#tlg .fkf[data-i="1"]').boundingBox();
  await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2); await page.mouse.down();
  await page.mouse.move(tr.x + 8 + 0.5 * (tr.width - 16), d.y + d.height / 2, { steps: 5 }); await page.mouse.up();
  let k = await kfs(); assert.ok(Math.abs(k[1].t - 0.5) < 0.02, 'gezogen: ' + k[1].t);
  await page.click('#tlg .fkf[data-i="0"]');
  await page.fill('#faSec [data-k="fk.x"]', '-120'); await page.press('#faSec [data-k="fk.x"]', 'Tab');
  k = await kfs(); assert.strictEqual(k[0].x, -120);
  await page.evaluate(() => window.__sp.setP(0.8)); await page.click('#faSec [data-fa="kf"]');
  k = await kfs(); assert.deepStrictEqual(k.map((x) => x.t), [0, k[1].t, 0.8]);
});

test('ZUS-45 Rechtsklick auf einen Block-Keyframe: Kurven-Editor, Kurve landet im Block', async () => {
  await page.click('#tlg .fkf[data-i="0"]', { button: 'right' });
  await page.waitForSelector('#kurve'); await page.click('#kurve [data-kp="6"]'); await page.keyboard.press('Escape');
  assert.deepStrictEqual((await kfs())[0].c, [0.34, 1.56, 0.64, 1]);
});

test('ZUS-45 Vorschau: Block blendet relativ zu seiner Lage ein; Entfernen löscht die Markierung', async () => {
  await page.evaluate(() => { const S = window.__sp, D = S.gbInst.ed.daten(), m = D.select('core/block-editor').getBlocks().find((b) => b.name === 'scrollplaner/animation');
    D.dispatch('core/block-editor').updateBlockAttributes(m.clientId, { k: [{ t: 0, o: 0, x: 0, y: 0, s: 1, r: 0, e: 0 }, { t: 1, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0 }] }); });
  await md();
  await page.click('#openPv'); await page.waitForSelector('#pvs .pl-anim', { state: 'attached' });
  const r = await page.evaluate(() => { const pv = document.querySelector('#pvs'), n = document.querySelector('#pvs .pl-anim').nextElementSibling, a = n.getBoundingClientRect(), b = pv.getBoundingClientRect(), top = a.top - b.top, vh = pv.clientHeight;
    return { o: +n.style.opacity, soll: Math.max(0, Math.min(1, (vh - top) / (vh + a.height))) }; });
  assert.ok(r.o > 0 && Math.abs(r.o - r.soll) < 0.02, JSON.stringify(r));
  await page.click('#mClose');
  await zeile('Ein Absatz zum Animieren').click();
  await page.click('#faSec [data-fa="weg"]');
  assert.ok(!(await md()).includes('scrollplaner/animation'));
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-45 Plugin: Block scrollplaner/animation registriert, Server prüft Keyframes und gibt nur JSON aus', { skip: spawnSync('php', ['-v']).status === 0 || process.env.CI ? false : 'php fehlt' }, () => {
  const bj = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'animation', 'block.json'), 'utf8'));
  assert.strictEqual(bj.name, 'scrollplaner/animation'); assert.ok(bj.attributes.k);
  assert.match(fs.readFileSync(path.join(PLUGIN, 'scrollplaner.php'), 'utf8'), /require_once __DIR__ \. '\/animation\/animation\.php';/);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sp-anim-')), 'x.php');
  fs.writeFileSync(f, `<?php
define('ABSPATH', '/'); define('SCROLLPLANER_VERSION', 'x');
$GLOBALS['enq'] = array();
function add_action() {} function add_filter() {} function wp_json_encode($d, $o = 0) { return json_encode($d, $o); }
function wp_enqueue_script($h) { $GLOBALS['enq'][] = $h; }
require ${JSON.stringify(path.join(PLUGIN, 'animation', 'animation.php'))};
$in = json_decode(file_get_contents('php://stdin'), true);
echo json_encode(array('html' => scrollplaner_animation_render($in), 'leer' => scrollplaner_animation_render(array('k' => 'x')), 'enq' => $GLOBALS['enq']));`);
  const r = JSON.parse(execFileSync('php', [f], { input: JSON.stringify({ k: [{ t: 2, o: 5, x: 'böse', y: 1e9, s: 1, r: 0, e: 9, c: [5, 1, 0, 9] }, { t: 0, o: 0, x: 10, y: 0, s: 1, r: 0, e: 1, extra: '<script>' }] }), encoding: 'utf8' }));
  const m = /^<script type="application\/json" class="pl-anim">(.*)<\/script>$/.exec(r.html);
  assert.ok(m, r.html);
  assert.ok(!/<script>|extra|böse/.test(m[1]));
  const k = JSON.parse(m[1]).k;
  assert.deepStrictEqual(k.map((x) => x.t), [0, 1], 'sortiert und begrenzt');
  assert.deepStrictEqual([k[1].o, k[1].x, k[1].y, k[1].e], [1, 0, 5000, 0]);
  assert.deepStrictEqual(k[1].c, [1, 1, 0, 3]);
  assert.strictEqual(r.leer, '');
  assert.deepStrictEqual(r.enq, ['scrollplaner-laufzeit']);
});
