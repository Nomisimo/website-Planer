// Keyframe-Timeline je Teil in „Blöcke bauen“ (ZUS-49): Keyframe setzen, Werte, Übergang per Rechtsklick,
// Vorlagen, Vorschau am Abspielkopf; Laufzeit auf der Website animiert jedes Teil nach seiner eigenen Lage.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { playwright } = require('./hilfe');
const B = require('../renderer/bauplan.js');

const SEITE = 'file://' + path.join(__dirname, '..', 'renderer', 'bloecke.html');
const LAUFZEIT = fs.readFileSync(path.join(__dirname, '..', 'wordpress-plugin', 'scrollplaner', 'laufzeit.js'), 'utf8');
let BR;
before(async () => {
  const { chromium } = playwright();
  BR = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
});
after(() => BR && BR.close());

async function seite() {
  const c = await BR.newContext({ viewport: { width: 1360, height: 900 } });
  const p = await c.newPage();
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Blocked script execution in 'about:srcdoc'/.test(m.text())) fehler.push(m.text()); });
  await p.goto(SEITE); await p.waitForFunction(() => window.__bloecke);
  await p.waitForFunction(() => document.querySelector('#vorschau').contentDocument.querySelector('.plb'));
  return { p, fehler, close: () => c.close() };
}
const plan = (p) => p.evaluate(() => JSON.parse(JSON.stringify(window.__bloecke.plan())));
const knoten = (b, id) => { let r = null; (function such(k) { if (k.id === id) r = k; (k.kinder || []).forEach(such); })(b.wurzel); return r; };
const stilIn = (p, sel) => p.frameLocator('#vorschau').locator(sel).first().evaluate((e) => ({ o: e.style.opacity, t: e.style.transform }));
async function lage(p, v) { await p.evaluate((v) => { const r = document.querySelector('#zP'); r.value = String(v * 1000); r.dispatchEvent(new Event('input')); }, v); }

test('ZUS-49 Timeline zeigt alle Teile, Keyframe setzen am Abspielkopf, Werte ändern, Vorschau folgt dem Abspielkopf', async () => {
  const S = await seite(); const { p } = S;
  try {
    const zeilen = await p.$$eval('#zSpuren .zn', (l) => l.map((x) => x.textContent));
    assert.deepStrictEqual(zeilen, ['Unsere Geschichte', 'Station', '2026', 'Meilenstein', 'Was in diesem Jahr passiert ist.']);
    // ohne Teil: Fehlertext
    await p.click('#zKf');
    assert.match(await p.textContent('#msg'), /Erst ein Teil wählen/);
    await p.click('#zSpuren .zn[data-id="kopf"]');
    await lage(p, 0.1); await p.click('#zKf');
    await p.fill('#eigenschaften [data-kf="o"]', '0'); await p.press('#eigenschaften [data-kf="o"]', 'Enter');
    await p.fill('#eigenschaften [data-kf="y"]', '80'); await p.press('#eigenschaften [data-kf="y"]', 'Enter');
    await lage(p, 0.4); await p.click('#zKf');
    let k = knoten(await plan(p), 'kopf').k;
    assert.strictEqual(k.length, 2);
    assert.deepStrictEqual([k[0].t, k[0].o, k[0].y], [0.1, 0, 80]);
    assert.deepStrictEqual([k[1].t, k[1].o, k[1].y], [0.4, 0, 80], 'neuer Keyframe übernimmt den Wert an der Stelle');
    await p.fill('#eigenschaften [data-kf="o"]', '100'); await p.press('#eigenschaften [data-kf="o"]', 'Enter');
    await p.fill('#eigenschaften [data-kf="y"]', '0'); await p.press('#eigenschaften [data-kf="y"]', 'Enter');
    assert.strictEqual(await p.locator('#zSpuren .zt[data-id="kopf"] .zkf').count(), 2);
    // Vorschau: halb zwischen den Keyframes
    await lage(p, 0.25); await p.waitForTimeout(100);
    const v = await stilIn(p, '.plb-zeitstrahl__kopf');
    assert.strictEqual(v.o, '0.5'); assert.match(v.t, /translate\(0px, 40px\)/);
    await lage(p, 0.9); await p.waitForTimeout(100);
    assert.strictEqual((await stilIn(p, '.plb-zeitstrahl__kopf')).o, '1');
    assert.deepStrictEqual(S.fehler, []);
  } finally { await S.close(); }
});

test('ZUS-49 Rechtsklick auf eine Raute: Übergang wählen, Keyframe löschen; Vorlage anwenden; Raute ziehen verschiebt die Lage', async () => {
  const S = await seite(); const { p } = S;
  try {
    await p.click('#zSpuren .zn[data-id="st"]');
    await p.selectOption('#zVorlage', 'unten');
    let k = knoten(await plan(p), 'st').k;
    assert.deepStrictEqual(k.map((q) => [q.t, q.o, q.y]), [[0.05, 0, 60], [0.3, 1, 0]]);
    assert.match(await p.textContent('#msg'), /Vorlage „Von unten“/);
    // Übergang per Rechtsklick
    await p.click('#zSpuren .zt[data-id="st"] .zkf[data-i="0"]', { button: 'right' });
    await p.click('#zmenue button:has-text("Überschwingen")');
    k = knoten(await plan(p), 'st').k;
    assert.deepStrictEqual(k[0].c, [0.34, 1.56, 0.64, 1]);
    assert.strictEqual(await p.inputValue('#eigenschaften [data-kf="e"]'), '5');
    // Raute ziehen
    const r = await p.locator('#zSpuren .zt[data-id="st"] .zkf[data-i="1"]').boundingBox(), bahn = await p.locator('#zSpuren .zt[data-id="st"] .zbahn').boundingBox();
    await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down();
    await p.mouse.move(bahn.x + bahn.width * 0.5, r.y + r.height / 2, { steps: 5 }); await p.mouse.up();
    k = knoten(await plan(p), 'st').k;
    assert.ok(Math.abs(k[1].t - 0.5) < 0.01, 'neue Lage ' + k[1].t);
    // Entf löscht den gewählten Keyframe, nicht das Teil
    await p.click('#zSpuren .zt[data-id="st"] .zkf[data-i="1"]');
    await p.keyboard.press('Delete');
    assert.strictEqual(knoten(await plan(p), 'st').k.length, 1);
    await p.click('#zSpuren .zt[data-id="st"] .zkf[data-i="0"]', { button: 'right' });
    await p.click('#zmenue button:has-text("Keyframe löschen")');
    assert.ok(!knoten(await plan(p), 'st').k, 'letzter gelöscht: keine Keyframes mehr');
    assert.ok(knoten(await plan(p), 'st'), 'Teil bleibt');
    await p.keyboard.press('Control+z');
    assert.strictEqual(knoten(await plan(p), 'st').k.length, 1, 'rückgängig');
    assert.deepStrictEqual(S.fehler, []);
  } finally { await S.close(); }
});

test('ZUS-49 Website: Laufzeit animiert jedes Teil nach seiner eigenen Lage im Bild, Wiederholung je Eintrag, reduzierte Bewegung aus', async () => {
  const roh = JSON.parse(JSON.stringify(B.VORLAGEN.zeitstrahl));
  roh.wurzel.kinder[1].k = [{ t: 0, o: 0, x: 0, y: 100, s: 1, r: 0, e: 0 }, { t: 0.5, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0 }];
  const b = B.pruefen(roh), km = B.keyframesAlle(b);
  assert.deepStrictEqual(Object.keys(km), ['st']);
  const html = (ruhig) => `<!doctype html><html><head><style>body{margin:0}${B.css(b)}</style></head><body><div style="height:1500px"></div>
    <div class="plb plb-${b.name}"><script type="application/json" class="plb-k" data-plb="${b.name}">${JSON.stringify(km)}</script>${B.vorschau(b).replace(/^<div[^>]*>|<\/div>$/g, '')}</div><div style="height:3000px"></div>
    <script>${ruhig ? 'window.matchMedia=function(){return{matches:true}};' : ''}${LAUFZEIT}</script></body></html>`;
  const c = await BR.newContext({ viewport: { width: 1200, height: 800 } });
  try {
    const p = await c.newPage(); await p.setContent(html(false)); await p.waitForTimeout(100);
    const werte = () => p.$$eval('.plb-eintrag', (l) => l.map((e) => ({ o: +e.style.opacity, t: e.style.transform })));
    let w = await werte();
    assert.strictEqual(w.length, 4);
    assert.ok(w.every((x) => x.o === 0), 'unter dem Bild: unsichtbar');
    // so scrollen, dass der erste Eintrag halb drin ist, der letzte noch nicht
    const top = await p.$eval('.plb-eintrag', (e) => e.getBoundingClientRect().top + scrollY);
    await p.evaluate((y) => scrollTo(0, y), top - 800 + 300); await p.waitForTimeout(150);
    w = await werte();
    assert.ok(w[0].o > 0.2 && w[0].o <= 1, 'erster Eintrag blendet ein: ' + w[0].o);
    assert.ok(w[3].o < w[0].o, 'späterer Eintrag ist weiter zurück');
    assert.match(w[0].t, /translate\(0px, [\d.]+px\)/);
    // die eigene Verschiebung verfälscht die Messung nicht (gleiche Werte bei erneutem Messen)
    await p.evaluate(() => dispatchEvent(new Event('scroll'))); await p.waitForTimeout(100);
    assert.deepStrictEqual(await werte(), w);
    const r = await c.newPage(); await r.setContent(html(true)); await r.waitForTimeout(100);
    assert.ok((await r.$$eval('.plb-eintrag', (l) => l.map((e) => e.style.opacity))).every((o) => o === ''), 'reduzierte Bewegung: nichts');
  } finally { await c.close(); }
});

test('ZUS-49 Plugin: Block gibt die Keyframes als JSON-Markierung aus und lädt die Laufzeit', () => {
  const php = fs.readFileSync(path.join(__dirname, '..', 'wordpress-plugin', 'scrollplaner', 'bausteine', 'bausteine.php'), 'utf8');
  assert.match(php, /class="plb-k" data-plb="' \. esc_attr\( \$n \) \. '">' \. wp_json_encode\( \$km, JSON_HEX_TAG/);
  assert.match(php, /wp_enqueue_script\( 'scrollplaner-laufzeit' \)/);
  assert.match(LAUFZEIT, /querySelectorAll\('\.plb-k'\)/);
  assert.ok(!/</.test(LAUFZEIT.replace(/^\/\*[\s\S]*?\*\//, '')), 'Laufzeit ohne <');
});
