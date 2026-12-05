// SVG-Import (FA-90, FA-91, NFA-22): sicher einlesen, in Teile zerlegen
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { playwright } = require('./hilfe');

const MODUL = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'svgimport.js'), 'utf8');
let BR, P;
before(async () => {
  const { chromium } = playwright();
  BR = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  P = await BR.newPage();
  P.__anfragen = [];
  P.on('request', (r) => { if (!/^(about|data):/.test(r.url())) P.__anfragen.push(r.url()); });
  await P.setContent('<!doctype html><html><body></body></html>');
  await P.addScriptTag({ content: MODUL });
});
after(() => BR && BR.close());

const zerlegen = (svg, opt) => P.evaluate(([s, o]) => {
  try { return window.SvgImport.zerlegen(s, o); } catch (e) { return { fehler: e.message }; }
}, [svg, opt || {}]);

const BOESE = `<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY x "boom">]>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 200 100" onload="window.__x=1">
  <style>@import url(https://example.com/a.css); rect{fill:red}</style>
  <script>window.__x=2</script>
  <foreignObject width="100" height="100"><div xmlns="http://www.w3.org/1999/xhtml"><img src="https://example.com/p.png"/></div></foreignObject>
  <image href="https://example.com/b.png" width="10" height="10"/>
  <image xlink:href="javascript:alert(1)" width="10" height="10"/>
  <a href="javascript:alert(1)"><rect x="10" y="10" width="40" height="20" fill="#336699" onclick="window.__x=3"/></a>
  <path d="M0 0h10v10z" fill="url(https://example.com/#g)" style="fill:url(javascript:alert(1));stroke:#000"/>
  <use href="https://example.com/s.svg#a"/>
</svg>`;

test('NFA-22 SVG-Import entfernt Skripte, Ereignisse, foreignObject und externe Verweise', async () => {
  const r = await zerlegen(BOESE);
  assert.ok(!r.fehler, r.fehler);
  const alles = JSON.stringify(r);
  for (const v of ['script', 'onload', 'onclick', 'foreignObject', 'example.com', 'javascript', '@import', 'boom']) {
    assert.ok(!alles.includes(v), 'enthält noch ' + v);
  }
  assert.strictEqual(await P.evaluate(() => window.__x), undefined, 'Code wurde ausgeführt');
  assert.deepStrictEqual(P.__anfragen, [], 'externe Anfragen: ' + P.__anfragen.join(', '));
  // der Inhalt des Links bleibt als Fläche erhalten
  assert.ok(r.teile.some((t) => t.art === 'flaeche' && t.farbe === '#336699'));
});

test('NFA-22 SVG-Import: kaputte, leere und zu große Dateien mit verständlichem Fehler', async () => {
  assert.match((await zerlegen('<svg')).fehler, /kein gültiges SVG/);
  assert.match((await zerlegen('<html><body>x</body></html>')).fehler, /kein gültiges SVG/);
  assert.match((await zerlegen('')).fehler, /leer/);
  assert.match((await zerlegen('<svg xmlns="http://www.w3.org/2000/svg"><g/></svg>')).fehler, /nichts Sichtbares/);
  const gross = '<svg xmlns="http://www.w3.org/2000/svg">' + '<!--' + 'x'.repeat(2.1 * 1024 * 1024) + '--></svg>';
  assert.match((await zerlegen(gross)).fehler, /größer als 2 MB/);
});

const PLAKAT = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 800 600">
  <defs><linearGradient id="v"><stop offset="0" stop-color="#f00"/><stop offset="1" stop-color="#00f"/></linearGradient></defs>
  <style>.k{fill:#e9b949}</style>
  <g>
    <rect width="800" height="600" fill="#fafafa"/>
    <rect class="k" x="40" y="40" width="200" height="100" rx="20"/>
    <circle cx="500" cy="100" r="50" fill="rgb(29, 31, 36)"/>
    <text x="40" y="250" font-size="48" font-weight="bold" font-family="Georgia, serif" fill="#1d1f24">Hallo Welt</text>
    <g transform="translate(400 300) scale(2)"><path d="M0 0h50v50h-50z" fill="url(#v)"/></g>
    <rect x="600" y="400" width="100" height="100" fill="#000" transform="rotate(45 650 450)"/>
  </g>
</svg>`;

test('FA-90 SVG-Import zerlegt in Flächen, Texte und Bildteile mit Lage in SVG-Einheiten', async () => {
  const r = await zerlegen(PLAKAT);
  assert.ok(!r.fehler, r.fehler);
  assert.strictEqual(r.breite, 800); assert.strictEqual(r.hoehe, 600);
  assert.strictEqual(r.teile.length, 6, 'die einzelne Gruppe wird aufgeklappt');
  const [hg, karte, kreis, text, verlauf, gedreht] = r.teile;
  assert.deepStrictEqual([hg.art, hg.farbe, hg.x, hg.y, hg.w, hg.h], ['flaeche', '#fafafa', 0, 0, 800, 600]);
  assert.deepStrictEqual([karte.art, karte.farbe, karte.rund, karte.x, karte.w], ['flaeche', '#e9b949', 20, 40, 200], 'Klasse aus <style> wird übernommen');
  assert.deepStrictEqual([kreis.art, kreis.farbe, kreis.rund, kreis.x, kreis.y], ['flaeche', '#1d1f24', 50, 450, 50]);
  assert.strictEqual(text.art, 'text');
  assert.deepStrictEqual([text.text, text.groesse, text.gewicht, text.schrift, text.farbe], ['Hallo Welt', 48, 700, 'serif', '#1d1f24']);
  assert.strictEqual(verlauf.art, 'bild', 'Verlauf bleibt Grafik');
  assert.deepStrictEqual([verlauf.x, verlauf.y, verlauf.w, verlauf.h], [400, 300, 100, 100], 'Lage mit Transformation der Gruppe');
  assert.match(verlauf.svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="400 300 100 100"/);
  assert.match(verlauf.svg, /<linearGradient id="v"/);
  assert.strictEqual(gedreht.art, 'bild', 'gedrehte Fläche bleibt Grafik');
  // jeder Bildteil ist ein gültiges, eigenständiges SVG, das sich zeichnen lässt
  const ok = await P.evaluate((svg) => new Promise((res) => { const i = new Image(); i.onload = () => res(i.naturalWidth > 0); i.onerror = () => res(false); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }), verlauf.svg);
  assert.ok(ok, 'Bildteil lässt sich nicht laden');
  assert.match(r.ganz, /viewBox="0 0 800 600"/);
});

test('FA-90 SVG-Import: mehr als 60 Teile, der Rest wird ein gemeinsamer Bildteil', async () => {
  let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 100">';
  for (let i = 0; i < 80; i++) s += `<rect x="${i * 12}" y="0" width="10" height="10" fill="#123456"/>`;
  const r = await zerlegen(s + '</svg>');
  assert.strictEqual(r.teile.length, 60);
  const letzt = r.teile[59];
  assert.deepStrictEqual([letzt.art, letzt.zusammen, letzt.x, letzt.w], ['bild', 21, 59 * 12, 20 * 12 + 10]);
});

// ---------- Editor: Szene ----------
const { editor, leer } = require('./hilfe');

test('FA-91 SVG in der Szene: ein Block aus einzelnen Elementen, alle ausgewählt, ohne Animation, Export mit normalen Blöcken', async () => {
  const E = await editor();
  try {
    const { page } = E;
    await leer(page);
    await page.setInputFiles('#svgFile', { name: 'Plakat.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(PLAKAT) });
    await page.waitForFunction(() => window.__sp.doc.els.length === 6);
    const r = await page.evaluate(() => { const S = window.__sp; return { els: JSON.parse(JSON.stringify(S.doc.els)), multi: S.multi, note: document.querySelector('#note').textContent, blocks: S.buildBlocks() }; });
    assert.deepStrictEqual(r.els.map((e) => e.type), ['box', 'box', 'box', 'h', 'img', 'img']);
    assert.ok(r.els.every((e) => e.kf.length === 0), 'keine automatische Animation');
    assert.deepStrictEqual(r.multi, r.els.map((e) => e.id), 'alle neuen Elemente sind ausgewählt');
    assert.ok(r.els.length < 2 || (r.els[0].grp && r.els.every((e) => e.grp === r.els[0].grp)), 'alle Teile in einer Gruppe (ZUS-17)');
    assert.match(r.note, /„Plakat“ mit 6 Elementen eingefügt/);
    // 800 breit passt ohne Verkleinern in 1280: mittig, Lage relativ zueinander bleibt
    const [hg, karte, kreis, h, bild] = r.els;
    assert.strictEqual(hg.d.x, 240); assert.strictEqual(hg.d.w, 800); assert.strictEqual(karte.d.x - hg.d.x, 40);
    assert.deepStrictEqual([karte.st.bg, karte.st.rad, kreis.st.rad], ['#e9b949', 20, 50]);
    assert.deepStrictEqual([h.text, h.d.fs, h.st.fw, h.st.ff], ['Hallo Welt', 48, 700, 'serif']);
    assert.match(bild.src, /^data:image\/svg\+xml/); assert.strictEqual(bild.alt, 'Plakat – Teil 5');
    assert.match(r.blocks, /<!-- wp:heading \{[^}]*"className":"pl-el pl-e[a-z0-9]+"/);
    assert.match(r.blocks, /Hallo Welt/);
    // ein Element einzeln animieren
    const kf = await page.evaluate((id) => { const S = window.__sp; const e = S.doc.els.find((x) => x.id === id); S.applyPreset(e, 'fadeUp'); S.commit(); return S.doc.els.filter((x) => x.kf.length).length; }, h.id);
    assert.strictEqual(kf, 1);
    // rückgängig entfernt den ganzen Import in einem Schritt
    await page.evaluate(() => { window.__sp.undo(); window.__sp.undo(); });
    assert.strictEqual(await page.evaluate(() => window.__sp.doc.els.length), 0);
    assert.deepStrictEqual(E.fehler, []);
  } finally { await E.close(); }
});

test('FA-91 SVG in der Szene: großes SVG wird auf die Breite verkleinert, kaputtes SVG zeigt einen Fehler', async () => {
  const E = await editor();
  try {
    const { page } = E;
    await leer(page);
    const r = await page.evaluate(() => {
      const S = window.__sp;
      const ids = S.svgEinfuegen('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2240 400"><rect width="2240" height="400" fill="#ff0000"/><text x="0" y="100" font-size="80" fill="#000">Groß</text></svg>', 'Banner');
      const e = S.doc.els.find((x) => x.id === ids[0]), t = S.doc.els.find((x) => x.id === ids[1]);
      const kaputt = S.svgEinfuegen('<svg><nicht', 'Kaputt');
      return { w: e.d.w, x: e.d.x, fs: t.d.fs, kaputt, n: S.doc.els.length, note: document.querySelector('#note').textContent };
    });
    assert.deepStrictEqual([r.w, r.x, r.fs], [1120, 80, 40]);
    assert.strictEqual(r.kaputt, null); assert.strictEqual(r.n, 2);
    assert.match(r.note, /kein gültiges SVG.*neu exportieren/);
  } finally { await E.close(); }
});

test('FA-91 Editor enthält dieselbe SVG-Import-Datei (eine Datei auch als Browser-Version)', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  const m = /\/\* SVGIMPORT START[^\n]*\*\/\n([\s\S]*?)\n\/\* SVGIMPORT ENDE \*\//.exec(html);
  assert.ok(m, 'Marken fehlen');
  assert.strictEqual(m[1], MODUL.trim(), 'renderer/index.html veraltet: npm run svg:einbetten');
});

// ---------- Block-Builder: SVG als Startpunkt ----------
const Bauplan = require('../renderer/bauplan.js');
const KACHELN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
  <rect width="800" height="600" fill="#fafafa"/>
  <text x="400" y="70" font-size="48" text-anchor="middle" fill="#111111">Unsere Zahlen</text>
  <rect x="40" y="120" width="220" height="200" rx="12" fill="#eeeeee"/>
  <text x="60" y="180" font-size="40" fill="#000000">120</text>
  <text x="60" y="220" font-size="16" fill="#333333">Kunden</text>
  <rect x="290" y="120" width="220" height="200" rx="12" fill="#eeeeee"/>
  <text x="310" y="180" font-size="40" fill="#000000">45</text>
  <path d="M310 220h60v60h-60z" fill="url(#x)"/>
  <rect x="300" y="400" width="200" height="48" rx="24" fill="#ff0066"/>
  <text x="400" y="430" font-size="16" text-anchor="middle" fill="#ffffff">Mehr erfahren</text>
</svg>`;

test('FA-92 SVG als Startpunkt: Flächen mit Inhalt werden Gruppen, Nebeneinander Reihen, Fläche mit kurzem Text Button', async () => {
  const r = await zerlegen(KACHELN, { maxTeile: 200 });
  const p = Bauplan.ausSvg(r, 'Zahlen Übersicht');
  const x = Bauplan.pruefen(p);
  assert.ok(!Bauplan.istFehler(x), x.text);
  assert.strictEqual(x.name, 'zahlen-uebersicht'); assert.strictEqual(x.titel, 'Zahlen Übersicht');
  const w = x.wurzel;
  assert.strictEqual(w.stil.hg, '#fafafa', 'Hintergrund über alles wird Hintergrund des Blocks');
  assert.deepStrictEqual(w.kinder.map((k) => k.typ), ['ueberschrift', 'gruppe', 'button']);
  assert.deepStrictEqual([w.kinder[0].platzhalter, w.kinder[0].ebene, w.kinder[0].stil.textAusrichtung], ['Unsere Zahlen', 2, 'mitte']);
  const reihe = w.kinder[1];
  assert.strictEqual(reihe.stil.layout, 'reihe'); assert.strictEqual(reihe.kinder.length, 2);
  const [k1, k2] = reihe.kinder;
  assert.deepStrictEqual([k1.typ, k1.stil.hg, k1.stil.rundung], ['gruppe', '#eeeeee', 12]);
  assert.ok(k1.stil.innen > 0);
  assert.deepStrictEqual(k1.kinder.map((k) => [k.typ, k.platzhalter]), [['ueberschrift', '120'], ['text', 'Kunden']]);
  assert.deepStrictEqual(k2.kinder.map((k) => k.typ), ['ueberschrift', 'bild']);
  assert.deepStrictEqual([w.kinder[2].platzhalter, w.kinder[2].stil.hg, w.kinder[2].stil.farbe, w.kinder[2].stil.rundung], ['Mehr erfahren', '#ff0066', '#ffffff', 24]);
  // das CSS daraus bleibt sauber
  assert.match(Bauplan.css(x), /\.plb-zahlen-uebersicht/);
});

test('FA-92 Fenster Blöcke bauen: „Aus SVG …“ erzeugt den Bauplan mit Vorschau, kaputtes SVG zeigt einen Fehler', async () => {
  const c = await BR.newContext({ viewport: { width: 1360, height: 880 } });
  const p = await c.newPage();
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
  try {
    await p.goto('file://' + path.join(__dirname, '..', 'renderer', 'bloecke.html'));
    await p.waitForFunction(() => window.__bloecke);
    await p.setInputFiles('#svgDatei', { name: 'Zahlen Übersicht.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(KACHELN) });
    await p.waitForFunction(() => window.__bloecke.plan().name === 'zahlen-uebersicht');
    assert.match(await p.textContent('#msg'), /Bauplan aus „Zahlen Übersicht“ erzeugt.*1 Bild-Platzhalter/);
    await p.frameLocator('#vorschau').locator('text=Mehr erfahren').waitFor();
    await p.setInputFiles('#svgDatei', { name: 'kaputt.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg><x') });
    await p.waitForFunction(() => /kein gültiges SVG/.test(document.querySelector('#msg').textContent));
    assert.strictEqual(await p.evaluate(() => window.__bloecke.plan().name), 'zahlen-uebersicht', 'alter Bauplan bleibt');
    assert.deepStrictEqual(fehler, []);
  } finally { await c.close(); }
});
