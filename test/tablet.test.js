// Tablet-Ansicht (ZUS-105): automatisch aus Desktop berechnet, eigene Lage nur nach Änderung von Hand
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(async () => { await leer(page); await page.click('#bpD'); });

function szene() {
  return page.evaluate(() => {
    const S = window.__sp;
    S.doc.h = 2000; S.doc.els = [];
    const a = S.mk('box', 640, 400); a.id = 'a'; Object.assign(a.d, { x: 640, y: 400, w: 320, h: 200 });
    const h = S.mk('h', 100, 100); h.id = 'h'; Object.assign(h.d, { x: 100, y: 100, w: 500, fs: 48 }); h.text = 'Titel';
    const p = S.mk('p', 100, 300); p.id = 'p'; Object.assign(p.d, { x: 100, y: 300, w: 400, fs: 14 }); p.text = 'Kurz';
    S.doc.els.push(a, h, p);
    S.sel = null; S.guess(); S.commit(); S.renderAll();
    return JSON.parse(JSON.stringify(S.doc));
  });
}

test('ZUS-105 Tablet wird automatisch aus Desktop berechnet (820/1280, Schrift höchstens auf 80 %)', async () => {
  const d = await szene();
  const a = d.els.find((e) => e.id === 'a'), h = d.els.find((e) => e.id === 'h'), p = d.els.find((e) => e.id === 'p');
  assert.deepStrictEqual([a.t.x, a.t.y, a.t.w, a.t.h], [410, 256, 205, 128]);
  assert.strictEqual(h.t.fs, 38, 'große Schrift auf 80 %');
  assert.strictEqual(p.t.fs, 14, 'kleine Schrift bleibt');
  assert.ok(a.tAuto !== false && h.tAuto !== false, 'automatisch');
  assert.ok(d.th >= 1000, 'Tablet-Höhe berechnet: ' + d.th);
});

test('ZUS-105 Änderung im Tablet schaltet nur dort auf von Hand, Desktop-Änderungen lassen die Tablet-Lage stehen, Häkchen rechnet neu', async () => {
  await szene();
  await page.click('#bpT');
  assert.strictEqual(await page.getAttribute('#bpT', 'aria-pressed'), 'true');
  assert.strictEqual(await page.evaluate(() => document.querySelector('#canvas').style.width), '820px');
  const vorher = await el(page, 'a');
  await page.click('.el[data-id="a"]');
  assert.strictEqual(await page.isChecked('#side [data-k="tAuto"]'), true);
  await page.keyboard.press('Shift+ArrowRight');
  let a = await el(page, 'a');
  assert.strictEqual(a.tAuto, false, 'von Hand platziert');
  assert.strictEqual(a.t.x, vorher.t.x + 10);
  assert.deepStrictEqual(a.d, vorher.d, 'Desktop unverändert');
  assert.deepStrictEqual(a.m, vorher.m, 'Mobil unverändert');
  assert.notStrictEqual(a.mAuto, false, 'Mobil bleibt automatisch');
  assert.strictEqual(await page.isChecked('#side [data-k="tAuto"]'), false);
  // Desktop ändern: Tablet bleibt, wo es ist
  await page.click('#bpD');
  await page.evaluate(() => { const S = window.__sp; S.doc.els.find((e) => e.id === 'a').d.x = 100; S.guess(); S.commit(); S.renderAll(); });
  a = await el(page, 'a');
  assert.strictEqual(a.t.x, vorher.t.x + 10, 'eigene Tablet-Lage bleibt');
  // Häkchen wieder setzen: aus Desktop neu berechnet
  await page.click('#bpT');
  await page.click('.el[data-id="a"]');
  await page.check('#side [data-k="tAuto"]');
  a = await el(page, 'a');
  assert.notStrictEqual(a.tAuto, false);
  assert.strictEqual(a.t.x, Math.round(100 * 820 / 1280), 'wieder automatisch');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-105 Export: Tablet-CSS und -Daten, Website zwischen 600 und 959 px zeigt die Tablet-Lage', async () => {
  await szene();
  await page.evaluate(() => { const S = window.__sp, a = S.doc.els.find((e) => e.id === 'a'); a.t = { x: 50, y: 60, w: 300, h: 150 }; a.tAuto = false; S.guess(); S.commit(); });
  const r = await page.evaluate(() => { const S = window.__sp; return { html: S.buildBlocks(), t: S.pack().t }; });
  assert.ok(/\.pl-t \.pl-ea\{/.test(r.html), 'CSS-Regel für Tablet');
  assert.strictEqual(r.t.w, 820, 'Tablet-Daten im Export');
  const ctx = await E.browser.newContext();
  const p2 = await ctx.newPage();
  try {
    await p2.setViewportSize({ width: 800, height: 900 });
    await p2.setContent(`<!doctype html><body style="margin:0">${r.html}</body>`);
    await p2.waitForTimeout(100);
    const b = await p2.evaluate(() => { const s = document.querySelector('.pl-scene'), e = s.querySelector('.pl-ea'), q = e.getBoundingClientRect(), z = s.getBoundingClientRect(); return { t: s.classList.contains('pl-t'), x: q.left - z.left, w: q.width }; });
    const u = 800 / 820;
    assert.ok(b.t, 'Tablet-Ansicht aktiv');
    assert.ok(Math.abs(b.x - 50 * u) < 1 && Math.abs(b.w - 300 * u) < 1, `Lage ${b.x} / ${b.w}`);
  } finally { await ctx.close(); }
});

test('ZUS-105 Speichern und Laden behält eigene Tablet-Lage, automatische wird neu berechnet', async () => {
  await szene();
  const r = await page.evaluate(() => {
    const S = window.__sp, a = S.doc.els.find((e) => e.id === 'a');
    a.t = { x: 11, y: 22, w: 333, h: 144 }; a.tAuto = false;
    const n = S.cleanDoc(JSON.parse(JSON.stringify(S.doc)));
    return { a: n.els.find((e) => e.id === 'a'), h: n.els.find((e) => e.id === 'h') };
  });
  assert.strictEqual(r.a.tAuto, false);
  assert.deepStrictEqual([r.a.t.x, r.a.t.y, r.a.t.w, r.a.t.h], [11, 22, 333, 144]);
  assert.notStrictEqual(r.h.tAuto, false);
});

test('ZUS-105 „Alles neu raten lassen“ setzt auch Tablet zurück auf automatisch', async () => {
  await szene();
  await page.evaluate(() => { const S = window.__sp, a = S.doc.els.find((e) => e.id === 'a'); a.t = { x: 1, y: 1, w: 100, h: 100 }; a.tAuto = false; S.commit(); });
  await page.click('#bpT');
  await page.click('#side [data-act="reguess"]');
  const a = await el(page, 'a');
  assert.notStrictEqual(a.tAuto, false);
  assert.strictEqual(a.t.x, 410);
});
