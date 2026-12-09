// ZUS-102: Export-Seiten in der Safari-Engine (WebKit) mit iPhone-Profil prüfen und mit Chromium vergleichen.
// Läuft in der CI im Job „safari“ (dort wird WebKit installiert). Lokal ohne WebKit: übersprungen;
// SAFARI_ENGINE=chromium prüft die Testlogik mit Chromium.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { editor, playwright } = require('../hilfe');

const PW = playwright();
const ENGINE = process.env.SAFARI_ENGINE || 'webkit';
const ART = path.join(__dirname, '..', '..', 'e2e', 'artefakte', 'safari');
const IPHONE = { viewport: { width: 393, height: 659 }, screen: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const STELLEN = [0, 0.25, 0.5, 0.75, 1];

let webkitDa = true;
try { fs.accessSync(PW[ENGINE].executablePath()); } catch (_) { webkitDa = false; }
const skip = webkitDa ? false : (process.env.CI ? false : `${ENGINE} ist nicht installiert`);

let E, seiten = {};
before(async () => {
  if (skip) return;
  E = await editor();
  fs.mkdirSync(ART, { recursive: true });
  const KREIS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#e33" stroke-width="4"/></svg>';
  const FORM = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M10 50 C 30 10, 70 90, 90 50" fill="none" stroke="#246" stroke-width="6"/></svg>';
  seiten = await E.page.evaluate(([KREIS, FORM]) => {
    const S = window.__sp, K = (t, x, y, o, d) => ({ t, o, x, y, s: 1, r: 0, e: 0, ...(d != null ? { d } : {}) });
    const svg = (t) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t);
    const bau = (pin) => {
      S.scenes = null; S.sel = null; S.blank(); S.doc.pin = pin; S.doc.h = 3000;
      const h = S.mk('h', 100, 200); h.text = 'Überschrift'; h.kf = [K(0, 0, 0, 1), K(1, -300, 100, 0.3)];
      const b = S.mk('box', 700, 300); b.kf = [K(0, 0, 0, 0), K(0.5, 0, -200, 1), K(1, 200, -200, 1)];
      const k = S.mk('img', 400, 400); k.src = svg(KREIS); k.kf = [K(0, 0, 0, 1, 0), K(1, 0, 0, 1, 1)];
      const f = S.mk('img', 200, 900); f.src = svg(FORM); f.kf = [K(0, 0, 0, 1, 0), K(0.8, 0, 0, 1, 1)]; f.zr = 1;
      S.doc.els.push(h, b, k, f); S.guess(); S.commit(); S.renderAll();
      return S.buildBlocks();
    };
    return { angeheftet: bau(true), normal: bau(false) };
  }, [KREIS, FORM]);
});
after(() => E && E.close());

// Seite in einer Engine öffnen und an jeder Stelle messen
async function messen(engine, blocks, name, nurJs = false) {
  const br = await PW[engine].launch(engine === 'chromium' && process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  try {
    const ctx = await br.newContext(IPHONE), p = await ctx.newPage();
    const fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
    await p.setContent(`<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">${nurJs ? '<script>window.plNurJs=1</script>' : ''}<style>body{margin:0;font-family:sans-serif}</style></head><body><div style="height:300px">Davor</div>${blocks.replace(/<!--[^]*?-->/g, '')}<div style="height:1200px">Danach</div></body></html>`);
    await p.waitForTimeout(200);
    const max = await p.evaluate(() => { const s = document.querySelector('.pl-scene'); return s.offsetTop + s.offsetHeight - innerHeight; });
    const werte = [];
    for (const f of STELLEN) {
      await p.evaluate((y) => scrollTo(0, y), Math.round(f * max));
      await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await p.waitForTimeout(120);
      werte.push(await p.evaluate(() => [...document.querySelectorAll('.pl-scene .pl-el')].map((n) => {
        const r = n.getBoundingClientRect(), f = n.querySelector('.zgp');
        const m = new DOMMatrix(getComputedStyle(n).transform);
        return { k: n.className.match(/pl-e(\w+)/)[1], x: r.x, y: r.y, tf: [m.a, m.b, m.c, m.d, m.e, m.f], o: +getComputedStyle(n).opacity, an: n.getAnimations ? n.getAnimations().length : 0,
          pd: f ? +(getComputedStyle(n).getPropertyValue('--pd') || 1) : null, pl: f ? parseFloat(f.style.getPropertyValue('--pl')) : null,
          off: f ? parseFloat(getComputedStyle(f).strokeDashoffset) : null, attr: f ? f.getAttribute('pathLength') : null };
      })));
      if (!nurJs) await p.screenshot({ path: path.join(ART, `${name}-${engine}-${Math.round(f * 100)}.png`) });
    }
    return { werte, fehler, buehne: await p.evaluate(() => { const b = document.querySelector('.pl-buehne'); return b ? b.style.height : null; }) };
  } finally { await br.close(); }
}

for (const name of ['angeheftet', 'normal']) {
  test(`ZUS-102 Safari (${name}): Laufzeit ohne Fehler, Pfad mit echter Länge, Lage wie in Chromium`, { skip }, async () => {
    const wk = await messen(ENGINE, seiten[name], name), ch = await messen('chromium', seiten[name], name);
    assert.deepStrictEqual(wk.fehler, []);
    if (name === 'angeheftet') assert.strictEqual(wk.buehne, '659px', 'Bühne = Fensterhöhe des iPhones');
    let bewegt = false;
    for (const [i, stelle] of wk.werte.entries()) {
      for (const [j, w] of stelle.entries()) {
        const c = ch.werte[i][j];
        assert.strictEqual(w.k, c.k);
        // Animation (transform) und Deckkraft gleich wie in Chromium. Die Lage selbst kann abweichen: Schriften messen je Engine
        // anders, und Text, der mehr Platz braucht, schiebt Elemente darunter nach (ZUS-104)
        for (const q in w.tf) assert.ok(Math.abs(w.tf[q] - c.tf[q]) <= (q > 3 ? 1.5 : 0.01), `${name} ${STELLEN[i]} ${w.k}: WebKit ${w.tf} / Chromium ${c.tf}`);
        if (Math.abs(w.y - c.y) > 2) console.log(`Hinweis ${name} ${STELLEN[i]} ${w.k}: Lage WebKit ${w.x},${w.y} / Chromium ${c.x},${c.y}`);
        assert.ok(Math.abs(w.o - c.o) <= 0.02, `Deckkraft ${w.o} / ${c.o}`);
        if (w.pd != null) {
          assert.strictEqual(w.attr, null, 'pathLength entfernt');
          assert.ok(w.pl > 10, 'echte Länge gemessen: ' + w.pl);
          const anteil = Math.abs(w.off) / w.pl, soll = 1 - w.pd;
          assert.ok(Math.abs(anteil - soll) <= 0.01, `Strich ${anteil} statt ${soll} (${STELLEN[i]} ${w.k})`);
        }
        if (i && w.tf.join() !== wk.werte[0][j].tf.join()) bewegt = true;
      }
    }
    assert.ok(bewegt, 'Elemente bewegen sich beim Scrollen');
  });
}

// ZUS-103: In Safari laufen reine Scroll-Keyframes als Browser-Animation; Ergebnis gleich wie mit der eigenen Laufzeit
for (const name of ['angeheftet', 'normal']) {
  test(`ZUS-103 Safari (${name}): Browser-Animation aktiv und gleich wie die eigene Laufzeit`, { skip }, async () => {
    const css = await messen(ENGINE, seiten[name], name), js = await messen(ENGINE, seiten[name], name, true);
    const aktiv = css.werte.flat().filter((w) => w.an).length;
    console.log(`${ENGINE} ${name}: ${aktiv} Messungen mit Browser-Animation`);
    if (!process.env.SAFARI_OHNE_TIMELINE) assert.ok(aktiv > 0, 'Browser-Animation läuft (Safari 26: ViewTimeline)');
    for (const [i, stelle] of css.werte.entries()) for (const [j, w] of stelle.entries()) {
      const v = js.werte[i][j];
      assert.ok(w.tf.every((z, q) => Math.abs(z - v.tf[q]) <= (q > 3 ? 1.5 : 0.01)) && Math.abs(w.o - v.o) <= 0.02, `${name} ${STELLEN[i]} ${w.k}: ${JSON.stringify(w)} / ${JSON.stringify(v)}`);
    }
  });
}

// ZUS-109: Ausgestanzter Text in Safari: SVG-Maske an einer HTML-Fläche (mask/-webkit-mask: url(#…)). Szene rot, Fläche grün,
// im Loch muss Rot zu sehen sein und kein schwarzer Text.
test('ZUS-109 Safari: Text aus Fläche ausstanzen zeigt das Loch wie in Chromium', { skip }, async () => {
  const blocks = await E.page.evaluate(() => {
    const S = window.__sp; S.scenes = null; S.sel = null; S.blank(); S.doc.bg = '#ff0000';
    const b = S.mk('box', 40, 100); Object.assign(b.d, { w: 1200, h: 500 }); b.st.bg = '#00ff00';
    const h = S.mk('h', 80, 150); h.text = 'HOHLE WELT'; Object.assign(h.d, { w: 1000, fs: 150 }); h.st.color = '#000000'; h.st.fw = 800; h.ko = b.id;
    h.kf = [{ t: 0, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0 }, { t: 1, o: 1, x: 40, y: 40, s: 0.9, r: 8, e: 0 }];
    S.doc.els.push(b, h); S.guess(); S.commit(); S.renderAll();
    return { html: S.buildBlocks(), b: b.id };
  });
  const zaehle = async (engine) => {
    const br = await PW[engine].launch(engine === 'chromium' && process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
    try {
      const ctx = await br.newContext(IPHONE), p = await ctx.newPage(), fehler = [];
      p.on('pageerror', (e) => fehler.push(e.message));
      await p.setContent(`<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font-family:sans-serif}</style></head><body>${blocks.html}<div style="height:1500px"></div></body></html>`);
      await p.waitForTimeout(300);
      const r = await p.locator('.pl-e' + blocks.b).boundingBox();
      const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y);
      const clip = { x: x0, y: y0, width: Math.min(r.x + r.width, 393) - x0, height: Math.min(r.y + r.height, 659) - y0 };
      const buf = await p.screenshot({ clip });
      await p.screenshot({ path: path.join(ART, `ausstanzen-${engine}.png`) });
      const n = await E.page.evaluate(async (b64) => {
        const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data, o = { rot: 0, gruen: 0, schwarz: 0 };
        for (let i = 0; i < d.length; i += 4) { if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) o.rot++; else if (d[i + 1] > 200 && d[i] < 60 && d[i + 2] < 60) o.gruen++; else if (d[i] < 50 && d[i + 1] < 50 && d[i + 2] < 50) o.schwarz++; }
        return o;
      }, buf.toString('base64'));
      return { n, fehler };
    } finally { await br.close(); }
  };
  const wk = await zaehle(ENGINE), ch = await zaehle('chromium');
  console.log(`Ausstanzen ${ENGINE}: ${JSON.stringify(wk.n)}, Chromium: ${JSON.stringify(ch.n)}`);
  assert.deepStrictEqual(wk.fehler, []);
  assert.ok(wk.n.rot > 500, `Loch in ${ENGINE}: ${JSON.stringify(wk.n)}`);
  assert.ok(wk.n.schwarz < wk.n.rot * 0.05, `kein schwarzer Text in ${ENGINE}: ${JSON.stringify(wk.n)}`);
  // Safari zeichnet die Maske als Bild ohne die Web-Schriften der Seite (Ersatzschrift, Breite per textLength): Loch ähnlich groß, nicht gleich
  assert.ok(Math.abs(wk.n.rot - ch.n.rot) < ch.n.rot * 0.5, `Loch etwa so groß wie in Chromium: ${wk.n.rot} / ${ch.n.rot}`);
});
