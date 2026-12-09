// ZUS-110: Verläufe (linear/radial, mit Transparenz) für Flächen, Text, Buttons und das Bild-Overlay, Vorschau mit ziehbaren
// Farbstopps, Schatten, Weichzeichner; Schatten-Stärke und Verlaufswinkel im Keyframe. Dazu: Drehung über 360° im Keyframe.
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { editor, leer, neu, el, playwright } = require('./hilfe');

const PLUGIN = path.join(__dirname, '..', 'wordpress-plugin', 'scrollplaner');
const phpDa = spawnSync('php', ['-v']).status === 0;
let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const S = (f, a) => page.evaluate(f, a);
const K = (t, extra = {}) => ({ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t, ...extra });
const knoten = (id) => `#canvas .el[data-id="${id}"]`;
const BILD = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#4a8"/></svg>');
async function waehle(k, v) { await page.selectOption(`#side [data-k="${k}"]`, v); }
async function effekt(k) { await page.click('#side [data-act="effMenu"]'); await page.click(`#side [data-act="effAdd"][data-eff="${k}"]`); }
async function feld(k, v) { const f = page.locator(`#side [data-k="${k}"]`); await f.fill(String(v)); await f.press('Tab'); }

test('ZUS-110 Fläche: linearer Verlauf mit durchsichtigem Ende, Stopps im Panel ändern', async () => {
  const a = await neu(page, 'box');
  await S((id) => { const s = window.__sp, e = s.doc.els.find((q) => q.id === id); e.st.bg = '#ff0000'; s.sel = id; s.commit(); s.renderAll(); }, a.id);
  assert.strictEqual(await page.locator('#side #effSec h3').count(), 0, 'ohne Effekte kein Platz verbraucht');
  await page.click('#side [data-act="effMenu"]');
  assert.deepStrictEqual(await page.$$eval('#side [data-act="effAdd"]', (n) => n.map((x) => x.dataset.eff)), ['gr', 'sh', 'bl', 'bb']);
  await page.click('#side [data-act="effAdd"][data-eff="gr"]');
  let e = await el(page, a.id);
  assert.deepStrictEqual(e.st.gr, { t: 'l', a: 180, x: 50, y: 50, s: [['#ff0000', 100, 0], ['#ff0000', 0, 100]] }, 'Start: eigene Farbe, nach unten durchsichtig');
  assert.strictEqual(await page.locator('#side [data-k="st.bg"]').count(), 0, 'Farbfeld weicht dem Verlauf');
  let bg = await page.$eval(knoten(a.id), (n) => getComputedStyle(n).backgroundImage);
  assert.match(bg, /linear-gradient\(rgb\(255, 0, 0\) 0%, rgba\(255, 0, 0, 0\) 100%\)/);
  await feld('gr:gr:a', 90);
  await page.locator('#side [data-k="gr:gr:s1:c"]').evaluate((n) => { n.value = '#0000ff'; n.dispatchEvent(new Event('change', { bubbles: true })); });
  await feld('gr:gr:s1:a', 50);
  await page.click('#side [data-act="grDazu"]');
  e = await el(page, a.id);
  assert.strictEqual(e.st.gr.a, 90);
  assert.deepStrictEqual(e.st.gr.s, [['#ff0000', 100, 0], ['#0000ff', 50, 100], ['#800080', 75, 50]], 'neuer Stopp in der größten Lücke, Mischfarbe');
  bg = await page.$eval(knoten(a.id), (n) => getComputedStyle(n).backgroundImage);
  assert.match(bg, /linear-gradient\(90deg, rgb\(255, 0, 0\) 0%, rgba\(128, 0, 128, 0\.75\) 50%, rgba\(0, 0, 255, 0\.5\) 100%\)/);
  await page.click('#side [data-act="grWeg"][data-gi="2"]');
  assert.strictEqual((await el(page, a.id)).st.gr.s.length, 2);
  assert.strictEqual(await page.locator('#side [data-act="grWeg"]').count(), 0, 'mindestens zwei Stopps');
  await waehle('grart.gr', 'r');
  bg = await page.$eval(knoten(a.id), (n) => getComputedStyle(n).backgroundImage);
  assert.match(bg, /^radial-gradient\(circle, /, 'Mitte 50 % 50 % = Standard');
  await page.click('#side [data-act="effWeg"][data-eff="gr"]');
  e = await el(page, a.id);
  assert.ok(!e.st.gr && e.st.bg === '#ff0000', 'Effekt entfernt, Farbe wieder da');
  assert.strictEqual(await page.locator('#side .grv').count(), 0);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-110 Vorschau: Farbstopp ziehen, Klick setzt neuen Stopp, Winkel-Griff dreht', async () => {
  const a = await neu(page, 'box');
  await S((id) => { const s = window.__sp, e = s.doc.els.find((q) => q.id === id); e.d.w = 400; e.d.h = 200; e.st.gr = { t: 'l', a: 90, x: 50, y: 50, s: [['#000000', 100, 0], ['#ffffff', 100, 100]] }; s.sel = id; s.commit(); s.renderAll(); }, a.id);
  const w = page.locator('#side .grv[data-grv="gr"]');
  await w.scrollIntoViewIfNeeded();
  const r = await w.boundingBox();
  // linear 90°: Linie waagerecht durch die Mitte, Stopp 2 rechts am Rand
  const st = await page.locator('#side .grv [data-grh="s"][data-gi="1"]').boundingBox();
  assert.ok(Math.abs(st.x + st.width / 2 - (r.x + r.width)) < 2 && Math.abs(st.y + st.height / 2 - (r.y + r.height / 2)) < 2, 'Stopp sitzt am Linienende');
  await page.mouse.move(st.x + st.width / 2, st.y + st.height / 2);
  await page.mouse.down(); await page.mouse.move(r.x + r.width * 0.75, r.y + 10, { steps: 4 }); await page.mouse.up();
  let e = await el(page, a.id);
  assert.strictEqual(e.st.gr.s[1][2], 75, 'Position folgt der Projektion auf die Linie');
  // Klick auf die Fläche: neuer Stopp mit der Farbe an dieser Stelle
  await page.mouse.click(r.x + r.width * 0.3, r.y + r.height * 0.8);
  e = await el(page, a.id);
  assert.deepStrictEqual(e.st.gr.s[2], ['#666666', 100, 30]);
  // Winkel-Griff nach unten ziehen = 180°
  const gw = await page.locator('#side .grv [data-grh="w"]').boundingBox();
  await page.mouse.move(gw.x + gw.width / 2, gw.y + gw.height / 2);
  await page.mouse.down(); await page.mouse.move(r.x + r.width / 2, r.y + r.height + 40, { steps: 4 }); await page.mouse.up();
  e = await el(page, a.id);
  assert.strictEqual(e.st.gr.a, 180);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-110 Bild-Overlay als radialer Verlauf, Mitte per Vorschau verschieben', async () => {
  const a = await neu(page, 'img');
  await S(([id, src]) => { const s = window.__sp, e = s.doc.els.find((q) => q.id === id); e.src = src; e.d.w = 400; e.d.h = 200; e.st.ov = '#102030'; e.st.ovo = 40; s.sel = id; s.commit(); s.renderAll(); }, [a.id, BILD]);
  await waehle('grart.ovg', 'r');
  let e = await el(page, a.id);
  assert.deepStrictEqual(e.st.ovg.s, [['#102030', 0, 0], ['#102030', 85, 100]], 'innen durchsichtig, außen dunkel');
  assert.strictEqual(e.st.ovo, 100);
  assert.strictEqual(await page.locator('#side .grv[data-grv="ovg"] img').count(), 1, 'Vorschau zeigt das Bild');
  const ov = await page.$eval(`${knoten(a.id)} .ov`, (n) => getComputedStyle(n).backgroundImage);
  assert.match(ov, /^radial-gradient\(circle, rgba\(16, 32, 48, 0\) 0%, rgba\(16, 32, 48, 0\.85\) 100%\)/);
  await page.locator('#side .grv[data-grv="ovg"]').scrollIntoViewIfNeeded();
  const r = await page.locator('#side .grv[data-grv="ovg"]').boundingBox();
  await page.mouse.click(r.x + r.width * 0.25, r.y + r.height * 0.75);
  e = await el(page, a.id);
  assert.deepStrictEqual([e.st.ovg.x, e.st.ovg.y], [25, 75]);
  // Overlay aus: Verlauf weg
  await page.click('#side [data-k="ovan"]');
  e = await el(page, a.id);
  assert.ok(!e.st.ov && !e.st.ovg);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-110 Schatten und Weichzeichner im Editor (Fläche, Text, Button)', async () => {
  const b = await neu(page, 'box');
  await S((id) => { const s = window.__sp; s.sel = id; s.renderAll(); }, b.id);
  await effekt('sh');
  await feld('sh.y', 20); await feld('sh.a', 50);
  await effekt('bl'); await effekt('bb');
  await feld('st.bl', 4); await feld('st.bb', 10);
  const e = await el(page, b.id);
  assert.deepStrictEqual(e.st.sh, { x: 0, y: 20, b: 32, s: 0, c: '#000000', a: 50 });
  assert.deepStrictEqual([e.st.bl, e.st.bb], [4, 10]);
  const cs = await page.$eval(knoten(b.id), (n) => { const c = getComputedStyle(n); return [c.boxShadow, c.filter, c.backdropFilter]; });
  assert.deepStrictEqual(cs, ['rgba(0, 0, 0, 0.5) 0px 20px 32px 0px', 'blur(4px)', 'blur(10px)']);
  await page.click('#side [data-act="effWeg"][data-eff="bl"]');
  assert.strictEqual((await el(page, b.id)).st.bl, undefined, '× entfernt');
  assert.strictEqual(await page.$eval(knoten(b.id), (n) => getComputedStyle(n).filter), 'none');
  const t = await neu(page, 'p');
  await S((id) => { const s = window.__sp; s.sel = id; s.renderAll(); }, t.id);
  await page.click('#side [data-act="effMenu"]');
  assert.deepStrictEqual(await page.$$eval('#side [data-act="effAdd"]', (n) => n.map((x) => x.dataset.eff)), ['gr', 'sh', 'bl'], 'Text: kein Milchglas');
  await page.click('#side [data-act="effAdd"][data-eff="sh"]');
  assert.strictEqual(await page.locator('#side [data-k="sh.s"]').count(), 0, 'Text: keine Ausbreitung');
  assert.strictEqual(await page.$eval(knoten(t.id), (n) => getComputedStyle(n).textShadow), 'rgba(0, 0, 0, 0.4) 0px 2px 6px');
  // Innen (gefräst): Textfarbe wird zum Hintergrund in der Schrift, Schatten liegt darüber
  await page.click('#side [data-k="sh.i"]');
  assert.strictEqual((await el(page, t.id)).st.sh.i, 1);
  const inn = await page.$eval(knoten(t.id), (n) => { const c = getComputedStyle(n); return [c.color, c.backgroundColor, c.webkitBackgroundClip || c.backgroundClip]; });
  assert.deepStrictEqual(inn, ['rgba(0, 0, 0, 0)', 'rgb(29, 31, 36)', 'text']);
  const css = await S(() => window.__sp.buildCSS());
  assert.match(css, new RegExp(`\\.pl-e${t.id}\\{[^}]*text-shadow:[^}]*color:transparent!important;background:#1d1f24!important;-webkit-background-clip:text!important;background-clip:text!important`));
  await page.click('#side [data-k="sh.i"]');
  assert.ok(!(await el(page, t.id)).st.sh.i);
  const k = await neu(page, 'btn');
  await S((id) => { const s = window.__sp, e = s.doc.els.find((q) => q.id === id); e.st.sh = { x: 2, y: 4, b: 8, s: 1, c: '#ff0000', a: 100 }; e.st.gr = { t: 'l', a: 0, x: 50, y: 50, s: [['#00ff00', 100, 0], ['#0000ff', 100, 100]] }; s.sel = id; s.renderAll(); }, k.id);
  const bt = await page.$eval(`${knoten(k.id)} .bt`, (n) => [getComputedStyle(n).boxShadow, getComputedStyle(n).backgroundImage]);
  assert.deepStrictEqual(bt, ['rgb(255, 0, 0) 2px 4px 8px 1px', 'linear-gradient(0deg, rgb(0, 255, 0) 0%, rgb(0, 0, 255) 100%)']);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-110 Keyframes: Schatten % und Verlaufswinkel animieren, fester Weichzeichner bleibt', async () => {
  const a = await neu(page, 'box');
  await S((id) => { const s = window.__sp, e = s.doc.els.find((q) => q.id === id); e.st.sh = { x: 0, y: 10, b: 20, s: 0, c: '#000000', a: 40 }; e.st.gr = { t: 'l', a: 0, x: 50, y: 50, s: [['#ff0000', 100, 0], ['#0000ff', 100, 100]] }; e.st.bl = 3; e.kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0 }, { o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 1 }]; s.sel = id; s.commit(); s.renderAll(); }, a.id);
  await page.click(`#tlg .kf[data-id="${a.id}"][data-i="0"]`);
  await page.click('#side [data-act="kpMenu"]');
  const angebot = await page.$$eval('#side [data-act="kpAdd"]', (n) => n.map((x) => x.dataset.kp));
  assert.ok(angebot.includes('sh') && angebot.includes('ga'), angebot.join());
  await page.click('#side [data-act="kpAdd"][data-kp="sh"]');
  await page.click('#side [data-act="kpMenu"]');
  await page.click('#side [data-act="kpAdd"][data-kp="ga"]');
  await page.click('#side [data-act="kpMenu"]');
  await page.click('#side [data-act="kpAdd"][data-kp="hl"]');
  let e = await el(page, a.id);
  assert.deepStrictEqual(e.kf.map((k) => [k.sh, k.ga, k.hl]), [[100, 0, 100], [100, 0, 100]], 'Startwerte: 100 %, eingestellter Winkel');
  await S((id) => { const s = window.__sp, e = s.doc.els.find((q) => q.id === id); e.kf[1].sh = 0; e.kf[1].ga = 360; e.kf[1].hl = 50; s.commit(); s.setP(0.5); }, a.id);
  const v = await page.$eval(knoten(a.id), (n) => { const c = getComputedStyle(n); return [c.getPropertyValue('--psh').trim(), c.getPropertyValue('--pga').trim(), c.boxShadow, c.backgroundImage, c.filter]; });
  assert.deepStrictEqual(v, ['0.5', '180deg', 'rgba(0, 0, 0, 0.2) 0px 5px 10px 0px', 'linear-gradient(rgb(255, 0, 0) 0%, rgb(0, 0, 255) 100%)', 'blur(3px) brightness(0.75)'], '180° ist die Standardrichtung und fällt im berechneten Wert weg');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-110 Export: CSS mit Verlauf, Schatten, Weichzeichner; Laufzeit setzt --psh und --pga; Plugin-Filter lässt es durch', async () => {
  const ids = await S((src) => {
    const s = window.__sp, b = s.mk('box', 100, 100), t = s.mk('h', 100, 300), i = s.mk('img', 600, 100);
    b.st.gr = { t: 'r', a: 0, x: 30, y: 40, s: [['#ff0000', 100, 0], ['#ff0000', 0, 100]] }; b.st.sh = { x: 0, y: 10, b: 20, s: 2, c: '#000000', a: 50 }; b.st.bb = 8;
    b.kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0, sh: 100 }, { o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 1, sh: 300 }];
    t.text = 'Hallo'; t.st.sh = { x: 1, y: 2, b: 4, s: 0, c: '#000000', a: 100 }; t.st.bl = 2;
    i.src = src; i.st.ov = '#000000'; i.st.ovo = 100; i.st.ovg = { t: 'l', a: 45, x: 50, y: 50, s: [['#000000', 0, 0], ['#000000', 80, 100]] };
    i.kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0, ga: 45 }, { o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 1, ga: 405 }];
    s.doc.els.push(b, t, i); s.commit(); s.renderAll(); return [b.id, t.id, i.id];
  }, BILD);
  const css = await S(() => window.__sp.buildCSS());
  assert.match(css, new RegExp(`\\.pl-e${ids[0]}\\{[^}]*background:radial-gradient\\(circle at 30% 40%,rgba\\(255,0,0,1\\) 0%,rgba\\(255,0,0,0\\) 100%\\)!important`));
  assert.match(css, /box-shadow:calc\(calc\(var\(--u\)\*0\) \* var\(--psh,1\)\) calc\(calc\(var\(--u\)\*10\) \* var\(--psh,1\)\) calc\(calc\(var\(--u\)\*20\) \* var\(--psh,1\)\) calc\(calc\(var\(--u\)\*2\) \* var\(--psh,1\)\) rgba\(0,0,0,calc\(0\.5 \* var\(--psh,1\)\)\)!important/);
  assert.match(css, /backdrop-filter:blur\(calc\(var\(--u\)\*8\)\)!important/);
  assert.match(css, new RegExp(`\\.pl-e${ids[1]}\\{[^}]*text-shadow:[^}]*filter:blur\\(calc\\(var\\(--u\\)\\*2\\)\\)`));
  assert.match(css, new RegExp(`\\.pl-e${ids[2]}::after\\{[^}]*background:linear-gradient\\(var\\(--pga,45deg\\),rgba\\(0,0,0,0\\) 0%,rgba\\(0,0,0,0\\.8\\) 100%\\)`));
  const D = await S(() => window.__sp.pack());
  assert.strictEqual(D.a[ids[1]], undefined, 'ohne Keyframes kein Eintrag');
  // echte Seite: Mitte der Strecke
  const html = await S(() => window.__sp.buildBlocks(false));
  const br = await playwright().chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  try {
    const p = await br.newPage({ viewport: { width: 1280, height: 800 } });
    const fehler = []; p.on('pageerror', (x) => fehler.push(x.message));
    await p.setContent(`<!doctype html><body style="margin:0">${html.replace(/<!--[^]*?-->/g, '')}<div style="height:3000px"></div></body>`);
    const span = await p.evaluate(() => { const sc = document.querySelector('.pl-scene'); return sc.offsetHeight - 800; });
    await p.evaluate((y) => scrollTo(0, y), Math.round(span / 2)); await p.waitForTimeout(250);
    const w = await p.evaluate((ids) => { const b = document.querySelector('.pl-e' + ids[0]), i = document.querySelector('.pl-e' + ids[2]), h = document.querySelector('.pl-e' + ids[1]);
      return [+getComputedStyle(b).getPropertyValue('--psh'), parseFloat(getComputedStyle(i).getPropertyValue('--pga')), getComputedStyle(b).boxShadow, getComputedStyle(h).textShadow, getComputedStyle(i, '::after').backgroundImage]; }, ids);
    assert.ok(Math.abs(w[0] - 2) < 0.1, 'Schatten 200 % in der Mitte: ' + w[0]);
    assert.ok(Math.abs(w[1] - 225) < 5, 'Winkel 225° in der Mitte: ' + w[1]);
    assert.match(w[2], /rgba\(0, 0, 0, 1\) 0px 20px 40px 4px|rgb\(0, 0, 0\) 0px 20px 40px 4px/, w[2]);
    assert.strictEqual(w[3], 'rgb(0, 0, 0) 1px 2px 4px');
    assert.match(w[4], /^linear-gradient\(2\d\ddeg, rgba\(0, 0, 0, 0\) 0%/);
    assert.deepStrictEqual(fehler, []);
  } finally { await br.close(); }
  assert.deepStrictEqual(E.fehler, []);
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

test('ZUS-110 Plugin: Verlauf, Schatten und Weichzeichner kommen durch den CSS-Filter (PHP und Block-Editor), url() weiter nicht', { skip: phpDa || process.env.CI ? false : 'php fehlt' }, async () => {
  await S((src) => {
    const s = window.__sp, b = s.mk('box', 100, 100), i = s.mk('img', 600, 100), v = s.mk('img', 300, 400);
    b.st.gr = { t: 'l', a: 30, x: 50, y: 50, s: [['#ff0000', 100, 0], ['#00ff00', 20, 100]] }; b.st.sh = { x: 0, y: 10, b: 20, s: 0, c: '#000000', a: 30 }; b.st.bl = 2; b.st.bb = 6;
    i.src = src; i.st.ov = '#000000'; i.st.ovo = 100; i.st.ovg = { t: 'r', a: 0, x: 50, y: 50, s: [['#000000', 0, 0], ['#000000', 80, 100]] };
    v.src = src; v.st.sh = { x: 2, y: 2, b: 6, s: 0, c: '#000000', a: 50 };
    s.doc.els.push(b, i, v); s.commit(); s.renderAll();
  }, BILD);
  const b = await S(() => window.__sp.buildBlocks(true));
  const a = JSON.parse(/<!-- wp:scrollplaner\/szene (\{[^]*?\}) -->/.exec(b)[1]);
  const php = cssPhp(a.css, a.sceneId), js = cssJs(a.css, a.sceneId);
  assert.strictEqual(js, php);
  for (const muster of ['background:linear-gradient(var(--pga,30deg),', 'background:radial-gradient(circle at 50% 50%,', 'box-shadow:calc(', 'filter:blur(calc(var(--u)*2))', 'backdrop-filter:blur(', 'filter:drop-shadow(']) assert.ok(php.includes(muster), muster);
  const boese = `.pl-s${a.sceneId} .x{background:linear-gradient(red,url(https://fremd.example/x.png))}`;
  assert.ok(!cssPhp(boese, a.sceneId).includes('url('), 'url() bleibt verboten');
});

test('ZUS-110 Datei: Verlauf und Schatten werden geprüft (nur Hex-Farben, Zahlen begrenzt, 2 bis 8 Stopps)', async () => {
  const d = await S(() => window.__sp.cleanDoc({ id: 'x', els: [
    { id: 'a', type: 'box', d: { x: 0, y: 0, w: 10, h: 10 }, st: { gr: { t: 'r', x: 900, y: -5, s: [['#ABC', 300, 50], ['url(x)', 1, 1], ['#00ff00', 'x', 200]] }, sh: { x: 'a', y: 5, b: -3, c: 'red;}', a: 400 }, bl: 9999, bb: 3 } },
    { id: 'b', type: 'box', d: { x: 0, y: 0, w: 10, h: 10 }, st: { gr: { s: [['#000000', 1, 1]] } } },
    { id: 'c', type: 'vid', d: { x: 0, y: 0, w: 10, h: 10 }, st: { gr: { s: [['#000000', 1, 1], ['#ffffff', 1, 1]] }, bb: 4 } }] }));
  const [a, b, c] = d.els;
  assert.deepStrictEqual(a.st.gr, { t: 'r', a: 180, x: 100, y: 0, s: [['#aabbcc', 100, 50], ['#00ff00', 100, 100]] });
  assert.deepStrictEqual(a.st.sh, { x: 0, y: 5, b: 0, s: 0, c: '#000000', a: 100 });
  assert.deepStrictEqual([a.st.bl, a.st.bb], [200, 3]);
  assert.ok(!b.st.gr, 'ein Stopp reicht nicht');
  assert.ok(!c.st.gr && !c.st.bb, 'Video: kein Verlauf, kein Dahinter-Weichzeichnen');
});

test('ZUS-110 Drehung im Keyframe über 360°: 0 bis 3600° = zehn Umdrehungen, bleibt beim Speichern erhalten', async () => {
  const a = await neu(page, 'box');
  await S((id) => { const s = window.__sp, e = s.doc.els.find((q) => q.id === id); e.kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0 }, { o: 1, x: 0, y: 0, s: 1, r: 3600, e: 0, t: 1 }]; s.sel = id; s.commit(); s.renderAll(); s.setP(0.5); }, a.id);
  assert.match(await page.$eval(knoten(a.id), (n) => n.style.transform), /rotate\(1800deg\)/);
  // Keyframe-Feld nimmt große Werte an
  await page.click(`#tlg .kf[data-id="${a.id}"][data-i="1"]`);
  await feld('k.r', 10000);
  const e = await el(page, a.id);
  assert.strictEqual(e.kf[1].r, 10000);
  const d = await S(() => window.__sp.cleanDoc(JSON.parse(JSON.stringify(window.__sp.doc))));
  assert.strictEqual(d.els.find((q) => q.id === a.id).kf[1].r, 10000, 'Datei behält den Wert');
  const D = await S(() => window.__sp.pack());
  assert.strictEqual(D.a[a.id].d[1].r, 10000, 'Export behält den Wert');
});
