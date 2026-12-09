// Keyframe-Panel zeigt auf einen Blick, welche Werte sich ändern: Unverändertes ist ausgegraut (ZUS-106)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const K = (t, extra = {}) => ({ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t, ...extra });
const grau = () => page.$$eval('#side label.f.gleich [data-k]', (l) => l.map((x) => x.dataset.k).sort());

test('ZUS-106 Element-Keyframe: Werte gleich wie im vorigen Keyframe sind ausgegraut, geänderte nicht', async () => {
  const a = await neu(page, 'box');
  await page.evaluate(([id, ks]) => {
    const S = window.__sp, e = S.doc.els.find((x) => x.id === id);
    Object.assign(e.d, { x: 100, y: 200, w: 200, h: 100 }); e.kf = ks; S.commit(); S.renderAll();
  }, [a.id, [K(0, { o: 0, y: 40 }), K(0.5), K(1, { x: 80 })]]);
  // erster Keyframe gegen die Grundposition: Deckkraft und Y ändern sich
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="0"]`);
  assert.deepStrictEqual(await grau(), ['k.h', 'k.r', 'k.w', 'k.x']);
  // zweiter: Deckkraft und Y kommen zurück, X bleibt
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="1"]`);
  assert.deepStrictEqual(await grau(), ['k.h', 'k.r', 'k.w', 'k.x']);
  // dritter: nur X ändert sich
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="2"]`);
  assert.deepStrictEqual(await grau(), ['k.h', 'k.o', 'k.r', 'k.w', 'k.y']);
  assert.match(await page.textContent('#kfSec'), /Ausgegraut: ändert sich in diesem Keyframe nicht/);
});

test('ZUS-106 Eigenschaft, die im Keyframe gar nicht steckt, ist ausgegraut; Ändern im Feld hebt das Grau auf', async () => {
  const a = await neu(page, 'box');
  await page.evaluate(([id, ks]) => {
    const S = window.__sp, e = S.doc.els.find((x) => x.id === id);
    e.kp = ['bl']; e.kf = ks; S.commit(); S.renderAll();
  }, [a.id, [K(0, { bl: 4 }), K(1, { x: 50 })]]);
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="1"]`);
  const g = await grau();
  assert.ok(g.includes('k.bl'), 'Unschärfe steckt nicht im Keyframe');
  const f = page.locator('#side [data-k="k.o"]'); await f.fill('50'); await f.press('Tab');
  assert.ok(!(await grau()).includes('k.o'), 'geänderte Deckkraft nicht mehr grau');
});

test('ZUS-106 Gruppen-Keyframe: nur geänderte Werte (Verschieben, Größe) sind normal, der Rest grau', async () => {
  const a = await neu(page, 'box'), b = await neu(page, 'box');
  await page.evaluate(([a, b, ks]) => {
    const S = window.__sp, A = S.doc.els.find((x) => x.id === a), B = S.doc.els.find((x) => x.id === b);
    A.grp = B.grp = 'gg'; S.doc.gruppen = [{ id: 'gg', name: 'Logo', kf: ks }]; S.commit(); S.renderAll();
  }, [a.id, b.id, [K(0), K(0.1, { x: -539, y: -93, s: 0.378 }), K(1, { x: -539, y: -93, s: 0.378 })]]);
  await page.click('#tlg .tt.gr .gkf[data-i="1"]');
  assert.deepStrictEqual(await grau(), ['gk.o', 'gk.r']);
  await page.click('#tlg .tt.gr .gkf[data-i="2"]');
  assert.deepStrictEqual(await grau(), ['gk.o', 'gk.r', 'gk.s', 'gk.x', 'gk.y']);
});
