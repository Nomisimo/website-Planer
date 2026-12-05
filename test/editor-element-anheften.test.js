// Element im Bildschirm anheften von Keyframe A bis B (ZUS-20)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

async function angeheftet() {
  const a = await neu(page, 'box');
  await page.evaluate((id) => {
    const S = window.__sp, e = S.doc.els.find((x) => x.id === id), K = (t, pin) => ({ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t, ...(pin ? { pin: 1 } : {}) });
    S.doc.h = 3000; e.d.y = 600; e.kf = [K(0.2, 1), K(0.6)]; S.guess(); S.commit(); S.renderAll();
  }, a.id);
  return a;
}

test('ZUS-20 Häkchen am Keyframe heftet bis zum nächsten an, Timeline zeigt den Abschnitt, letzter Keyframe kann nicht', async () => {
  const a = await neu(page, 'box');
  await page.evaluate((id) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id); e.kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0.2 }, { o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0.6 }]; S.commit(); S.renderAll(); }, a.id);
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="0"]`);
  await page.check('#side [data-k="k.pin"]');
  assert.strictEqual((await el(page, a.id)).kf[0].pin, 1);
  assert.strictEqual(await page.locator(`#tlg .tt[data-id="${a.id}"] .pinsp`).count(), 1);
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="1"]`);
  assert.ok(await page.locator('#side [data-k="k.pin"]').isDisabled());
  assert.match(await page.textContent('#kfSec'), /braucht es einen späteren Keyframe/);
  // bleibt beim Speichern erhalten
  const d = await page.evaluate(() => window.__sp.cleanDoc(window.__sp.doc));
  assert.strictEqual(d.els.at(-1).kf[0].pin, 1);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-20 Auf der Fläche läuft das angeheftete Element mit dem Bildschirm-Rahmen mit', async () => {
  const a = await angeheftet();
  const lage = async (p) => page.evaluate(([p, id]) => { const S = window.__sp; S.setP(p); const v = S.animAt(S.doc.els.find((x) => x.id === id)), vf = document.querySelector('.vpf'); return { y: 600 + v.y, rahmen: vf.offsetTop }; }, [p, a.id]);
  const l1 = await lage(0.3), l2 = await lage(0.5), vor = await lage(0.1), nach1 = await lage(0.7), nach2 = await lage(0.9);
  assert.ok(Math.abs((l1.y - l1.rahmen) - (l2.y - l2.rahmen)) < 1, 'gleiche Lage im Rahmen');
  assert.strictEqual(vor.y, 600, 'vorher normal');
  assert.strictEqual(nach1.y, nach2.y, 'danach scrollt es normal (feste Lage auf der Seite)');
  assert.ok(nach1.y > 600 + 0.39 * (3000 - 800), 'um die angeheftete Strecke weiter unten');
});

test('ZUS-20 Auf der Website (Vorschau) bleibt das Element beim Scrollen an seiner Bildschirmstelle und scrollt danach normal', async () => {
  const a = await angeheftet();
  await page.click('#openPv');
  const pv = page.locator('#pvs');
  await page.waitForFunction(() => document.querySelector('#pvs .pl-scene[data-pl-on]') || document.querySelector('#pvs .pl-scene'));
  const lage = async (anteil) => pv.evaluate((n, [anteil, id]) => new Promise((ok) => {
    const sc = n.querySelector('.pl-scene'), span = sc.offsetHeight - n.clientHeight;
    n.scrollTop = Math.round(anteil * span);
    setTimeout(() => { const e = n.querySelector('.pl-e' + id); ok(e.getBoundingClientRect().top - n.getBoundingClientRect().top); }, 120);
  }), [anteil, a.id]);
  const vor = await lage(0.1), in1 = await lage(0.3), in2 = await lage(0.55), nach1 = await lage(0.7), nach2 = await lage(0.8);
  assert.ok(Math.abs(in1 - in2) < 2, `steht im Bildschirm: ${in1} / ${in2}`);
  assert.ok(nach1 - nach2 > 20, `scrollt danach weg: ${nach1} → ${nach2}`);
  assert.ok(vor > in1, 'vorher scrollt es heran');
  await page.click('#mClose');
  assert.deepStrictEqual(E.fehler, []);
});
