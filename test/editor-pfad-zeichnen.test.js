// SVG als Linie zeichnen (ZUS-50): Keyframe-Wert „Pfad zeichnen“ (0 bis 100 %), Richtung umkehren, im Editor,
// im Export (SVG inline, bereinigt, ohne Stil-Elemente), auf der Website und beim Laden aus WordPress.
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, playwright } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const KREIS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>body{display:none}</style><circle cx="50" cy="50" r="40" fill="none" stroke="#e33" stroke-width="4" onclick="alert(1)"/></svg>';
async function kreis(kf, extra = {}) {
  return page.evaluate(([svg, kf, extra]) => {
    const S = window.__sp, e = S.mk('img', 100, 100);
    e.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); e.kf = kf; Object.assign(e, extra);
    S.doc.els.push(e); S.sel = e.id; S.commit(); S.renderAll(); return e.id;
  }, [KREIS, kf, extra]);
}
const K = (t, d) => ({ t, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, ...(d != null ? { d } : {}) });

test('ZUS-50 Pfad zeichnen im Editor: SVG inline mit pathLength, Strich folgt dem Abspielkopf, umgekehrt läuft er andersherum', async () => {
  const id = await kreis([K(0.2, 0), K(0.6, 1)]);
  await page.evaluate(() => window.__sp.setP(0.4));
  const r = await page.evaluate((id) => { const n = document.querySelector(`#canvas .el[data-id="${id}"]`), c = n.querySelector('.zg circle');
    return { pd: n.style.getPropertyValue('--pd'), len: c.getAttribute('pathLength'), off: parseFloat(getComputedStyle(c).strokeDashoffset.replace(/[^\d.-]/g, '')), img: !!n.querySelector('img'), style: !!n.querySelector('style'), on: c.getAttribute('onclick') }; }, id);
  assert.deepStrictEqual(r, { pd: '0.5', len: '1', off: 0.5, img: false, style: false, on: null });
  await page.evaluate(() => window.__sp.setP(0.1));
  assert.strictEqual(await page.evaluate((id) => document.querySelector(`#canvas .el[data-id="${id}"]`).style.getPropertyValue('--pd'), id), '0');
  // Richtung umkehren über das Häkchen
  await page.check('#side [data-k="zr"]');
  await page.evaluate(() => window.__sp.setP(0.3));
  const off = await page.evaluate((id) => getComputedStyle(document.querySelector(`#canvas .el[data-id="${id}"] .zg circle`)).strokeDashoffset, id);
  assert.strictEqual(parseFloat(off.replace(/[^\d.-]/g, '')), -0.75);
});

test('ZUS-50 Keyframe-Feld „Pfad zeichnen %“ nur bei SVG-Bildern; leer = aus', async () => {
  const id = await kreis([K(0.2), K(0.6)]);
  await page.click(`#tlg .kf[data-id="${id}"][data-i="0"]`);
  // ZUS-80: das Feld kommt über „+ Eigenschaft“ dazu
  assert.strictEqual(await page.locator('#side [data-k="k.d"]').count(), 0);
  await page.click('#side [data-act="kpMenu"]'); await page.click('#side [data-act="kpAdd"][data-kp="d"]');
  await page.fill('#side [data-k="k.d"]', '0'); await page.press('#side [data-k="k.d"]', 'Enter');
  await page.click(`#tlg .kf[data-id="${id}"][data-i="1"]`);
  await page.fill('#side [data-k="k.d"]', '100'); await page.press('#side [data-k="k.d"]', 'Enter');
  const kf = await page.evaluate((id) => window.__sp.doc.els.find((e) => e.id === id).kf.map((k) => k.d), id);
  assert.deepStrictEqual(kf, [0, 1]);
  assert.strictEqual(await page.locator('#canvas .zg').count(), 1, 'jetzt inline');
  await page.fill('#side [data-k="k.d"]', ''); await page.press('#side [data-k="k.d"]', 'Enter');
  await page.click(`#tlg .kf[data-id="${id}"][data-i="0"]`);
  await page.fill('#side [data-k="k.d"]', ''); await page.press('#side [data-k="k.d"]', 'Enter');
  assert.strictEqual(await page.locator('#canvas .zg').count(), 0, 'ohne Wert wieder ein normales Bild ' + JSON.stringify(await page.evaluate((id) => window.__sp.doc.els.find((e) => e.id === id).kf, id)) + await page.evaluate(() => window.__sp.selK && window.__sp.selK.t));
  // normales Bild: kein Feld
  await page.evaluate(() => { const S = window.__sp, e = S.mk('img', 10, 10); e.src = 'data:image/png;base64,iVBORw0KGgo='; e.kf = [{ t: 0, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0 }]; S.doc.els.push(e); S.sel = e.id; S.renderAll(); return e.id; }).then((pid) => page.click(`#tlg .kf[data-id="${pid}"][data-i="0"]`));
  assert.ok(await page.locator('#side [data-k="k.x"]').count(), 'Keyframe-Felder sind da');
  assert.strictEqual(await page.locator('#side [data-k="k.d"]').count(), 0);
  await page.click('#side [data-act="kpMenu"]');
  assert.strictEqual(await page.locator('#side [data-act="kpAdd"][data-kp="d"]').count(), 0, 'Pfad zeichnen nicht im Angebot');
});

test('ZUS-50 Export: SVG inline im HTML-Block, bereinigt, CSS und Laufzeit zeichnen beim Scrollen; Laden aus WordPress behält das SVG', async () => {
  const id = await kreis([K(0, 0), K(1, 1)], { zr: 1 });
  const r = await page.evaluate(() => ({ b: window.__sp.buildBlocks(false), css: window.__sp.buildCSS ? window.__sp.buildCSS() : '' }));
  const html = r.b;
  assert.match(html, new RegExp(`<!-- wp:html -->\\n<div class="pl-el pl-e${id} pl-zg"><svg[^>]*><circle[^>]*pathLength="1"`));
  assert.ok(!/body\{display:none\}/.test(html), 'Stil-Element des SVG fällt weg');
  assert.ok(!/onclick|alert\(1\)/.test(html), 'Ereignisse fallen weg');
  assert.ok(!/wp:image/.test(html), 'kein Bild-Block');
  assert.match(html, new RegExp(`\\.pl-e${id} \\[pathLength\\]\\{stroke-dasharray:1 1!important;stroke-dashoffset:calc\\(var\\(--pd,1\\) - 1\\)!important\\}`));
  // auf einer Seite: Laufzeit setzt --pd
  const { chromium } = playwright();
  const br = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  try {
    const p = await br.newPage({ viewport: { width: 1280, height: 800 } });
    await p.setContent(`<!doctype html><body style="margin:0">${html.replace(/<!--[^]*?-->/g, '')}<div style="height:3000px"></div></body>`);
    await p.waitForTimeout(100);
    const vor = await p.$eval(`.pl-e${id}`, (n) => getComputedStyle(n).getPropertyValue('--pd').trim());
    await p.evaluate(() => scrollTo(0, 400)); await p.waitForTimeout(150);
    const nach = await p.$eval(`.pl-e${id}`, (n) => getComputedStyle(n).getPropertyValue('--pd').trim());
    assert.ok(vor !== '' && +nach > +vor, `--pd wächst beim Scrollen: ${vor} → ${nach}`);
  } finally { await br.close(); }
  // wieder laden (wie aus WordPress): Element bleibt ein SVG-Bild mit Keyframes
  const back = await page.evaluate((html) => { const S = window.__sp; S.importText(html); return S.doc.els.map((e) => ({ type: e.type, svg: /^data:image\/svg\+xml/.test(e.src), d: e.kf.map((k) => k.d), zr: e.zr })); }, html);
  assert.deepStrictEqual(back, [{ type: 'img', svg: true, d: [0, 1], zr: 1 }]);
});
