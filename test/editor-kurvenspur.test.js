// Kurven-Spur unter der Keyframe-Spur eines Elements (ZUS-48): aufklappen, ganze Spur als Kurve, Griffe ziehen,
// Rechtsklick auf Anker oder Übergang wendet Presets an.
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const K = (t, x, extra = {}) => ({ o: 1, x, y: 0, s: 1, r: 0, e: 0, t, ...extra });
async function drei() {
  const a = await neu(page, 'box');
  await page.evaluate(([id, K]) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id); e.kf = K; S.commit(); S.renderAll(); }, [a.id, [K(0.1, 0), K(0.4, 100, { e: 3 }), K(0.8, 0)]]);
  return a;
}

test('ZUS-48 Kurven-Spur: Knopf nur ab zwei Keyframes, klappt unter der Spur auf und zeigt jeden Übergang, Halten ohne Griffe', async () => {
  const b = await neu(page, 'box');
  assert.strictEqual(await page.locator(`#tlg .kvz[data-kv="${b.id}"]`).count(), 0, 'ein Keyframe: kein Knopf');
  const a = await drei();
  await page.click(`#tlg .kvz[data-kv="${a.id}"]`);
  assert.strictEqual(await page.getAttribute(`#tlg .kvz[data-kv="${a.id}"]`, 'aria-expanded'), 'true');
  const spur = page.locator(`#tlg .tt.kv[data-kv="${a.id}"]`);
  assert.strictEqual(await spur.count(), 1);
  assert.strictEqual(await spur.locator('polyline.kvl').count(), 2, 'zwei Übergänge');
  assert.strictEqual(await spur.locator('.kva').count(), 3, 'ein Anker je Keyframe');
  assert.strictEqual(await spur.locator('.kvh').count(), 2, 'linear hat Griffe, Halten nicht');
  // Lage: Spur liegt direkt unter der Keyframe-Spur des Elements
  const r1 = await page.locator(`#tlg .tt[data-id="${a.id}"]`).boundingBox(), r2 = await spur.boundingBox();
  assert.ok(Math.abs(r2.y - (r1.y + r1.height)) <= 2);
  // Anker stehen über den Rauten
  const kf = await page.locator(`#tlg .kf[data-id="${a.id}"][data-i="1"]`).boundingBox(), an = await spur.locator('.kva[data-i="1"]').boundingBox();
  assert.ok(Math.abs((kf.x + kf.width / 2) - (an.x + an.width / 2)) <= 2);
  await page.click(`#tlg .kvz[data-kv="${a.id}"]`);
  assert.strictEqual(await page.locator(`#tlg .tt.kv[data-kv="${a.id}"]`).count(), 0, 'zugeklappt');
});

test('ZUS-48 Griff in der Kurven-Spur ziehen macht eine eigene Kurve, rückgängig geht', async () => {
  const a = await drei();
  await page.click(`#tlg .kvz[data-kv="${a.id}"]`);
  const h = await page.locator(`#tlg .kv .kvh[data-i="0"][data-h="1"]`).boundingBox();
  const inner = await page.locator('#tlg .kv .kvin').boundingBox();
  await page.mouse.move(h.x + 6, h.y + 6); await page.mouse.down();
  await page.mouse.move(h.x + 20, h.y + 30, { steps: 4 });
  await page.mouse.move(inner.x + inner.width * (0.1 + 0.3 * 0.5), inner.y + inner.height * 1, { steps: 4 });
  await page.mouse.up();
  const e = await el(page, a.id);
  assert.ok(Array.isArray(e.kf[0].c), 'Kurve gesetzt');
  assert.ok(Math.abs(e.kf[0].c[0] - 0.5) < 0.05, 'x1 ' + e.kf[0].c[0]);
  assert.ok(Math.abs(e.kf[0].c[1]) < 0.05, 'y1 ' + e.kf[0].c[1]);
  assert.strictEqual(e.kf[1].e, 3, 'anderer Übergang bleibt');
  assert.strictEqual(await page.locator(`#tlg .tt.kv[data-kv="${a.id}"]`).count(), 1, 'Spur bleibt offen');
  await page.keyboard.press('Control+z');
  assert.ok(!(await el(page, a.id)).kf[0].c, 'rückgängig');
});

test('ZUS-48 Rechtsklick auf Anker oder Übergang: Presets anwenden, letzter Anker hat kein Menü', async () => {
  const a = await drei();
  await page.click(`#tlg .kvz[data-kv="${a.id}"]`);
  await page.click(`#tlg .kv .kva[data-i="1"]`, { button: 'right' });
  assert.ok(await page.isVisible('#ctx'));
  await page.click('#ctx button:has-text("Weich (Easy Ease)")');
  let e = await el(page, a.id);
  assert.deepStrictEqual(e.kf[1].c, [0.33, 0, 0.67, 1]); assert.strictEqual(e.kf[1].e, 0);
  assert.strictEqual(await page.locator('#tlg .kv .kvh').count(), 4, 'jetzt mit Griffen');
  // Rechtsklick auf die Kurve des ersten Übergangs
  const seg = await page.locator('#tlg .kv polyline.kvl').first().boundingBox();
  await page.mouse.click(seg.x + seg.width / 2, seg.y + seg.height / 2, { button: 'right' });
  await page.click('#ctx button:has-text("Halten")');
  e = await el(page, a.id);
  assert.strictEqual(e.kf[0].e, 3); assert.ok(!e.kf[0].c);
  await page.click(`#tlg .kv .kva[data-i="2"]`, { button: 'right' });
  assert.ok(!(await page.isVisible('#ctx')), 'letzter Keyframe ohne Übergang');
  // Menüpunkt Kurven-Editor öffnet den bekannten Editor
  await page.click(`#tlg .kv .kva[data-i="0"]`, { button: 'right' });
  await page.click('#ctx button:has-text("Kurven-Editor")');
  assert.ok(await page.isVisible('#kurve'));
});
