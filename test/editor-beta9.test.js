// Editor-Feedback Beta 9 (ZUS-59 bis ZUS-78)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { editor, leer, neu, el, ziehe, mitte } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const setze = async (k, v) => { const f = page.locator(`#side [data-k="${k}"]`); await f.fill(String(v)); await f.press('Tab'); };
const wert = (k) => page.inputValue(`#side [data-k="${k}"]`);
const S = (f, a) => page.evaluate(f, a);
const K = (t, x, extra = {}) => ({ o: 1, x, y: 0, s: 1, r: 0, e: 0, t, ...extra });
async function box(x, y, w, h, extra = {}) {
  const a = await neu(page, 'box');
  await S(([id, g, extra]) => { const s = window.__sp, e = s.doc.els.find((q) => q.id === id); Object.assign(e.d, g); Object.assign(e, extra); s.guess(); s.commit(); s.renderAll(); }, [a.id, { x, y, w, h }, extra]);
  return a.id;
}
const waehle = (ids) => S((ids) => { const s = window.__sp; s.sel = ids[ids.length - 1]; s.multi = ids; s.renderAll(); }, ids);

test('ZUS-59 Pfeiltasten verschieben den gewählten Keyframe, sonst die Grundposition', async () => {
  const a = await box(100, 100, 200, 100, { kf: [K(0, 0), K(1, 0)] });
  await S(() => window.__sp.setP(0.5));
  await page.click(`#tlg .tn[data-id="${a}"]`);
  await page.keyboard.press('ArrowRight');
  let e = await el(page, a);
  assert.deepStrictEqual([e.d.x, e.kf.map((k) => k.x)], [101, [0, 0]], 'ohne Keyframe: Grundposition');
  await page.click(`#tlg .tt[data-id="${a}"] .kf[data-i="1"]`);
  await page.keyboard.press('Shift+ArrowRight');
  e = await el(page, a);
  assert.deepStrictEqual([e.d.x, e.kf[1].x], [101, 10], 'gewählter Keyframe');
  // Abspielkopf verlässt den Keyframe: Auswahl des Keyframes fällt weg
  await S(() => window.__sp.setP(0.3));
  assert.strictEqual(await S(() => window.__sp.selK), null);
});

test('ZUS-60 Breite und Höhe rechts ändern sich um die Mitte', async () => {
  const a = await box(100, 100, 200, 100);
  await S((id) => { window.__sp.sel = id; window.__sp.renderAll(); }, a);
  await setze('g.w', 100); await setze('g.h', 50);
  const e = await el(page, a);
  assert.deepStrictEqual([e.d.x, e.d.y, e.d.w, e.d.h], [150, 125, 100, 50]);
});

test('ZUS-61 Lineal steht fest am Rand der Ansicht, Beschriftung des Rahmens liegt oben im Rahmen, Hilfslinie rastet an Elementen und an der Bildschirm-Mitte ein, Mauszeiger nur beim Ziehen', async () => {
  await page.evaluate(() => localStorage.setItem('scrollplaner-lineal', '1'));
  await page.reload(); await page.waitForFunction(() => window.__sp && document.querySelector('#linO')); await leer(page);
  // nicht in der scrollenden Fläche, sondern über ihr am Rand der Ansicht (Momo nach Beta 10)
  assert.ok(!(await page.locator('#stage #linO').count()) && await page.locator('#linR #linO').count());
  assert.strictEqual(await page.locator('#linL').evaluate((n) => getComputedStyle(n).position), 'absolute');
  await S(() => window.__sp.setP(0));
  assert.strictEqual(await page.locator('.vpf span.in').count(), 1, 'Beschriftung im Rahmen bei 0 px');
  const a = await box(303, 500, 200, 100);
  await page.locator('#stage').evaluate((n) => { n.scrollTop = 0; });
  const z = await S(() => window.__sp.z), c = await page.locator('#canvas').boundingBox(), lo = await page.locator('#linL').boundingBox();
  await page.mouse.move(lo.x + 10, c.y + 100); await page.mouse.down();
  await page.mouse.move(c.x + 300 * z, c.y + 100, { steps: 4 });
  assert.ok(await page.evaluate(() => document.body.classList.contains('hlzieht')), 'ein Mauszeiger beim Ziehen');
  await page.mouse.up();
  assert.ok(!(await page.evaluate(() => document.body.classList.contains('hlzieht'))), 'nach dem Loslassen weg');
  assert.deepStrictEqual(await S(() => window.__sp.doc.hl.d.x), [303], 'an der linken Kante eingerastet');
  // waagerechte Linie nahe der Bildschirm-Mitte (Bildschirm 800 px hoch, bei 0 px Scroll Mitte = 400)
  const oben = await page.locator('#linO').boundingBox();
  await page.mouse.move(c.x + 50, oben.y + 10); await page.mouse.down();
  await page.mouse.move(c.x + 50, c.y + 397 * z, { steps: 4 }); await page.mouse.up();
  assert.deepStrictEqual(await S(() => window.__sp.doc.hl.d.y), [400]);
  assert.ok(a);
  await page.evaluate(() => localStorage.setItem('scrollplaner-lineal', '0'));
  await page.reload(); await page.waitForFunction(() => window.__sp && document.querySelector('.el'));
});

test('ZUS-62 Abspielkopf per Eingabe, Alt+Pfeil springt zwischen Keyframes, Alt+hoch/runter bewegt den Bildschirm', async () => {
  const a = await box(100, 100, 200, 100, { kf: [K(0.2, 0), K(0.6, 50)] });
  await S(() => { window.__sp.doc.h = 2400; window.__sp.hoeheSetzen(2400); window.__sp.renderAll(); });
  const sp = await S(() => window.__sp.SP('d'));
  await page.fill('#pIn', '800'); await page.press('#pIn', 'Enter');
  assert.ok(Math.abs((await S(() => window.__sp.P)) * sp - 800) < 1);
  await S(() => window.__sp.setP(0));
  await page.click('#stage', { position: { x: 5, y: 5 } });
  await page.keyboard.press('Alt+ArrowRight');
  let p = await S(() => [window.__sp.P, window.__sp.sel, window.__sp.selK && window.__sp.selK.t]);
  assert.deepStrictEqual([Math.round(p[0] * 100), p[1], p[2]], [20, a, 0.2]);
  await page.keyboard.press('Alt+ArrowRight');
  assert.strictEqual(Math.round((await S(() => window.__sp.P)) * 100), 60);
  await page.keyboard.press('Alt+ArrowLeft');
  assert.strictEqual(Math.round((await S(() => window.__sp.P)) * 100), 20);
  const vor = Math.round((await S(() => window.__sp.P)) * sp);
  await page.keyboard.press('Alt+ArrowDown');
  assert.strictEqual(Math.round((await S(() => window.__sp.P)) * sp), vor + 20);
  await page.keyboard.press('Alt+Shift+ArrowDown');
  assert.strictEqual(Math.round((await S(() => window.__sp.P)) * sp), vor + 820, 'Umschalt: eine Bildschirmhöhe');
  const e = await el(page, a);
  assert.strictEqual(e.d.x, 100, 'Element bleibt stehen');
});

test('ZUS-63 Größen in vw, vh und %: Fläche rechnet um, Export schreibt die Einheit', async () => {
  const a = await box(100, 100, 200, 100);
  await S((id) => { window.__sp.sel = id; window.__sp.renderAll(); }, a);
  await setze('g.w', '100vw'); await setze('g.h', '100vh');
  let e = await el(page, a);
  assert.deepStrictEqual([e.d.x, e.d.w, e.d.h, e.d.wu, e.d.wv, e.d.hu, e.d.hv], [0, 1280, 800, 'vw', 100, 'vh', 100]);
  assert.strictEqual(await wert('g.w'), '100vw');
  const css = await S(() => window.__sp.buildCSS());
  assert.match(css, new RegExp(`\\.pl-e${a}\\{[^}]*width:100%!important;height:100vh!important;height:100svh!important`));
  await setze('g.w', '50%');
  e = await el(page, a);
  assert.deepStrictEqual([e.d.w, e.d.wu], [640, '%']);
  assert.match(await S(() => window.__sp.buildCSS()), /width:50%!important/);
  // Ziehen an einem Griff macht wieder px daraus
  const g = await page.locator('.selbox i[data-h="e"]').boundingBox();
  await ziehe(page, ...mitte(g), -40, 0, ['Alt']);
  e = await el(page, a);
  assert.strictEqual(e.d.wu, undefined);
  // gespeichert und geladen
  const c = await S(() => window.__sp.cleanDoc(JSON.parse(JSON.stringify(window.__sp.doc))).els[0].d);
  assert.deepStrictEqual([c.hu, c.hv], ['vh', 100]);
});

test('ZUS-64 Neue Elemente haben Ecken ohne Radius', async () => {
  for (const t of ['box', 'img', 'btn']) assert.strictEqual((await neu(page, t)).st.rad, 0, t);
});

test('ZUS-65 Timeline: oben hinten, unten vorn; Zeile ziehen ändert die Stapelfolge; Ebene als Zahl', async () => {
  const a = await box(0, 0, 100, 100), b = await box(50, 50, 100, 100), c = await box(100, 100, 100, 100);
  const reihe = () => page.$$eval('#tlg .tn[data-id]', (n) => n.map((x) => x.dataset.id));
  assert.deepStrictEqual(await reihe(), [a, b, c]);
  assert.match(await page.textContent('#tlg .hd'), /unten liegt vorn/);
  const ra = await page.locator(`#tlg .tn[data-id="${a}"]`).boundingBox(), rc = await page.locator(`#tlg .tn[data-id="${c}"]`).boundingBox();
  await page.mouse.move(ra.x + 40, ra.y + ra.height / 2); await page.mouse.down();
  await page.mouse.move(ra.x + 40, rc.y + rc.height * 0.8, { steps: 6 });
  assert.strictEqual(await page.locator('#ebLinie').count(), 1, 'Linie zeigt die Stelle');
  await page.mouse.up();
  assert.deepStrictEqual(await S(() => window.__sp.doc.els.map((e) => e.id)), [b, c, a], 'a liegt jetzt vorn');
  await S((id) => { window.__sp.sel = id; window.__sp.multi = []; window.__sp.renderAll(); }, a);
  assert.strictEqual(await wert('z'), '3');
  await setze('z', 1);
  assert.deepStrictEqual(await S(() => window.__sp.doc.els.map((e) => e.id)), [a, b, c]);
  const css = await S(() => window.__sp.buildCSS());
  assert.match(css, new RegExp(`\\.pl-e${a}\\{[^}]*z-index:1;`));
  // Zeile in eine Gruppe ziehen = Mitglied, wieder heraus = kein Mitglied
  await S(([b, c]) => { const s = window.__sp; s.multi = [b, c]; s.sel = c; s.gruppieren('Paar'); }, [b, c]);
  await S(() => window.__sp.renderAll());
  const rb = await page.locator(`#tlg .tn[data-id="${b}"]`).boundingBox(), r2 = await page.locator(`#tlg .tn[data-id="${a}"]`).boundingBox();
  await page.mouse.move(r2.x + 40, r2.y + r2.height / 2); await page.mouse.down();
  await page.mouse.move(r2.x + 40, rb.y + rb.height * 0.8, { steps: 6 }); await page.mouse.up();
  let d = await S(() => window.__sp.doc.els.map((e) => [e.id, e.grp || '']));
  assert.ok(d.find((x) => x[0] === a)[1], 'in der Gruppe');
  assert.deepStrictEqual(d.map((x) => x[0]), [b, a, c]);
});

test('ZUS-66 Bildschirmhöhe einstellbar: Rahmen, 100vh-Marken mit Einrasten, Keyframes bleiben an ihrer px-Stelle', async () => {
  await box(0, 0, 100, 100, { kf: [K(0, 0), K(0.5, 100)] });
  await S(() => { window.__sp.hoeheSetzen(4000); window.__sp.renderAll(); });
  const px0 = await S(() => Math.round(window.__sp.doc.els[0].kf[1].t * window.__sp.SP('d')));
  assert.strictEqual(await page.locator('#tlg .ruler i.vhm').count(), 3, '800, 1600, 2400 px');
  await page.fill('#vhIn', '1000'); await page.press('#vhIn', 'Enter');
  assert.strictEqual(await S(() => window.__sp.doc.vh), 1000);
  assert.strictEqual(await S(() => window.__sp.pack().d.vh), 1000, 'Export kennt die Höhe');
  assert.strictEqual(await S(() => Math.round(window.__sp.doc.els[0].kf[1].t * window.__sp.SP('d'))), px0, 'Keyframe an derselben px-Stelle');
  assert.strictEqual(await page.locator('#tlg .ruler i.vhm').count(), 2, '1000, 2000 px');
  const vh = await page.locator('.vpf').evaluate((n) => parseFloat(n.style.height));
  assert.strictEqual(vh, 1000);
  // Abspielkopf rastet beim Ziehen auf dem Lineal an der Marke ein
  const r = await page.locator('#tlg .ruler').boundingBox(), sp = await S(() => window.__sp.SP('d'));
  const x = r.x + 8 + (1003 / sp) * (r.width - 16);
  await page.mouse.move(x - 30, r.y + 10); await page.mouse.down(); await page.mouse.move(x, r.y + 10, { steps: 3 }); await page.mouse.up();
  assert.strictEqual(Math.round((await S(() => window.__sp.P)) * sp), 1000);
});

test('ZUS-67 ZUS-69 Gruppen in Gruppen: Untergruppe bleibt erhalten, Animation wirkt von innen nach außen, Name ohne „Gruppe:“, Doppelklick benennt um', async () => {
  const a = await box(0, 0, 100, 100), b = await box(200, 0, 100, 100), c = await box(400, 0, 100, 100);
  await S(([a, b]) => { const s = window.__sp; s.multi = [a, b]; s.sel = b; s.gruppieren('Innen'); }, [a, b]);
  await S(([a, b, c]) => { const s = window.__sp; s.multi = [a, b, c]; s.sel = c; s.gruppieren('Außen'); s.renderAll(); }, [a, b, c]);
  const gr = await S(() => window.__sp.doc.gruppen.map((g) => [g.name, g.pg ? window.__sp.doc.gruppen.find((x) => x.id === g.pg).name : '']));
  assert.deepStrictEqual(gr.sort(), [['Außen', ''], ['Innen', 'Außen']]);
  const reihen = await page.$$eval('#tlg .tn', (n) => n.map((x) => x.textContent.replace(/[▾▸\d]/g, '').trim() + ':' + (parseInt(x.style.paddingLeft) || 12)));
  assert.deepStrictEqual(reihen.slice(0, 2), ['Außen:12', 'Innen:28']);
  assert.ok(!reihen.some((r) => /Gruppe:/.test(r)));
  // beide Gruppen animiert: Element a bekommt beide Versätze
  await S(() => { const s = window.__sp, g = s.doc.gruppen; g.find((x) => x.name === 'Innen').kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0 }, { o: 1, x: 10, y: 0, s: 1, r: 0, e: 0, t: 1 }]; g.find((x) => x.name === 'Außen').kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0 }, { o: 1, x: 0, y: 30, s: 1, r: 0, e: 0, t: 1 }]; s.setP(1); s.renderAll(); });
  const v = await S((id) => window.__sp.animAt(window.__sp.doc.els.find((e) => e.id === id)), a);
  assert.deepStrictEqual([Math.round(v.x), Math.round(v.y)], [10, 30]);
  const pk = await S((id) => window.__sp.pack().a[id], a);
  assert.strictEqual(pk.g.length, 2, 'Kette im Export');
  // Laufzeit: Vorschau zeigt dieselbe Lage
  await page.click('#openPv'); await page.waitForFunction(() => document.querySelector('#pvs .pl-scene'));
  const m = await page.locator('#pvs').evaluate((n, id) => new Promise((ok) => { n.scrollTop = n.scrollHeight; setTimeout(() => { const t = new DOMMatrix(getComputedStyle(n.querySelector('.pl-e' + id)).transform), u = Math.min(n.querySelector('.pl-scene').clientWidth, 1280) / 1280; ok([Math.round(t.m41 / u), Math.round(t.m42 / u)]); }, 300); }), a);
  assert.deepStrictEqual(m, [10, 30]);
  await page.click('#mClose');
  // auflösen: Innen-Mitglieder kommen in die Außen-Gruppe
  await S(() => { const s = window.__sp, g = s.doc.gruppen.find((x) => x.name === 'Innen'); s.grpWaehlen(g.id); s.renderAll(); });
  await page.keyboard.press('Control+Shift+g');
  assert.deepStrictEqual(await S(() => window.__sp.doc.gruppen.map((g) => g.name)), ['Außen']);
  // Doppelklick benennt um
  await page.dblclick('#tlg .tn.gr span');
  await page.keyboard.press('Control+a'); await page.keyboard.type('Karte'); await page.keyboard.press('Enter');
  assert.deepStrictEqual(await S(() => window.__sp.doc.gruppen.map((g) => g.name)), ['Karte']);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-68 Klick auf ein Element in der Timeline wählt nur dieses, auch in einer Gruppe', async () => {
  const a = await box(0, 0, 100, 100), b = await box(200, 0, 100, 100);
  await S(([a, b]) => { const s = window.__sp; s.multi = [a, b]; s.sel = b; s.gruppieren('G'); s.renderAll(); }, [a, b]);
  await page.click(`#tlg .tn.gr`);
  assert.strictEqual((await S(() => window.__sp.auswahl)).length, 2);
  await page.click(`#tlg .tn[data-id="${a}"]`);
  assert.deepStrictEqual(await S(() => window.__sp.auswahl), [a]);
  await page.click(`#tlg .tt[data-id="${b}"]`);
  assert.deepStrictEqual(await S(() => window.__sp.auswahl), [b]);
});

test('ZUS-70 Gruppe hat gemeinsame Griffe: Ecke vergrößert alle, Drehgriff dreht alle um die Mitte', async () => {
  const a = await box(100, 100, 100, 100), b = await box(300, 100, 100, 100);
  await S(([a, b]) => { const s = window.__sp; s.multi = [a, b]; s.sel = b; s.gruppieren('G'); s.setP(0); s.renderAll(); }, [a, b]);
  await page.locator('.mgrp').scrollIntoViewIfNeeded();
  const g = await page.locator('.mgrp i[data-h="Mse"]').boundingBox();
  await ziehe(page, ...mitte(g), 300, 0);
  let ea = await el(page, a), eb = await el(page, b);
  assert.deepStrictEqual([ea.d.x, ea.d.w, eb.d.x, eb.d.w, eb.d.h], [100, 200, 500, 200, 200], 'doppelt so groß ab der linken oberen Ecke');
  await page.keyboard.press('Control+z');
  const r = await page.locator('.mgrp .rot').boundingBox(), m = await page.locator('.mgrp').boundingBox();
  const [cx, cy] = mitte(m), [rx, ry] = mitte(r), d = Math.hypot(rx - cx, ry - cy);
  await page.mouse.move(rx, ry); await page.mouse.down();
  await page.mouse.move(cx + d * 0.7, cy - d * 0.7, { steps: 4 }); await page.mouse.move(cx + d, cy, { steps: 4 }); await page.mouse.up();
  ea = await el(page, a); eb = await el(page, b);
  assert.ok(Math.abs(ea.st.rot - 90) <= 2 && Math.abs(eb.st.rot - 90) <= 2, `${ea.st.rot} ${eb.st.rot}`);
  assert.ok(Math.abs(ea.d.x - 200) <= 4 && ea.d.y < eb.d.y, 'Lage um die Mitte gedreht: ' + JSON.stringify([ea.d, eb.d]));
});

test('ZUS-71 Fertig abspielen gilt auch für Gruppen-Animationen', async () => {
  const a = await box(100, 100, 100, 100), b = await box(300, 100, 100, 100);
  await S(([a, b]) => { const s = window.__sp; s.doc.h = 3000; s.doc.sn = true; s.multi = [a, b]; s.sel = b; s.gruppieren('G');
    s.doc.gruppen[0].kf = [{ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0 }, { o: 1, x: 200, y: 0, s: 1, r: 0, e: 0, t: 0.5 }, { o: 1, x: 200, y: 0, s: 1, r: 0, e: 0, t: 1 }]; s.guess(); s.commit(); s.renderAll(); }, [a, b]);
  await page.click('#openPv'); await page.waitForFunction(() => document.querySelector('#pvs .pl-scene'));
  const xBei = (p, ms) => page.locator('#pvs').evaluate((n, [id, p, ms]) => new Promise((ok) => {
    const sc = n.querySelector('.pl-scene'), u = Math.min(sc.clientWidth, 1280) / 1280, span = (3000 - Math.max(800, n.clientHeight / u)) * u;
    n.scrollTop = Math.round(sc.getBoundingClientRect().top - n.getBoundingClientRect().top + n.scrollTop + p * span);
    setTimeout(() => ok(new DOMMatrix(getComputedStyle(n.querySelector('.pl-e' + id)).transform).m41 / u), ms);
  }), [a, p, ms]);
  await xBei(0, 300);
  const sofort = await xBei(0.1, 30), spaeter = await xBei(0.1, 900);
  assert.ok(sofort < 150, `gleitet: ${sofort}`);
  assert.ok(Math.abs(spaeter - 200) < 2, `bis zum Keyframe der Gruppe: ${spaeter}`);
  await page.click('#mClose');
});

test('ZUS-72 Bild: Fokuspunkt, Zoom im Rahmen, Bildzoom im Keyframe und Overlay-Farbe', async () => {
  const a = await neu(page, 'img');
  await S((id) => { const s = window.__sp, e = s.doc.els.find((x) => x.id === id); e.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGP4z8DwHwQYGBgAOPMH+X3xCEAAAAAASUVORK5CYII='; s.sel = id; s.commit(); s.renderAll(); }, a.id);
  await page.locator('#side .fokus').scrollIntoViewIfNeeded();
  const f = await page.locator('#side .fokus').boundingBox();
  await page.mouse.click(f.x + f.width * 0.25, f.y + f.height * 0.75);
  let e = await el(page, a.id);
  assert.ok(Math.abs(e.st.fx - 25) <= 2 && Math.abs(e.st.fy - 75) <= 3, `${e.st.fx} ${e.st.fy}`);
  await setze('st.iz', 150);
  await page.check('#side [data-k="ovan"]'); await setze('st.ov', '#112233'); await setze('st.ovo', 30);
  e = await el(page, a.id);
  assert.deepStrictEqual([e.st.iz, e.st.ov, e.st.ovo], [150, '#112233', 30]);
  const st = await page.locator(`.el[data-id="${a.id}"] img`).getAttribute('style');
  assert.match(st, /object-position:\d+% \d+%;transform-origin:\d+% \d+%;transform:scale\(1\.5\)/);
  assert.strictEqual(await page.locator(`.el[data-id="${a.id}"] .ov`).count(), 1);
  const css = await S(() => window.__sp.buildCSS());
  assert.match(css, new RegExp(`\\.pl-e${a.id} img\\{object-position:${e.st.fx}% ${e.st.fy}%!important;transform-origin:${e.st.fx}% ${e.st.fy}%!important;transform:scale\\(var\\(--pz,1\\.5\\)\\)!important\\}`));
  assert.match(css, new RegExp(`\\.pl-e${a.id}::after\\{content:''!important;[^}]*background:#112233!important;opacity:0\\.3!important`));
  // Keyframe „Bildzoom %“
  await page.keyboard.press('k');
  await page.click('#side [data-act="kpMenu"]'); await page.click('#side [data-act="kpAdd"][data-kp="z"]');
  await setze('k.z', 200);
  assert.strictEqual((await el(page, a.id)).kf[0].z, 2);
  assert.strictEqual(await S(() => window.plInterp([{ t: 0, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, z: 1 }, { t: 1, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, z: 3 }], 0.5).z), 2);
  assert.match(await S(() => window.__sp.buildBlocks()), /--pz/);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-73 SVG-Farben: alle Farben stehen rechts und lassen sich ändern', async () => {
  const a = await neu(page, 'img');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="5" height="5" fill="#ff0000"/><circle cx="7" cy="7" r="2" style="fill:blue;stroke:#ff0000"/></svg>';
  await S(([id, s2]) => { const s = window.__sp, e = s.doc.els.find((x) => x.id === id); e.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s2); s.sel = id; s.commit(); s.renderAll(); }, [a.id, svg]);
  const farben = await page.$$eval('#side [data-svgf]', (n) => n.map((x) => x.dataset.svgf));
  assert.deepStrictEqual(farben, ['#ff0000', '#0000ff']);
  await page.locator('#side [data-svgf="#ff0000"]').evaluate((n) => { n.value = '#00aa00'; n.dispatchEvent(new Event('change', { bubbles: true })); });
  const src = decodeURIComponent((await el(page, a.id)).src.split(',')[1]);
  assert.ok(!/#ff0000/.test(src) && (src.match(/#00aa00/g) || []).length === 2, src);
  assert.deepStrictEqual(await page.$$eval('#side [data-svgf]', (n) => n.map((x) => x.dataset.svgf)), ['#00aa00', '#0000ff']);
});

test('ZUS-74 Große Bilder mit Transparenz bleiben beim Verkleinern durchsichtig', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-'));
  const datei = path.join(tmp, 'logo.png');
  const b64 = await S(() => { const c = document.createElement('canvas'); c.width = 2400; c.height = 400; const x = c.getContext('2d'); x.fillStyle = '#c00'; x.fillRect(0, 0, 1200, 400); return c.toDataURL('image/png').split(',')[1]; });
  fs.writeFileSync(datei, Buffer.from(b64, 'base64'));
  await neu(page, 'img');
  await page.click('#side [data-act="img"]').catch(() => {});
  await page.setInputFiles('#imgFile', datei);
  await page.waitForFunction(() => /^data:image\/png/.test(window.__sp.doc.els.at(-1).src || ''));
  const alpha = await S(() => new Promise((ok) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); ok([im.width, x.getImageData(1500, 100, 1, 1).data[3], x.getImageData(100, 100, 1, 1).data[3]]); }; im.src = window.__sp.doc.els.at(-1).src; }));
  assert.deepStrictEqual(alpha, [1600, 0, 255], 'rechte Hälfte bleibt durchsichtig');
});

test('ZUS-75 Ausrichten am Bildschirm und an der Auswahl, Verteilen', async () => {
  const a = await box(100, 100, 200, 100), b = await box(500, 300, 100, 100), c = await box(900, 150, 100, 50);
  await S((id) => { window.__sp.sel = id; window.__sp.multi = []; window.__sp.setP(0); window.__sp.renderAll(); }, a);
  await page.click('#side [data-ausr="hc"]'); await page.click('#side [data-ausr="vc"]');
  let e = await el(page, a);
  assert.deepStrictEqual([e.d.x, e.d.y], [540, 350], 'Mitte des Bildschirms (1280 × 800)');
  await waehle([a, b, c]);
  await page.click('#side [data-ausan="auswahl"]');
  await page.click('#side [data-ausr="t"]');
  const ys = await S(() => window.__sp.doc.els.map((x) => x.d.y));
  assert.deepStrictEqual(ys, [150, 150, 150], 'oben an der obersten Kante der Auswahl');
  await S(([a, b, c]) => { const s = window.__sp, f = (id) => s.doc.els.find((x) => x.id === id); f(a).d.x = 0; f(b).d.x = 300; f(c).d.x = 1000; s.renderAll(); }, [a, b, c]);
  await page.click('#side [data-ausr="gh"]');
  const xs = await S(() => window.__sp.doc.els.map((x) => [x.d.x, x.d.w]));
  assert.deepStrictEqual(xs.map((x) => x[0]), [0, 550, 1000], 'gleiche Abstände: 350 px');
  await page.click('#side [data-ausan="bild"]');
  await page.click('#side [data-ausr="l"]');
  assert.deepStrictEqual(await S(() => window.__sp.doc.els.map((x) => x.d.x)), [0, 0, 0], 'jedes an den linken Rand des Bildschirms');
});

test('ZUS-76 Pfad zeichnen: Farben aus Stil-Klassen bleiben, gefüllte Linien zeichnen sich über eine Maske', async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100"><defs><style>.cls-1{fill:#e94e1b}</style></defs><path class="cls-1" d="M0,45 L300,45 L300,55 L0,55 Z"/><path d="M0 90 L300 90" stroke="#000" fill="none"/></svg>';
  const out = await S((s2) => window.__sp.zgMarkup('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s2), 'abc12'), svg);
  assert.match(out, /fill="(#e94e1b|rgb\(233, 78, 27\))"/, 'Farbe der Klasse festgeschrieben');
  assert.ok(!/<style/.test(out) && !/class="cls-1"/.test(out));
  assert.strictEqual((out.match(/<mask /g) || []).length, 1, 'nur die gefüllte Form bekommt eine Maske');
  assert.match(out, /<mask id="pzabc12-m0"[^>]*><path[^>]*stroke="#fff"[^>]*class="zgm"/);
  assert.match(out, /mask="url\(#pzabc12-m0\)"/);
  // Breite der Maske ≈ 1,7 × Linienbreite (10)
  const bw = +/stroke-width="([\d.]+)"/.exec(out.slice(out.indexOf('<mask')))[1];
  assert.ok(bw > 14 && bw < 20, String(bw));
  // Im Browser: bei 50 % ist die linke Hälfte zu sehen, die rechte nicht (als Bild gerendert, Pixel gelesen)
  const sicht = await page.evaluate((m) => new Promise((ok) => {
    const t = m.replace(/<svg([^>]*)>/, (_, a) => '<svg' + a.replace(/\s(width|height)="[^"]*"/g, '') + ' width="300" height="100" style="--pd:.5"><style>.zgm{stroke-dasharray:calc(var(--pd,1) * .5) 2;stroke-dashoffset:0}</style>');
    const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 300; c.height = 100; const x = c.getContext('2d'); x.drawImage(im, 0, 0); ok([x.getImageData(60, 50, 1, 1).data[3] > 200, x.getImageData(240, 50, 1, 1).data[3] > 200]); };
    im.onerror = () => ok(['Bild-Fehler']); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t);
  }), out);
  assert.deepStrictEqual(sicht, [true, false]);
  const css = await S(() => { const s = window.__sp; s.blank(); const e = { ...s.doc.els[0] }; return null; });
  assert.strictEqual(css, null);
});

test('ZUS-77 Blöcke mit Website-Inhalten: Hinweis offline oder ohne Verbindung, Platzhalter auf der Fläche', async () => {
  const t = await S(() => window.__sp.gbHinweis('<!-- wp:navigation {"ref":4} /-->'));
  assert.match(t, /Navigation zeigt Inhalte deiner Website/);
  assert.match(t, /verbinden|offline/);
  assert.strictEqual(await S(() => window.__sp.gbHinweis('<!-- wp:paragraph --><p>x</p><!-- /wp:paragraph -->')), '');
  const a = await neu(page, 'box');
  await S((id) => { const s = window.__sp, e = s.doc.els.find((x) => x.id === id); e.type = 'wp'; e.raw = '<!-- wp:navigation {"ref":4} /-->'; e.name = 'core/navigation'; e.d.h = 80; s.commit(); s.renderAll(); }, a.id);
  const doc = await page.locator(`.el[data-id="${a.id}"] iframe`).getAttribute('srcdoc');
  assert.match(doc, /Inhalt kommt auf der Website von WordPress/);
  // Export bleibt der unveränderte Block
  assert.match(await S(() => window.__sp.buildBlocks()), /<!-- wp:navigation \{"ref":4\} \/-->/);
  assert.ok(!/Inhalt kommt auf der Website/.test(await S(() => window.__sp.buildBlocks())));
});

test('ZUS-78 Deckkraft als fester Wert ohne Animation, mit Animation multipliziert', async () => {
  const a = await box(100, 100, 100, 100);
  await S((id) => { window.__sp.sel = id; window.__sp.renderAll(); }, a);
  await setze('st.op', 40);
  assert.strictEqual((await el(page, a)).st.op, 0.4);
  assert.match(await page.locator(`.el[data-id="${a}"]`).getAttribute('style'), /opacity:0\.4/);
  assert.match(await S(() => window.__sp.buildCSS()), new RegExp(`\\.pl-e${a}\\{[^}]*opacity:0\\.4;`));
  await S((id) => { const s = window.__sp, e = s.doc.els.find((x) => x.id === id); e.kf = [{ o: 0.5, x: 0, y: 0, s: 1, r: 0, e: 0, t: 0 }, { o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t: 1 }]; s.setP(0); s.commit(); s.renderAll(); }, a);
  assert.match(await page.locator(`.el[data-id="${a}"]`).getAttribute('style'), /opacity:0\.2;/);
  assert.strictEqual(await S((id) => window.__sp.pack().a[id].op, a), 0.4);
  await setze('st.op', 100);
  assert.strictEqual((await el(page, a)).st.op, undefined);
});
