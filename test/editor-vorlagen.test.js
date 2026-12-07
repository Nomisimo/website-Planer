// Vorlagen, Abspielen, Mobil-Zeitverschiebung (FA-33, FA-34, FA-35)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));
// Box an (x,y) anlegen und auswählen; Szenenhöhe 2400, angenommene Fensterhöhe 800
const box = (x, y, w = 200, h = 100) => page.evaluate(([x, y, w, h]) => {
  const S = window.__sp; S.doc.h = 2400; const e = S.mk('box', x, y); e.id = 'b' + y; Object.assign(e.d, { w, h }); S.doc.els.push(e); S.sel = e.id; S.commit(); S.renderAll(); return e.id;
}, [x, y, w, h]);
const kfs = async (id) => (await el(page, id)).kf.map((k) => ({ t: k.t, o: k.o, x: k.x, y: k.y, s: k.s, r: k.r }));

test('FA-33 Vorlagen: Liste, Einblenden startet beim Hereinkommen, sichtbare Elemente blenden beim Wegscrollen aus', async () => {
  const namen = await page.locator('#preset option').allTextContents();
  for (const n of ['Einblenden von unten', 'Einblenden', 'Von links hereingleiten', 'Von rechts hereingleiten', 'Heranzoomen', 'Parallax', 'Drehen und wachsen']) assert.ok(namen.includes(n), n);
  // unterhalb des ersten Bildschirms: kommt bei (1200−800)/(2400−800) = 25 % unten ins Bild
  const u = await box(100, 1200);
  await page.selectOption('#preset', 'fadeUp');
  let k = await kfs(u);
  assert.deepStrictEqual(k.map((x) => [x.t, x.o, x.y]), [[0.22, 0, 80], [0.38, 1, 0]]);
  await page.selectOption('#preset', 'left');
  k = await kfs(u); assert.deepStrictEqual(k.map((x) => [x.o, x.x]), [[0, -160], [1, 0]]);
  // beim Laden sichtbar: Ausblenden beim Wegscrollen
  const o = await box(100, 200);
  await page.selectOption('#preset', 'fadeUp');
  k = await kfs(o);
  assert.deepStrictEqual(k.map((x) => [x.o, x.y]), [[1, 0], [0, -80]], 'wird ausgeblendet und gleitet nach oben');
  assert.ok(k[0].t < k[1].t && k[1].t <= (200 + 100) / 1600 + 0.001);
  await page.selectOption('#preset', 'spin');
  k = await kfs(o); assert.deepStrictEqual(k.map((x) => [x.r, x.s]), [[-30, 0.7], [30, 1.1]]);
  assert.strictEqual(await page.inputValue('#preset'), '', 'Auswahl springt zurück');
});

test('FA-34 Abspielen fährt den Abspielkopf in 7 s bis 100 % und scrollt die Fläche mit', async () => {
  await box(100, 1200);
  await page.evaluate(() => { window.__sp.setP(0.8); document.querySelector('#stage').scrollTop = 0; });
  const t0 = Date.now();
  await page.click('#play');
  await page.waitForTimeout(700);
  const p1 = await page.evaluate(() => window.__sp.P);
  const soll = 0.8 + (Date.now() - t0) / 7000;
  assert.ok(p1 > 0.85 && p1 <= soll + 0.02, `Tempo: ${p1}`);
  await page.waitForFunction(() => window.__sp.P >= 1, null, { timeout: 3000 });
  const st = await page.evaluate(() => { const s = document.querySelector('#stage'); return { top: s.scrollTop, hoch: s.scrollHeight > s.clientHeight }; });
  assert.ok(st.hoch, 'Szene höher als die Bühne');
  assert.ok(st.top > 0, `Fläche scrollt mit (scrollTop ${st.top})`);
  // erneut: startet bei 100 % von vorn, zweiter Klick hält an
  await page.click('#play'); await page.waitForTimeout(200); await page.click('#play');
  const p2 = await page.evaluate(() => window.__sp.P); await page.waitForTimeout(300);
  assert.ok(p2 < 0.1 && (await page.evaluate(() => window.__sp.P)) === p2, 'angehalten');
});

test('FA-35 Mobil: Keyframe-Zeiten verschoben, X/Y auf 60 %, gespeichert wird nur Desktop', async () => {
  await box(100, 300, 300, 500); await box(500, 700, 300, 500); // stehen auf Mobil darüber, das Element kommt dort später ins Bild
  const id = await box(800, 1200);
  await page.evaluate((id) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id); e.kf = [{ t: 0.3, o: 0, x: -100, y: -50, s: 1, r: 0, e: 0 }, { t: 0.5, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0 }]; S.guess(); S.commit(); }, id);
  // Mobil behält die Bewegung in px und verschiebt sie um den Unterschied beim Eintreten (statt Anteil der Strecke)
  const r = await page.evaluate((id) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id);
    const off0 = Math.max(0, e.m.y - S.VH.m) - Math.max(0, e.d.y - S.VH.d), raus = e.m.y + e.m.h, spd = S.SP('d'), spm = S.SP('m'), off = Math.min(off0, raus - 0.5 * spd);
    return { off, spd, spm, m: S.kfsFor(e, 'm'), packed: S.pack().a[id] }; }, id);
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const mt = (t) => r3(Math.min(1, Math.max(0, (t * r.spd + r.off) / r.spm)));
  r.sh = { f: r.spd / r.spm, s: r.off / r.spm };
  assert.ok(Math.abs(r.off) > 10, 'Mobil kommt das Element zu anderer Zeit ins Bild');
  assert.ok(r.m[1].t * r.spm <= r.spm, 'Bewegung ist fertig, solange das Element noch im Bild ist');
  assert.deepStrictEqual(r.m.map((k) => [k.t, k.x, k.y]), [[mt(0.3), -60, -30], [mt(0.5), 0, 0]]);
  assert.ok(Math.abs((r.m[1].t - r.m[0].t) * r.spm - 0.2 * r.spd) <= 2, 'Bewegung ist auf Mobil gleich lang in px: ' + JSON.stringify(r));
  assert.deepStrictEqual(r.packed.d.map((k) => k.t), [0.3, 0.5]);
  // Zeitpunkt in der Mobil-Ansicht ändern: gespeichert wird die Desktop-Zeit
  await page.click('#bpM');
  await page.click(`#side [data-kf="0"]`);
  // Zeitpunkt in px Scroll der Mobil-Ansicht (ZUS-22)
  const spm = await page.evaluate(() => window.__sp.SP('m'));
  const anzeige = +(await page.inputValue('#side [data-k="k.t"]'));
  assert.ok(Math.abs(anzeige - mt(0.3) * spm) <= 1, `Anzeige mobil ${anzeige}`);
  await page.fill('#side [data-k="k.t"]', String(anzeige + 5)); await page.press('#side [data-k="k.t"]', 'Tab');
  const t = (await el(page, id)).kf[0].t;
  assert.ok(Math.abs(t - ((anzeige + 5) / spm - r.sh.s) / r.sh.f) < 0.002, `Desktop-Zeit ${t}`);
  assert.deepStrictEqual(E.fehler, []);
});
