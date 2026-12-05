// Bedienung (Momo, Abend 05.12.2026): Mehrfachauswahl in der Timeline, Rahmen für Keyframes, Zoom bis 1 %,
// kein markierbarer Programmtext, Vorschau ganze Seite, ziehbare Bereiche (ZUS-30 bis ZUS-34)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const K = (t) => ({ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t });

test('ZUS-30 Strg-Klick auf Timeline-Zeilen wählt mehrere Elemente; Breite, Vorlage und Keyframe gelten für alle', async () => {
  const a = await neu(page, 'box'), b = await neu(page, 'box');
  await page.click(`#tlg .tn[data-id="${a.id}"]`);
  await page.click(`#tlg .tn[data-id="${b.id}"]`, { modifiers: ['Control'] });
  assert.deepStrictEqual((await page.evaluate(() => window.__sp.auswahl)).sort(), [a.id, b.id].sort());
  assert.match(await page.textContent('#mSec'), /Für alle ausgewählten/);
  const w = page.locator('#side [data-k="m.g.w"]'); await w.fill('300'); await w.press('Tab');
  assert.deepStrictEqual([(await el(page, a.id)).d.w, (await el(page, b.id)).d.w], [300, 300]);
  await page.selectOption('#preset', 'fade');
  assert.ok((await el(page, a.id)).kf.length > 1 && (await el(page, b.id)).kf.length > 1, 'Vorlage für beide');
  // erneuter Strg-Klick nimmt heraus
  await page.click(`#tlg .tn[data-id="${b.id}"]`, { modifiers: ['Control'] });
  assert.deepStrictEqual(await page.evaluate(() => window.__sp.auswahl), [a.id]);
});

test('ZUS-31 Rahmen auf den Spuren wählt alle Keyframes darin, auch über Elemente hinweg', async () => {
  const a = await neu(page, 'box'), b = await neu(page, 'box');
  await page.evaluate(([a, b, K]) => { const S = window.__sp; S.doc.els.find((x) => x.id === a).kf = [K[0], K[1]]; S.doc.els.find((x) => x.id === b).kf = [K[2], K[3]]; S.commit(); S.renderAll(); }, [a.id, b.id, [K(0.1), K(0.6), K(0.5), K(0.9)]]);
  const ra = await page.locator(`#tlg .tt[data-id="${a.id}"]`).boundingBox(), rb = await page.locator(`#tlg .tt[data-id="${b.id}"]`).boundingBox();
  const x = (r, f) => r.x + 8 + f * (r.width - 16), top = Math.min(ra.y, rb.y) + 2, unten = Math.max(ra.y + ra.height, rb.y + rb.height) - 2;
  await page.mouse.move(x(ra, 0.4), top); await page.mouse.down();
  await page.mouse.move(x(ra, 0.7), unten, { steps: 6 }); await page.mouse.up();
  const m = await page.evaluate(() => window.__sp.kfMulti);
  assert.deepStrictEqual(m.map((q) => q.t).sort(), [0.5, 0.6], JSON.stringify(m));
  assert.strictEqual(await page.locator('#kfband').count(), 0, 'Rahmen wieder weg');
});

test('ZUS-18 Timeline-Zoom bis 1 %', async () => {
  await neu(page, 'box');
  await page.locator('#zmT').fill('1');
  assert.strictEqual(await page.textContent('#zmTo'), '1 %');
  const g = await page.locator('#tlg').boundingBox(), b = await page.locator('#tlBody').boundingBox();
  assert.ok(g.width < b.width, 'Timeline schmaler als der Bereich');
  await page.locator('#zmT').fill('100');
});

test('ZUS-32 Programmtext ist nicht markierbar, Eingaben schon; Strg/Cmd+A wählt alle Elemente', async () => {
  const a = await neu(page, 'box'), b = await neu(page, 'p');
  assert.strictEqual(await page.evaluate(() => getComputedStyle(document.body).userSelect), 'none');
  assert.strictEqual(await page.evaluate(() => getComputedStyle(document.querySelector('#side input') || document.createElement('input')).userSelect), 'text');
  await page.click('#stage', { position: { x: 5, y: 5 } }).catch(() => {});
  await page.keyboard.press('Control+a');
  assert.deepStrictEqual((await page.evaluate(() => window.__sp.auswahl)).sort(), [a.id, b.id].sort());
  assert.strictEqual(await page.evaluate(() => String(getSelection())), '', 'kein markierter Text');
});

test('ZUS-33 Vorschau zeigt diese Szene oder die ganze Seite', async () => {
  await neu(page, 'box');
  await page.evaluate(() => { const S = window.__sp; S.scenes = [S.doc]; delete S.doc.wp; S.addScene(); S.goScene(0); });
  await page.click('#openPv');
  await page.waitForFunction(() => document.querySelector('#pvs .pl-scene'));
  assert.strictEqual(await page.locator('#pvs .pl-scene').count(), 1);
  await page.click('#pvUmf [data-u="g"]');
  assert.strictEqual(await page.locator('#pvs .pl-scene').count(), 2);
  await page.click('#mClose');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-34 Timeline-Höhe und Breite rechts mit der Maus ziehen, Doppelklick setzt zurück', async () => {
  const h0 = (await page.locator('.tl').boundingBox()).height, s0 = (await page.locator('#side').boundingBox()).width;
  const sh = await page.locator('#splitH').boundingBox(), sv = await page.locator('#splitV').boundingBox();
  await page.mouse.move(sh.x + sh.width / 2, sh.y + 3); await page.mouse.down(); await page.mouse.move(sh.x + sh.width / 2, sh.y - 97, { steps: 4 }); await page.mouse.up();
  await page.mouse.move(sv.x + 3, sv.y + sv.height / 2); await page.mouse.down(); await page.mouse.move(sv.x - 77, sv.y + sv.height / 2, { steps: 4 }); await page.mouse.up();
  const h1 = (await page.locator('.tl').boundingBox()).height, s1 = (await page.locator('#side').boundingBox()).width;
  assert.ok(Math.abs(h1 - h0 - 100) < 6, `Timeline ${h0} → ${h1}`);
  assert.ok(Math.abs(s1 - s0 - 80) < 6, `Leiste ${s0} → ${s1}`);
  assert.ok(await page.evaluate(() => localStorage.getItem('scrollplaner-layout')), 'gemerkt');
  await page.dblclick('#splitH'); await page.dblclick('#splitV');
  assert.ok(Math.abs((await page.locator('.tl').boundingBox()).height - h0) < 2 && Math.abs((await page.locator('#side').boundingBox()).width - s0) < 2, 'zurückgesetzt');
});
