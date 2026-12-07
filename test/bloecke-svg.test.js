// SVG-Teile mit „Pfad zeichnen“ in „Blöcke bauen“ (ZUS-53): SVG wählen, bereinigt einfügen, ersetzen,
// Keyframe-Wert „Pfad zeichnen“, Vorschau und Laufzeit setzen --pd.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { playwright } = require('./hilfe');
const B = require('../renderer/bauplan.js');

const SEITE = 'file://' + path.join(__dirname, '..', 'renderer', 'bloecke.html');
const LAUFZEIT = fs.readFileSync(path.join(__dirname, '..', 'wordpress-plugin', 'scrollplaner', 'laufzeit.js'), 'utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-svg-'));
const KREIS = path.join(tmp, 'kreis.svg');
fs.writeFileSync(KREIS, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>*{fill:red}</style><script>alert(1)</script><circle cx="50" cy="50" r="40" fill="none" stroke="#000" onclick="alert(2)"/></svg>');
const LINIE = path.join(tmp, 'linie.svg');
fs.writeFileSync(LINIE, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 5H10" stroke="#000"/></svg>');
const KAPUTT = path.join(tmp, 'kaputt.svg');
fs.writeFileSync(KAPUTT, 'kein svg');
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
const svgKnoten = (b) => { let r = null; (function such(k) { if (k.typ === 'svg') r = k; (k.kinder || []).forEach(such); })(b.wurzel); return r; };
async function lage(p, v) { await p.evaluate((v) => { const r = document.querySelector('#zP'); r.value = String(v * 1000); r.dispatchEvent(new Event('input')); }, v); }

test('ZUS-53 SVG-Teil hinzufügen: bereinigt, Pfad zeichnen per Keyframe, Vorschau folgt, Ersetzen und Fehlertext', async () => {
  const S = await seite(); const { p } = S;
  try {
    assert.ok(await p.$eval('#neuTyp', (s) => [...s.options].some((o) => o.value === 'svg')), 'SVG in der Auswahl');
    await p.selectOption('#neuTyp', 'svg');
    const [wahl] = await Promise.all([p.waitForEvent('filechooser'), p.click('#hinzu')]);
    await wahl.setFiles(KREIS);
    await p.waitForFunction(() => /eingefügt/.test(document.querySelector('#msg').textContent));
    let k = svgKnoten(await plan(p));
    assert.ok(k, 'SVG-Teil im Plan');
    assert.ok(!/script|style|onclick/i.test(k.svg), k.svg);
    assert.match(k.svg, /pathLength="1"/);
    // Keyframes: 0 % gezeichnet am Anfang, 100 % am Ende
    await lage(p, 0); await p.click('#zKf');
    await p.fill('#eigenschaften [data-kf="d"]', '0'); await p.press('#eigenschaften [data-kf="d"]', 'Enter');
    await lage(p, 1); await p.click('#zKf');
    await p.fill('#eigenschaften [data-kf="d"]', '100'); await p.press('#eigenschaften [data-kf="d"]', 'Enter');
    k = svgKnoten(await plan(p));
    assert.deepStrictEqual(k.k.map((x) => [x.t, x.d]), [[0, 0], [1, 1]]);
    await lage(p, 0.5); await p.waitForTimeout(100);
    const pd = await p.frameLocator('#vorschau').locator('.plb-svg').first().evaluate((e) => e.style.getPropertyValue('--pd'));
    assert.strictEqual(+pd, 0.5);
    // Ersetzen: gleicher Knoten, neues SVG, Keyframes bleiben
    const [w2] = await Promise.all([p.waitForEvent('filechooser'), p.click('#eigenschaften button:has-text("SVG ersetzen")')]);
    await w2.setFiles(LINIE);
    await p.waitForFunction(() => /ersetzt/.test(document.querySelector('#msg').textContent));
    const k2 = svgKnoten(await plan(p));
    assert.strictEqual(k2.id, k.id); assert.match(k2.svg, /<path/); assert.strictEqual(k2.k.length, 2);
    // kaputte Datei: Fehlertext, Plan unverändert
    const [w3] = await Promise.all([p.waitForEvent('filechooser'), p.click('#eigenschaften button:has-text("SVG ersetzen")')]);
    await w3.setFiles(KAPUTT);
    await p.waitForFunction(() => document.querySelector('#msg').textContent.length > 0 && !/ersetzt/.test(document.querySelector('#msg').textContent));
    assert.match(await p.textContent('#msg'), /SVG/);
    assert.strictEqual(svgKnoten(await plan(p)).svg, k2.svg);
    assert.deepStrictEqual(S.fehler, []);
  } finally { await S.close(); }
});

test('ZUS-53 Website: Laufzeit zeichnet den Pfad beim Scrollen (--pd), Linie endet geschlossen', async () => {
  const roh = JSON.parse(JSON.stringify(B.VORLAGEN.zeitstrahl));
  roh.wurzel.kinder.push({ id: 'kreis', typ: 'svg', svg: '<svg viewBox="0 0 100 100" width="100%"><circle cx="50" cy="50" r="40" fill="none" stroke="#000" stroke-width="4" pathLength="1"/></svg>', stil: {}, k: [{ t: 0, d: 0 }, { t: 0.6, d: 1 }] });
  const b = B.pruefen(roh); assert.ok(!B.istFehler(b), JSON.stringify(b));
  const km = B.keyframesAlle(b);
  const html = `<!doctype html><html><head><style>body{margin:0}${B.css(b)}</style></head><body><div style="height:1500px"></div>
    <div class="plb plb-${b.name}"><script type="application/json" class="plb-k" data-plb="${b.name}">${JSON.stringify(km)}</script>${B.vorschau(b).replace(/^<div[^>]*>|<\/div>$/g, '')}</div><div style="height:3000px"></div>
    <script>${LAUFZEIT}</script></body></html>`;
  const c = await BR.newContext({ viewport: { width: 1200, height: 800 } });
  try {
    const p = await c.newPage(); await p.setContent(html); await p.waitForTimeout(100);
    // ZUS-100: die Laufzeit misst die echte Länge (--pl) statt pathLength; Anteil = Versatz / Länge
    const off = () => p.$eval('.plb-svg circle', (e) => Math.round(parseFloat(getComputedStyle(e).strokeDashoffset.replace(/^calc\(/, '')) / (parseFloat(e.style.getPropertyValue('--pl')) || 1) * 1000) / 1000);
    assert.deepStrictEqual(await p.$eval('.plb-svg circle', (e) => [e.getAttribute('pathLength'), e.classList.contains('zgp'), Math.round(parseFloat(e.style.getPropertyValue('--pl')))]), [null, true, 251]);
    assert.strictEqual(await off(), 1, 'unter dem Bild: nichts gezeichnet');
    const top = await p.$eval('.plb-svg', (e) => e.getBoundingClientRect().top + scrollY);
    await p.evaluate((y) => scrollTo(0, y), top - 800 + 250); await p.waitForTimeout(150);
    const mitte = await off();
    assert.ok(mitte > 0 && mitte < 1, 'halb gezeichnet: ' + mitte);
    const hoch = await p.$eval('.plb-svg', (e) => e.offsetHeight);
    await p.evaluate((y) => scrollTo(0, y), top + hoch); await p.waitForTimeout(150);
    assert.strictEqual(await off(), 0, 'oben hinaus: Kreis geschlossen');
  } finally { await c.close(); }
});
