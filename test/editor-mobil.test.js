// Desktop/Mobil: Umschalter, Mobil raten, von Hand platzieren, Hintergründe, Umschaltbreite (FA-20 bis FA-25)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, el, ziehe, mitte } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(async () => { await leer(page); await page.click('#bpD'); });

// Szene aus Kurzbeschreibungen bauen: [id, typ, x, y, w, h|null, {fs, st, text}]
function szene(liste, h = 2400) {
  return page.evaluate(([liste, h]) => {
    const S = window.__sp;
    S.doc.h = h; S.doc.els = [];
    for (const [id, t, x, y, w, hh, o = {}] of liste) {
      const e = S.mk(t, x, y); e.id = id; Object.assign(e.d, { w }, hh != null ? { h: hh } : {}, o.fs ? { fs: o.fs } : {});
      Object.assign(e.st, o.st || {}); if (o.text) e.text = o.text; S.doc.els.push(e);
    }
    S.sel = null; S.guess(); S.commit(); S.renderAll();
    return Object.fromEntries(S.doc.els.map((e) => [e.id, e.m]));
  }, [liste, h]);
}

test('FA-20 Umschalter Desktop/Mobil, Position je Ansicht, Farbe/Text/Drehung/Animation für beide', async () => {
  await szene([['a', 'box', 200, 200, 300, 200]]);
  await page.click('#bpM');
  assert.strictEqual(await page.getAttribute('#bpM', 'aria-pressed'), 'true');
  assert.strictEqual(await page.getAttribute('#bpD', 'aria-pressed'), 'false');
  assert.strictEqual(await page.evaluate(() => document.querySelector('#canvas').style.width), '390px');
  const vorher = await el(page, 'a');
  await page.click('.el[data-id="a"]');
  await page.keyboard.press('Shift+ArrowRight');
  await page.fill('#side [data-k="st.bg"]', '#00ff00'); await page.press('#side [data-k="st.bg"]', 'Tab');
  await page.fill('#side [data-k="st.rot"]', '30'); await page.press('#side [data-k="st.rot"]', 'Tab');
  await page.click('#kfAdd');
  const e = await el(page, 'a');
  assert.deepStrictEqual(e.d, vorher.d, 'Desktop unverändert');
  assert.strictEqual(e.m.x, vorher.m.x + 10, 'Mobil verschoben');
  await page.click('#bpD');
  assert.strictEqual(await page.evaluate(() => document.querySelector('#canvas').style.width), '1280px');
  const st = await page.locator('.el[data-id="a"]').getAttribute('style');
  assert.ok(/rgb\(0, 255, 0\)|#00ff00/.test(st) && /rotate:\s*30deg/.test(st), 'Farbe und Drehung auch auf Desktop');
  assert.strictEqual(e.kf.length, 1, 'Animation gilt für beide');
});

test('FA-21 Mobil-Layout raten: Reihen, Spalten links vor rechts, eine Spalte mit Rand 20 und Breite 350', async () => {
  const m = await szene([
    ['h', 'h', 96, 100, 500, null, { fs: 48, text: 'Titel' }],
    ['img', 'img', 700, 80, 400, 300],
    ['p', 'p', 96, 260, 500, null, { fs: 18, text: 'Kurzer Text.' }],
    ['b', 'btn', 525, 900, 230, 58],
    ['k', 'box', 1000, 1300, 200, 100],
    ['v', 'vid', 100, 1600, 400, 600],
  ]);
  // Reihe 1: h, p (linke Spalte, oben nach unten), dann img (rechte Spalte)
  assert.ok(m.h.y < m.p.y && m.p.y < m.img.y, `Reihenfolge h ${m.h.y}, p ${m.p.y}, img ${m.img.y}`);
  for (const id of ['h', 'p', 'img', 'v']) assert.deepStrictEqual([m[id].x, m[id].w], [20, 350], id);
  assert.strictEqual(m.img.h, Math.round(350 * 300 / 400), 'Bild volle Breite');
  assert.strictEqual(m.v.h, Math.round(350 * 1.25), 'höchstens 1,25 × Breite hoch');
  assert.deepStrictEqual([m.b.w, m.b.x], [230, (390 - 230) / 2], 'Button behält Breite, zentriert');
  assert.strictEqual(m.k.w, 120, 'kleine Fläche auf 60 %');
  assert.strictEqual(m.h.y, 40, 'oben halber Abstand (80/2)');
  // Abstand zwischen Reihen 24–80
  const gB = m.b.y - (m.img.y + m.img.h), gK = m.k.y - (m.b.y + m.b.h);
  assert.strictEqual(gB, 80, 'großer Abstand gedeckelt auf 80');
  assert.ok(gK >= 24 && gK <= 80);
  const n = await szene([['x', 'box', 100, 100, 200, 100], ['y', 'box', 100, 210, 200, 100]]);
  assert.strictEqual(n.y.y - (n.x.y + n.x.h), 24, 'kleiner Abstand mindestens 24');
});

test('FA-22 Verschieben in Mobil = von Hand platziert, „Alles neu raten lassen“ setzt zurück', async () => {
  const m0 = await szene([['a', 'box', 100, 100, 300, 200], ['b', 'p', 100, 400, 400, null, { text: 'Text' }]]);
  await page.click('#bpM');
  const bb = await page.locator('.el[data-id="a"]').boundingBox();
  await ziehe(page, ...mitte(bb), 40, 40);
  let a = await el(page, 'a');
  assert.strictEqual(a.mAuto, false);
  assert.strictEqual(await page.isChecked('#side [data-k="mAuto"]'), false);
  await page.click('#stage', { position: { x: 3, y: 3 } });
  assert.match(await page.textContent('#side'), /1 von 2 Elementen sind von Hand platziert/);
  await page.click('#side [data-act="reguess"]');
  a = await el(page, 'a');
  assert.strictEqual(a.mAuto, true);
  assert.deepStrictEqual([a.m.x, a.m.y], [m0.a.x, m0.a.y]);
});

test('FA-23 Schriftgröße mobil: bis 18 gleich, darüber 18 + (fs − 18) × 0,55 (74 → 49, 52 → 37)', async () => {
  const m = await szene([['a', 'h', 96, 100, 500, null, { fs: 74 }], ['b', 'h', 96, 400, 500, null, { fs: 52 }], ['c', 'p', 96, 700, 500, null, { fs: 18 }], ['d', 'p', 96, 900, 500, null, { fs: 14 }]]);
  assert.deepStrictEqual([m.a.fs, m.b.fs, m.c.fs, m.d.fs], [49, 37, 18, 14]);
});

test('FA-24 Hintergrund-Flächen umschließen mobil ihre Kinder mit 40 px Luft, volle Breite bleibt voll', async () => {
  const m = await szene([
    ['bg', 'box', 0, 900, 1280, 700], ['t', 'h', 96, 1000, 500, null, { text: 'Innen' }], ['i', 'img', 700, 960, 400, 400],
    ['bg2', 'box', 100, 1800, 600, 400], ['t2', 'p', 150, 1850, 400, null, { text: 'Innen 2' }],
  ]);
  const top = Math.min(m.t.y, m.i.y), bot = Math.max(m.t.y + m.t.h, m.i.y + m.i.h);
  assert.deepStrictEqual([m.bg.x, m.bg.w, m.bg.y, m.bg.h], [0, 390, top - 40, bot + 40 - (top - 40)]);
  assert.deepStrictEqual([m.bg2.x, m.bg2.w], [10, 370], 'nicht volle Breite');
  assert.strictEqual(m.bg2.y, m.t2.y - 40);
  assert.ok(m.t2.y - (m.i.y + m.i.h) >= 96, 'Wechsel des Hintergrunds mindestens 96 px');
});

test('FA-25 ZUS-105 Website: unter 600 px Mobil (höchstens 140 %), 600 bis 959 px Tablet (höchstens 120 %), darüber Desktop bis 1280, breiter zentriert, volle Breite randlos', async () => {
  await szene([['bg', 'box', 0, 100, 1280, 400], ['t', 'p', 200, 200, 400, null, { text: 'Hallo' }]], 1200);
  const html = await page.evaluate(() => window.__sp.buildBlocks());
  const ctx = await E.browser.newContext();
  const p2 = await ctx.newPage();
  try {
    for (const [w, mode, u, ox] of [[390, 'm', 1, 0], [500, 'm', 500 / 390, 0], [599, 'm', 1.4, (599 - 546) / 2], [600, 't', 600 / 820, 0], [767, 't', 767 / 820, 0], [959, 't', 959 / 820, 0], [960, 'd', 0.75, 0], [1280, 'd', 1, 0], [1600, 'd', 1, 160]]) {
      await p2.setViewportSize({ width: w, height: 800 });
      await p2.setContent(`<!doctype html><body style="margin:0">${html}</body>`);
      await p2.waitForTimeout(100);
      const r = await p2.evaluate(() => { const s = document.querySelector('.pl-scene'), bg = s.querySelector('.pl-el'); const cs = getComputedStyle(s); return { t: s.classList.contains('pl-t'), m: s.classList.contains('pl-m'), u: parseFloat(cs.getPropertyValue('--u')), ox: parseFloat(cs.getPropertyValue('--ox')), bgL: bg.getBoundingClientRect().left, bgW: bg.getBoundingClientRect().width, sw: s.clientWidth }; });
      assert.strictEqual(r.m, mode === 'm', `Breite ${w}: Ansicht`);
      assert.strictEqual(r.t, mode === 't', `Breite ${w}: Tablet`);
      assert.ok(Math.abs(r.u - u) < 0.001, `Breite ${w}: Maßstab ${r.u}`);
      assert.ok(Math.abs(r.ox - ox) < 0.5, `Breite ${w}: zentriert ${r.ox}`);
      assert.deepStrictEqual([Math.round(r.bgL), Math.round(r.bgW)], [0, r.sw], `Breite ${w}: volle Breite randlos`);
    }
  } finally { await ctx.close(); }
  assert.deepStrictEqual(E.fehler, []);
});

test('FA-21 Mobil-Höhe: Video per Scroll behält auf dem Handy seine px-Länge, aber kein leerer Rest unten', async () => {
  const r = await page.evaluate(() => {
    const S = window.__sp; S.sel = null; S.blank(); S.doc.h = 1800;
    const v = S.mk('vid', 300, 200); v.src = 'https://example.org/v.mp4'; v.vmode = 'scroll'; S.doc.els.push(v);
    S.commit(); S.guess(); const mitVideo = S.doc.mh, vd = S.vidAuto(v, 'd'), vm = S.pack().a[v.id].vk.m;
    v.vmode = 'loop'; S.guess(); const ohne = S.doc.mh;
    v.vmode = 'scroll'; S.guess();
    return { mitVideo, ohne, spd: S.SP('d'), spm: S.SP('m'), dLen: (vd[1].t - vd[0].t) * S.SP('d'), mLen: (vm[1].t - vm[0].t) * S.SP('m') };
  });
  assert.ok(Math.abs(r.mLen - r.dLen) <= 2, `Video läuft auf Mobil gleich lang: ${r.mLen} statt ${r.dLen} px`);
  assert.ok(r.mitVideo < 760 + 1800 - 800, 'nicht mehr pauschal die ganze Desktop-Strecke: ' + r.mitVideo);
  assert.ok(r.ohne < 700, 'ohne Animation bleibt Mobil kompakt: ' + r.ohne);
});

test('FA-21 Mobil-Höhe ohne leeren Rest: Länge kommt aus Inhalt und letzter Bewegung (Testszene Beta 9)', async () => {
  // Nachbau der Testszene: drei Text-Paare blenden beim Eintreten ein, ein Bild driftet bis Szenenende
  const r = await page.evaluate(() => {
    const S = window.__sp; S.sel = null; S.blank(); S.doc.h = 3000;
    const add = (t, x, y, w, h, kf) => { const e = S.mk(t, x, y); Object.assign(e.d, { w }, h ? { h } : {}); if (t !== 'box') e.text = 'Zwischenüberschrift mit etwas Text'; e.kf = kf; S.doc.els.push(e); return e; };
    const ein = (t) => [{ t, o: 0, x: 0, y: 40, s: 1, r: 0, e: 1 }, { t: t + 0.06, o: 1, x: 0, y: 0, s: 1, r: 0, e: 1 }];
    add('box', 557, 1720, 400, 779, [{ t: 0.2, o: 1, x: 0, y: -40, s: 1, r: 0, e: 0 }, { t: 1, o: 1, x: 0, y: -40, s: 1, r: 0, e: 0 }]);
    add('h', 300, 1260, 460, 0, ein(0.277)); add('p', 300, 1332, 440, 0, ein(0.297));
    add('h', 420, 1830, 460, 0, ein(0.536)); add('p', 420, 1902, 440, 0, ein(0.556));
    add('h', 560, 2420, 460, 0, ein(0.805)); add('p', 560, 2492, 440, 0, ein(0.825));
    S.guess(); S.commit();
    const unten = Math.max(...S.doc.els.map((e) => e.m.y + e.m.h));
    const spd = S.SP('d'), spm = S.SP('m');
    const laengen = S.doc.els.filter((e) => e.kf.length === 2 && e.kf[0].o === 0).map((e) => { const m = S.kfsFor(e, 'm'); return Math.round((m[1].t - m[0].t) * spm); });
    const letzte = S.doc.els[S.doc.els.length - 1], lm = S.kfsFor(letzte, 'm');
    return { mh: S.doc.mh, unten, laengen, soll: Math.round(0.06 * spd), ende: lm[1].t, drift: S.kfsFor(S.doc.els[0], 'm').map((k) => k.t) };
  });
  assert.ok(r.mh - r.unten < 400, `kaum leerer Rest unten: Höhe ${r.mh}, Inhalt bis ${r.unten}`);
  assert.ok(r.mh < 2000, 'viel kürzer als die alte Länge 2960: ' + r.mh);
  for (const l of r.laengen) assert.ok(Math.abs(l - r.soll) <= 2, `Einblenden gleich lang wie Desktop: ${l} statt ${r.soll} px`);
  assert.ok(r.ende <= 1, 'letzte Einblendung wird fertig');
  assert.strictEqual(r.drift[1], 1, 'Drift „bis Szenenende“ endet auch auf Mobil am Ende');
});

test('FA-21 Mobil-Keyframes: seitlicher Weg bleibt im Bild, wenn er auf Desktop im Bild bleibt; Einflug von außen bleibt Einflug', async () => {
  const r = await page.evaluate(() => {
    const S = window.__sp; S.sel = null; S.blank(); S.doc.h = 1800;
    const v = S.mk('vid', 300, 200); v.src = 'https://example.org/v.mp4'; v.d.w = 640; v.d.h = 360;
    v.kf = [{ t: 0, o: 1, x: 0, y: 0, s: 1, r: 0, e: 1 }, { t: 1, o: 1, x: 172, y: 0, s: 1, r: 0, e: 1 }, { t: 1, o: 1, x: -1000, y: 0, s: 1, r: 0, e: 1 }];
    S.doc.els.push(v); S.commit(); S.guess();
    const m = S.pack().a[v.id].m;
    return { m: v.m, xs: m.map((k) => k.x) };
  });
  const rechts = r.m.x + r.xs[1] + r.m.w;
  assert.strictEqual(r.xs[0], 0);
  assert.ok(rechts <= 390, 'rechter Rand ' + rechts + ' px im 390-px-Bild');
  assert.ok(r.xs[1] > 0, 'Bewegung bleibt sichtbar');
  assert.ok(r.m.x + r.xs[2] + r.m.w < 0, 'Einflug von links startet außerhalb');
});

test('ZUS-79 Eigene Handy-Keyframes: Häkchen weg, Mobil bearbeiten, Desktop bleibt, Export und Import behalten sie', async () => {
  await szene([['a', 'box', 200, 1400, 300, 200], ['b', 'box', 200, 200, 300, 200]], 2400);
  await page.evaluate(() => { const S = window.__sp, e = S.doc.els.find((x) => x.id === 'a'); e.kf = [{ t: 0.4, o: 0.2, x: 0, y: 100, s: 1, r: 0, e: 1 }, { t: 0.5, o: 1, x: 0, y: 0, s: 1, r: 0, e: 1 }]; S.guess(); S.commit(); S.renderAll(); });
  await page.click('#bpM');
  await page.click('.el[data-id="a"]');
  const box = page.locator('#side [data-k="kfmAuto"]');
  assert.ok(await box.isChecked(), 'Standard: vom Desktop übernehmen');
  const vorher = await page.evaluate(() => window.__sp.kfsFor(window.__sp.doc.els.find((x) => x.id === 'a'), 'm').map((k) => Math.round(k.t * window.__sp.SP('m'))));
  await box.uncheck();
  let e = await el(page, 'a');
  const jetzt = await page.evaluate(() => window.__sp.doc.els.find((x) => x.id === 'a').kfm.map((k) => Math.round(k.t * window.__sp.SP('m'))));
  jetzt.forEach((p, i) => assert.ok(Math.abs(p - vorher[i]) <= 1, `Start: die umgerechneten Stellen ${jetzt} statt ${vorher}`));
  // eigenen Keyframe am Abspielkopf setzen: landet nur auf dem Handy
  await page.click(`#side [data-kf="0"]`);
  await page.fill('#side [data-k="k.o"]', '50'); await page.press('#side [data-k="k.o"]', 'Tab');
  e = await el(page, 'a');
  assert.strictEqual(e.kfm[0].o, 0.5, 'Handy-Keyframe geändert');
  assert.strictEqual(e.kf[0].o, 0.2, 'Desktop unverändert');
  // Desktop ändern wirkt nicht aufs Handy
  await page.evaluate(() => { const S = window.__sp, a = S.doc.els.find((x) => x.id === 'a'); a.kf[0].t = 0.1; S.guess(); });
  const r = await page.evaluate(() => { const S = window.__sp, a = S.doc.els.find((x) => x.id === 'a'), p = S.pack().a.a; return { m: p.m.map((k) => k.o), d: p.d.map((k) => k.t), mt: p.m[0].t, kfm0: a.kfm[0].t }; });
  assert.deepStrictEqual(r.m, [0.5, 1]);
  assert.strictEqual(r.d[0], 0.1);
  assert.strictEqual(r.mt, r.kfm0, 'Export nimmt die eigenen Handy-Zeiten');
  // Häkchen setzen: wieder automatisch
  await page.locator('#side [data-k="kfmAuto"]').check();
  e = await el(page, 'a');
  assert.strictEqual(e.kfm, undefined);
  // Projekt speichern und laden behält sie (cleanDoc)
  const n = await page.evaluate(() => { const S = window.__sp; S.doc.els.find((x) => x.id === 'a').kfm = [{ t: 0.1, o: 0, x: 0, y: 0, s: 1, r: 0, e: 1 }, { t: 0.3, o: 1, x: 5, y: 0, s: 1, r: 0, e: 1 }]; const j = JSON.stringify(S.projData()); S.loadProject(JSON.parse(j)); S.renderAll(); return S.doc.els.map((x) => (x.kfm || []).length); });
  assert.deepStrictEqual(n.sort(), [0, 2]);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-79 Eigene Handy-Keyframes bleiben an ihrer px-Stelle, wenn sich die Mobil-Höhe ändert, und zählen für die Höhe', async () => {
  const r = await page.evaluate(() => {
    const S = window.__sp; S.sel = null; S.blank(); S.doc.h = 2400;
    const a = S.mk('box', 200, 200); a.d.w = 300; a.d.h = 200; a.id = 'a'; S.doc.els.push(a); S.guess();
    a.kfm = [{ t: 0, o: 0, x: 0, y: 0, s: 1, r: 0, e: 1 }, { t: 0.5, o: 1, x: 0, y: 0, s: 1, r: 0, e: 1 }];
    S.doc.mh = 760 + 1200; S.guess();
    const px1 = a.kfm[1].t * S.SP('m'), mh1 = S.doc.mh;
    const b = S.mk('box', 200, 1800); b.d.w = 300; b.d.h = 3000; S.doc.els.push(b); S.guess();
    return { px1, mh1, px2: a.kfm[1].t * S.SP('m'), mh2: S.doc.mh };
  });
  assert.ok(Math.abs(r.px1 - 600) <= 2, 'zählt für die Höhe: ' + r.px1 + ' bei ' + r.mh1);
  assert.ok(r.mh2 > r.mh1, 'mehr Inhalt, höhere Szene');
  assert.ok(Math.abs(r.px2 - r.px1) <= 2, `bleibt an der px-Stelle: ${r.px2} statt ${r.px1}`);
});
