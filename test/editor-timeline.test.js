// Timeline, Keyframes, Werte und Interpolation (FA-30, FA-31, FA-32)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));
const P = () => page.evaluate(() => window.__sp.P);
// Klick an Anteil f (0…1) einer Spur/des Lineals (8 px Innenabstand wie im Editor)
async function anStelle(sel, f, art = 'click') {
  const b = await page.locator(sel).boundingBox();
  const x = b.x + 8 + f * (b.width - 16), y = b.y + b.height / 2;
  if (art === 'dbl') await page.mouse.dblclick(x, y); else await page.mouse.click(x, y);
}
const setze = async (k, v) => { const f = page.locator(`#side [data-k="${k}"]`); await f.fill(String(v)); await f.press('Tab'); };

test('FA-30 Timeline mit Lineal 0–100 %, Spur je Element, Abspielkopf per Klick/Ziehen, Bildschirm-Rahmen, abschaltbar', async () => {
  const a = await neu(page, 'box'); const b = await neu(page, 'p');
  // ZUS-22: Lineal in px Scroll ab Szenenanfang (statt 0–100 %)
  const sp = await page.evaluate(() => window.__sp.SP('d'));
  const lab = await page.locator('#tlg .ruler b span').allTextContents();
  assert.strictEqual(lab[0], '0 px'); assert.ok(lab.length >= 4 && lab.every((x) => /^\d+ px$/.test(x)), lab.join());
  assert.ok(+lab.at(-1).split(' ')[0] <= sp);
  assert.strictEqual(await page.locator('#tlg .tt').count(), 2);
  await anStelle('#tlg .ruler', 0.5);
  assert.ok(Math.abs((await P()) - 0.5) < 0.01);
  assert.strictEqual(await page.textContent('.vpf'), `Bildschirm (100vh = 800 px) bei ${Math.round((await P()) * sp)} px Scroll`);
  assert.strictEqual(await page.textContent('#pOut'), `Scroll ${Math.round((await P()) * sp)} px`);
  // Ziehen auf dem Lineal (oder mit Alt auf einer Spur, ZUS-31); Klick auf eine Spur setzt den Abspielkopf
  const t = await page.locator(`#tlg .tt[data-id="${a.id}"]`).boundingBox();
  await page.mouse.click(t.x + 8 + 0.4 * (t.width - 16), t.y + 10);
  assert.ok(Math.abs((await P()) - 0.4) < 0.01);
  await page.keyboard.down('Alt');
  await page.mouse.move(t.x + 8 + 0.2 * (t.width - 16), t.y + 10); await page.mouse.down();
  await page.mouse.move(t.x + 8 + 0.7 * (t.width - 16), t.y + 10, { steps: 5 }); await page.mouse.up();
  await page.keyboard.up('Alt');
  assert.ok(Math.abs((await P()) - 0.7) < 0.01);
  assert.strictEqual(await page.evaluate(() => window.__sp.sel), a.id, 'Klick auf Spur wählt Element');
  // Fläche zeigt Zustand am Abspielkopf, abschaltbar
  await page.evaluate((id) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id); e.kf = [{ t: 0, o: 0, x: 0, y: 0, s: 1, r: 0, e: 0 }, { t: 1, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0 }]; S.renderAll(); }, a.id);
  assert.strictEqual(await page.locator(`.el[data-id="${a.id}"]`).evaluate((n) => n.style.opacity), '0.7');
  await page.uncheck('#showAnim');
  assert.strictEqual(await page.locator(`.el[data-id="${a.id}"]`).evaluate((n) => n.style.opacity), '');
  assert.strictEqual(await page.locator('.vpf').count(), 0);
  await page.check('#showAnim');
  assert.ok(b);
});

test('FA-31 Keyframe per Knopf, Taste K, Doppelklick; vorhandener (±0,6 %) wird ausgewählt; ziehen und löschen', async () => {
  const a = await neu(page, 'box');
  const spur = `#tlg .tt[data-id="${a.id}"]`;
  await anStelle('#tlg .ruler', 0.2); await page.click('#kfAdd');
  await anStelle('#tlg .ruler', 0.5); await page.keyboard.press('k');
  await anStelle(spur, 0.8, 'dbl');
  let e = await el(page, a.id);
  assert.deepStrictEqual(e.kf.map((k) => Math.round(k.t * 100)), [20, 50, 80]);
  await page.evaluate(() => window.__sp.setP(0.503)); await page.click('#kfAdd');
  e = await el(page, a.id);
  assert.strictEqual(e.kf.length, 3, 'kein doppelter Keyframe');
  assert.ok(Math.abs((await page.evaluate(() => window.__sp.selK.t)) - 0.5) < 0.01, 'vorhandener ausgewählt');
  // Grenze ±0,6 %: 0,5 % daneben wählt aus, 0,7 % daneben legt neu an
  await page.evaluate(() => window.__sp.setP(0.505)); await page.click('#kfAdd');
  assert.strictEqual((await el(page, a.id)).kf.length, 3, '0,5 % daneben: vorhandener');
  await page.evaluate(() => window.__sp.setP(0.807)); await page.click('#kfAdd');
  assert.strictEqual((await el(page, a.id)).kf.length, 4, '0,7 % daneben: neuer Keyframe');
  await page.click('#side [data-act="kfdel"]');
  // Raute ziehen
  const raute = page.locator(`${spur} .kf[data-i="1"]`);
  const rb = await raute.boundingBox(), tb = await page.locator(spur).boundingBox();
  await page.mouse.move(rb.x + rb.width / 2, rb.y + rb.height / 2); await page.mouse.down();
  await page.mouse.move(tb.x + 8 + 0.6 * (tb.width - 16), rb.y + rb.height / 2, { steps: 5 }); await page.mouse.up();
  e = await el(page, a.id);
  assert.ok(Math.abs(e.kf[1].t - 0.6) < 0.01, `gezogen auf ${e.kf[1].t}`);
  await page.click('#side [data-act="kfdel"]');
  assert.strictEqual((await el(page, a.id)).kf.length, 2);
  await page.click(`${spur} .kf[data-i="0"]`); await page.keyboard.press('Delete');
  e = await el(page, a.id);
  assert.deepStrictEqual(e.kf.map((k) => Math.round(k.t * 100)), [80]);
  assert.ok(await el(page, a.id), 'Entf mit Keyframe löscht nicht das Element');
});

test('FA-32 Werte je Keyframe und Interpolation (Linear, Weich, Auslaufen), vor erstem/nach letztem gilt dessen Wert', async () => {
  const a = await neu(page, 'box');
  await page.evaluate(() => window.__sp.setP(0.2)); await page.click('#kfAdd');
  const g = (await el(page, a.id)).d;
  // Werte direkt (ZUS-21): halbe Breite, Lage 100 px links / 40 px tiefer als die verkleinerte Box an der Grundposition
  await setze('k.o', 20); await setze('k.w', g.w / 2); await setze('k.x', g.x + g.w / 4 - 100); await setze('k.y', g.y + g.h / 4 + 40); await setze('k.r', 90);
  assert.deepStrictEqual(await page.locator('#side [data-k="k.e"] option').allTextContents(), ['Linear', 'Weich', 'Auslaufen', 'Halten']);
  await page.selectOption('#side [data-k="k.e"]', '0');
  await page.evaluate(() => window.__sp.setP(0.6)); await page.click('#kfAdd');
  await setze('k.o', 100); await setze('k.w', g.w); await setze('k.x', g.x); await setze('k.y', g.y); await setze('k.r', 0);
  await setze('k.t', Math.round(0.7 * (await page.evaluate(() => window.__sp.SP('d')))));
  const e = await el(page, a.id);
  assert.deepStrictEqual(e.kf.map((k) => [k.t, k.o, k.s, k.x, k.y, k.r]), [[0.2, 0.2, 0.5, -100, 40, 90], [0.7, 1, 1, 0, 0, 0]]);
  const r = await page.evaluate((ks) => {
    const at = (p, ea) => window.plInterp(ks.map((k, i) => (i === 0 ? { ...k, e: ea } : k)), p);
    return { vor: at(0, 0), nach: at(1, 0), lin: at(0.45, 0), weich: at(0.3, 1), aus: at(0.3, 2) };
  }, e.kf);
  assert.strictEqual(r.vor.o, 0.2); assert.strictEqual(r.nach.o, 1);
  assert.ok(Math.abs(r.lin.o - 0.6) < 1e-9 && Math.abs(r.lin.x + 50) < 1e-9, 'Linear Mitte');
  const f = 0.2; // Anteil bei p = 0.3
  assert.ok(Math.abs(r.weich.o - (0.2 + 0.8 * f * f * (3 - 2 * f))) < 1e-9, 'Weich');
  assert.ok(Math.abs(r.aus.o - (0.2 + 0.8 * (1 - (1 - f) * (1 - f)))) < 1e-9, 'Auslaufen');
  assert.deepStrictEqual(E.fehler, []);
});
