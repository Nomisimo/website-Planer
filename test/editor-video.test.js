// Video-Modi, Videozeit, Vorschau mit echtem Scrollen (FA-36, FA-37). Testvideo per ffmpeg (WebM, läuft in Chromium)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { editor, leer, el } = require('./hilfe');

let E, page, video;
before(async () => {
  video = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sp-vid-')), 'testvideo.webm');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=25:duration=6', '-c:v', 'libvpx', '-g', '5', '-b:v', '300k', '-an', video]);
  E = await editor(); page = E.page; await leer(page);
});
after(() => E && E.close());

test('FA-36 Drei Wiedergabe-Arten, Videozeit als Keyframe-Wert, „Video über den Scroll-Weg abspielen“', async () => {
  await page.evaluate(() => { window.__sp.doc.h = 2400; });
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-add="vid"]')]);
  await fc.setFiles(video);
  await page.waitForFunction(() => { const e = window.__sp.doc.els.at(-1); return e && e.type === 'vid' && e.dur > 0 && e.kf.length; }, null, { timeout: 10000 });
  let e = await page.evaluate(() => JSON.parse(JSON.stringify(window.__sp.doc.els.at(-1))));
  assert.strictEqual(e.vmode, 'scroll');
  assert.ok(Math.abs(e.dur - 6) < 0.1, `Länge ${e.dur}`);
  assert.deepStrictEqual(e.kf.map((k) => k.v), [0, e.dur], 'scrubbt 0 s bis Videolänge');
  assert.ok(e.kf[0].t < e.kf[1].t);
  assert.deepStrictEqual(await page.locator('#side [data-k="vmode"] option').allTextContents(), ['Scroll steuert die Videozeit', 'Läuft automatisch in Schleife', 'Mit Steuerleiste, startet per Klick']);
  // Videozeit im Keyframe ändern
  await page.click('#side [data-kf="1"]');
  await page.fill('#side [data-k="k.v"]', '3.5'); await page.press('#side [data-k="k.v"]', 'Tab');
  e = await el(page, e.id); assert.strictEqual(e.kf[1].v, 3.5);
  await page.click('#side [data-act="kfclear"]').catch(() => {});
  await page.click('#side [data-act="scrub"]');
  e = await el(page, e.id); assert.deepStrictEqual(e.kf.map((k) => k.v), [0, e.dur]);
  let out = await page.evaluate(() => window.__sp.buildBlocks());
  assert.match(out, /<video muted preload="auto" playsinline src="blob:/);
  await page.selectOption('#side [data-k="vmode"]', 'loop');
  e = await el(page, e.id); assert.ok(e.kf.every((k) => k.v === undefined), 'ohne Scroll-Steuerung keine Videozeit');
  assert.strictEqual(await page.locator('#side [data-k="k.v"]').count() + await page.locator('#side [data-act="scrub"]').count(), 0);
  out = await page.evaluate(() => window.__sp.buildBlocks());
  assert.match(out, /<video autoplay loop muted playsinline src=/);
  await page.selectOption('#side [data-k="vmode"]', 'controls');
  out = await page.evaluate(() => window.__sp.buildBlocks());
  assert.match(out, /<video controls playsinline src=/);
  await page.selectOption('#side [data-k="vmode"]', 'scroll');
  await page.click('#side [data-act="scrub"]');
});

test('FA-37 Vorschau zum echten Durchscrollen, Desktop/Mobil umschaltbar, dieselbe Laufzeit (Videozeit und Deckkraft folgen)', async () => {
  // zusätzlich eine Überschrift, die beim Scrollen einblendet
  await page.evaluate(() => { const S = window.__sp, h = S.mk('h', 100, 1500); h.id = 'hh'; h.text = 'Einblenden'; h.kf = [{ t: 0.4, o: 0, x: 0, y: 0, s: 1, r: 0, e: 0 }, { t: 0.6, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0 }]; S.doc.els.push(h); S.commit(); S.renderAll(); });
  await page.click('#openPv');
  await page.waitForSelector('#pvs .pl-scene');
  const messen = async (f) => {
    await page.evaluate((f) => { const s = document.querySelector('#pvs'); s.scrollTop = f * (s.scrollHeight - s.clientHeight); }, f);
    await page.waitForTimeout(400);
    return page.evaluate(() => ({ v: document.querySelector('#pvs video').currentTime, o: +getComputedStyle(document.querySelector('#pvs .pl-ehh')).opacity, m: document.querySelector('#pvs .pl-scene').classList.contains('pl-m'), w: document.querySelector('#pvs').clientWidth }));
  };
  const a = await messen(0), b = await messen(1);
  assert.strictEqual(a.o, 0); assert.strictEqual(b.o, 1);
  assert.ok(b.v > a.v + 1, `Videozeit ${a.v} → ${b.v} (${JSON.stringify(await page.evaluate(() => window.__sp.doc.els.map((e) => [e.type, e.vmode, e.kf.map((k) => k.v)])))})`);
  assert.strictEqual(a.m, false);
  await page.click('#pvBp [data-b="m"]');
  const m = await messen(0);
  assert.strictEqual(m.m, true, 'Mobil-Ansicht');
  assert.ok(m.w <= 390);
  assert.strictEqual(await page.getAttribute('#pvBp [data-b="m"]', 'aria-pressed'), 'true');
  await page.click('#mClose');
  assert.deepStrictEqual(E.fehler, []);
});

test('NFA-06 Hinweis auf Videos mit vielen Schlüsselbildern, Bildrate der Vorschau beim Scrollen gemessen', async () => {
  const v = await page.evaluate(() => window.__sp.doc.els.find((e) => e.type === 'vid').id);
  await page.evaluate((id) => { const S = window.__sp; S.sel = id; S.renderAll(); }, v);
  await page.selectOption('#side [data-k="vmode"]', 'scroll');
  assert.match(await page.textContent('#side'), /ffmpeg -i in\.mp4 -g 5 -an out\.mp4/);
  await page.click('#openPv'); await page.waitForSelector('#pvs .pl-scene');
  // 2 s gleichmäßig scrollen, Bilder per requestAnimationFrame zählen
  const fps = await page.evaluate(() => new Promise((ok) => {
    const s = document.querySelector('#pvs'), max = s.scrollHeight - s.clientHeight, t0 = performance.now(); let n = 0;
    const f = (t) => { n++; const p = (t - t0) / 2000; s.scrollTop = Math.min(1, p) * max; if (p < 1) requestAnimationFrame(f); else ok(n / ((t - t0) / 1000)); };
    requestAnimationFrame(f);
  }));
  console.log(`# NFA-06 Vorschau-Bildrate beim Scrollen (Chromium, headless): ${fps.toFixed(1)} fps`);
  await page.click('#mClose');
  assert.ok(fps >= 20, `Bildrate ${fps.toFixed(1)} fps`);
});

test('ZUS-40 Video ohne Videozeit-Keyframes läuft trotzdem mit dem Scroll (Editor und Vorschau)', async () => {
  const id = await page.evaluate(() => { const S = window.__sp, e = S.doc.els.find((x) => x.type === 'vid'); e.vmode = 'scroll';
    e.kf = [{ t: 0, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0 }, { t: 1, o: 1, x: 50, y: 0, s: 1, r: 0, e: 0 }]; S.commit(); S.renderAll(); return e.id; });
  const p = await page.evaluate((id) => window.__sp.pack().a[id], id);
  assert.ok(p.vk && p.vk.d.length === 2 && p.vk.d[1].v === 1, 'Auto-Bereich im Export: ' + JSON.stringify(p.vk));
  // Editor: Abspielkopf bewegt die Videozeit
  const zeit = async (P) => { await page.evaluate((P) => window.__sp.setP(P), P); await page.waitForTimeout(300); return page.evaluate(() => document.querySelector('#canvas video').currentTime); };
  const e0 = await zeit(0), e1 = await zeit(1);
  assert.ok(e1 > e0 + 1, `Editor ${e0} → ${e1}`);
  // Vorschau
  await page.click('#openPv'); await page.waitForSelector('#pvs .pl-scene');
  const v = async (f) => { await page.evaluate((f) => { const s = document.querySelector('#pvs'); s.scrollTop = f * (s.scrollHeight - s.clientHeight); }, f); await page.waitForTimeout(400); return page.evaluate(() => document.querySelector('#pvs video').currentTime); };
  const a = await v(0), b = await v(1);
  assert.ok(b > a + 1, `Vorschau ${a} → ${b}`);
  await page.click('#mClose');
  // Videozeit-Keyframes vorhanden: kein Auto-Bereich
  assert.strictEqual(await page.evaluate((id) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id); e.kf[0].v = 0; e.kf[1].v = 2; return S.vidAuto(e, 'd'); }, id), null);
});

test('ZUS-51 Video per Scroll: immer nur ein Sprung gleichzeitig, danach direkt zum neuesten Ziel (kein Stau beim schnellen Scrollen)', async () => {
  const E2 = await require('./hilfe').editor();
  try {
    const r = await E2.page.evaluate(async () => {
      const S = window.__sp, l = {}, gesetzt = [];
      const vd = { currentTime: 0, paused: true, pause() { this.paused = true; }, addEventListener(n, f) { l[n] = f; } };
      Object.defineProperty(vd, 'currentTime', { get() { return this._t || 0; }, set(t) { gesetzt.push(t); this._t = t; } });
      // zehn Ziele schnell hintereinander, das Video braucht für jeden Sprung etwas
      for (let i = 1; i <= 10; i++) { vd._ziel = i; S.plSeek(vd); }
      const waehrend = gesetzt.slice();
      l.seeked(); // erster Sprung fertig: weiter zum neuesten Ziel
      const danach = gesetzt.slice();
      l.seeked();
      vd._ziel = 10.01; S.plSeek(vd); // kleiner Unterschied: kein Sprung
      return { waehrend, danach, ende: gesetzt.slice() };
    });
    assert.deepStrictEqual(r.waehrend, [1], 'nur der erste Sprung läuft');
    assert.deepStrictEqual(r.danach, [1, 10], 'danach gleich zum neuesten Ziel');
    assert.deepStrictEqual(r.ende, [1, 10]);
  } finally { await E2.close(); }
});
