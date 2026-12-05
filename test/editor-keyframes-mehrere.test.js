// Einrasten auf Keyframes, mehrere Keyframes mit Umschalt wählen (ZUS-19)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

// zwei Elemente: a mit Keyframes bei 20 % und 60 %, b mit Keyframes bei 30 % und 80 %
async function zwei() {
  const a = await neu(page, 'box'), b = await neu(page, 'p');
  await page.evaluate(([a, b]) => {
    const S = window.__sp, K = (t, x = 0) => ({ o: 1, x, y: 0, s: 1, r: 0, e: 1, t });
    S.doc.els.find((x) => x.id === a).kf = [K(0.2), K(0.6, 100)];
    S.doc.els.find((x) => x.id === b).kf = [K(0.3), K(0.8, 50)];
    S.commit(); S.renderAll();
  }, [a.id, b.id]);
  return [a, b];
}
const raute = (id, i) => page.locator(`#tlg .tt[data-id="${id}"] .kf[data-i="${i}"]`);
const stelle = async (sel, f) => { const r = await page.locator(sel).boundingBox(); return [r.x + 8 + f * (r.width - 16), r.y + r.height / 2]; };

test('ZUS-19 Abspielkopf und Rauten rasten auf Keyframes anderer Elemente ein, Alt schaltet ab', async () => {
  const [a, b] = await zwei();
  // Abspielkopf in die Nähe von 60 % ziehen → rastet ein
  const [x, y] = await stelle('#tlg .ruler', 0.597);
  await page.mouse.move(x - 40, y); await page.mouse.down(); await page.mouse.move(x, y, { steps: 3 }); await page.mouse.up();
  assert.strictEqual(await page.evaluate(() => window.__sp.P), 0.6);
  // Raute von b (30 %) nahe 20 % ziehen → genau 20 %
  const rb = await raute(b.id, 0).boundingBox(), [x2] = await stelle(`#tlg .tt[data-id="${b.id}"]`, 0.203);
  await page.mouse.move(rb.x + rb.width / 2, rb.y + rb.height / 2); await page.mouse.down();
  await page.mouse.move(x2, rb.y + rb.height / 2, { steps: 4 }); await page.mouse.up();
  assert.strictEqual((await el(page, b.id)).kf[0].t, 0.2);
  // mit Alt frei
  const [x3] = await stelle(`#tlg .tt[data-id="${b.id}"]`, 0.597), rb2 = await raute(b.id, 0).boundingBox();
  await page.mouse.move(rb2.x + rb2.width / 2, rb2.y + rb2.height / 2); await page.keyboard.down('Alt'); await page.mouse.down();
  await page.mouse.move(x3, rb2.y + rb2.height / 2, { steps: 4 }); await page.mouse.up(); await page.keyboard.up('Alt');
  const t = (await el(page, b.id)).kf[0].t;
  assert.ok(t !== 0.6 && Math.abs(t - 0.597) < 0.004, `frei: ${t}`);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-19 Umschalt+Klick wählt mehrere Keyframes über Elemente hinweg: Übergang und Werte für alle, gemeinsam verschieben, gemeinsam löschen', async () => {
  const [a, b] = await zwei();
  await raute(a.id, 0).click();
  await raute(b.id, 0).click({ modifiers: ['Shift'] });
  await raute(b.id, 1).click({ modifiers: ['Shift'] });
  assert.strictEqual((await page.evaluate(() => window.__sp.kfMulti)).length, 3);
  assert.strictEqual(await page.locator('#tlg .kf.on').count(), 3);
  assert.match(await page.textContent('#kfSec'), /3 Keyframes ausgewählt/);
  // Übergang für alle
  await page.selectOption('#side [data-k="k.e"]', '2');
  assert.deepStrictEqual([(await el(page, a.id)).kf[0].e, (await el(page, b.id)).kf[0].e, (await el(page, b.id)).kf[1].e], [2, 2, 2]);
  assert.strictEqual((await el(page, a.id)).kf[1].e, 1, 'nicht gewählter bleibt');
  // Deckkraft für alle
  const o = page.locator('#side [data-k="k.o"]'); await o.fill('40'); await o.press('Tab');
  assert.deepStrictEqual([(await el(page, a.id)).kf[0].o, (await el(page, b.id)).kf[1].o], [0.4, 0.4]);
  // gemischte Werte bleiben leer
  assert.strictEqual(await page.inputValue('#side [data-k="k.x"]'), '');
  // gemeinsam um +10 % verschieben (Alt: ohne Einrasten)
  const r = await raute(b.id, 0).boundingBox(), [x] = await stelle(`#tlg .tt[data-id="${b.id}"]`, 0.4);
  await page.keyboard.down('Alt'); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down();
  await page.mouse.move(x, r.y + r.height / 2, { steps: 4 }); await page.mouse.up(); await page.keyboard.up('Alt');
  const ta = (await el(page, a.id)).kf.map((k) => k.t), tb = (await el(page, b.id)).kf.map((k) => k.t);
  assert.ok(Math.abs(ta[0] - 0.3) < 0.006 && Math.abs(tb[0] - 0.4) < 0.006 && Math.abs(tb[1] - 0.9) < 0.006, `${ta} ${tb}`);
  assert.strictEqual(ta[1], 0.6, 'nicht gewählter bleibt stehen');
  await page.keyboard.press('Control+z');
  assert.strictEqual((await el(page, b.id)).kf[1].t, 0.8, 'ein Rückgängig für alle');
  // Entf löscht alle gewählten
  await raute(a.id, 0).click(); await raute(b.id, 1).click({ modifiers: ['Shift'] });
  await page.keyboard.press('Delete');
  assert.deepStrictEqual([(await el(page, a.id)).kf.length, (await el(page, b.id)).kf.length], [1, 1]);
  assert.deepStrictEqual(E.fehler, []);
});
