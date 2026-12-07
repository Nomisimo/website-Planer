// Zoom für Fläche, Timeline und Vorschau (ZUS-18)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
const z = () => page.evaluate(() => window.__sp.z);

test('ZUS-18 Fläche zoomen: Regler, Strg + Mausrad, „Einpassen“', async () => {
  const fit = await z();
  await page.locator('#zmF').fill('150');
  assert.strictEqual(await z(), 1.5);
  assert.strictEqual(await page.textContent('#zmFo'), '150 %');
  const w = (await page.locator('#canvas').boundingBox()).width;
  assert.ok(Math.abs(w - 1280 * 1.5) < 2, `Fläche ${w} px breit`);
  const st = await page.locator('#stage').boundingBox();
  await page.mouse.move(st.x + 200, st.y + 200);
  await page.keyboard.down('Control'); await page.mouse.wheel(0, 100); await page.keyboard.up('Control');
  assert.strictEqual(await z(), 1.4, 'Strg + Mausrad verkleinert');
  await page.click('#zmFit');
  assert.strictEqual(await z(), fit);
  assert.strictEqual(await page.textContent('#zmFo'), Math.round(fit * 100) + ' %');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-18 Timeline zoomen: breiter, Abspielkopf per Klick trifft weiter die Stelle', async () => {
  const b0 = (await page.locator('#tlg .ruler').boundingBox()).width;
  await page.locator('#zmT').fill('400');
  assert.strictEqual(await page.textContent('#zmTo'), '400 %');
  const r = await page.locator('#tlg .ruler').boundingBox();
  assert.ok(r.width > b0 * 3.5, `Lineal ${b0} → ${r.width}`);
  await page.locator('#tlBody').evaluate((n) => { n.scrollLeft = 0; });
  const r2 = await page.locator('#tlg .ruler').boundingBox();
  await page.mouse.click(r2.x + 8 + 0.1 * (r2.width - 16), r2.y + r2.height / 2);
  assert.ok(Math.abs((await page.evaluate(() => window.__sp.P)) - 0.1) < 0.005);
  await page.locator('#zmT').fill('100');
  assert.ok(Math.abs((await page.locator('#tlg .ruler').boundingBox()).width - b0) < 2);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-18 Vorschau in frei wählbarer Breite, breite Bildschirme verkleinert, schmale zeigen Mobil', async () => {
  await page.click('#openPv');
  const pv = page.locator('#pvs');
  await page.locator('#pvW').fill('1920');
  await page.locator('#pvW').dispatchEvent('change');
  const info = await pv.evaluate((n) => ({ w: n.offsetWidth, t: n.style.transform, m: n.classList.contains('m') }));
  assert.strictEqual(info.w, 1920);
  assert.match(info.t, /scale\(0\.\d+\)/, 'breiter als der Dialog: verkleinert');
  assert.match(await page.textContent('#pvWo'), /^1920 px \(\d+ %\)$/);
  assert.ok(!info.m);
  // ZUS-105: 600 bis 959 px Tablet, darunter Mobil
  await page.locator('#pvW').fill('700');
  await page.locator('#pvW').dispatchEvent('change');
  assert.ok(await pv.evaluate((n) => !n.classList.contains('m') && n.offsetWidth === 700 && n.querySelector('.pl-scene').classList.contains('pl-t')), '700 px: Tablet-Layout');
  assert.strictEqual(await page.getAttribute('#pvBp [data-b="t"]', 'aria-pressed'), 'true');
  await page.locator('#pvW').fill('500');
  await page.locator('#pvW').dispatchEvent('change');
  assert.ok(await pv.evaluate((n) => n.classList.contains('m') && n.offsetWidth === 500), 'unter 600 px: Mobil-Layout');
  assert.strictEqual(await page.getAttribute('#pvBp [data-b="m"]', 'aria-pressed'), 'true');
  await page.click('#pvBp [data-b="d"]');
  assert.strictEqual(await pv.evaluate((n) => n.offsetWidth), 1280);
  await page.click('#mClose');
  assert.deepStrictEqual(E.fehler, []);
});
