// Animationsgruppen (ZUS-57): Elemente wählen, Rechtsklick „Animationsgruppe anlegen“, Marke links in der Timeline,
// Gruppe spielt zusammen fertig ab. Kontextmenüs im Browser als eigenes Menü (in der App nativ, ZUS-58).
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const K = (t, x) => ({ o: 1, x, y: 0, s: 1, r: 0, e: 0, t });
async function zwei() {
  const a = await neu(page, 'box'), b = await neu(page, 'box');
  await page.evaluate(([a, b, K]) => { const S = window.__sp; S.doc.h = 3000; delete S.doc.sn;
    S.doc.els.find((x) => x.id === a).kf = [K[0], K[1]]; S.doc.els.find((x) => x.id === b).kf = [K[2], K[3]]; S.guess(); S.commit(); S.renderAll(); },
  [a.id, b.id, [K(0, 0), K(0.5, 100), K(0.5, 0), K(1, 100)]]);
  return [a.id, b.id];
}
async function beideWaehlen(a, b) {
  await page.click(`#tlg .tn[data-id="${a}"]`);
  await page.click(`#tlg .tn[data-id="${b}"]`, { modifiers: ['Shift'] });
}

test('ZUS-57 Rechtsklick in der Timeline legt eine Animationsgruppe an, links steht die Marke A1, Lösen nimmt sie wieder weg', async () => {
  const [a, b] = await zwei();
  await beideWaehlen(a, b);
  await page.click(`#tlg .tn[data-id="${b}"]`, { button: 'right' });
  await page.click('#ctx button:has-text("Animationsgruppe anlegen")');
  const ag = await page.evaluate(() => window.__sp.doc.els.map((e) => e.ag));
  assert.ok(ag[0] && ag[0] === ag[1], 'beide in derselben Gruppe');
  assert.strictEqual(await page.locator('#tlg .tn.agm .agb').count(), 2);
  assert.strictEqual((await page.textContent(`#tlg .tn[data-id="${a}"] .agb`)).trim(), 'A1');
  // Gespeichert und exportiert: Zeitpunkte der Gruppe stehen in D.ag
  const p = await page.evaluate(() => window.__sp.agPack());
  assert.deepStrictEqual(p.ag[ag[0]].d.map((x) => x.t), [0, 0.5, 1]);
  // Lösen über das Menü
  await page.click(`#tlg .tn[data-id="${a}"]`, { button: 'right' });
  await page.click('#ctx button:has-text("Aus Animationsgruppe")');
  assert.strictEqual(await page.locator('#tlg .agb').count(), 0);
});

test('ZUS-57 Rechtsklick auf der Fläche bietet „Animationsgruppe anlegen“ bei mehreren Elementen', async () => {
  const [a, b] = await zwei();
  await beideWaehlen(a, b);
  await page.locator(`.el[data-id="${a}"]`).click({ button: 'right', force: true });
  assert.match(await page.textContent('#ctx'), /Animationsgruppe anlegen/);
  await page.click('#ctx button:has-text("Animationsgruppe anlegen")');
  assert.strictEqual(await page.locator('#tlg .agb').count(), 2);
});

test('ZUS-57 Gruppe spielt zusammen fertig ab: ein Element raus, das nächste rein, ohne Häkchen an der Szene', async () => {
  const [a, b] = await zwei();
  await page.evaluate((ids) => window.__sp.agAnlegen(ids), [a, b]);
  await page.click('#openPv');
  await page.waitForFunction(() => document.querySelector('#pvs .pl-scene'));
  const x = await page.locator('#pvs').evaluate((n, [a, b]) => new Promise((ok) => {
    const sc = n.querySelector('.pl-scene'), u = Math.min(sc.clientWidth, 1280) / 1280, span = (3000 - Math.max(800, n.clientHeight / u)) * u;
    n.scrollTop = Math.round(sc.getBoundingClientRect().top - n.getBoundingClientRect().top + n.scrollTop + 0.25 * span);
    const m = (id) => new DOMMatrix(getComputedStyle(n.querySelector('.pl-e' + id)).transform).m41 / u;
    setTimeout(() => ok([m(a), m(b)]), 2500);
  }), [a, b]);
  assert.ok(Math.abs(x[0] - 100) < 2, `erstes Element läuft bis zum Ende: ${x[0]}`);
  assert.ok(Math.abs(x[1]) < 2, `zweites wartet am Anfang: ${x[1]}`);
});
