// Gruppen in der Timeline als einklappbare Ordner, Mitglieder mit eigenen Keyframes relativ zur Gruppe (ZUS-36)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const K = (t, x, extra = {}) => ({ o: 1, x, y: 0, s: 1, r: 0, e: 0, t, ...extra });
async function aufbau() {
  const a = await neu(page, 'box'), b = await neu(page, 'box'), c = await neu(page, 'box');
  await page.evaluate(([a, b, K]) => {
    const S = window.__sp, A = S.doc.els.find((x) => x.id === a), B = S.doc.els.find((x) => x.id === b);
    S.doc.h = 3000; A.grp = B.grp = 'gg'; S.doc.gruppen = [{ id: 'gg', name: 'Karte', kf: [K[0], K[1]] }];
    B.kf = [K[2], K[3]]; S.guess(); S.commit(); S.renderAll();
  }, [a.id, b.id, [K(0, 0), K(1, 300), K(0, 0), K(1, 0, { s: 2 })]]);
  return [a, b, c];
}
const reihen = () => page.$$eval('#tlg .tn', (n) => n.map((x) => (x.classList.contains('gr') ? 'G' : x.classList.contains('ing') ? 'i' + x.dataset.id : x.dataset.id)));

test('ZUS-36 ZUS-65 Mitglieder stehen eingerückt direkt unter ihrer Gruppe, unten liegt vorn', async () => {
  const [a, b, c] = await aufbau();
  assert.deepStrictEqual(await reihen(), ['G', 'i' + a.id, 'i' + b.id, c.id]);
  assert.match(await page.textContent('#tlg .tn.gr'), /^\W*Karte\s*2/);
  assert.strictEqual(await page.locator(`#tlg .tt.ing[data-id="${b.id}"] .kf`).count(), 2, 'eigene Keyframes des Mitglieds');
});

test('ZUS-36 Gruppe einklappen versteckt Mitglieder, Striche zeigen ihre Keyframes', async () => {
  const [, b, c] = await aufbau();
  const vorher = await page.evaluate(() => window.__sp.auswahl);
  await page.click('#tlg .tz');
  assert.deepStrictEqual(await reihen(), ['G', c.id]);
  assert.strictEqual(await page.locator('#tlg .tt.gr .ksub').count(), 2);
  assert.strictEqual(await page.getAttribute('#tlg .tz', 'aria-expanded'), 'false');
  assert.deepStrictEqual(await page.evaluate(() => window.__sp.auswahl), vorher, 'Pfeil ändert die Auswahl nicht');
  await page.focus('#tlg .tz'); await page.keyboard.press('Enter');
  assert.strictEqual(await page.locator(`#tlg .tn.ing[data-id="${b.id}"]`).count(), 1, 'per Tastatur wieder aufgeklappt');
});

test('ZUS-36 Keyframe eines Mitglieds wirkt relativ zur Gruppe', async () => {
  const [, b] = await aufbau();
  await page.click(`#tlg .tt.ing[data-id="${b.id}"] .kf[data-i="1"]`);
  const v = await page.evaluate((id) => window.__sp.animAt(window.__sp.doc.els.find((x) => x.id === id), 'd', 1), b.id);
  assert.ok(Math.abs(v.s - 2) < 0.01, 'eigene Skalierung');
  assert.ok(v.x > 250, 'Gruppenbewegung kommt dazu: ' + v.x);
});
