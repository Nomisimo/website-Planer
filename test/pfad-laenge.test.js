// ZUS-100: Pfad zeichnen mit echter Länge statt pathLength (Safari/iPhone), und die Regel kommt durch den CSS-Filter des Plugins.
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { editor, leer, playwright } = require('./hilfe');

const PLUGIN = path.join(__dirname, '..', 'wordpress-plugin', 'scrollplaner');
const phpDa = spawnSync('php', ['-v']).status === 0;
let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const KREIS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#e33" stroke-width="4"/></svg>';
const FLAECHE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="10" y="40" width="80" height="20" fill="#246"/></svg>';
const K = (t, d) => ({ t, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, d });
async function svgEl(svg, extra = {}) {
  return page.evaluate(([svg, extra]) => {
    const S = window.__sp, e = S.mk('img', 100, 100);
    e.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); e.kf = [{ t: 0, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, d: 0 }, { t: 1, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, d: 1 }]; Object.assign(e, extra);
    S.doc.els.push(e); S.commit(); S.renderAll(); return e.id;
  }, [svg, extra]);
}
const zahl = (s) => parseFloat(String(s).replace(/[^\d.-]/g, ''));

// Seite aus dem Export bauen, an Stelle y scrollen und Werte der ersten Form lesen
async function seite(html, y, sel) {
  const br = await playwright().chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  try {
    const p = await br.newPage({ viewport: { width: 1280, height: 800 } });
    await p.setContent(`<!doctype html><body style="margin:0">${html.replace(/<!--[^]*?-->/g, '')}<div style="height:3000px"></div></body>`);
    await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(200);
    return await p.$eval(sel, (f) => { const cs = getComputedStyle(f), n = f.closest('.pl-el');
      return { pl: f.style.getPropertyValue('--pl'), pd: +getComputedStyle(n).getPropertyValue('--pd'), len: f.getTotalLength(), attr: f.getAttribute('pathLength'), cls: f.getAttribute('class'), dash: cs.strokeDasharray, off: cs.strokeDashoffset }; });
  } finally { await br.close(); }
}

test('ZUS-100 Export: Formen tragen die Klasse zgp, CSS rechnet mit der echten Länge --pl', async () => {
  const id = await svgEl(KREIS);
  const html = await page.evaluate(() => window.__sp.buildBlocks(false));
  assert.match(html, /<circle[^>]*class="zgp"/);
  assert.match(html, new RegExp(`\\.pl-e${id} \\.zgp\\{stroke-dasharray:var\\(--pl,1\\) var\\(--pl,1\\)!important;stroke-dashoffset:calc\\(var\\(--pl,1\\) - var\\(--pl,1\\) \\* var\\(--pd,1\\)\\)!important\\}`));
});

test('ZUS-100 Website: Laufzeit misst die Länge, entfernt pathLength, Strich passt zum Fortschritt (auch umgekehrt)', async () => {
  for (const zr of [0, 1]) {
    await leer(page);
    const id = await svgEl(KREIS, zr ? { zr: 1 } : {});
    const html = await page.evaluate(() => window.__sp.buildBlocks(false));
    const r = await seite(html, 600, `.pl-e${id} circle`);
    const L = 2 * Math.PI * 40;
    assert.strictEqual(r.attr, null, 'pathLength ist weg');
    assert.ok(Math.abs(zahl(r.pl) - L) < 0.5, `--pl = Umfang: ${r.pl}`);
    assert.ok(r.pd > 0 && r.pd < 1, 'mitten im Zeichnen: ' + r.pd);
    const d = r.dash.split(/[ ,]+/).map(zahl);
    assert.ok(Math.abs(d[0] - L) < 0.5 && Math.abs(d[1] - L) < 0.5, 'Strich und Lücke = Länge: ' + r.dash);
    const soll = zr ? L * (r.pd - 1) : L * (1 - r.pd);
    assert.ok(Math.abs(zahl(r.off) - soll) < 0.5, `Versatz ${r.off} statt ${soll}`);
  }
});

test('ZUS-100 Gefüllte Formen: auch die Maske bekommt ihre echte Länge', async () => {
  const id = await svgEl(FLAECHE);
  const html = await page.evaluate(() => window.__sp.buildBlocks(false));
  assert.match(html, /<mask[^>]*>.*class="zgm"/);
  const r = await seite(html, 600, `.pl-e${id} .zgm`);
  assert.strictEqual(r.attr, null);
  assert.ok(zahl(r.pl) > 100 && /zgm/.test(r.cls) && !/zgp/.test(r.cls), JSON.stringify(r));
  const d = r.dash.split(/[ ,]+/).map(zahl);
  assert.ok(Math.abs(d[0] - zahl(r.pl) * r.pd * 0.5) < 0.5 && Math.abs(d[1] - zahl(r.pl) * 2) < 0.5, r.dash);
});

function cssPhp(css, sid) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-')), f = path.join(tmp, 'c.php');
  fs.writeFileSync(f, `<?php define('ABSPATH','/'); function wp_json_file_decode($f, $o = array()) { return json_decode(file_get_contents($f), !empty($o['associative'])); } function add_action(){} function add_filter(){} function plugin_basename($f){return basename($f);} require ${JSON.stringify(path.join(PLUGIN, 'scrollplaner.php'))};
$in = json_decode(file_get_contents('php://stdin'), true); echo json_encode(scrollplaner_css($in['css'], $in['id']));`);
  return JSON.parse(execFileSync('php', [f], { input: JSON.stringify({ css, id: sid }), encoding: 'utf8' }));
}
function cssJs(css, sid) {
  const vm = require('vm'), w = {};
  const wpStub = new Proxy({}, { get: () => new Proxy(function () {}, { get: () => function () {} }) });
  vm.runInNewContext(fs.readFileSync(path.join(PLUGIN, 'editor.js'), 'utf8'), { window: Object.assign(w, { wp: wpStub }) });
  return w.scrollplanerCss(css, sid);
}

test('ZUS-100 Plugin: die Strich-Regeln (zgp, zgm) kommen durch den CSS-Filter, in PHP und im Block-Editor', { skip: phpDa || process.env.CI ? false : 'php fehlt' }, async () => {
  await svgEl(FLAECHE); await svgEl(KREIS, { zr: 1 });
  const b = await page.evaluate(() => window.__sp.buildBlocks(true));
  const m = /<!-- wp:scrollplaner\/szene (\{[^]*?\}) -->/.exec(b);
  const a = JSON.parse(m[1]);
  const php = cssPhp(a.css, a.sceneId), js = cssJs(a.css, a.sceneId);
  assert.strictEqual(js, php);
  assert.strictEqual((php.match(/ \.zgp\{stroke-dasharray:var\(--pl,1\) var\(--pl,1\)/g) || []).length, 2, php);
  assert.strictEqual((php.match(/ \.zgm\{stroke-dasharray:calc\(var\(--pl,1\) \* var\(--pd,1\) \* \.5\)/g) || []).length, 2, php);
});
