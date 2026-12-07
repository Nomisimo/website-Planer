// Momos Feedback nach Beta 10: vh schiebt Elemente darunter, 100vh-Wert sichtbar, Lineal fest am Rand der Ansicht (ZUS-61, ZUS-63, ZUS-66)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const S = (f, a) => page.evaluate(f, a);
const setze = async (k, v) => { const f = page.locator(`#side [data-k="${k}"]`); await f.fill(String(v)); await f.press('Tab'); };
async function box(x, y, w, h, extra = {}) {
  const a = await neu(page, 'box');
  await S(([id, g, extra]) => { const s = window.__sp, e = s.doc.els.find((q) => q.id === id); Object.assign(e.d, g); Object.assign(e, extra); s.guess(); s.commit(); s.renderAll(); }, [a.id, { x, y, w, h }, extra]);
  return a.id;
}
const geo = (id) => S((id) => ({ ...window.__sp.doc.els.find((e) => e.id === id).d }), id);

test('ZUS-63 Höhe 100vh schiebt Elemente darunter mit, Szene wächst, nichts überlappt', async () => {
  await S(() => { window.__sp.hoeheSetzen(2000); window.__sp.renderAll(); });
  const held = await box(0, 0, 1280, 400), text = await box(100, 450, 300, 100, { kf: [{ o: 0, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0.1 }, { o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0.3 }] }), neben = await box(900, 100, 200, 100);
  const sp0 = await S(() => window.__sp.SP('d')), kfPx0 = await S((id) => window.__sp.doc.els.find((e) => e.id === id).kf.map((k) => k.t * window.__sp.SP('d')), text);
  await S((id) => { window.__sp.sel = id; window.__sp.renderAll(); }, held);
  await setze('g.h', '100vh');
  const h = await geo(held), t = await geo(text), n = await geo(neben);
  assert.strictEqual(h.y, 0, 'Oberkante bleibt'); assert.strictEqual(h.h, 800); assert.strictEqual(h.hu, 'vh');
  assert.strictEqual(t.y, 850, 'Text darunter rutscht um 400 px mit');
  assert.ok(t.y >= h.y + h.h, 'keine Überlappung');
  assert.strictEqual(n.y, 100, 'Element daneben bleibt');
  assert.strictEqual(await S(() => window.__sp.doc.h), 2400, 'Szene wächst mit');
  assert.strictEqual(await S(() => window.__sp.SP('d')), sp0 + 400);
  const kfPx1 = await S((id) => window.__sp.doc.els.find((e) => e.id === id).kf.map((k) => Math.round(k.t * window.__sp.SP('d'))), text);
  assert.deepStrictEqual(kfPx1, kfPx0.map((v) => Math.round(v + 400)), 'Animation rutscht mit dem Element');
  // Eigenschaften-Feld nennt den Wert von 100vh
  assert.match(await page.textContent('#side'), /Im Editor ist 100vh = 800 px/);
  // zurück auf px: Text rückt wieder hoch
  await setze('g.h', '400');
  assert.strictEqual((await geo(text)).y, 450);
  assert.strictEqual(await S(() => window.__sp.doc.h), 2000);
});

test('ZUS-66 ZUS-63 100vh einstellen: vh-Element wächst, Elemente darunter rutschen mit; Feld heißt „100vh =“ und steht auch in Mobil', async () => {
  await S(() => { window.__sp.hoeheSetzen(2000); window.__sp.renderAll(); });
  const held = await box(0, 0, 1280, 400, {}), text = await box(100, 850, 300, 100);
  await S((id) => { const e = window.__sp.doc.els.find((q) => q.id === id); Object.assign(e.d, { h: 800, hu: 'vh', hv: 100 }); window.__sp.guess(); window.__sp.renderAll(); }, held);
  assert.match(await page.textContent('#vhLab'), /100vh =/);
  await page.fill('#vhIn', '1000'); await page.press('#vhIn', 'Enter');
  assert.strictEqual((await geo(held)).h, 1000);
  assert.strictEqual((await geo(text)).y, 1050);
  assert.strictEqual(await S(() => window.__sp.doc.h), 2200);
  assert.match(await page.textContent('.vpf'), /100vh = 1000 px/);
  await page.click('#bpM');
  assert.ok(await page.isVisible('#vhIn'), 'auch in Mobil sichtbar');
  assert.strictEqual(await page.inputValue('#vhIn'), '760');
  assert.ok(await page.isDisabled('#vhIn'));
  await page.click('#bpD');
  await page.fill('#vhIn', '800'); await page.press('#vhIn', 'Enter');
  assert.strictEqual((await geo(text)).y, 850);
});

test('ZUS-63 Export: Elemente unter einem vh-Element rücken auf der Website um die echte Fensterhöhe nach unten', async () => {
  await S(() => { window.__sp.hoeheSetzen(2000); window.__sp.renderAll(); });
  const held = await box(0, 0, 1280, 400), text = await box(100, 850, 300, 100, { kf: [{ o: 0, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0 }, { o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 1 }] });
  await S((id) => { const e = window.__sp.doc.els.find((q) => q.id === id); Object.assign(e.d, { h: 800, hu: 'vh', hv: 100 }); window.__sp.guess(); window.__sp.renderAll(); }, held);
  const css = await S(() => window.__sp.buildBlocks());
  assert.match(css, /--vhd:calc\(1vh - var\(--u\)\*8\)/);
  assert.match(css, new RegExp(`\\.pl-e${text}\\{[^}]*top:calc\\(var\\(--u\\)\\*850 \\+ var\\(--vhd\\)\\*100\\)`));
  assert.strictEqual(await S(() => window.__sp.pack().d.k), 100);
  // Eigenständige Seite mit 1000 px Fensterhöhe: vh-Element 1000 px hoch, Text direkt darunter, Szene 200 px höher
  await page.click('#openEx'); await page.click('#exTabs [data-t="html"]');
  const html = await page.inputValue('#exTa'); await page.click('#mClose');
  const p = await E.ctx.newPage(); await p.setViewportSize({ width: 1280, height: 1000 });
  await p.setContent(html); await p.waitForTimeout(200);
  const m = await p.evaluate(([held, text]) => {
    const sc = document.querySelector('.pl-scene'), t0 = sc.getBoundingClientRect().top;
    return { sc: sc.getBoundingClientRect().height, heldH: document.querySelector('.pl-e' + held).getBoundingClientRect().height, textTop: document.querySelector('.pl-e' + text).getBoundingClientRect().top - t0 };
  }, [held, text]);
  await p.close();
  assert.strictEqual(Math.round(m.heldH), 1000);
  assert.strictEqual(Math.round(m.textTop), 1050, 'Text rückt um 200 px mit, keine Überlappung');
  assert.strictEqual(Math.round(m.sc), 2200);
});

test('ZUS-61 Lineal steht fest am Rand der Ansicht, Skala läuft beim Scrollen mit, Band zeigt den Bildschirm (100vh)', async () => {
  await page.evaluate(() => localStorage.setItem('scrollplaner-lineal', '1'));
  await page.reload(); await page.waitForFunction(() => window.__sp && document.querySelector('#linO')); await leer(page);
  await S(() => { window.__sp.hoeheSetzen(3000); window.__sp.renderAll(); });
  const st = await page.locator('#stage').boundingBox();
  const lage = async () => ({ o: await page.locator('#linO').boundingBox(), l: await page.locator('#linL').boundingBox() });
  await page.locator('#stage').evaluate((n) => { n.scrollTop = 0; });
  const a = await lage();
  assert.ok(Math.abs(a.o.y - st.y) < 1 && Math.abs(a.l.x - st.x) < 1, 'oben und links am Rand der Ansicht');
  await page.locator('#stage').evaluate((n) => { n.scrollTop = 600; });
  await page.waitForTimeout(100);
  const b = await lage();
  assert.ok(Math.abs(b.o.y - st.y) < 1 && Math.abs(b.l.x - st.x) < 1, 'bleibt beim Scrollen am Rand');
  // Skala passt zur Fläche: Strich bei 1000 liegt auf Höhe von y = 1000 der Fläche
  const d = await S(() => { const z = window.__sp.z, c = document.querySelector('#canvas').getBoundingClientRect(), s = [...document.querySelectorAll('#linL span')].find((x) => x.textContent === '1000'); return s ? s.getBoundingClientRect().top - 3 - (c.top + 1000 * z) : 99; });
  assert.ok(Math.abs(d) < 1.5, 'Skala am Nullpunkt der Fläche: ' + d);
  assert.strictEqual(await page.locator('#linL i.lvh').count(), 1, 'Band für den Bildschirm');
  await page.evaluate(() => localStorage.setItem('scrollplaner-lineal', '0'));
});

test('ZUS-61 vh-Schub gilt auch in der Tablet-Ansicht (CSS --vhd für .pl-t, k im JSON unter t)', async () => {
  await S(() => { window.__sp.hoeheSetzen(2000); window.__sp.renderAll(); });
  const held = await box(0, 0, 1280, 400); await box(100, 450, 300, 100);
  await S((id) => { window.__sp.sel = id; window.__sp.renderAll(); }, held);
  await setze('g.h', '100vh');
  const r = await S(() => { const s = window.__sp; return { css: s.buildCSS(), p: s.pack() }; });
  assert.match(r.css, /\.pl-t\{--vhd:calc\(1vh - var\(--u\)\*10\)\}/, 'Tablet rechnet mit 1000 px');
  assert.match(r.css, /\.pl-m\{--vhd:calc\(1vh - var\(--u\)\*7\.6\)\}/);
  assert.strictEqual(r.p.d.k, 100);
  assert.ok(r.p.t && r.p.t.k > 0, 'Tablet-Layout trägt k');
});
