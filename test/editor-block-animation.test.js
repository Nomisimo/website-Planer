// Scroll-Animation für normale Blöcke im Block-Editor der App (ZUS-45): Markierungs-Block, Timeline, Kurve, Vorschau, Plugin-Ausgabe
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync, execFileSync } = require('child_process');
const { editor } = require('./hilfe');

const PLUGIN = path.join(__dirname, '..', 'wordpress-plugin', 'scrollplaner');
let E, page;
before(async () => {
  E = await editor();
  page = E.page;
  await page.evaluate(() => { window.plMitGutenberg = true; return window.__sp.gbLaden(); });
  await page.evaluate(() => {
    const S = window.__sp;
    S.scenes = null; S.sel = null;
    S.doc = S.cleanDoc({ id: 'fl1', kind: 'bloecke', name: 'Blöcke', bl: [{ t: 'h', text: 'Titel', lvl: 2 }, { t: 'p', text: 'Ein Absatz zum Animieren' }] });
    S.commit(); S.renderAll();
  });
  await page.waitForSelector('.plg-root .is-root-container > .wp-block');
});
after(() => E && E.close());

const wurzel = '.plg-root .is-root-container > .wp-block';

test('ZUS-45 Block wählen, Scroll-Animation hinzufügen: Markierung steht vor dem Block, gültig in Gutenberg, Timeline zeigt die Zeile', async () => {
  assert.match(await page.textContent('#tlg'), /Noch keine Block-Animation/);
  await page.locator(wurzel).nth(1).click();
  await page.waitForSelector('#faSec [data-fa="neu"]');
  assert.match(await page.textContent('#faSec'), /Ein Absatz zum Animieren/);
  await page.click('#faSec [data-fa="neu"]');
  const bl = await page.evaluate(() => window.__sp.doc.bl.map((b) => b.t + ':' + (b.name || b.text)));
  assert.deepStrictEqual(bl, ['h:Titel', 'raw:scrollplaner/animation', 'p:Ein Absatz zum Animieren']);
  const md = await page.evaluate(() => window.__sp.buildBlocks());
  assert.match(md, /<!-- wp:scrollplaner\/animation \{"k":\[\{"t":0,"o":0,"x":0,"y":60,"s":1,"r":0,"e":0\},\{"t":0\.3,"o":1,"x":0,"y":0,"s":1,"r":0,"e":0\}\]\} \/-->\n\n<!-- wp:paragraph -->/);
  const r = await page.evaluate((md) => ({ fehler: window.PlGutenberg.pruefen(md), gleich: window.PlGutenberg.normalisieren(md) === md }), md);
  assert.deepStrictEqual(r.fehler, []); assert.ok(r.gleich, 'Gutenberg speichert die Markierung Zeichen für Zeichen gleich');
  await page.waitForSelector('#tlg .tt[data-fa="1"] .fkf');
  assert.strictEqual(await page.locator('#tlg .fkf').count(), 2);
  assert.match(await page.textContent('#tlg .tn[data-fa="1"]'), /Ein Absatz/);
});

test('ZUS-45 Abspielkopf zeigt die Animation im Block-Editor; Keyframe ziehen und Werte ändern schreiben die Markierung', async () => {
  await page.waitForSelector(wurzel);
  const op = async (p) => { await page.evaluate((p) => window.__sp.setP(p), p); return page.evaluate(() => +document.querySelectorAll('.plg-root .is-root-container > .wp-block')[2].style.opacity); };
  assert.strictEqual(await op(0), 0); assert.strictEqual(await op(0.5), 1);
  // zweiten Keyframe auf 50 % ziehen
  const tr = await page.locator('#tlg .tt[data-fa="1"]').boundingBox(), d = await page.locator('#tlg .fkf[data-i="1"]').boundingBox();
  await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2); await page.mouse.down();
  await page.mouse.move(tr.x + 8 + 0.5 * (tr.width - 16), d.y + d.height / 2, { steps: 5 }); await page.mouse.up();
  let k = await page.evaluate(() => JSON.parse(/\{.*\}/.exec(window.__sp.doc.bl[1].raw)[0]).k);
  assert.ok(Math.abs(k[1].t - 0.5) < 0.02, 'gezogen: ' + k[1].t);
  // Wert im Panel
  await page.click('#tlg .fkf[data-i="0"]');
  await page.fill('#faSec [data-k="fk.x"]', '-120'); await page.press('#faSec [data-k="fk.x"]', 'Tab');
  k = await page.evaluate(() => JSON.parse(/\{.*\}/.exec(window.__sp.doc.bl[1].raw)[0]).k);
  assert.strictEqual(k[0].x, -120);
  // Keyframe am Abspielkopf
  await page.evaluate(() => window.__sp.setP(0.8));
  await page.click('#faSec [data-fa="kf"]');
  k = await page.evaluate(() => JSON.parse(/\{.*\}/.exec(window.__sp.doc.bl[1].raw)[0]).k);
  assert.deepStrictEqual(k.map((x) => x.t), [0, k[1].t, 0.8]);
});

test('ZUS-45 Rechtsklick auf einen Block-Keyframe öffnet den Kurven-Editor; Kurve landet in der Markierung', async () => {
  await page.click('#tlg .fkf[data-i="0"]', { button: 'right' });
  await page.waitForSelector('#kurve');
  await page.click('#kurve [data-kp="6"]');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  const k = await page.evaluate(() => JSON.parse(/\{.*\}/.exec(window.__sp.doc.bl[1].raw)[0]).k);
  assert.deepStrictEqual(k[0].c, [0.34, 1.56, 0.64, 1]);
  // Gutenberg hat den neuen Stand (überschreibt die Kurve nicht beim nächsten Tippen)
  assert.ok((await page.evaluate(() => window.__sp.gbInst.ed.html())).includes('"c":[0.34,1.56,0.64,1]'));
});

test('ZUS-45 Vorschau: Block blendet beim Scrollen relativ zu seiner Lage ein; Entfernen löscht die Markierung', async () => {
  await page.evaluate(() => { const S = window.__sp, b = S.doc.bl[1]; b.raw = b.raw.replace(/\{"k".*\}/, JSON.stringify({ k: [{ t: 0, o: 0, x: 0, y: 0, s: 1, r: 0, e: 0 }, { t: 1, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0 }] })); S.commit(); });
  await page.click('#openPv'); await page.waitForSelector('#pvs .pl-anim', { state: 'attached' });
  // Fortschritt = (Fensterhöhe − Oberkante) / (Fensterhöhe + Blockhöhe), Deckkraft läuft linear 0 → 1
  const r = await page.evaluate(() => { const pv = document.querySelector('#pvs'), n = document.querySelector('#pvs .pl-anim').nextElementSibling, a = n.getBoundingClientRect(), b = pv.getBoundingClientRect(), top = a.top - b.top, vh = pv.clientHeight;
    return { o: +n.style.opacity, soll: Math.max(0, Math.min(1, (vh - top) / (vh + a.height))) }; });
  assert.ok(r.o > 0 && Math.abs(r.o - r.soll) < 0.02, JSON.stringify(r));
  await page.click('#mClose');
  await page.locator(wurzel).nth(2).click();
  await page.waitForSelector('#faSec [data-fa="weg"]');
  await page.click('#faSec [data-fa="weg"]');
  assert.deepStrictEqual(await page.evaluate(() => window.__sp.doc.bl.map((b) => b.t)), ['h', 'p']);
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
