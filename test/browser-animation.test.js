// ZUS-103: Reine Scroll-Keyframes laufen als Web-Animation am Scroll-Zeitstrahl des Browsers (ViewTimeline).
// Ergebnis muss an jeder Stelle dem der eigenen Laufzeit (tick) gleichen; was Zeit braucht, bleibt bei tick; Probe fällt zurück.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E;
before(async () => { E = await editor(); });
after(() => E && E.close());

const KREIS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#e33" stroke-width="4"/></svg>';
const szene = (pin, extra) => E.page.evaluate(([pin, extra, KREIS]) => {
  const S = window.__sp, K = (t, x, y, o, mehr) => ({ t, o, x, y, s: 1, r: 0, e: 0, ...mehr });
  S.scenes = null; S.sel = null; S.blank(); S.doc.pin = pin; S.doc.h = 3000;
  const a = S.mk('box', 100, 200); a.kf = [K(0.1, 0, 0, 0), K(0.4, 300, 0, 1, { e: 1 }), K(0.6, 300, -150, 1, { e: 2 }), K(0.8, 0, -150, 0.5, { e: 3 }), K(0.9, 50, 0, 1)];
  const b = S.mk('box', 600, 300); b.kf = [K(0, 0, 0, 1, { c: [0.2, 0.9, 0.3, 1], s: 0.5, r: -20 }), K(1, -200, 300, 0.4, { s: 1.4, r: 30 })]; b.st.op = 0.8;
  const c = S.mk('img', 400, 500); c.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(KREIS); c.kf = [K(0.2, 0, 0, 1, { d: 0 }), K(0.7, 0, 0, 1, { d: 1 })];
  const d = S.mk('box', 900, 100); d.kf = [K(0, 0, 0, 1), K(1, 0, 400, 1)]; Object.assign(d, extra || {});
  S.doc.els.push(a, b, c, d); S.guess(); S.commit(); S.renderAll();
  return { ids: [a.id, b.id, c.id, d.id], blocks: S.buildBlocks() };
}, [pin, extra, KREIS]);

async function messen(blocks, { nurJs = false, vorher = '' } = {}) {
  const p = await E.ctx.newPage();
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.setContent(`<!DOCTYPE html><html><head><style>body{margin:0}</style><script>${nurJs ? 'window.plNurJs=1;' : ''}${vorher}</script></head><body><div style="height:400px"></div>${blocks}<div style="height:2000px"></div></body></html>`);
  await p.waitForTimeout(100);
  const max = await p.evaluate(() => { const s = document.querySelector('.pl-scene'); return s.offsetTop + s.offsetHeight; });
  const werte = [];
  for (let y = 0; y <= max; y += 150) {
    await p.evaluate((y) => scrollTo(0, y), y);
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    werte.push(await p.evaluate(() => [...document.querySelectorAll('.pl-scene .pl-el')].map((n) => { const cs = getComputedStyle(n); return { tf: cs.transform, o: +cs.opacity, pd: +(cs.getPropertyValue('--pd') || 1), an: n.getAnimations().length }; })));
  }
  await p.close();
  return werte;
}
const zahlen = (tf) => (tf === 'none' ? [1, 0, 0, 1, 0, 0] : tf.replace(/[^\d.,e-]/g, '').split(',').map(Number));
function gleich(a, b, wo) {
  for (const [i, s] of a.entries()) for (const [j, w] of s.entries()) {
    const v = b[i][j], m1 = zahlen(w.tf), m2 = zahlen(v.tf);
    for (const q in m1) assert.ok(Math.abs(m1[q] - m2[q]) <= (q > 3 ? 1 : 0.01), `${wo} Stelle ${i} Element ${j}: ${w.tf} / ${v.tf}`);
    assert.ok(Math.abs(w.o - v.o) <= 0.01, `${wo} Stelle ${i} Element ${j} Deckkraft ${w.o} / ${v.o}`);
    assert.ok(Math.abs(w.pd - v.pd) <= 0.01, `${wo} Stelle ${i} Element ${j} Pfad ${w.pd} / ${v.pd}`);
  }
}

for (const pin of [true, false]) {
  test(`ZUS-103 Browser-Animation (${pin ? 'angeheftet' : 'normal'}): gleiche Werte wie die eigene Laufzeit, Kurven und Pfad inklusive`, async () => {
    const r = await szene(pin);
    const css = await messen(r.blocks), js = await messen(r.blocks, { nurJs: true });
    assert.ok(css.every((s) => s.every((w) => w.an === 1)), 'alle vier laufen im Browser');
    assert.ok(js.every((s) => s.every((w) => w.an === 0)), 'mit plNurJs keine');
    gleich(css, js, pin ? 'angeheftet' : 'normal');
  });
}

test('ZUS-103 Fertig abspielen, einmal, Video und weitere Eigenschaften bleiben bei der eigenen Laufzeit', async () => {
  for (const extra of [{ snap: 1 }, { once: 1 }]) {
    const r = await szene(false, extra);
    const w = await messen(r.blocks);
    assert.deepStrictEqual(w[3].map((x) => x.an), [1, 1, 1, 0], JSON.stringify(extra));
  }
  const r = await E.page.evaluate(() => { const S = window.__sp; const e = S.doc.els[3]; e.kf[1].bl = 4; S.commit(); return S.buildBlocks(); });
  const w = await messen(r);
  assert.deepStrictEqual(w[3].map((x) => x.an), [1, 1, 1, 0], 'Unschärfe im Keyframe');
});

test('ZUS-103 Probe: rechnet der Browser einen anderen Fortschritt, übernimmt die eigene Laufzeit', async () => {
  const r = await szene(false);
  // Falscher Zeitstrahl (ganze Seite statt Szene): Fortschritt weicht ab
  const falsch = await messen(r.blocks, { vorher: 'window.ViewTimeline=function(){return new ScrollTimeline({source:document.documentElement})};' });
  const js = await messen(r.blocks, { nurJs: true });
  assert.ok(falsch.slice(4).every((s) => s.every((w) => w.an === 0)), 'Browser-Animation abgeschaltet');
  gleich(falsch.slice(5), js.slice(5), 'nach der Probe');
});

test('ZUS-103 Bewegung reduzieren: keine Browser-Animation', async () => {
  const r = await szene(true);
  const ctx = await E.browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  await p.setContent(`<!DOCTYPE html><body style="margin:0">${r.blocks}<div style="height:2000px"></div></body>`);
  await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(150);
  assert.strictEqual(await p.evaluate(() => document.getAnimations().length), 0);
  await ctx.close();
});
