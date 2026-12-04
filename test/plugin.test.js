// WordPress-Plugin „Scrollplaner“ mit eigenem Block (FA-64): Export-Format, Block-Validierung, Server-Ausgabe (PHP), Laufzeit, Import
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { editor } = require('./hilfe');
const { replaceScene } = require('../wp');

const ROOT = path.join(__dirname, '..'), PLUGIN = path.join(ROOT, 'wordpress-plugin', 'scrollplaner');
const TOOL = path.join(ROOT, 'tools', 'blockpruefung');
const toolDa = fs.existsSync(path.join(TOOL, 'node_modules', '@wordpress', 'blocks'));
const phpDa = spawnSync('php', ['-v']).status === 0;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-plugin-'));
let E, out, id;
before(async () => {
  E = await editor();
  ({ out, id } = await E.page.evaluate(() => { const S = window.__sp; S.sel = null; S.sample(); S.commit(); S.renderAll(); return { out: S.buildBlocks(true), id: S.doc.id }; }));
});
after(() => E && E.close());

// PHP-Ausgabe von scrollplaner_render() mit nachgebauten WordPress-Funktionen
function render(attrs, content) {
  const f = path.join(tmp, 'r.php');
  fs.writeFileSync(f, `<?php
define('ABSPATH', '/');
$GLOBALS['enq'] = array();
function add_action() {}
function add_filter() {}
function plugin_basename($f) { return basename($f); }
function wp_json_encode($d, $o = 0) { return json_encode($d, $o); }
function wp_enqueue_script($h) { $GLOBALS['enq'][] = $h; }
require ${JSON.stringify(path.join(PLUGIN, 'scrollplaner.php'))};
$in = json_decode(file_get_contents('php://stdin'), true);
echo json_encode(array('html' => scrollplaner_render($in['a'], $in['c']), 'enq' => $GLOBALS['enq']));
`);
  return JSON.parse(execFileSync('php', [f], { input: JSON.stringify({ a: attrs, c: content }), encoding: 'utf8' }));
}
const attrsVon = (s) => JSON.parse(/<!-- wp:scrollplaner\/szene (\{.*\}) -->/.exec(s)[1]);
const inhaltVon = (s) => s.slice(s.indexOf('-->') + 4, s.lastIndexOf('<!-- /wp:scrollplaner/szene -->') - 1);

test('FA-64 Export für das Plugin: eigener Block mit CSS und Daten als Attribute, ohne HTML-Block und ohne Script', () => {
  assert.match(out, new RegExp(`^<!-- wp:scrollplaner/szene \\{"sceneId":"${id}","css":`));
  assert.ok(!out.includes('wp:html') && !/<script|<style/.test(out), 'kein HTML-Block, kein Script, kein Style im Inhalt');
  assert.ok(!/--/.test(out.split('\n')[0].slice(5, -4)), 'Attribute ohne „--“ (Kommentar bleibt gültig)');
  const a = attrsVon(out);
  assert.strictEqual(a.align, 'full'); assert.match(a.css, /--u/); assert.strictEqual(a.data.v, 1);
  assert.match(inhaltVon(out), new RegExp(`^<div class="wp-block-scrollplaner-szene alignfull pl-scene pl-s${id}">`));
  // Laufzeit-Datei im Plugin entspricht der im Editor
  assert.strictEqual(spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'plugin-laufzeit.js'), '--pruefen']).status, 0, 'laufzeit.js aktuell');
  const bj = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'block.json'), 'utf8'));
  assert.strictEqual(bj.name, 'scrollplaner/szene');
  assert.ok(/Plugin Name:\s+Scrollplaner/.test(fs.readFileSync(path.join(PLUGIN, 'scrollplaner.php'), 'utf8')));
});

test('FA-64 Plugin-Block und Inhalte sind im Block-Editor gültig (Validierung mit editor.js des Plugins)', { skip: toolDa || process.env.CI ? false : 'tools/blockpruefung nicht installiert' }, () => {
  const f = path.join(tmp, 'p.html'); fs.writeFileSync(f, out);
  const r = JSON.parse(execFileSync(process.execPath, [path.join(TOOL, 'pruefe.cjs'), f, '--plugin', PLUGIN], { encoding: 'utf8', maxBuffer: 64 << 20 }).trim().split('\n').pop());
  assert.strictEqual(r[0].name, 'scrollplaner/szene');
  assert.deepStrictEqual(r.filter((b) => !b.valid || b.migrated), []);
  assert.ok(r.length > 10, 'Inhalte als Core-Blöcke darin');
});

test('FA-64 Server-Ausgabe: Stil, Daten und Laufzeit vom Plugin, sicher gegen eingeschleusten Code', { skip: phpDa || process.env.CI ? false : 'php fehlt' }, async () => {
  const a = attrsVon(out), inhalt = inhaltVon(out);
  const r = render(a, inhalt);
  assert.deepStrictEqual(r.enq, ['scrollplaner-laufzeit']);
  assert.ok(r.html.startsWith(inhalt.slice(0, inhalt.lastIndexOf('</div>'))));
  assert.match(r.html, new RegExp(`<style id="pl-style-${id}">\\.pl-s${id}\\{`));
  assert.match(r.html, /<script type="application\/json" class="pl-data">\{"v":1/);
  assert.ok(r.html.endsWith('</script></div>'));
  // Angriffe über Attribute
  const b = render({ sceneId: 'a"><x', css: 'x{}</style><script>alert(1)</script>@import url(https://evil.example/x.css);.y{background:url(https://evil.example/p.png)}', data: { v: 1, t: '</script><script>alert(2)</script>' } }, '<div class="x"></div>');
  assert.ok(!/<script>alert|<\/style><script>|evil\.example/.test(b.html), b.html);
  assert.strictEqual((b.html.match(/<\/style>/g) || []).length, 1, "kein Ausbruch aus <style>");
  assert.match(b.html, /<style id="pl-style-ax">/);
  // ohne Daten: nur der Inhalt
  assert.strictEqual(render({ sceneId: 'ab' }, '<div>nur</div>').html, '<div>nur</div>');
  // im Browser mit laufzeit.js: Szene läuft
  const p = await E.ctx.newPage(); const fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
  await p.setContent(`<!doctype html><body style="margin:0">${r.html}<script>${fs.readFileSync(path.join(PLUGIN, 'laufzeit.js'), 'utf8')}</script></body>`);
  await p.waitForTimeout(150);
  const st = await p.evaluate(() => { const s = document.querySelector('.pl-scene'); return { on: s.getAttribute('data-pl-on'), u: s.style.getPropertyValue('--u'), anim: [...s.querySelectorAll('.pl-el')].some((n) => n.style.transform) }; });
  assert.deepStrictEqual([st.on, !!st.u, st.anim], ['1', true, true]);
  assert.deepStrictEqual(fehler, []);
  await p.close();
});

test('FA-64 Import und Senden erkennen den Plugin-Block (Szene wird ersetzt, auch vom HTML-Block zum Plugin-Block)', async () => {
  const geaendert = out.replace('Keramik, die man in der Hand spürt.', 'Im Plugin-Block geändert');
  const msg = await E.page.evaluate((t) => { const S = window.__sp; return S.importText(t); }, geaendert);
  assert.match(msg, /^\d+ Elemente übernommen\.$/);
  assert.strictEqual(await E.page.evaluate(() => window.__sp.doc.els[0].text), 'Im Plugin-Block geändert');
  const alt = await E.page.evaluate(() => window.__sp.buildBlocks());
  const seite = '<!-- wp:paragraph -->\n<p>Davor</p>\n<!-- /wp:paragraph -->\n\n' + alt + '\n\n<!-- wp:paragraph -->\n<p>Danach</p>\n<!-- /wp:paragraph -->';
  const neu = replaceScene(seite, id, out);
  assert.ok(neu.includes('Davor') && neu.includes('Danach') && neu.includes('wp:scrollplaner/szene') && !neu.includes('wp:html'), 'HTML-Block durch Plugin-Block ersetzt');
  const wieder = replaceScene(neu, id, out.replace('Atelier', 'Atelier2'));
  assert.strictEqual((wieder.match(/<!-- wp:scrollplaner\/szene /g) || []).length, 1, 'Plugin-Block ersetzt, nicht doppelt');
});

// Angriffsmuster für das CSS-Attribut (ZUS-04): PHP (Website) und editor.js (Block-Editor) müssen gleich filtern
const ANGRIFFE = [
  'x{}</style><script>alert(1)</script>',
  '@import url(https://evil.example/x.css);',
  '@import "https://evil.example/x.css";',
  '.pl-sID{background:url(https://evil.example/p.png)}',
  '.pl-sID{background:u\\72l(https://evil.example/p.png)}',
  '.pl-sID{background:image-set("https://evil.example/p.png" 1x)}',
  '.pl-sID{background:-webkit-image-set(url(//evil.example/a) 1x)}',
  '.pl-sID{width:expression(alert(1))}',
  '.pl-sID{behavior:url(x.htc)}',
  '.pl-sID{-moz-binding:url(x.xml#x)}',
  '@font-face{font-family:x;src:url(https://evil.example/f.woff)}',
  '@media all{body{display:none}}',
  'body{display:none}',
  '.pl-sID,body{display:none}',
  '.pl-sIDX{color:red}',
  '.wp-admin input[value^="a"]{color:red}',
  '.pl-sID{color:red}/* } body{display:none} */',
  '.pl-sID{font-family:"x\\"}body{display:none}"}',
  '.pl-sID{color:javascript:alert(1)}',
  '.pl-sID{color:red;}}}}body{display:none}',
  '.pl-sID{--x:1}@namespace x url(http://evil.example);',
  '.pl-sID{position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647}',
  '.pl-sID.pl-sID.pl-sID .pl-eX{position:sticky!important;top:0}',
  '.pl-sID{overflow:visible!important;contain:none;isolation:auto}',
  '.pl-sID .pl-eX{z-index:99999}',
];
function cssPhp(css, sid) {
  const f = path.join(tmp, 'c.php');
  fs.writeFileSync(f, `<?php define('ABSPATH','/'); function add_action(){} function add_filter(){} function plugin_basename($f){return basename($f);} require ${JSON.stringify(path.join(PLUGIN, 'scrollplaner.php'))};
$in = json_decode(file_get_contents('php://stdin'), true); echo json_encode(array_map(function($c) use ($in) { return scrollplaner_css($c, $in['id']); }, $in['css']));`);
  return JSON.parse(execFileSync('php', [f], { input: JSON.stringify({ css, id: sid }), encoding: 'utf8' }));
}
function cssJs(css, sid) {
  const vm = require('vm'), w = {};
  const wpStub = new Proxy({}, { get: () => new Proxy(function () {}, { get: () => function () {} }) });
  vm.runInNewContext(fs.readFileSync(path.join(PLUGIN, 'editor.js'), 'utf8'), { window: Object.assign(w, { wp: wpStub }) });
  return css.map((c) => w.scrollplanerCss(c, sid));
}

test('ZUS-04 CSS-Attribut: Angriffe fallen weg, in PHP und im Block-Editor gleich, echtes Szenen-CSS bleibt vollständig', { skip: phpDa || process.env.CI ? false : 'php fehlt' }, () => {
  const sid = 'abc123', faelle = ANGRIFFE.map((c) => c.replace(/ID/g, sid));
  const php = cssPhp(faelle, sid), js = cssJs(faelle, sid);
  assert.deepStrictEqual(js, php, 'PHP und editor.js filtern gleich');
  for (const [i, o] of php.entries()) {
    assert.ok(!/evil|url\(|expression|@import|font-face|namespace|binding|behavior|javascript|<|>|\\|body|wp-admin|image-set|fixed|sticky|visible|contain:none|isolation:auto|99999|2147483647/i.test(o), `Fall ${i}: ${faelle[i]} → ${o}`);
    assert.ok(o.endsWith(`.pl-s${sid}{position:relative!important;overflow:clip!important;contain:paint!important;isolation:isolate!important}`), 'Szene bleibt abgeschlossen');
    for (const regel of o.split('\n').filter(Boolean)) assert.match(regel, new RegExp(`^\\.pl-s${sid}(?![\\w-])[^{]*\\{[^{}]*\\}$`), `nur eigene Szene: ${regel}`);
  }
  // echtes Szenen-CSS bleibt (bis auf Leerraum und letzte Semikolons) gleich
  const a = attrsVon(out), norm = (c) => c.replace(/\s+/g, '').replace(/;}/g, '}');
  const [p] = cssPhp([a.css], a.sceneId), [j] = cssJs([a.css], a.sceneId);
  assert.strictEqual(norm(p.slice(0, p.lastIndexOf('\n'))), norm(a.css)); assert.strictEqual(j, p);
  // ohne gültige ID: nichts
  assert.deepStrictEqual(cssPhp(['.pl-s{color:red}'], '"><'), ['']);
});

test('ZUS-04 Block-Daten und Szenen-ID können kein Script einschleusen (Website)', { skip: phpDa || process.env.CI ? false : 'php fehlt' }, async () => {
  const r = render({ sceneId: 'q1"><img src=x onerror=alert(1)>', css: '.pl-sq1imgsrcx{color:red}', data: { v: 1, d: { w: 100, h: 100 }, a: { '"><script>alert(3)</script>': { d: [] } }, t: "</script><script>window.__xss=1</script><!--" } }, '<div class="wp-block-scrollplaner-szene"><p>Hallo</p></div>');
  assert.ok(!/<img|onerror|<script>alert|<script>window|<!--/.test(r.html), r.html);
  assert.ok(!r.html.includes('alert(3)'), 'ungültige Animationsschlüssel entfernt');
  const p = await E.ctx.newPage();
  await p.setContent(`<!doctype html><body>${r.html}<script>${fs.readFileSync(path.join(PLUGIN, 'laufzeit.js'), 'utf8')}</script></body>`);
  await p.waitForTimeout(150);
  assert.deepStrictEqual(await p.evaluate(() => [window.__xss, document.querySelectorAll('script').length, document.querySelector('.pl-data').textContent.includes('__xss')]), [undefined, 2, true]);
  await p.close();
});
