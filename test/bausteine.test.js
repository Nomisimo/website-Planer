// Eigene Blöcke aus Bauplänen (FA-80 bis FA-87, NFA-21): Prüfung und CSS in PHP (Plugin) und JS (App) gleich,
// Angriffe fallen weg, Blöcke sind im Block-Editor gültig, Darstellung und Animation im Browser, REST-Rechte.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { playwright } = require('./hilfe');
const B = require('../renderer/bauplan.js');

const ROOT = path.join(__dirname, '..'), PLUGIN = path.join(ROOT, 'wordpress-plugin', 'scrollplaner'), BS = path.join(PLUGIN, 'bausteine');
const TOOL = path.join(ROOT, 'tools', 'blockpruefung');
const toolDa = fs.existsSync(path.join(TOOL, 'node_modules', '@wordpress', 'blocks'));
const ohnePhp = spawnSync('php', ['-v']).status === 0 || process.env.CI ? false : 'php fehlt';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-bausteine-'));
const VORLAGEN = Object.values(B.VORLAGEN);

// PHP mit nachgebauten WordPress-Funktionen; $in = Eingabe (JSON)
function php(code, input) {
  const f = path.join(tmp, 'x' + Math.random().toString(36).slice(2) + '.php');
  fs.writeFileSync(f, `<?php
define('ABSPATH', '/');
$GLOBALS['opt'] = array(); $GLOBALS['kann'] = array(); $GLOBALS['routen'] = array();
function add_action() {} function add_filter() {}
function wp_json_file_decode($f, $o = array()) { return json_decode(file_get_contents($f), !empty($o['associative'])); }
function wp_json_encode($d, $o = 0) { return json_encode($d, $o); }
function __($t, $d = null) { return $t; }
function get_option($k, $s = false) { return isset($GLOBALS['opt'][$k]) ? $GLOBALS['opt'][$k] : $s; }
function update_option($k, $v) { $GLOBALS['opt'][$k] = $v; return true; }
function current_user_can($c) { return in_array($c, $GLOBALS['kann'], true); }
function register_rest_route($ns, $r, $a) { $GLOBALS['routen'][$ns . $r] = $a; }
function rest_ensure_response($x) { return $x; }
function is_wp_error($x) { return $x instanceof WP_Error; }
class WP_Error { public $code; public $text; public $data; function __construct($c, $t, $d = array()) { $this->code = $c; $this->text = $t; $this->data = $d; } }
class Anfrage implements ArrayAccess { public $b; public $p; function __construct($b, $p = array()) { $this->b = $b; $this->p = $p; } function get_body() { return $this->b; } function get_json_params() { return json_decode($this->b, true); }
  function offsetExists($k): bool { return isset($this->p[$k]); } #[\\ReturnTypeWillChange] function offsetGet($k) { return $this->p[$k]; } function offsetSet($k, $v): void {} function offsetUnset($k): void {} }
function fehler_oder($x) { return $x instanceof WP_Error ? array('__fehler' => $x->code, 'status' => isset($x->data['status']) ? $x->data['status'] : 0) : $x; }
require ${JSON.stringify(path.join(BS, 'bausteine.php'))};
$in = json_decode(file_get_contents('php://stdin'), true);
${code}`);
  return JSON.parse(execFileSync('php', [f], { input: JSON.stringify(input), encoding: 'utf8' }));
}
// PHP-Ergebnis von pruefen (+ CSS) für eine Liste von Bauplänen, ohne WP_Error (Array-Fehler wie im JS)
function phpPruefen(liste) {
  return php(`class_exists('WP_Error');
echo json_encode(array_map(function ($b) { $x = scrollplaner_baustein_pruefen($b); if ($x instanceof WP_Error) return array('__fehler' => $x->code); return array('b' => $x, 'css' => scrollplaner_baustein_css($x)); }, $in));`, liste);
}
function jsPruefen(liste) {
  return liste.map((b) => { const x = B.pruefen(b); return B.istFehler(x) ? { __fehler: x.__fehler } : { b: x, css: B.css(x) }; });
}
// PHP gibt ein leeres Stil-Objekt als [] aus
const gleich = (x) => JSON.parse(JSON.stringify(x).replace(/"stil":\[\]/g, '"stil":{}'));

// Angriffe und Grenzfälle (Bauplan kommt von außen: App, REST, Datei)
const zs = () => JSON.parse(JSON.stringify(B.VORLAGEN.zeitstrahl));
function mit(f) { const b = zs(); f(b); return b; }
const ANGRIFFE = [
  mit((b) => { b.name = 'x}body{display:none'; }),
  mit((b) => { b.name = 'a--b'; }),
  mit((b) => { b.name = 'ab-'; }),
  mit((b) => { b.name = 'zeitstrahl\n'; }),
  mit((b) => { b.name = 'Zeit'; }),
  mit((b) => { b.wurzel.stil.hg = 'red;}body{background:url(https://evil.example/x.png)'; }),
  mit((b) => { b.wurzel.stil.hg = 'url(javascript:alert(1))'; }),
  mit((b) => { b.wurzel.stil.hg = '#fff\n}body{color:red'; }),
  mit((b) => { b.wurzel.stil.farbe = 'rgb(1,2,3);background:url(x)'; }),
  mit((b) => { b.wurzel.stil.farbe = 'var(--x);}*{display:none'; }),
  mit((b) => { b.wurzel.stil.schrift = 'large)}body{x:y'; }),
  mit((b) => { b.wurzel.stil.schrift = 'large\n'; }),
  mit((b) => { b.wurzel.stil.abstand = '10px;}body{'; }),
  mit((b) => { b.wurzel.stil.abstand = 1e9; b.wurzel.stil.innen = -5; b.wurzel.stil.rundung = 12.6; }),
  mit((b) => { b.wurzel.stil.layout = 'grid;}'; b.wurzel.stil.spalten = 99; }),
  mit((b) => { b.wurzel.stil.deko = '<script>'; b.wurzel.stil.unbekannt = 'x'; }),
  mit((b) => { b.wurzel.kinder[0].id = 'w'; }),
  mit((b) => { b.wurzel.kinder[0].id = 'a b'; }),
  mit((b) => { b.wurzel.kinder[0].typ = 'script'; }),
  mit((b) => { b.wurzel.kinder[0].platzhalter = '<img src=x onerror=alert(1)>"`'; b.titel = '<b>Zeit</b>"strahl'; b.beschreibung = 'a\u0000b'; }),
  mit((b) => { b.wurzel.kinder[0].ebene = 9; b.wurzel.kinder[1].anzahl = 500; b.wurzel.kinder[1].titel = ''; }),
  mit((b) => { b.wurzel.kinder[1].kinder.push({ id: 'in', typ: 'wiederholung', kinder: [{ id: 'q', typ: 'text' }] }); }),
  mit((b) => { b.wurzel.kinder[1].kinder = []; }),
  mit((b) => { b.wurzel = { id: 'w', typ: 'text' }; }),
  mit((b) => { b.symbol = 'evil'; b.anim = 'boom'; }),
  mit((b) => { let k = b.wurzel; for (let i = 0; i < 8; i++) { const n = { id: 'g' + i, typ: 'gruppe', kinder: [] }; k.kinder.push(n); k = n; } }),
  mit((b) => { for (let i = 0; i < 90; i++) b.wurzel.kinder.push({ id: 't' + i, typ: 'text' }); }),
  mit((b) => { b.beschreibung = 'x'.repeat(70000); }),
  mit((b) => { b.wurzel.kinder = { a: { id: 'a', typ: 'text' } }; }),
  // ZUS-47 freie Anordnung: Werte begrenzt, Wiederholung mit „Frei“ fällt auf Untereinander zurück
  mit((b) => { b.wurzel.stil.layout = 'frei'; b.wurzel.stil.mobil = 'gleich'; b.wurzel.kinder[0].stil = { x: 333, y: 17, w: 1e9, h: -4 }; b.wurzel.kinder[1].stil.x = '10%;}body{'; b.wurzel.kinder[1].stil.layout = 'frei'; }),
  mit((b) => { b.wurzel.stil.layout = 'frei'; b.wurzel.stil.hoehe = 12.7; b.wurzel.kinder[1].stil.y = 5000; b.wurzel.kinder[1].stil.w = 1; }),
  // ZUS-49 Keyframes je Teil: Grenzen, Sortierung, falsche Typen fallen weg
  mit((b) => { b.wurzel.kinder[0].k = [{ t: 0.6, o: 0.5, x: 9999, y: -12.5, s: 1.5, r: 45, e: 0, c: [0.3, 2, 0.6, 1], boese: '<x>' }, { t: 0.1, o: 2, e: 7, c: [1, 2, 'x', 4] }, 'kein', [1, 2], { t: '0.3', o: '1', e: 1.5 }]; }),
  mit((b) => { b.wurzel.kinder[1].k = Array.from({ length: 30 }, (_, i) => ({ t: 1 - i / 30, x: i })); b.wurzel.k = { a: { t: 0 } }; }),
  mit((b) => { b.wurzel.kinder[1].kinder[0].k = [{ t: -1, s: 99, r: -99999, c: [-1, -9, 2, 9] }]; }),
  // ZUS-53 SVG-Teile: nur echtes SVG bis 40 000 Bytes, Pfad zeichnen (d) begrenzt
  mit((b) => { b.wurzel.kinder.push({ id: 'bild', typ: 'svg', svg: '<svg viewBox="0 0 10 10"><path d="M0 0L9 9" pathLength="1"/></svg>', k: [{ t: 0, d: 0 }, { t: 0.5, d: 7 }, { t: 1, d: -1, o: 1 }] }); }),
  mit((b) => { b.wurzel.kinder.push({ id: 'bild', typ: 'svg', svg: '<div>kein svg</div>' }); }),
  mit((b) => { b.wurzel.kinder.push({ id: 'bild', typ: 'svg', svg: '<svg>' + 'ä'.repeat(20000) + '</svg>' }); }),
  mit((b) => { b.wurzel.kinder.push({ id: 'bild', typ: 'svg', svg: { a: 1 } }); }),
  'kein json', null, [], 42,
];

test('FA-80 Regeln der App = Regeln des Plugins (regeln.json)', () => {
  assert.deepStrictEqual(B.REGELN, JSON.parse(fs.readFileSync(path.join(BS, 'regeln.json'), 'utf8')));
});

test('FA-80 Prüfung und CSS: Plugin (PHP) und App (JS) liefern dasselbe, Vorlagen sind gültig', { skip: ohnePhp }, () => {
  const liste = VORLAGEN.concat(ANGRIFFE);
  const p = gleich(phpPruefen(liste)), j = gleich(jsPruefen(liste));
  for (let i = 0; i < liste.length; i++) assert.deepStrictEqual(j[i], p[i], 'Fall ' + i);
  for (let i = 0; i < VORLAGEN.length; i++) assert.ok(!j[i].__fehler, 'Vorlage ' + VORLAGEN[i].name + ' gültig');
});

test('NFA-21 Angriffe: falsche Namen, Typen und Tiefe werden abgelehnt, Werte bereinigt, CSS bleibt im eigenen Block', () => {
  const r = jsPruefen(ANGRIFFE);
  const codes = r.map((x) => x.__fehler || 'ok');
  assert.deepStrictEqual(codes.slice(0, 5), ['baustein_name', 'baustein_name', 'baustein_name', 'baustein_name', 'baustein_name']);
  assert.deepStrictEqual(codes.slice(16, 19), ['baustein_id', 'baustein_id', 'baustein_typ']);
  assert.deepStrictEqual(codes.slice(21, 24), ['baustein_wdh', 'baustein_leer', 'baustein_wurzel']);
  assert.deepStrictEqual(codes.slice(25, 28), ['baustein_tiefe', 'baustein_knoten', 'baustein_gross']);
  assert.deepStrictEqual(codes.slice(-4), ['baustein_format', 'baustein_format', 'baustein_name', 'baustein_format']);
  for (const x of r.filter((y) => y.b)) {
    const regeln = x.css.split('\n');
    for (const z of regeln) {
      const sel = z.startsWith('@media') ? z.slice(z.indexOf('{') + 1) : z;
      assert.ok(sel.startsWith('.plb-' + x.b.name), 'Selektor außerhalb des Blocks: ' + z);
    }
    assert.ok(!/url\(|expression|javascript|<|@import|\\|body/i.test(x.css.replace(/@media \(max-width:600px\)/g, '')), x.css);
    // Klammern ausgeglichen: kein Ausbruch aus einer Regel
    assert.strictEqual((x.css.match(/{/g) || []).length, (x.css.match(/}/g) || []).length);
    const texte = [x.b.titel, x.b.beschreibung]; (function such(k) { if (k.platzhalter !== undefined) texte.push(k.platzhalter); if (k.titel !== undefined) texte.push(k.titel); (k.kinder || []).forEach(such); })(x.b.wurzel);
    assert.ok(texte.every((t) => !/[<>"`\u0000-\u001f]/.test(t)), texte.join('|'));
  }
  // Zahlen begrenzt und gerundet, unbekannte Schlüssel fallen weg
  const z = r[13].b.wurzel.stil;
  assert.deepStrictEqual([z.abstand, z.innen, z.rundung], [120, undefined, 13]);
  assert.deepStrictEqual(r[15].b.wurzel.stil, { abstand: 24 });
  assert.deepStrictEqual([r[20].b.wurzel.kinder[0].ebene, r[20].b.wurzel.kinder[1].anzahl, r[20].b.wurzel.kinder[1].titel], [3, 3, 'Eintrag']);
  assert.deepStrictEqual([r[24].b.symbol, r[24].b.anim], ['block-default', 'keine']);
});

function blockpruefung(baeplane, args) {
  const f = path.join(tmp, 'bs' + Math.random().toString(36).slice(2) + '.json');
  fs.writeFileSync(f, JSON.stringify(baeplane));
  return execFileSync('node', [path.join(TOOL, 'pruefe.cjs'), ...args, '--plugin', PLUGIN, '--bausteine', f], { encoding: 'utf8', cwd: TOOL });
}

test('FA-82 FA-83 Blöcke aus Vorlagen sind im Block-Editor gültig, auch nach Änderungen am Bauplan', { skip: toolDa || process.env.CI ? false : 'tools/blockpruefung nicht installiert' }, () => {
  const geprueft = VORLAGEN.map((b) => B.pruefen(b));
  for (const b of geprueft) {
    const html = blockpruefung(geprueft, ['/dev/null', '--erzeugen', 'scrollplaner-baustein/' + b.name]);
    assert.match(html, new RegExp('<!-- wp:scrollplaner-baustein/' + b.name + ' -->'));
    // nur Kern-Blöcke (mit className) und die eigenen Listen-/Eintrags-Blöcke
    const namen = [...html.matchAll(/<!-- wp:([a-z0-9/-]+)/g)].map((m) => m[1]);
    assert.ok(namen.every((n) => /^(heading|paragraph|image|buttons|button|group)$/.test(n) || n.startsWith('scrollplaner-baustein/' + b.name)), namen.join());
    const f = path.join(tmp, b.name + '.html'); fs.writeFileSync(f, html);
    const erg = JSON.parse(blockpruefung(geprueft, [f]));
    assert.ok(erg.length > 3 && erg.every((x) => x.valid && !x.migrated), JSON.stringify(erg.filter((x) => !x.valid)));
    // Gestaltung zentral ändern (Layout, Farben, Deko, Animation): gespeichertes Markup bleibt gültig
    const neu = geprueft.map((x) => (x.name === b.name ? B.pruefen(Object.assign({}, x, { anim: 'keine', wurzel: Object.assign({}, x.wurzel, { stil: { layout: 'reihe', hg: '#123456', innen: 40 } }) })) : x));
    const erg2 = JSON.parse(blockpruefung(neu, [f]));
    assert.ok(erg2.every((x) => x.valid && !x.migrated), 'nach Änderung gültig: ' + b.name);
  }
});

let BR;
before(async () => {
  const { chromium } = playwright();
  BR = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
});
after(() => BR && BR.close());
async function seite(b, { width = 1200, height = 800, reducedMotion = 'no-preference', davor = '', danach = '' } = {}) {
  const c = await BR.newContext({ viewport: { width, height }, reducedMotion });
  const p = await c.newPage();
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
  await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font:16px sans-serif;--wp--preset--color--primary:#2f5bff;--wp--preset--color--base:#fff;--wp--preset--color--contrast:#111;--wp--preset--font-size--small:13px;--wp--preset--font-size--xx-large:48px}</style>
<style>${fs.readFileSync(path.join(BS, 'bausteine.css'), 'utf8')}</style><style>${B.css(b)}</style></head>
<body>${davor}${B.vorschau(b)}${danach}<script>${fs.readFileSync(path.join(BS, 'laufzeit.js'), 'utf8')}</script></body></html>`);
  await p.waitForTimeout(80);
  return { p, fehler, close: () => c.close() };
}

test('FA-84 FA-85 Zeitstrahl: Linie in der Mitte, Stationen abwechselnd links und rechts, auf dem Handy untereinander', async () => {
  const b = B.pruefen(B.VORLAGEN.zeitstrahl);
  const S = await seite(b);
  const m = await S.p.evaluate(() => {
    const l = document.querySelector('.plb-liste'), lb = l.getBoundingClientRect(), mitte = lb.left + lb.width / 2;
    const e = [...l.querySelectorAll('.plb-eintrag')].map((x) => x.getBoundingClientRect());
    const linie = getComputedStyle(l, '::before');
    const punkt = getComputedStyle(l.querySelector('.plb-eintrag'), '::before');
    return { seiten: e.map((r) => (r.right <= mitte ? 'l' : r.left >= mitte ? 'r' : 'x')), linie: [linie.width, linie.backgroundColor], punkt: punkt.backgroundColor,
      karte: [getComputedStyle(l.querySelector('.plb-eintrag')).borderRadius, getComputedStyle(l.querySelector('.plb-eintrag')).paddingTop],
      kopf: getComputedStyle(document.querySelector('.plb-zeitstrahl__kopf')).textAlign, jahr: getComputedStyle(document.querySelector('.plb-zeitstrahl__jahr')).fontSize };
  });
  assert.deepStrictEqual(m, { seiten: ['l', 'r', 'l', 'r'], linie: ['2px', 'rgb(17, 17, 17)'], punkt: 'rgb(17, 17, 17)', karte: ['12px', '20px'], kopf: 'center', jahr: '13px' });
  await S.close();
  // Farbe, die das Theme nicht kennt: Linie und Punkte nehmen die Textfarbe statt zu verschwinden
  const fremd = B.pruefen(JSON.parse(JSON.stringify(B.VORLAGEN.zeitstrahl).replace('var(--wp--preset--color--contrast)', 'var(--wp--preset--color--gibt-es-nicht)')));
  const F = await seite(fremd, { davor: '<style>body{color:rgb(1, 2, 3)}</style>' });
  assert.deepStrictEqual(await F.p.evaluate(() => [getComputedStyle(document.querySelector('.plb-liste'), '::before').backgroundColor, getComputedStyle(document.querySelector('.plb-eintrag'), '::before').backgroundColor]), ['rgb(1, 2, 3)', 'rgb(1, 2, 3)']);
  await F.close();
  const H = await seite(b, { width: 390 });
  const h = await H.p.evaluate(() => [...document.querySelectorAll('.plb-eintrag')].map((x) => Math.round(x.getBoundingClientRect().left)));
  assert.ok(h.every((x) => x === h[0]), 'auf dem Handy alle Stationen auf einer Seite: ' + h);
  await H.close();
});

test('FA-84 FA-85 Karten-Raster, Fragen mit Nummern, Kennzahlen in einer Reihe', async () => {
  const K = await seite(B.pruefen(B.VORLAGEN.karten));
  const k = await K.p.evaluate(() => { const e = [...document.querySelectorAll('.plb-eintrag')].map((x) => x.getBoundingClientRect()); return { reihe: e.every((r) => Math.abs(r.top - e[0].top) < 1), schatten: getComputedStyle(document.querySelector('.plb-eintrag')).boxShadow !== 'none' }; });
  assert.deepStrictEqual(k, { reihe: true, schatten: true });
  await K.close();
  const F = await seite(B.pruefen(B.VORLAGEN.faq));
  const f = await F.p.evaluate(() => [...document.querySelectorAll('.plb-eintrag')].map((x) => getComputedStyle(x, '::before').content));
  assert.deepStrictEqual(f, ['counter(plb)', 'counter(plb)', 'counter(plb)', 'counter(plb)']);
  assert.ok(await F.p.evaluate(() => document.querySelector('.plb-faq').getBoundingClientRect().width <= 760));
  await F.close();
  const Z = await seite(B.pruefen(B.VORLAGEN.zahlen), { width: 1000 });
  const z = await Z.p.evaluate(() => { const e = [...document.querySelectorAll('.plb-eintrag')].map((x) => x.getBoundingClientRect()); return { reihe: e.every((r) => Math.abs(r.top - e[0].top) < 1), breit: Math.round(e[0].width) === Math.round(e[1].width), gross: getComputedStyle(document.querySelector('.plb-zahlen__za')).fontSize }; });
  assert.deepStrictEqual(z, { reihe: true, breit: true, gross: '48px' });
  await Z.close();
});

test('FA-86 Animation: Einträge erscheinen beim Scrollen, Linie wächst mit, bei reduzierter Bewegung alles sofort sichtbar', async () => {
  const b = B.pruefen(B.VORLAGEN.zeitstrahl);
  const lang = '<div style="height:1200px"></div>';
  const S = await seite(b, { davor: lang, danach: lang });
  const vorher = await S.p.evaluate(() => ({ js: document.querySelector('.plb').classList.contains('plb-js'), da: document.querySelectorAll('.plb-da').length, op: getComputedStyle(document.querySelector('.plb-eintrag')).opacity, p: document.querySelector('.plb-liste').style.getPropertyValue('--plb-p') }));
  assert.deepStrictEqual(vorher, { js: true, da: 0, op: '0', p: '0.000' });
  await S.p.evaluate(() => document.querySelector('.plb-liste').scrollIntoView({ block: 'start' }));
  await S.p.waitForTimeout(900);
  const nachher = await S.p.evaluate(() => ({ da: document.querySelectorAll('.plb-da').length, p: +document.querySelector('.plb-liste').style.getPropertyValue('--plb-p') }));
  assert.ok(nachher.da >= 1 && nachher.p > 0, JSON.stringify(nachher));
  assert.deepStrictEqual(S.fehler, []);
  await S.close();
  const R = await seite(b, { reducedMotion: 'reduce', davor: lang });
  const r = await R.p.evaluate(() => ({ js: document.querySelector('.plb').classList.contains('plb-js'), op: getComputedStyle(document.querySelector('.plb-eintrag')).opacity }));
  assert.deepStrictEqual(r, { js: false, op: '1' });
  await R.close();
});

test('FA-81 NFA-21 REST: lesen ab edit_posts, speichern und löschen nur mit manage_options; Prüfung, Größe und Anzahl begrenzt', { skip: ohnePhp }, () => {
  const r = php(`scrollplaner_bausteine_rest(); $R = $GLOBALS['routen']; $out = array();
$lesen = $R['scrollplaner/v1/bausteine'][0]['permission_callback']; $admin = $R['scrollplaner/v1/bausteine'][1]['permission_callback'];
foreach (array(array(), array('edit_posts'), array('edit_posts', 'manage_options')) as $k) { $GLOBALS['kann'] = $k; $a = $admin(); $out['rechte'][] = array($lesen(), $a === true ? true : fehler_oder($a)); }
$GLOBALS['kann'] = array('edit_posts', 'manage_options');
$out['gut'] = scrollplaner_bausteine_speichern(new Anfrage(json_encode($in['gut'])))['name'];
$out['schlecht'] = fehler_oder(scrollplaner_bausteine_speichern(new Anfrage(json_encode($in['schlecht']))));
$out['gross'] = fehler_oder(scrollplaner_bausteine_speichern(new Anfrage(str_repeat(' ', 70000) . json_encode($in['gut']))));
$out['liste'] = array_keys(scrollplaner_bausteine_alle());
// gespeicherte Option manipuliert: wird beim Laden erneut geprüft
$GLOBALS['opt']['scrollplaner_bausteine']['boese'] = array('name' => 'boese', 'wurzel' => array('id' => 'w', 'typ' => 'script'));
$out['geladen'] = array_keys(scrollplaner_bausteine_alle());
for ($i = 0; $i < 60; $i++) { $b = $in['gut']; $b['name'] = 'b' . $i; $x = scrollplaner_bausteine_speichern(new Anfrage(json_encode($b))); if ($x instanceof WP_Error) { $out['grenze'] = array($i, $x->code); break; } }
$out['loeschen'] = scrollplaner_bausteine_loeschen(new Anfrage('', array('name' => 'zeitstrahl')));
$out['fehlt'] = fehler_oder(scrollplaner_bausteine_loeschen(new Anfrage('', array('name' => 'zeitstrahl'))));
echo json_encode($out);`, { gut: B.VORLAGEN.zeitstrahl, schlecht: ANGRIFFE[0] });
  assert.deepStrictEqual(r.rechte, [[false, { __fehler: 'baustein_rechte', status: 403 }], [true, { __fehler: 'baustein_rechte', status: 403 }], [true, true]]);
  assert.strictEqual(r.gut, 'zeitstrahl');
  assert.deepStrictEqual(r.schlecht, { __fehler: 'baustein_name', status: 400 });
  assert.deepStrictEqual(r.gross, { __fehler: 'baustein_gross', status: 413 });
  assert.deepStrictEqual([r.liste, r.geladen], [['zeitstrahl'], ['zeitstrahl']]);
  assert.deepStrictEqual(r.grenze, [48, 'baustein_anzahl'], 'höchstens 50 Blöcke (zeitstrahl + boese zählen mit)');
  assert.deepStrictEqual(r.loeschen, { geloescht: 'zeitstrahl' });
  assert.deepStrictEqual(r.fehlt, { __fehler: 'baustein_fehlt', status: 404 });
});

test('ZUS-53 SVG-Teil: gültig mit Pfad zeichnen, sonst klarer Fehler; CSS zeichnet über --pd', () => {
  const r = jsPruefen(ANGRIFFE);
  const i = ANGRIFFE.length - 8;
  assert.deepStrictEqual(r.slice(i + 1, i + 4).map((x) => x.__fehler), ['baustein_svg', 'baustein_svg', 'baustein_svg'], 'kein SVG, über 40 000 Bytes (Umlaute zählen doppelt), kein Text');
  const g = r[i].b, k = g.wurzel.kinder.find((x) => x.id === 'bild');
  assert.match(k.svg, /^<svg/);
  assert.deepStrictEqual(k.k.map((x) => x.d), [0, 1, 0], 'd auf 0..1 begrenzt');
  assert.match(r[i].css, /\.plb-zeitstrahl__bild \[pathLength\]\{stroke-dasharray:1 1;stroke-dashoffset:calc\(1 - var\(--pd,1\)\)\}/);
  assert.match(B.vorschau(g), /<div class="plb-svg plb-zeitstrahl__bild"><svg/);
  assert.ok(B.keyframesAlle(g).bild, 'Keyframes des SVG-Teils gehen an die Laufzeit');
});

test('ZUS-53 Plugin: SVG wird mit Allowlist bereinigt (kein script, style, on…, href)', { skip: ohnePhp }, () => {
  const a = php(`function wp_kses($s, $e) { return $e; } echo json_encode(scrollplaner_baustein_svg_sicher('<svg/>'));`, null);
  for (const t of ['script', 'style', 'foreignobject', 'a', 'image', 'use', 'animate', 'set']) assert.ok(!(t in a), 'Tag erlaubt: ' + t);
  for (const [t, at] of Object.entries(a)) for (const n of Object.keys(at)) assert.ok(!/^on|href|style/.test(n), t + ' erlaubt ' + n);
  assert.ok(a.path.pathlength && a.path.d && a.svg.viewbox, 'Pfad und viewBox bleiben');
});
