// Slider-Block des Plugins (FA-70 bis FA-79, NFA-20): Server-Ausgabe (PHP), Filter, Block-Validierung, Laufzeit im Browser
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { playwright } = require('./hilfe');

const ROOT = path.join(__dirname, '..'), PLUGIN = path.join(ROOT, 'wordpress-plugin', 'scrollplaner'), SL = path.join(PLUGIN, 'slider');
const TOOL = path.join(ROOT, 'tools', 'blockpruefung');
const toolDa = fs.existsSync(path.join(TOOL, 'node_modules', '@wordpress', 'blocks'));
const phpDa = spawnSync('php', ['-v']).status === 0;
const ohnePhp = phpDa || process.env.CI ? false : 'php fehlt';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-slider-'));
const REGELN = JSON.parse(fs.readFileSync(path.join(SL, 'regeln.json'), 'utf8'));
const CSS = fs.readFileSync(path.join(SL, 'slider.css'), 'utf8');
const LAUFZEIT = fs.readFileSync(path.join(SL, 'laufzeit.js'), 'utf8');

// PHP mit nachgebauten WordPress-Funktionen (ohne get_block_wrapper_attributes: Rückfallweg mit esc_attr)
function php(code, input) {
  const f = path.join(tmp, 'x' + Math.random().toString(36).slice(2) + '.php');
  fs.writeFileSync(f, `<?php
define('ABSPATH', '/');
function wp_json_file_decode($f, $o = array()) { return json_decode(file_get_contents($f), !empty($o['associative'])); }
$GLOBALS['enq'] = array();
function add_action() {} function add_filter() {}
function plugin_basename($f) { return basename($f); }
function wp_json_encode($d, $o = 0) { return json_encode($d, $o); }
function wp_enqueue_script($h) { $GLOBALS['enq'][] = $h; }
function esc_attr($s) { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function __($t, $d = null) { return $t; } function esc_attr__($t, $d = null) { return esc_attr($t); }
require ${JSON.stringify(path.join(PLUGIN, 'scrollplaner.php'))};
$in = json_decode(file_get_contents('php://stdin'), true);
${code}`);
  return JSON.parse(execFileSync('php', [f], { input: JSON.stringify(input), encoding: 'utf8' }));
}
// Seite wie WordPress sie ausgibt: Folien rendern, dann den Slider
function slider(a, folien) {
  return php(`$innen = '';
foreach ($in['f'] as $f) { $innen .= scrollplaner_folie_render($f['a'], '<div class="wp-block-scrollplaner-folie">' . $f['html'] . '</div>'); }
echo json_encode(array('html' => scrollplaner_slider_render($in['a'], '<div class="wp-block-scrollplaner-slider">' . $innen . '</div>'), 'enq' => $GLOBALS['enq']));`,
  { a, f: folien.map((f) => (typeof f === 'string' ? { a: {}, html: f } : f)) });
}
const FOLIEN = ['<h3>Eins</h3><p><a href="#a">Link eins</a></p>', '<h3>Zwei</h3><p><a href="#b">Link zwei</a></p>', '<h3>Drei</h3>', '<h3>Vier</h3>', '<h3>Fünf</h3>'];

function jsFilter() {
  const vm = require('vm'), w = { scrollplanerSliderRegeln: REGELN };
  vm.runInNewContext(fs.readFileSync(path.join(SL, 'editor.js'), 'utf8'), { window: w, Array, Object, Math, RegExp, String });
  const j = w.scrollplanerSlider, kopie = (x) => JSON.parse(JSON.stringify(x));
  return { farbe: j.farbe, variablen: j.variablen, werte: (a, art) => kopie(j.werte(a, art)) };
}

let B, ctx;
before(async () => {
  const { chromium } = playwright();
  B = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  ctx = await B.newContext({ viewport: { width: 1280, height: 800 } });
});
after(() => B && B.close());

async function seite(html, { width = 1280, height = 800, reducedMotion = 'no-preference', js = true, davor = '', danach = '' } = {}) {
  const c = await B.newContext({ viewport: { width, height }, reducedMotion, javaScriptEnabled: js });
  const p = await c.newPage();
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
  await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font:16px sans-serif}.spl-folie h3{margin:0;height:200px;background:#eee}</style><style>${CSS}</style></head>
<body>${davor}${html}${danach}<script>${LAUFZEIT}</script></body></html>`);
  await p.waitForTimeout(80);
  return { p, fehler, close: () => c.close() };
}
const zustand = (p) => p.evaluate(() => {
  const r = document.querySelector('.spl'), f = [...r.querySelectorAll('.spl-folie')];
  return {
    aktiv: f.findIndex((x) => x.classList.contains('spl-aktiv')),
    versteckt: f.map((x) => x.getAttribute('aria-hidden') === 'true'),
    punkt: [...r.querySelectorAll('.spl-punkt')].map((x) => x.getAttribute('aria-current') === 'true'),
    links: Math.round(r.querySelector('.spl-bahn').scrollLeft),
  };
});

test('FA-70 Block-Definitionen: Slider mit Unterblock Folie, Standard-Einstellungen von WordPress, Attribute = regeln.json', () => {
  const s = JSON.parse(fs.readFileSync(path.join(SL, 'block.json'), 'utf8'));
  const f = JSON.parse(fs.readFileSync(path.join(SL, 'folie', 'block.json'), 'utf8'));
  assert.strictEqual(s.name, 'scrollplaner/slider'); assert.strictEqual(f.name, 'scrollplaner/folie');
  assert.deepStrictEqual(f.parent, ['scrollplaner/slider']);
  for (const b of [s, f]) {
    assert.ok(b.supports.color && b.supports.color.background && b.supports.color.text, 'Farben aus dem Theme');
    assert.ok(b.supports.spacing && b.supports.spacing.padding, 'Abstände');
    assert.ok(b.supports.__experimentalBorder && b.supports.typography, 'Rahmen, Schrift');
  }
  assert.deepStrictEqual(s.supports.align, ['wide', 'full']);
  const typ = { wahl: 'string', bool: 'boolean', zahl: 'number', farbe: 'string', text: 'string' };
  for (const [art, b] of [['slider', s], ['folie', f]]) {
    for (const [k, r] of Object.entries(REGELN[art])) assert.strictEqual(b.attributes[k] && b.attributes[k].type, typ[r.typ], `${art}.${k}`);
  }
  // im Plugin eingebunden, im ZIP enthalten
  const haupt = fs.readFileSync(path.join(PLUGIN, 'scrollplaner.php'), 'utf8');
  assert.match(haupt, /require_once __DIR__ \. '\/slider\/slider\.php';/);
  assert.match(haupt, /Version:\s+1\.[1-9]\.\d+/);
});

test('FA-79 Slider und Folien sind im Block-Editor gültig, auch mit Standard-Einstellungen (Farbe, Abstand, Rahmen)', { skip: toolDa || process.env.CI ? false : 'tools/blockpruefung nicht installiert' }, () => {
  const markup = `<!-- wp:scrollplaner/slider {"autoplay":true,"uebergang":"blenden","align":"full","backgroundColor":"base","style":{"spacing":{"padding":{"top":"20px"}},"border":{"radius":"12px"}}} -->
<div class="wp-block-scrollplaner-slider alignfull has-base-background-color has-background" style="border-radius:12px;padding-top:20px"><!-- wp:scrollplaner/folie {"ausrichtung":"mitte","backgroundColor":"contrast"} -->
<div class="wp-block-scrollplaner-folie has-contrast-background-color has-background"><!-- wp:heading {"level":3} -->
<h3 class="wp-block-heading">Eins</h3>
<!-- /wp:heading --></div>
<!-- /wp:scrollplaner/folie -->

<!-- wp:scrollplaner/folie -->
<div class="wp-block-scrollplaner-folie"><!-- wp:paragraph -->
<p>Zwei</p>
<!-- /wp:paragraph --></div>
<!-- /wp:scrollplaner/folie --></div>
<!-- /wp:scrollplaner/slider -->`;
  const f = path.join(tmp, 's.html'); fs.writeFileSync(f, markup);
  const r = JSON.parse(execFileSync(process.execPath, [path.join(TOOL, 'pruefe.cjs'), f, '--plugin', PLUGIN], { encoding: 'utf8' }).trim().split('\n').pop());
  assert.deepStrictEqual(r.map((b) => b.name), ['scrollplaner/slider', 'scrollplaner/folie', 'core/heading', 'scrollplaner/folie', 'core/paragraph']);
  assert.deepStrictEqual(r.filter((b) => !b.valid || b.migrated), []);
  // Ohne Plugin bleiben die Inhalte normale Blöcke (gespeichertes Markup enthält sie vollständig)
  assert.ok(markup.includes('<h3 class="wp-block-heading">Eins</h3>') && markup.includes('<p>Zwei</p>'));
});

test('FA-71 Server-Ausgabe: Bühne, Pfeile, Navigation mit einem Knopf je Folie, Einstellungen als data-spl', { skip: ohnePhp }, () => {
  const r = slider({ nav: 'punkte', label: 'Referenzen' }, FOLIEN);
  assert.deepStrictEqual(r.enq, ['scrollplaner-slider-laufzeit']);
  const h = r.html;
  assert.match(h, /^<div class="spl spl-u-schieben spl-m-manuell spl-h-auto spl-p-innen spl-ps-kreis spl-n-punkte spl-np-unten spl-s-kein" style="--spl-pv-d:1;/);
  assert.match(h, /role="region" aria-roledescription="Karussell" aria-label="Referenzen" data-spl="\{&quot;modus&quot;:&quot;manuell&quot;/);
  assert.strictEqual((h.match(/class="spl-punkt"/g) || []).length, 5);
  assert.match(h, /aria-label="Folie 1 von 5" aria-current="true"/);
  assert.strictEqual((h.match(/aria-roledescription="Folie"/g) || []).length, 5);
  assert.match(h, /<button type="button" class="spl-pfeil spl-zurueck" aria-label="Vorherige Folie">/);
  assert.ok(!h.includes('wp-block-scrollplaner-slider">'), 'gespeicherter Wrapper wird ersetzt, nicht verschachtelt');
  assert.ok(h.includes('<div class="spl-folie-inhalt"><h3>Eins</h3>'));
  // keine Folien: keine Ausgabe
  assert.strictEqual(slider({}, []).html, '');
  // Zahlen, Balken, keine Navigation, Autoplay mit Pause-Knopf
  assert.match(slider({ nav: 'zahlen' }, FOLIEN).html, /<span class="spl-akt">1<\/span> \/ 5/);
  assert.match(slider({ nav: 'balken' }, FOLIEN).html, /spl-balken/);
  assert.ok(!/class="spl-(nav|leiste|pfeil)/.test(slider({ nav: 'keine', pfeile: false }, FOLIEN).html));
  assert.match(slider({ autoplay: true }, FOLIEN).html, /class="spl-pause" aria-label="Autoplay anhalten"/);
});

// Angriffe über Attribute: jeder Autor kann sie im Code-Editor setzen
const ANGRIFFE = {
  modus: '"><script>alert(1)</script>', uebergang: 'blenden" onmouseover="alert(1)', nav: ['punkte'], hoehe: { x: 1 },
  autoplay: 'true', loop: 1, intervall: '5;}</style><script>alert(2)</script>', proD: 1e9, abstand: -50, anschnitt: NaN, dauer: '1000',
  hoehePx: 99999, verhaeltnis: '16/9;background:url(https://evil.example/x)', scrollLaenge: 0.001,
  pfeilFarbe: 'red;background:url(https://evil.example/p.png)', pfeilHg: 'url(https://evil.example/p.png)', navFarbe: 'expression(alert(1))',
  navAktiv: 'var(--x);}body{display:none', rahmenFarbe: 'rgb(1,2,3);x:url(//evil.example)', folieHg: 'var(--wp--preset--color--base)',
  label: '"><img src=x onerror=alert(3)>Referenzen`', kurve: 'cubic-bezier(0,0,1,1)', align: 'full" onclick="alert(4)',
};
test('NFA-20 Slider-Attribute: Angriffe fallen weg, PHP (Website) und editor.js (Vorschau) filtern gleich', { skip: ohnePhp }, () => {
  const p = php(`echo json_encode(array('s' => scrollplaner_slider_werte($in['a']), 'f' => scrollplaner_slider_werte($in['f'], 'folie'), 'v' => scrollplaner_slider_variablen(scrollplaner_slider_werte($in['a']))));`,
    { a: ANGRIFFE, f: { ausrichtung: 'mitte"><x', hg: 'url(x)' } });
  const j = jsFilter();
  assert.deepStrictEqual(j.werte(ANGRIFFE, 'slider'), p.s, 'gleiche Werte in PHP und JS');
  assert.deepStrictEqual(j.werte({ ausrichtung: 'mitte"><x', hg: 'url(x)' }, 'folie'), p.f);
  assert.strictEqual(j.variablen(p.s), p.v, 'gleiche CSS-Variablen');
  assert.deepStrictEqual([p.s.modus, p.s.uebergang, p.s.nav, p.s.hoehe, p.s.autoplay, p.s.loop, p.s.intervall], ['manuell', 'schieben', 'punkte', 'auto', false, true, 5]);
  assert.deepStrictEqual([p.s.proD, p.s.abstand, p.s.anschnitt, p.s.dauer, p.s.hoehePx, p.s.scrollLaenge], [6, 0, 0, 500, 1200, 0.5]);
  assert.deepStrictEqual([p.s.pfeilFarbe, p.s.pfeilHg, p.s.navFarbe, p.s.navAktiv, p.s.rahmenFarbe, p.s.folieHg], ['', '', '', '', '', 'var(--wp--preset--color--base)']);
  assert.strictEqual(p.s.label, 'img src=x onerror=alert(3)Referenzen');
  assert.deepStrictEqual(p.f, { ausrichtung: 'oben' });
  // gute Farben bleiben
  for (const ok of ['#fff', '#A1b2C3', '#11223344', 'rgb(1, 2, 3)', 'rgba(10,20,30,.5)', 'rgb(10%,20%,30%)', 'var(--wp--preset--color--accent-2)']) assert.strictEqual(j.farbe(ok), ok, ok);
  for (const bad of ['red', 'rgb(1,2,3,4,5)', 'var(--x)', 'var(--wp--preset--color--a);x:y', '#ggg', 'rgba(1,2,3,2)']) assert.strictEqual(j.farbe(bad), '', bad);
  // Website-Ausgabe: nichts davon landet im HTML
  const h = slider(ANGRIFFE, [{ a: { ausrichtung: '"><script>alert(5)</script>' }, html: '<p>x</p>' }]).html;
  assert.ok(!/<script|<img|onerror=|onmouseover=|onclick=|evil\.example|expression|url\(|body\{/i.test(h.replace(/ aria-label="[^"<>]*"/g, '')), h);
  assert.match(h, /class="spl-folie spl-a-oben"/);
  assert.match(h, /aria-label="img src=x onerror=alert\(3\)Referenzen"/);
  assert.ok(!/ align/.test(h.slice(0, 300)), 'unbekannte Ausrichtung fällt weg');
});

const html5 = (a) => slider(a, FOLIEN).html;

test('FA-71 Pfeile, Punkte und Tastatur schalten die Folien, Ansage für Screenreader', { skip: ohnePhp }, async () => {
  const S = await seite(html5({ loop: false }));
  const { p } = S;
  let z = await zustand(p);
  assert.deepStrictEqual([z.aktiv, z.punkt, z.versteckt], [0, [true, false, false, false, false], [false, true, true, true, true]]);
  assert.strictEqual(await p.isDisabled('.spl-zurueck'), true, 'ohne Loop: zurück am Anfang gesperrt');
  await p.click('.spl-weiter'); await p.waitForTimeout(700);
  z = await zustand(p);
  assert.deepStrictEqual([z.aktiv, z.punkt[1], z.links > 1000], [1, true, true]);
  assert.strictEqual(await p.textContent('.spl-ansage'), 'Folie 2 von 5');
  await p.click('.spl-punkt >> nth=3'); await p.waitForTimeout(700);
  assert.strictEqual((await zustand(p)).aktiv, 3);
  await p.focus('.spl-bahn'); await p.keyboard.press('End'); await p.waitForTimeout(700);
  z = await zustand(p);
  assert.strictEqual(z.aktiv, 4); assert.strictEqual(await p.isDisabled('.spl-weiter'), true);
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(700);
  assert.strictEqual((await zustand(p)).aktiv, 3);
  await p.keyboard.press('Home'); await p.waitForTimeout(700);
  assert.strictEqual((await zustand(p)).aktiv, 0);
  // verdeckte Folien sind nicht per Tab erreichbar (inert)
  assert.deepStrictEqual(await p.evaluate(() => [...document.querySelectorAll('.spl-folie')].map((f) => f.hasAttribute('inert'))), [false, true, true, true, true]);
  assert.deepStrictEqual(S.fehler, []);
  await S.close();
});

test('FA-71 Ziehen mit der Maus und Wischen schalten weiter, nach dem Ziehen löst kein Link aus', { skip: ohnePhp }, async () => {
  let S = await seite(html5({}));
  const { p } = S;
  assert.ok(await p.evaluate(() => document.querySelector('.spl').classList.contains('spl-ziehen')));
  await p.evaluate(() => { window.__klick = 0; document.addEventListener('click', (e) => { if (e.target.closest('a')) { window.__klick++; e.preventDefault(); } }); });
  const b = await p.locator('.spl-bahn').boundingBox();
  await p.mouse.move(b.x + 600, b.y + 230); await p.mouse.down();
  for (let i = 1; i <= 10; i++) await p.mouse.move(b.x + 600 - i * 30, b.y + 230);
  await p.mouse.up(); await p.waitForTimeout(800);
  assert.strictEqual((await zustand(p)).aktiv, 1);
  assert.strictEqual(await p.evaluate(() => window.__klick), 0);
  await S.close();
  // Blenden: Wischen per Zeiger (Touch nutzt dieselben Pointer-Events)
  S = await seite(html5({ uebergang: 'blenden' }));
  const q = S.p, c = await q.locator('.spl-bahn').boundingBox();
  await q.mouse.move(c.x + 600, c.y + 100); await q.mouse.down();
  for (let i = 1; i <= 6; i++) await q.mouse.move(c.x + 600 - i * 20, c.y + 100);
  await q.mouse.up(); await q.waitForTimeout(100);
  assert.strictEqual((await zustand(q)).aktiv, 1);
  await S.close();
});

test('FA-72 Autoplay schaltet weiter, pausiert bei Maus darüber und per Pause-Knopf', { skip: ohnePhp }, async () => {
  const S = await seite(html5({ autoplay: true, intervall: 2, uebergang: 'blenden', dauer: 100 }));
  const { p } = S;
  await p.mouse.move(5, 790);
  await p.waitForTimeout(2300);
  assert.strictEqual((await zustand(p)).aktiv, 1, 'nach 2 s weiter');
  await p.hover('.spl-bahn'); await p.waitForTimeout(2300);
  assert.strictEqual((await zustand(p)).aktiv, 1, 'Maus darüber: Pause');
  await p.click('.spl-pause');
  assert.strictEqual(await p.getAttribute('.spl-pause', 'aria-label'), 'Autoplay starten');
  await p.mouse.move(5, 790); await p.evaluate(() => document.activeElement.blur());
  await p.waitForTimeout(2300);
  assert.strictEqual((await zustand(p)).aktiv, 1, 'angehalten bleibt angehalten');
  await p.click('.spl-pause'); await p.mouse.move(5, 790); await p.evaluate(() => document.activeElement.blur());
  await p.waitForTimeout(2300);
  assert.strictEqual((await zustand(p)).aktiv, 2, 'wieder gestartet');
  assert.strictEqual(await p.textContent('.spl-ansage'), '', 'Autoplay sagt nichts an');
  assert.deepStrictEqual(S.fehler, []);
  await S.close();
});

test('FA-73 Endlos: nach der letzten Folie die erste und zurück', { skip: ohnePhp }, async () => {
  const S = await seite(html5({ uebergang: 'blenden' }));
  const { p } = S;
  await p.click('.spl-zurueck'); assert.strictEqual((await zustand(p)).aktiv, 4);
  await p.click('.spl-weiter'); assert.strictEqual((await zustand(p)).aktiv, 0);
  assert.strictEqual(await p.isDisabled('.spl-zurueck'), false);
  await S.close();
});

test('FA-74 Übergänge Blenden, Zoom, Stapeln: nur die aktive Folie sichtbar, Dauer und Kurve aus den Einstellungen', { skip: ohnePhp }, async () => {
  for (const u of ['blenden', 'zoom', 'stapel']) {
    const S = await seite(html5({ uebergang: u, dauer: 300, kurve: 'linear' }));
    const { p } = S;
    await p.click('.spl-weiter'); await p.waitForTimeout(450);
    const st = await p.evaluate(() => [...document.querySelectorAll('.spl-folie')].map((f) => { const c = getComputedStyle(f); return [c.opacity, c.visibility, c.transitionDuration.split(',')[0], c.transitionTimingFunction.split(',')[0]]; }));
    assert.deepStrictEqual(st[1], ['1', 'visible', '0.3s', 'linear'], u);
    assert.deepStrictEqual(st.filter((x, i) => i !== 1).map((x) => x.slice(0, 2)), Array(4).fill(['0', 'hidden']), u);
    assert.strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector('.spl-bahn')).display), 'grid');
    await S.close();
  }
});

test('FA-74 Zoom und Stapeln: Folien bleiben während des Übergangs rund (keine eckigen Ecken)', { skip: ohnePhp }, async () => {
  for (const uebergang of ['zoom', 'stapel']) {
    const S = await seite(html5({ uebergang, dauer: 3000, rundung: 32, folieHg: '#00ff00', pfeilPos: 'unten', nav: 'keine' }), { davor: '<div style="height:40px"></div>' });
    await S.p.click('.spl-weiter');
    await S.p.waitForTimeout(400);
    const r = await S.p.evaluate(() => { const b = document.querySelector('.spl-bahn').getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width) }; });
    // Pixel ganz in der Ecke der Bühne: bei Rundung 32 px muss dort Hintergrund (weiß) sein, nicht die Folie (grün)
    // Treffer ganz in der Ecke der Bühne: bei Rundung 32 px liegt dort keine Folie (Abschnitt folgt der Rundung)
    const ecke = await S.p.evaluate(({ x, y }) => { const e = document.elementFromPoint(x + 2, y + 2); return !!(e && e.closest('.spl-folie')); }, r);
    assert.strictEqual(ecke, false, uebergang + ': Folie ragt eckig in die Ecke');
    const mitte = await S.p.evaluate(({ x, y, w }) => !!document.elementFromPoint(x + w / 2, y + 40).closest('.spl-folie'), r);
    assert.ok(mitte);
    const rund = await S.p.evaluate(() => getComputedStyle(document.querySelector('.spl-bahn')).borderTopLeftRadius);
    assert.strictEqual(rund, '32px', uebergang);
    await S.close();
  }
});

test('FA-75 Beim Scrollen: Slider bleibt stehen, startet und hält weich, Scrollen der Seite schaltet die Folien, Pfeil scrollt die Seite', { skip: ohnePhp }, async () => {
  const S = await seite(html5({ modus: 'scroll', scrollLaenge: 1 }), { davor: '<div style="height:400px">Davor</div>', danach: '<div style="height:1200px">Danach</div>' });
  const { p } = S;
  const h = await p.evaluate(() => { const r = document.querySelector('.spl'); return { h: r.offsetHeight, bh: r.querySelector('.spl-buehne').offsetHeight, pos: getComputedStyle(r.querySelector('.spl-buehne')).position, k: r.className }; });
  assert.strictEqual(h.pos, 'sticky'); assert.match(h.k, /spl-scroll/);
  assert.ok(Math.abs(h.h - (h.bh + 4 * 800 + 2 * 240)) < 2, `Höhe ${h.h} = Bühne + 4 Bildschirmhöhen + Halt am Anfang und Ende`);
  const L = async (y) => { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(120); return zustand(p); };
  assert.strictEqual((await L(0)).aktiv, 0);
  // Halt am Anfang: Bühne klebt schon, Folien stehen noch
  assert.strictEqual((await L(400 + 200)).links, 0);
  // weicher Start: kurz nach dem Halt langsamer als linear
  const frueh = (await L(400 + 240 + 160)).links, breite = await p.evaluate(() => { const b = document.querySelector('.spl-bahn'); return b.scrollWidth - b.clientWidth; });
  assert.ok(frueh > 0 && frueh < 0.05 * breite * 0.5, 'weich anlaufen: ' + frueh);
  assert.strictEqual((await L(400 + 240 + 800 * 2)).aktiv, 2);
  const z = await L(400 + 480 + 800 * 4);
  assert.strictEqual(z.aktiv, 4); assert.ok(z.links > 4000, 'Bahn stufenlos mitgeschoben');
  const top = await p.evaluate(() => Math.round(document.querySelector('.spl-buehne').getBoundingClientRect().top));
  assert.strictEqual(top, 0, 'Bühne klebt oben');
  await p.evaluate(() => window.scrollTo(0, 400 + 800));
  await p.click('.spl-weiter'); await p.waitForTimeout(900);
  // Ziel: Smoothstep(p) = 1/4 → p ≈ 0,3264
  assert.ok(Math.abs(await p.evaluate(() => window.scrollY) - (400 + 240 + 0.32635 * 3200)) < 4, 'Pfeil scrollt an die Stelle der nächsten Folie');
  assert.deepStrictEqual(S.fehler, []);
  await S.close();
});

test('FA-76 Folien pro Ansicht für Desktop, Tablet, Mobil, Abstand, Anschnitt, Höhe', { skip: ohnePhp }, async () => {
  const a = { proD: 3, proT: 2, proM: 1, abstand: 20, anschnitt: 40, hoehe: 'fest', hoehePx: 300 };
  for (const [width, pv] of [[1280, 3], [900, 2], [400, 1]]) {
    const S = await seite(html5(a), { width });
    const m = await S.p.evaluate(() => { const b = document.querySelector('.spl-bahn'), f = document.querySelector('.spl-folie'); return { bw: b.clientWidth, fw: f.getBoundingClientRect().width, fh: f.getBoundingClientRect().height, pl: getComputedStyle(b).paddingLeft }; });
    const inhalt = m.bw - 80;
    assert.ok(Math.abs(m.fw - (inhalt - (pv - 1) * 20) / pv) < 1.5, `${width}px: ${pv} pro Ansicht (${m.fw})`);
    assert.strictEqual(m.fh, 300); assert.strictEqual(m.pl, '40px');
    await S.close();
  }
  // Seitenverhältnis
  const S = await seite(html5({ hoehe: 'verhaeltnis', verhaeltnis: '4/3' }));
  const r = await S.p.evaluate(() => { const f = document.querySelector('.spl-folie').getBoundingClientRect(); return f.width / f.height; });
  assert.ok(Math.abs(r - 4 / 3) < 0.01, String(r));
  // drei pro Ansicht: letzte erreichbare Startfolie ist die dritte, Punkte markieren drei
  const T = await seite(html5({ proD: 3, loop: false }));
  await T.p.focus('.spl-bahn'); await T.p.keyboard.press('End'); await T.p.waitForTimeout(700);
  const z = await zustand(T.p);
  assert.deepStrictEqual([z.aktiv, z.punkt], [2, [false, false, true, true, true]]);
  await S.close(); await T.close();
});

test('FA-77 Design: Theme-Farben und eigene Farben, Pfeilstil und -position, Navigation, Folien-Rundung und Schatten', { skip: ohnePhp }, async () => {
  const S = await seite(html5({ pfeilStil: 'quadrat', pfeilPos: 'aussen', pfeilGroesse: 60, pfeilFarbe: '#ff0000', pfeilHg: 'var(--wp--preset--color--base)', nav: 'striche', navAktiv: 'rgb(0, 0, 255)', rundung: 20, schatten: 'mittel', innen: 24, folieHg: '#00ff00' }),
    { davor: '<style>body{--wp--preset--color--base:#123456}</style>' });
  const st = await S.p.evaluate(() => {
    const a = document.querySelector('.spl-weiter'), c = getComputedStyle(a), f = getComputedStyle(document.querySelector('.spl-folie')), r = document.querySelector('.spl-rahmen');
    const akt = getComputedStyle(document.querySelector('.spl-punkt[aria-current="true"]'));
    return { farbe: c.color, hg: c.backgroundColor, w: a.offsetWidth, rad: c.borderTopLeftRadius, pad: getComputedStyle(r).paddingLeft, rechts: Math.round(r.getBoundingClientRect().right - a.getBoundingClientRect().right),
      akt: akt.backgroundColor, aktW: akt.width, fr: f.borderTopLeftRadius, fs: f.boxShadow, fp: f.paddingTop, fhg: f.backgroundColor };
  });
  assert.deepStrictEqual(st, { farbe: 'rgb(255, 0, 0)', hg: 'rgb(18, 52, 86)', w: 60, rad: '6px', pad: '72px', rechts: 0, akt: 'rgb(0, 0, 255)', aktW: '44px', fr: '20px', fs: 'rgba(0, 0, 0, 0.14) 0px 6px 20px 0px', fp: '24px', fhg: 'rgb(0, 255, 0)' });
  // Einstellungen einer einzelnen Folie (Standard-Einstellungen von WordPress) gehen vor
  const T = await seite(slider({ folieHg: '#00ff00' }, [{ a: {}, html: '<p>a</p>' }]).html.replace('class="spl-folie spl-a-oben"', 'class="spl-folie spl-a-oben" style="background-color:#abcdef"'));
  assert.strictEqual(await T.p.evaluate(() => getComputedStyle(document.querySelector('.spl-folie')).backgroundColor), 'rgb(171, 205, 239)');
  await S.close(); await T.close();
});

test('FA-77 Handy: Pfeile, Pause und Navigation liegen unter den Folien, nie über dem Inhalt', { skip: ohnePhp }, async () => {
  const faelle = [
    { pfeilPos: 'innen', navPos: 'innen', autoplay: true },
    { pfeilPos: 'aussen', navPos: 'unten', nav: 'zahlen' },
    { pfeilPos: 'innen', navPos: 'unten', nav: 'striche', modus: 'scroll' },
  ];
  for (const a of faelle) {
    const S = await seite(html5(a), { width: 390, height: 800 });
    const m = await S.p.evaluate(() => {
      const box = (e) => e.getBoundingClientRect(), b = box(document.querySelector('.spl-bahn'));
      const teile = [...document.querySelectorAll('.spl-pfeil, .spl-pause, .spl-nav')].filter((e) => e.offsetParent !== null).map(box);
      return { teile: teile.length, ueber: teile.filter((t) => t.top < b.bottom - 0.5 && t.bottom > b.top + 0.5).length,
        breit: Math.round(b.width), aussen: teile.filter((t) => t.left < -0.5 || t.right > innerWidth + 0.5).length };
    });
    assert.ok(m.teile >= 3, JSON.stringify(a) + ' ' + JSON.stringify(m));
    assert.strictEqual(m.ueber, 0, 'Bedienelemente über den Folien: ' + JSON.stringify(a));
    assert.strictEqual(m.aussen, 0, 'Bedienelemente außerhalb des Bildschirms: ' + JSON.stringify(a));
    assert.strictEqual(m.breit, 390, 'Folien nutzen die ganze Breite');
    await S.close();
  }
  // Desktop unverändert: Pfeile innen liegen auf der Bahn
  const D = await seite(html5({ pfeilPos: 'innen' }));
  assert.ok(await D.p.evaluate(() => { const b = document.querySelector('.spl-bahn').getBoundingClientRect(), a = document.querySelector('.spl-weiter').getBoundingClientRect(); return a.top > b.top && a.bottom < b.bottom && a.right < b.right; }));
  await D.close();
});

test('FA-77 Desktop: Pfeile innen liegen nicht über Text, randlose Bilder bleiben randlos', { skip: ohnePhp }, async () => {
  for (const a of [{ pfeilPos: 'innen' }, { pfeilPos: 'innen', innen: 24, pfeilGroesse: 60, rahmen: 2 }, { pfeilPos: 'innen', proD: 3, abstand: 20 }]) {
    const S = await seite(slider(a, ['<h3>Dritte Karte</h3><p>Karte 3 von 4. Am Ende ein längerer Text, der bis an den Rand geht und umbricht.</p>', '<h3>Zwei</h3><p>Text</p>', '<h3>Drei</h3>', '<h3>Vier</h3>']).html);
    const m = await S.p.evaluate(() => {
      const box = (e) => e.getBoundingClientRect(), ueber = (x, y) => x.left < y.right && x.right > y.left && x.top < y.bottom && x.bottom > y.top;
      const pfeile = [...document.querySelectorAll('.spl-pfeil')].map(box);
      const texte = [...document.querySelectorAll('.spl-folie:not([aria-hidden="true"]) :is(h3, p)')].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); });
      return texte.filter((t) => pfeile.some((p) => ueber(p, t))).length;
    });
    assert.strictEqual(m, 0, 'Pfeil über Text: ' + JSON.stringify(a));
    await S.close();
  }
  const bild = '<figure class="wp-block-image"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="800" height="400" alt=""></figure>';
  const S = await seite(slider({ pfeilPos: 'innen', hoehe: 'fest', hoehePx: 300 }, [bild, bild]).html);
  const w = await S.p.evaluate(() => [document.querySelector('.spl-folie').getBoundingClientRect().width, document.querySelector('.spl-folie img').getBoundingClientRect().width]);
  assert.strictEqual(Math.round(w[1]), Math.round(w[0]), 'Bild allein bleibt randlos');
  await S.close();
});

test('FA-78 Ohne JavaScript scrollbar ohne Bedienelemente, bei reduzierter Bewegung kein Autoplay und kein Scroll-Modus', { skip: ohnePhp }, async () => {
  let S = await seite(html5({ autoplay: true, uebergang: 'blenden' }), { js: false });
  const ohne = await S.p.evaluate(() => ({ pfeil: getComputedStyle(document.querySelector('.spl-pfeil')).display, nav: getComputedStyle(document.querySelector('.spl-leiste')).display, bahn: getComputedStyle(document.querySelector('.spl-bahn')).overflowX, snap: getComputedStyle(document.querySelector('.spl-bahn')).scrollSnapType }));
  assert.deepStrictEqual(ohne, { pfeil: 'none', nav: 'none', bahn: 'auto', snap: 'x mandatory' });
  await S.close();
  S = await seite(html5({ autoplay: true, intervall: 2, uebergang: 'blenden', modus: 'manuell' }), { reducedMotion: 'reduce' });
  await S.p.waitForTimeout(2300);
  assert.strictEqual((await zustand(S.p)).aktiv, 0, 'kein Autoplay');
  assert.strictEqual(await S.p.getAttribute('.spl-pause', 'aria-label'), 'Autoplay starten');
  assert.strictEqual(await S.p.evaluate(() => getComputedStyle(document.querySelectorAll('.spl-folie')[1]).transitionDuration.split(',')[0]), '0s');
  await S.close();
  S = await seite(html5({ modus: 'scroll' }), { reducedMotion: 'reduce' });
  const k = await S.p.evaluate(() => [document.querySelector('.spl').classList.contains('spl-scroll'), getComputedStyle(document.querySelector('.spl-buehne')).position]);
  assert.deepStrictEqual(k, [false, 'static']);
  await S.close();
  // Rollen und Beschriftungen
  S = await seite(html5({}));
  const a = await S.p.evaluate(() => { const r = document.querySelector('.spl'), f = r.querySelectorAll('.spl-folie'); return [r.getAttribute('role'), r.getAttribute('aria-roledescription'), f[1].getAttribute('role'), f[1].getAttribute('aria-roledescription'), f[1].getAttribute('aria-label')]; });
  assert.deepStrictEqual(a, ['region', 'Karussell', 'group', 'Folie', '2 von 5']);
  await S.close();
});

test('FA-71 Verschachtelte Slider stören sich nicht', { skip: ohnePhp }, async () => {
  const innen = slider({ uebergang: 'blenden' }, ['<h3>A</h3>', '<h3>B</h3>']).html;
  const aussen = slider({ uebergang: 'blenden', pfeilPos: 'unten' }, [innen, '<h3>Zwei</h3>', '<h3>Drei</h3>']).html;
  const S = await seite(aussen);
  await S.p.click('.spl-folie .spl .spl-weiter', { timeout: 3000 });
  const z = await S.p.evaluate(() => [...document.querySelectorAll('.spl')].map((r) => [...r.querySelectorAll(':scope > .spl-buehne > .spl-rahmen > .spl-bahn > .spl-folie')].findIndex((f) => f.classList.contains('spl-aktiv'))));
  assert.deepStrictEqual(z, [0, 1]);
  assert.deepStrictEqual(S.fehler, []);
  await S.close();
});
