// Angeheftete Szene: Bildschirm steht, Scroll spielt die Timeline ab, danach normaler Scroll (ZUS-12)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());

const angeheftet = () => page.evaluate(() => {
  const S = window.__sp; S.scenes = null; S.sel = null; S.blank(); S.doc.pin = true; S.doc.h = 3000;
  const h = S.mk('h', 100, 300); h.text = 'Steht still'; h.kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0 }, { o: 1, x: -600, y: 0, s: 1, r: 0, e: 0, t: 1 }];
  S.doc.els.push(h); S.guess(); S.commit(); S.renderAll();
  return { id: h.id, blocks: S.buildBlocks(), plugin: S.buildBlocks(true), css: S.buildCSS(), mh: S.doc.mh };
});

test('ZUS-12 Angeheftete Szene: Export mit Bühne als normale Gruppe, Scrolldauer als Höhe, Mobil gleich lang', async () => {
  const r = await angeheftet();
  assert.match(r.blocks, /<!-- wp:group \{"className":"pl-buehne","layout":\{"type":"default"\}\} -->\n<div class="wp-block-group pl-buehne">\n<!-- wp:heading/);
  assert.ok(r.blocks.indexOf('pl-buehne') < r.blocks.indexOf('<!-- wp:html -->'), 'HTML-Block außerhalb der Bühne');
  assert.match(r.plugin, /wp:scrollplaner\/szene[\s\S]*class="wp-block-group pl-buehne"/);
  assert.match(r.css, /\.pl-buehne\{position:sticky!important;top:0;height:100vh;height:100svh;/);
  assert.match(r.css, new RegExp(`\\.pl-e${r.id}\\{[^}]*top:calc\\(var\\(--oy\\) \\+ var\\(--u\\)\\*300\\)`));
  assert.match(r.blocks, /"pin":1,"d":\{"w":1280,"h":3000,"vh":800\},"t":\{"w":820,"h":3000,"vh":1000\},"m":\{"w":390,"h":3000,"vh":760\}/);
  assert.strictEqual(r.mh, 3000, 'Mobil scrollt genauso lange');
  // Fläche zeigt einen Bildschirm, Seitenleiste nennt die Scrolldauer
  assert.strictEqual(await page.evaluate(() => document.querySelector('#canvas').style.height), '800px');
  await page.click('#stage', { position: { x: 3, y: 3 } }).catch(() => {});
  await page.evaluate(() => { window.__sp.sel = null; window.__sp.renderAll(); });
  assert.ok(await page.locator('#side [data-k="doc.pin"]').isChecked());
  assert.match(await page.textContent('#side'), /Scrolldauer \(px\)[\s\S]*Die Szene bleibt stehen, solange du 3000 px scrollst/);
  assert.match(await page.textContent('#canvas'), /Angeheftet: Der Bildschirm steht/);
});

test('ZUS-12 Auf der Seite: Szene hält an, Scroll bewegt die Elemente, danach geht der normale Scroll weiter', async () => {
  const r = await angeheftet();
  const p2 = await E.ctx.newPage();
  await p2.setViewportSize({ width: 1280, height: 800 });
  await p2.setContent(`<!DOCTYPE html><html><head><style>body{margin:0}</style></head><body><div style="height:1000px">Davor</div>${r.blocks}<div style="height:2000px">Danach</div></body></html>`);
  await p2.waitForSelector('.pl-scene[data-pl-on]');
  const lage = async (y) => { await p2.evaluate((y) => window.scrollTo(0, y), y); await p2.waitForTimeout(150);
    return p2.evaluate((id) => ({ buehne: Math.round(document.querySelector('.pl-buehne').getBoundingClientRect().top), x: new DOMMatrix(getComputedStyle(document.querySelector('.pl-e' + id)).transform).m41 }), r.id); };
  const vor = await lage(500), start = await lage(1000), mitte = await lage(2100), ende = await lage(3200), nach = await lage(3900);
  assert.strictEqual(vor.buehne, 500, 'vorher scrollt die Szene normal heran');
  assert.deepStrictEqual([start.buehne, mitte.buehne, ende.buehne], [0, 0, 0], 'Bühne steht während der Scrolldauer');
  assert.ok(start.x === 0 && mitte.x < -250 && mitte.x > -350 && ende.x === -600, `Animation folgt dem Scroll: ${start.x}, ${mitte.x}, ${ende.x}`);
  assert.strictEqual(nach.buehne, -700, 'danach geht der normale Scroll weiter');
  await p2.close();
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-12 Video per Scroll und Vorlagen in der angehefteten Szene nutzen die ganze Scrolldauer bzw. den Abspielkopf', async () => {
  const r = await page.evaluate(() => {
    const S = window.__sp; S.blank(); S.doc.pin = true;
    const v = S.mk('vid', 100, 100); v.dur = 8; S.doc.els.push(v); S.videoScrub(v);
    const h = S.mk('h', 100, 100); S.doc.els.push(h); S.setP(0.4); S.applyPreset(h, 'fadeUp'); const d = S.mk('p', 1, 1); S.applyPreset(d, 'parallax');
    return { v: v.kf.map((k) => [k.t, k.v]), h: h.kf.map((k) => k.t), d: d.kf.map((k) => k.t) };
  });
  assert.deepStrictEqual(r.v, [[0, 0], [1, 8]]);
  assert.deepStrictEqual(r.h, [0.4, 0.55]);
  assert.deepStrictEqual(r.d, [0, 1]);
});
