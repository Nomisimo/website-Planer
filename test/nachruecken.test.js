// ZUS-104: Braucht Text auf der Website mehr Platz (andere Schrift im Theme), rücken Elemente darunter nach statt überdeckt zu werden.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E;
before(async () => { E = await editor(); });
after(() => E && E.close());

// Spalte links: Fläche um Überschrift + Text, darunter Bild; rechts daneben eine Fläche (andere Spalte); ein Element liegt absichtlich über dem Text
const szene = () => E.page.evaluate(() => {
  const S = window.__sp; S.scenes = null; S.sel = null; S.blank(); S.doc.h = 2000;
  const hg = S.mk('box', 80, 80); hg.d.w = 560; hg.d.h = 400;
  const t = S.mk('p', 120, 120); t.text = 'Ein Absatz mit etwas Text, der auf der Website in einer größeren Schrift steht und dann mehr Zeilen braucht.'; t.d.w = 480;
  const bild = S.mk('box', 120, 600); bild.d.w = 480; bild.d.h = 200;
  const rechts = S.mk('box', 800, 600); rechts.d.w = 300; rechts.d.h = 200;
  const drueber = S.mk('box', 150, 130); drueber.d.w = 60; drueber.d.h = 30;
  S.doc.els.push(hg, t, bild, rechts, drueber); S.guess(); S.commit(); S.renderAll();
  return { ids: { hg: hg.id, t: t.id, bild: bild.id, rechts: rechts.id, drueber: drueber.id }, blocks: S.buildBlocks(), plugin: S.buildBlocks(true) };
});

async function seite(blocks, extraCss, width = 1280) {
  const p = await E.ctx.newPage();
  await p.setViewportSize({ width, height: 800 });
  await p.setContent(`<!DOCTYPE html><html><head><style>body{margin:0}${extraCss}</style></head><body>${blocks}<div style="height:1000px"></div></body></html>`);
  await p.waitForTimeout(200);
  return p;
}
const lage = (p, ids) => p.evaluate((ids) => { const o = {}; for (const k in ids) { const r = document.querySelector('.pl-e' + ids[k]).getBoundingClientRect(); o[k] = { y: r.top + scrollY, b: r.bottom + scrollY, h: r.height }; } o.szene = document.querySelector('.pl-scene').offsetHeight; return o; }, ids);

test('ZUS-104 Ohne mehr Text: nichts verschoben', async () => {
  const r = await szene();
  assert.match(r.blocks, new RegExp(`"ht":\\{"${r.ids.t}":\\[`));
  const p = await seite(r.blocks, '');
  assert.strictEqual(await p.evaluate(() => [...document.querySelectorAll('.pl-el')].filter((n) => n.style.marginTop || n.style.height).length), 0);
  await p.close();
});

for (const [name, breite] of [['Desktop', 1280], ['Handy', 390]]) {
  test(`ZUS-104 ${name}: größere Theme-Schrift schiebt das Bild darunter nach, Fläche wächst, andere Spalte und Überlappung bleiben`, async () => {
    const r = await szene();
    const normal = await seite(r.blocks, '', breite), a = await lage(normal, r.ids); await normal.close();
    const p = await seite(r.blocks, `html body .pl-scene .pl-scene-x, html body div.pl-scene .pl-e${r.ids.t}.pl-el{font-size:${breite > 800 ? 26 : 28}px!important}`, breite), b = await lage(p, r.ids);
    const mehr = b.t.h - a.t.h;
    assert.ok(mehr > 20, 'Text ist höher: ' + mehr);
    assert.ok(b.bild.y >= b.t.b - 1, `Bild liegt unter dem Text: ${b.bild.y} / ${b.t.b}`);
    assert.ok(Math.abs((b.bild.y - a.bild.y) - mehr) <= 3, `Bild rückt um den Zuwachs nach: ${b.bild.y - a.bild.y} / ${mehr}`);
    assert.ok(b.hg.b >= b.t.b, 'Fläche umschließt den Text weiter');
    if (breite > 800) assert.strictEqual(b.drueber.y, a.drueber.y, 'gewollte Überlappung bleibt'); // auf dem Handy stapelt guess() sie darunter
    if (breite > 800) assert.strictEqual(b.rechts.y, a.rechts.y, 'andere Spalte bleibt');
    assert.ok(b.szene >= a.szene, 'Szene wird nicht kürzer');
    await p.close();
  });
}
