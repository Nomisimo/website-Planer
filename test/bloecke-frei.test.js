// Fenster „Blöcke bauen“ als freie Fläche (ZUS-47): Teile im View anklicken, ziehen, Größe per Griff,
// Anordnung „Frei“ mit Lage in Promille/px, auf dem Handy untereinander, Umsortieren im Fluss, Rückgängig.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { playwright } = require('./hilfe');
const B = require('../renderer/bauplan.js');

const SEITE = 'file://' + path.join(__dirname, '..', 'renderer', 'bloecke.html');
let BR;
before(async () => {
  const { chromium } = playwright();
  BR = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
});
after(() => BR && BR.close());

async function seite() {
  const c = await BR.newContext({ viewport: { width: 1360, height: 880 } });
  const p = await c.newPage();
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Blocked script execution in 'about:srcdoc'/.test(m.text())) fehler.push(m.text()); });
  await p.goto(SEITE); await p.waitForFunction(() => window.__bloecke);
  return { p, fehler, close: () => c.close() };
}
const plan = (p) => p.evaluate(() => JSON.parse(JSON.stringify(window.__bloecke.plan())));
const knoten = (b, id) => { let r = null; (function such(k) { if (k.id === id) r = k; (k.kinder || []).forEach(such); })(b.wurzel); return r; };
async function vorlage(p, v) {
  await p.selectOption('#vorlage', v); await p.click('#neu');
  await p.waitForFunction(() => document.querySelector('#vorschau').contentDocument.querySelector('.plb'));
  await p.waitForTimeout(150);
}
const box = (p, sel) => p.frameLocator('#vorschau').locator(sel).first().boundingBox();
async function ziehe(p, von, dx, dy) {
  await p.mouse.move(von.x, von.y); await p.mouse.down();
  for (let i = 1; i <= 6; i++) await p.mouse.move(von.x + dx * i / 6, von.y + dy * i / 6);
  await p.mouse.up(); await p.waitForTimeout(250);
}

test('ZUS-47 Anordnung Frei: CSS legt Teile fest (Promille und px), auf dem Handy untereinander, Wiederholung bleibt im Fluss', () => {
  const b = B.pruefen(B.VORLAGEN.frei), css = B.css(b);
  assert.match(css, /@media \(min-width:601px\)\{\.plb-freie-flaeche\{display:block;position:relative;min-height:360px\}/);
  assert.match(css, /\.plb-freie-flaeche__bi\{position:absolute;left:55%;top:40px;margin:0;width:40%;height:280px\}/);
  assert.match(css, /^\.plb-freie-flaeche\{display:flex;flex-direction:column;gap:16px\}/m, 'Handy: untereinander');
  const g = B.pruefen({ name: 'gg', wurzel: { id: 'w', typ: 'gruppe', stil: { layout: 'frei', mobil: 'gleich' }, kinder: [{ id: 'a', typ: 'text', stil: { x: 333, y: 9 } }, { id: 'l', typ: 'wiederholung', stil: { layout: 'frei', x: 10 }, kinder: [{ id: 't', typ: 'text' }] }] } });
  const cg = B.css(g);
  assert.match(cg, /^\.plb-gg\{position:relative;min-height:320px\}/m, 'Wie Desktop: auch auf dem Handy frei');
  assert.match(cg, /\.plb-gg__a\{position:absolute;left:33\.3%;top:9px;margin:0\}/);
  assert.match(cg, /\.plb-gg__l-liste\{position:absolute;left:1%/, 'Wiederholung wird als Liste platziert');
  assert.match(cg, /\.plb-gg__l-liste\{display:flex;flex-direction:column/, 'Frei in einer Wiederholung gilt als Untereinander');
  assert.deepStrictEqual(B.pruefen({ name: 'gg', wurzel: { id: 'w', typ: 'gruppe', kinder: [{ id: 'a', typ: 'text', stil: { x: 5000, y: -3, w: '1;}' } }] } }).wurzel.kinder[0].stil, { x: 1000 });
});

test('ZUS-47 Freie Fläche: Teil im View anklicken wählt es, Ziehen verschiebt mit Einrasten, Strg+Z macht es rückgängig', async () => {
  const S = await seite(); const { p } = S;
  try {
    await vorlage(p, 'frei');
    const vor = knoten(await plan(p), 'tx').stil;
    const b = await box(p, '.plb-freie-flaeche__tx');
    await ziehe(p, { x: b.x + 20, y: b.y + b.height / 2 }, 123, 57);
    const nach = knoten(await plan(p), 'tx').stil;
    assert.strictEqual(await p.evaluate(() => document.querySelector('#baum [aria-selected="true"]').dataset.id), 'tx', 'Klick im View wählt das Teil');
    assert.ok(Math.abs(nach.y - (vor.y + 57)) <= 7, 'oben ' + nach.y);
    const breite = await p.evaluate(() => document.querySelector('#vorschau').contentDocument.querySelector('.plb').clientWidth);
    assert.ok(Math.abs((nach.x - vor.x) / 1000 * breite - 123) <= 8, 'links ' + nach.x);
    assert.strictEqual(nach.w, vor.w, 'Breite bleibt');
    // Lage steht rechts in den Feldern
    assert.strictEqual(await p.inputValue('#eigenschaften [data-lage="y"]'), String(nach.y));
    const nb = await box(p, '.plb-freie-flaeche__tx');
    assert.ok(Math.abs(nb.y - b.y - (nach.y - vor.y)) <= 2, 'Vorschau folgt');
    // Alt: ohne Einrasten, auf den px genau
    await p.keyboard.down('Alt'); await ziehe(p, { x: nb.x + 20, y: nb.y + nb.height / 2 }, 0, 31); await p.keyboard.up('Alt');
    assert.strictEqual(knoten(await plan(p), 'tx').stil.y, nach.y + 31);
    // Pfeiltaste und Rückgängig
    await p.click('#zieh-info'); await p.keyboard.press('Shift+ArrowDown');
    assert.strictEqual(knoten(await plan(p), 'tx').stil.y, nach.y + 41);
    await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z');
    assert.deepStrictEqual(knoten(await plan(p), 'tx').stil, vor, 'dreimal rückgängig = Ausgangslage');
    await p.keyboard.press('Control+Shift+z');
    assert.strictEqual(knoten(await plan(p), 'tx').stil.y, nach.y);
    assert.deepStrictEqual(S.fehler, []);
  } finally { await S.close(); }
});

test('ZUS-47 Griffe: Ecke ändert Breite und Höhe, Fläche unten ziehen ändert ihre Höhe, Handy zeigt alles untereinander', async () => {
  const S = await seite(); const { p } = S;
  try {
    await vorlage(p, 'frei');
    await (await p.frameLocator('#vorschau').locator('.plb-freie-flaeche__bi')).click();
    assert.strictEqual(await p.getAttribute('#rahmen', 'data-art'), 'frei');
    const vor = knoten(await plan(p), 'bi').stil;
    const g = await p.locator('#rahmen i[data-g="se"]').boundingBox();
    await ziehe(p, { x: g.x + 5, y: g.y + 5 }, -60, 40);
    const nach = knoten(await plan(p), 'bi').stil;
    assert.strictEqual(nach.x, vor.x, 'links bleibt'); assert.strictEqual(nach.y, vor.y, 'oben bleibt');
    assert.ok(nach.w < vor.w - 40, 'schmaler ' + nach.w); assert.ok(Math.abs(nach.h - (vor.h + 40)) <= 7, 'höher ' + nach.h);
    // die Fläche selbst: nur unten ein Griff, ändert die Höhe
    await p.click('#baum li[data-id="w"]');
    assert.strictEqual(await p.getAttribute('#rahmen', 'data-art'), 'flaeche');
    const s = await p.locator('#rahmen i[data-g="s"]').boundingBox();
    await ziehe(p, { x: s.x + 5, y: s.y + 5 }, 0, 100);
    assert.ok(Math.abs(knoten(await plan(p), 'w').stil.hoehe - 460) <= 3, 'Höhe ' + knoten(await plan(p), 'w').stil.hoehe);
    // Handy: untereinander, keine freien Griffe
    await p.click('#v-handy'); await p.waitForTimeout(200);
    const pos = await p.frameLocator('#vorschau').locator('.plb-freie-flaeche__bi').evaluate((e) => getComputedStyle(e).position);
    assert.strictEqual(pos, 'static');
    await p.click('#baum li[data-id="bi"]');
    assert.strictEqual(await p.getAttribute('#rahmen', 'data-art'), 'fluss');
    assert.deepStrictEqual(S.fehler, []);
  } finally { await S.close(); }
});

test('ZUS-47 Zeitstrahl selbst bauen: Ziehen sortiert im Fluss um, Wechsel auf Frei lässt Teile an ihrer Stelle, neues Teil kommt darunter', async () => {
  const S = await seite(); const { p } = S;
  try {
    await vorlage(p, 'zeitstrahl');
    // Jahr unter den Text ziehen: Reihenfolge in der Station ändert sich
    const j = await box(p, '.plb-zeitstrahl__jahr'), t = await box(p, '.plb-zeitstrahl__tx');
    await ziehe(p, { x: j.x + 10, y: j.y + j.height / 2 }, 0, t.y + t.height - j.y);
    assert.deepStrictEqual(knoten(await plan(p), 'st').kinder.map((k) => k.id), ['ti', 'tx', 'jahr']);
    // Ganzer Block auf Frei: Überschrift bleibt sichtbar an ihrer Stelle
    const k0 = await box(p, '.plb-zeitstrahl__kopf');
    await p.click('#baum li[data-id="w"]');
    await p.selectOption('#eigenschaften select >> nth=0', 'frei');
    await p.waitForTimeout(250);
    const w = await plan(p);
    assert.strictEqual(w.wurzel.stil.layout, 'frei');
    assert.ok(w.wurzel.stil.hoehe > 300, 'Höhe übernommen ' + w.wurzel.stil.hoehe);
    const k1 = await box(p, '.plb-zeitstrahl__kopf');
    assert.ok(Math.abs(k1.y - k0.y) <= 3 && Math.abs(k1.x - k0.x) <= 3, 'Überschrift bleibt stehen');
    // in einer Wiederholung gibt es kein Frei
    await p.click('#baum li[data-id="st"]');
    assert.ok(!(await p.locator('#eigenschaften select >> nth=0').innerHTML()).includes('value="frei"'));
    // neues Teil in die freie Fläche: unter die vorhandenen
    await p.click('#baum li[data-id="w"]'); await p.selectOption('#neuTyp', 'text'); await p.click('#hinzu'); await p.waitForTimeout(200);
    const b2 = await plan(p), neu = b2.wurzel.kinder[b2.wurzel.kinder.length - 1];
    assert.ok(neu.stil.y > (knoten(b2, 'st').stil.y || 0) + 100, 'darunter ' + JSON.stringify(b2.wurzel.kinder.map((k) => [k.id, k.stil])));
    assert.ok(b2.wurzel.stil.hoehe >= neu.stil.y + 80);
    assert.deepStrictEqual(S.fehler, []);
  } finally { await S.close(); }
});

test('ZUS-47 Leer startet als freie Fläche', async () => {
  const S = await seite(); const { p } = S;
  try {
    await vorlage(p, 'leer');
    const b = await plan(p);
    assert.strictEqual(b.wurzel.stil.layout, 'frei');
    await (await p.frameLocator('#vorschau').locator('.plb-mein-block__t1')).click();
    assert.strictEqual(await p.getAttribute('#rahmen', 'data-art'), 'frei');
    assert.strictEqual(await p.locator('#rahmen i:visible').count(), 8);
  } finally { await S.close(); }
});
