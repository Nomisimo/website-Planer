// Weitere Eigenschaften im Keyframe (ZUS-80): Farben, Ecken, Unschärfe, Helligkeit, Sättigung, Zeichenabstand.
// Sichtbar nur nach „+ Eigenschaft“; wirken im Editor, im Export (Laufzeit), mobil und in der Vorschau des Plugins.
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { editor, leer, neu, el, playwright } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const S = (f, a) => page.evaluate(f, a);
const K = (t, extra = {}) => ({ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t, ...extra });
async function element(type, kf, st = {}) {
  const a = await neu(page, type);
  await S(([id, kf, st]) => { const s = window.__sp, e = s.doc.els.find((q) => q.id === id); e.kf = kf; Object.assign(e.st, st); s.sel = id; s.commit(); s.renderAll(); }, [a.id, kf, st]);
  return a.id;
}
const knoten = (id) => `#canvas .el[data-id="${id}"]`;

test('ZUS-80 Keyframe zeigt nur Grundwerte, „+ Eigenschaft“ holt weitere dazu und füllt alle Keyframes', async () => {
  const id = await element('box', [K(0), K(1)], { bg: '#ff0000', rad: 4 });
  await page.click(`#tlg .kf[data-id="${id}"][data-i="0"]`);
  assert.strictEqual(await page.locator('#side [data-k="k.fc"]').count(), 0, 'Flächenfarbe erst nach +');
  assert.strictEqual(await page.locator('#side [data-act="kpAdd"]').count(), 0, 'Auswahl zu');
  await page.click('#side [data-act="kpMenu"]');
  const angebot = await page.$$eval('#side [data-act="kpAdd"]', (n) => n.map((x) => x.dataset.kp));
  assert.deepStrictEqual(angebot, ['fc', 'rd', 'bl', 'hl', 'sa'], 'Fläche: keine Text-Eigenschaften');
  await page.click('#side [data-act="kpAdd"][data-kp="fc"]');
  await page.click('#side [data-act="kpMenu"]');
  await page.click('#side [data-act="kpAdd"][data-kp="rd"]');
  let e = await el(page, id);
  assert.deepStrictEqual(e.kp, ['fc', 'rd']);
  assert.deepStrictEqual(e.kf.map((k) => [k.fc, k.rd]), [['#ff0000', 4], ['#ff0000', 4]], 'jetziger Wert in allen Keyframes');
  assert.strictEqual(await page.inputValue('#side [data-k="k.fc"]'), '#ff0000');
  // zweiter Keyframe: blau, runde Ecken
  await page.click(`#tlg .kf[data-id="${id}"][data-i="1"]`);
  await page.locator('#side [data-k="k.fc"]').evaluate((n) => { n.value = '#0000ff'; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new Event('change', { bubbles: true })); });
  const f = page.locator('#side [data-k="k.rd"]'); await f.fill('40'); await f.press('Tab');
  e = await el(page, id);
  assert.deepStrictEqual(e.kf.map((k) => [k.fc, k.rd]), [['#ff0000', 4], ['#0000ff', 40]]);
  // Editor: Mitte der Strecke = Mischfarbe, halbe Ecken
  await S(() => window.__sp.setP(0.5));
  const st = await page.$eval(knoten(id), (n) => [getComputedStyle(n).backgroundColor, getComputedStyle(n).borderTopLeftRadius]);
  assert.deepStrictEqual(st, ['rgb(128, 0, 128)', '22px']);
  // neuer Keyframe am Abspielkopf übernimmt die Zwischenwerte
  await page.keyboard.press('k');
  e = await el(page, id);
  assert.deepStrictEqual(e.kf.map((k) => [k.t, k.fc, k.rd]), [[0, '#ff0000', 4], [0.5, '#800080', 22], [1, '#0000ff', 40]]);
  // entfernen: Feld weg, Werte weg, Fläche wieder wie eingestellt
  await page.click('#side [data-act="kpWeg"][data-kp="fc"]');
  e = await el(page, id);
  assert.ok(e.kf.every((k) => k.fc == null) && e.kp.join() === 'rd');
  assert.strictEqual(await page.locator('#side [data-k="k.fc"]').count(), 0);
  assert.strictEqual(await page.$eval(knoten(id), (n) => getComputedStyle(n).backgroundColor), 'rgb(255, 0, 0)');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-80 Text: Textfarbe, Zeichenabstand und Filter; Angebot passt zum Element', async () => {
  const id = await element('h', [K(0, { tc: '#000000', ls: 0, bl: 0, hl: 100 }), K(1, { tc: '#ffffff', ls: 10, bl: 8, hl: 200 })], { color: '#000000' });
  await S(() => window.__sp.setP(0.5));
  const r = await page.$eval(knoten(id), (n) => { const c = getComputedStyle(n); return [c.color, c.letterSpacing, c.filter]; });
  assert.deepStrictEqual(r, ['rgb(128, 128, 128)', '5px', 'blur(4px) brightness(1.5)']);
  await page.click(`#tlg .kf[data-id="${id}"][data-i="0"]`);
  // vorhandene Werte machen das Feld sichtbar, auch ohne e.kp
  for (const k of ['tc', 'ls', 'bl', 'hl']) assert.strictEqual(await page.locator(`#side [data-k="k.${k}"]`).count(), 1, k);
  await page.click('#side [data-act="kpMenu"]');
  assert.deepStrictEqual(await page.$$eval('#side [data-act="kpAdd"]', (n) => n.map((x) => x.dataset.kp)), ['fc', 'sa'], 'keine Ecken bei Text');
  // leeres Zahlenfeld = aus für diesen Keyframe
  const f = page.locator('#side [data-k="k.bl"]'); await f.fill(''); await f.press('Tab');
  assert.strictEqual((await el(page, id)).kf[0].bl, undefined);
});

test('ZUS-80 Export: Laufzeit setzt Farbe, Ecken und Filter beim Scrollen, auch mobil; Laden behält die Werte', async () => {
  const id = await element('box', [K(0, { fc: '#000000', rd: 0, sa: 100 }), K(1, { fc: '#ffffff', rd: 100, sa: 0 })], { bg: '#000000' });
  await S(([id]) => { const s = window.__sp, e = s.doc.els.find((q) => q.id === id); e.kp = ['fc', 'rd', 'sa']; s.commit(); }, [id]);
  const html = await S(() => window.__sp.buildBlocks(false));
  assert.ok(html.includes('var plFx='), 'plFx im Export');
  const { chromium } = playwright();
  const br = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  try {
    for (const [w, h] of [[1280, 800], [390, 760]]) {
      const p = await br.newPage({ viewport: { width: w, height: h } });
      await p.setContent(`<!doctype html><body style="margin:0">${html.replace(/<!--[^]*?-->/g, '')}<div style="height:4000px"></div></body>`);
      await p.waitForTimeout(100);
      const lies = () => p.$eval(`.pl-e${id}`, (n) => { const c = getComputedStyle(n); return { bg: c.backgroundColor, rad: parseFloat(c.borderTopLeftRadius), f: c.filter }; });
      const vor = await lies();
      assert.deepStrictEqual(vor, { bg: 'rgb(0, 0, 0)', rad: 0, f: 'saturate(1)' }, `Anfang ${w}`);
      const sc = await p.evaluate(() => { const s = document.querySelector('.pl-scene'); return s.offsetHeight - innerHeight; });
      await p.evaluate((y) => scrollTo(0, y), sc + 10); await p.waitForTimeout(150);
      const nach = await lies();
      assert.strictEqual(nach.bg, 'rgb(255, 255, 255)', `Ende ${w}`);
      assert.ok(nach.rad > 0 && nach.f === 'saturate(0)', `Ende ${w}: ${JSON.stringify(nach)}`);
      await p.close();
    }
  } finally { await br.close(); }
  const back = await S((html) => { const s = window.__sp; s.importText(html); const e = s.doc.els[0]; return { kp: e.kp, kf: e.kf.map((k) => [k.fc, k.rd, k.sa]) }; }, html);
  assert.deepStrictEqual(back, { kp: ['fc', 'rd', 'sa'], kf: [['#000000', 0, 100], ['#ffffff', 100, 0]] });
});

test('ZUS-80 Datei-Werte werden geprüft: falsche Farben fallen weg, Zahlen begrenzt, unbekannte Eigenschaften ignoriert', async () => {
  const r = await S(() => { const s = window.__sp; const d = s.cleanDoc({ els: [{ id: 'a1', type: 'box', d: { x: 0, y: 0, w: 10, h: 10 }, st: {}, kp: ['fc', 'boese'], kf: [{ t: 0, fc: 'red;background:url(x)', bl: 9999, hl: -5, ls: 'x' }, { t: 1, fc: '#ABCDEF', tc: '#abc' }] }] }); const e = d.els[0]; return { kp: e.kp, kf: e.kf.map((k) => ({ fc: k.fc, tc: k.tc, bl: k.bl, hl: k.hl, ls: k.ls })) }; });
  assert.deepStrictEqual(r, { kp: ['fc'], kf: [{ fc: undefined, tc: undefined, bl: 200, hl: 0, ls: undefined }, { fc: '#abcdef', tc: '#aabbcc', bl: undefined, hl: undefined, ls: undefined }] });
});

test('ZUS-80 Plugin: Laufzeit und Block-Editor-Vorschau enthalten plFx, Vorschau setzt die Farbe', async () => {
  const lz = fs.readFileSync(path.join(__dirname, '..', 'wordpress-plugin', 'scrollplaner', 'laufzeit.js'), 'utf8');
  const ed = fs.readFileSync(path.join(__dirname, '..', 'wordpress-plugin', 'scrollplaner', 'editor.js'), 'utf8');
  assert.match(lz, /function plFx\(n,v,u(,fb)?\)/);
  assert.match(ed, /function plFx\(n,v,u(,fb)?\)/);
  assert.ok(!/plFx[\s\S]*?\n\t}\n/.exec(ed)[0].includes('<'), 'ohne < (wptexturize)');
  const r = await S(() => { const n = document.createElement('div'); n.innerHTML = '<a class="wp-block-button__link">x</a>'; window.plFx(n, { fc: 'rgb(1,2,3)', tc: '#000000', rd: 5, bl: 2 }, 2); const a = n.firstChild, o = [a.style.backgroundColor, a.style.color, n.style.borderRadius, a.style.borderRadius, n.style.filter]; window.plFx(n, null, 2); return [o, a.style.backgroundColor, n.style.filter]; });
  assert.deepStrictEqual(r, [['rgb(1, 2, 3)', 'rgb(0, 0, 0)', '10px', '10px', 'blur(4px)'], '', '']);
});

test('ZUS-81 Abspielkopf genau auf einem Keyframe des gewählten Elements wählt diesen Keyframe', async () => {
  const id = await element('box', [K(0.2), K(0.6)]);
  await S(() => { const s = window.__sp; s.setP(0.4); });
  assert.strictEqual(await S(() => window.__sp.selK), null, 'zwischen den Keyframes nichts gewählt');
  await S(() => window.__sp.setP(0.6));
  assert.strictEqual(await S(() => window.__sp.selK && window.__sp.selK.t), 0.6);
  assert.strictEqual(await page.locator(`#tlg .kf.on[data-id="${id}"][data-i="1"]`).count(), 1, 'Raute markiert');
  assert.strictEqual(await page.inputValue('#side [data-k="k.t"]') !== '', true, 'Keyframe-Felder sichtbar');
  await S(() => window.__sp.setP(0.45));
  assert.strictEqual(await S(() => window.__sp.selK), null, 'wegziehen hebt die Wahl auf');
  // Element erst wählen, wenn der Kopf schon auf dem Keyframe steht
  await S(() => { const s = window.__sp; s.sel = null; s.setP(0.2); s.sel = s.doc.els[0].id; s.renderAll(); });
  assert.strictEqual(await S(() => window.__sp.selK && window.__sp.selK.t), 0.2);
});
