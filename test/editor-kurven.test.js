// Standard linear, Halten, Kurven-Editor mit Presets und eigenen Griffen (ZUS-39, ZUS-43)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const K = (t, x, extra = {}) => ({ o: 1, x, y: 0, s: 1, r: 0, e: 0, t, ...extra });
async function box2() {
  const a = await neu(page, 'box');
  await page.evaluate(([id, K]) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id); e.kf = K; S.commit(); S.renderAll(); }, [a.id, [K(0.2, 0), K(0.6, 100)]]);
  return a;
}

test('ZUS-39 Neue Keyframes laufen standardmäßig linear', async () => {
  const a = await neu(page, 'box');
  await page.evaluate(() => window.__sp.setP(0.1)); await page.click('#kfAdd');
  await page.evaluate(() => window.__sp.setP(0.5)); await page.click('#kfAdd');
  const e = await el(page, a.id);
  assert.deepStrictEqual(e.kf.map((k) => k.e), [0, 0]);
  assert.strictEqual(await page.inputValue('#side [data-k="k.e"]'), '0');
});

test('ZUS-43 plInterp: Halten springt erst am nächsten Keyframe, Bézier wie CSS, Überschwingen über 100 %', async () => {
  const r = await page.evaluate(() => {
    const I = window.__sp.plInterp, a = (k) => [{ o: 1, x: 0, y: 0, s: 1, r: 0, t: 0, ...k }, { o: 1, x: 100, y: 0, s: 1, r: 0, e: 0, t: 1 }];
    return {
      halten: [I(a({ e: 3 }), 0.5).x, I(a({ e: 3 }), 0.999).x, I(a({ e: 3 }), 1).x],
      linear: I(a({ e: 0, c: [1 / 3, 1 / 3, 2 / 3, 2 / 3] }), 0.3).x,
      langsamLos: I(a({ e: 0, c: [0.42, 0, 1, 1] }), 0.25).x,
      ueber: Math.max(...[0.5, 0.6, 0.7, 0.8].map((p) => I(a({ e: 0, c: [0.34, 1.56, 0.64, 1] }), p).x)),
      ende: I(a({ e: 0, c: [0.34, 1.56, 0.64, 1] }), 1).x,
    };
  });
  assert.deepStrictEqual(r.halten, [0, 0, 100]);
  assert.ok(Math.abs(r.linear - 30) < 0.5, 'Griffe auf der Diagonale = linear: ' + r.linear);
  assert.ok(r.langsamLos < 12, 'langsam los: ' + r.langsamLos);
  assert.ok(r.ueber > 100, 'Überschwingen: ' + r.ueber);
  assert.strictEqual(r.ende, 100);
});

test('ZUS-43 Rechtsklick auf Keyframe öffnet Kurven-Editor; Preset und Griff ziehen setzen die Kurve, Esc schließt', async () => {
  const a = await box2();
  await page.click(`#tlg .kf[data-id="${a.id}"][data-i="0"]`, { button: 'right' });
  await page.waitForSelector('#kurve');
  const namen = await page.$$eval('#kurve [data-kp] span', (n) => n.map((x) => x.textContent));
  for (const n of ['Linear', 'Halten', 'Weich (Easy Ease)', 'Langsam los', 'Langsam an', 'Überschwingen']) assert.ok(namen.includes(n), n);
  assert.strictEqual(await page.getAttribute('#kurve [data-kp="0"]', 'aria-pressed'), 'true', 'Linear ist aktiv');
  await page.click('#kurve [data-kp="2"]');
  let e = await el(page, a.id);
  assert.deepStrictEqual(e.kf[0].c, [0.33, 0, 0.67, 1]);
  assert.strictEqual(await page.inputValue('#side [data-k="k.e"]'), 'k', 'Panel zeigt „Eigene Kurve“');
  // Griff 2 nach oben links ziehen
  const g = await page.locator('#kurve .kgriff[data-h="2"]').boundingBox(), q = await page.locator('#kGraph .kraster').boundingBox();
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await page.mouse.down();
  await page.mouse.move(q.x + q.width * 0.2, q.y + q.height * 0.1, { steps: 4 }); await page.mouse.up();
  e = await el(page, a.id);
  assert.ok(Math.abs(e.kf[0].c[2] - 0.2) < 0.03 && Math.abs(e.kf[0].c[3] - 0.9) < 0.03, 'Griff gezogen: ' + e.kf[0].c);
  assert.strictEqual(await page.inputValue('#kurve [data-kc="2"]'), String(e.kf[0].c[2]));
  // Rückgängig nimmt die Kurve zurück
  await page.click('#kurve [data-kp="1"]');
  e = await el(page, a.id); assert.strictEqual(e.kf[0].e, 3); assert.ok(!e.kf[0].c);
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.locator('#kurve').count(), 0);
  // Auswahl „Linear“ im Panel löscht die eigene Kurve
  await page.click(`#tlg .kf[data-id="${a.id}"][data-i="0"]`, { button: 'right' }); await page.click('#kurve [data-kp="6"]'); await page.keyboard.press('Escape');
  await page.selectOption('#side [data-k="k.e"]', '0');
  e = await el(page, a.id); assert.ok(!e.kf[0].c && e.kf[0].e === 0);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-43 Letzter Keyframe: Hinweis statt Kurve; Kurve wird gespeichert, exportiert und beim Laden geprüft', async () => {
  const a = await box2();
  await page.click(`#tlg .kf[data-id="${a.id}"][data-i="1"]`, { button: 'right' });
  assert.match(await page.textContent('#kurve'), /letzte Keyframe einer Spur hat keinen Übergang/);
  await page.keyboard.press('Escape');
  const r = await page.evaluate((id) => {
    const S = window.__sp, e = S.doc.els.find((x) => x.id === id); e.kf[0].c = [0.42, 0, 1, 1];
    const p = S.pack(), d = S.cleanDoc({ ...JSON.parse(JSON.stringify(S.doc)), els: [{ ...JSON.parse(JSON.stringify(e)), kf: [{ ...e.kf[0], c: [5, 'x', 1, 1] }, { ...e.kf[1], c: [2, -9, 0.5, 9], e: 3 }] }] });
    return { exp: p.a[id].d[0].c, kaputt: d.els[0].kf[0].c, grenzen: d.els[0].kf[1].c, e3: d.els[0].kf[1].e };
  }, a.id);
  assert.deepStrictEqual(r.exp, [0.42, 0, 1, 1]);
  assert.strictEqual(r.kaputt, undefined);
  assert.deepStrictEqual(r.grenzen, [1, -2, 0.5, 3]);
  assert.strictEqual(r.e3, 3);
});
