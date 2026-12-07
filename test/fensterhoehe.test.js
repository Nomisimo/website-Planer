// ZUS-101: Bühne und Fortschritt hängen an 100lvh/100svh, nicht an window.innerHeight (iOS-Adressleiste lässt sonst alles springen).
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());

const szene = (pin) => page.evaluate((pin) => {
  const S = window.__sp; S.scenes = null; S.sel = null; S.blank(); S.doc.pin = pin; S.doc.h = 3000;
  const h = S.mk('h', 100, 300); h.text = 'Steht still'; h.kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0 }, { o: 1, x: -600, y: 0, s: 1, r: 0, e: 0, t: 1 }];
  S.doc.els.push(h); S.guess(); S.commit(); S.renderAll();
  return { id: h.id, blocks: S.buildBlocks() };
}, pin);

// Adressleiste nachstellen: innerHeight wird kleiner, lvh/svh bleiben, resize kommt
const leiste = (p, h) => p.evaluate((h) => { Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => h }); dispatchEvent(new Event('resize')); }, h);

test('ZUS-101 Angeheftete Szene: Bühne = 100lvh, Mitte nach 100svh, Adressleiste ändert nichts', async () => {
  const r = await szene(true);
  const p = await E.ctx.newPage();
  try {
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.setContent(`<!DOCTYPE html><html><head><style>body{margin:0}</style></head><body><div style="height:500px"></div>${r.blocks}<div style="height:2000px"></div></body></html>`);
    await p.waitForTimeout(100);
    await p.evaluate(() => scrollTo(0, 1500)); await p.waitForTimeout(150);
    const lies = () => p.evaluate((id) => { const s = document.querySelector('.pl-scene'); return { bu: document.querySelector('.pl-buehne').style.height, h: s.style.height, oy: s.style.getPropertyValue('--oy'), tf: getComputedStyle(document.querySelector('.pl-e' + id)).transform }; }, r.id);
    const vor = await lies();
    assert.strictEqual(vor.bu, '800px');
    assert.match(vor.tf, /matrix\(1, 0, 0, 1, -\d/, 'Animation läuft: ' + vor.tf);
    await leiste(p, 720); await p.evaluate(() => scrollTo(0, 1500)); await p.waitForTimeout(150);
    assert.deepStrictEqual(await lies(), vor, 'gleiche Bühne, gleiche Höhe, gleicher Fortschritt');
    // echte Größenänderung (Fenster kleiner): wird neu berechnet
    await p.setViewportSize({ width: 1280, height: 700 }); await p.waitForTimeout(200);
    assert.strictEqual((await lies()).bu, '700px');
  } finally { await p.close(); }
});

test('ZUS-101 Normale Szene: Fortschritt bleibt gleich, wenn sich nur innerHeight ändert', async () => {
  const r = await szene(false);
  const p = await E.ctx.newPage();
  try {
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.setContent(`<!DOCTYPE html><html><head><style>body{margin:0}</style></head><body>${r.blocks}<div style="height:2000px"></div></body></html>`);
    await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(150);
    const tf = () => p.$eval('.pl-e' + r.id, (n) => getComputedStyle(n).transform);
    const vor = await tf();
    assert.match(vor, /matrix\(1, 0, 0, 1, -\d/);
    await leiste(p, 700); await p.evaluate(() => { scrollTo(0, 901); }); await p.waitForTimeout(80); await p.evaluate(() => { scrollTo(0, 900); }); await p.waitForTimeout(150);
    assert.strictEqual(await tf(), vor);
  } finally { await p.close(); }
});
