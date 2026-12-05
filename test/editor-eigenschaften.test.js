// Text direkt bearbeiten, Eigenschaften-Felder, Seiten-Einstellungen (FA-05, FA-06, FA-12)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));
const setze = async (k, v) => { const f = page.locator(`#side [data-k="${k}"]`); await f.fill(String(v)); await f.press('Tab'); };
const waehle = (k, v) => page.selectOption(`#side [data-k="${k}"]`, String(v));
const blocks = () => page.evaluate(() => window.__sp.buildBlocks());

test('FA-05 Doppelklick bearbeitet Text direkt, Esc und Strg+Enter beenden, Bild öffnet Dateiauswahl', async () => {
  const p = await neu(page, 'p');
  await page.dblclick(`.el[data-id="${p.id}"]`);
  assert.strictEqual(await page.evaluate(() => document.activeElement.isContentEditable), true);
  await page.keyboard.type('Hallo Welt');
  await page.keyboard.press('Escape');
  assert.strictEqual((await el(page, p.id)).text, 'Hallo Welt');
  assert.strictEqual(await page.evaluate(() => document.activeElement.isContentEditable), false);

  const b = await neu(page, 'btn');
  await page.dblclick(`.el[data-id="${b.id}"]`);
  await page.keyboard.type('Jetzt buchen');
  await page.keyboard.press('Control+Enter');
  assert.strictEqual((await el(page, b.id)).text, 'Jetzt buchen');

  await page.evaluate(() => { const S = window.__sp; S.doc.els.push({ ...JSON.parse(JSON.stringify(S.doc.els[0])), id: 'imgx', type: 'img', text: '', st: { ...S.doc.els[0].st, rot: 0 } }); S.commit(); S.renderAll(); });
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.dblclick('.el[data-id="imgx"]')]);
  assert.ok(fc);
});

test('FA-06 Eigenschaften wirken auf Fläche und Export', async () => {
  const h = await neu(page, 'h');
  await setze('text', 'Unsere Werkstatt');
  await waehle('lvl', 3);
  await setze('g.fs', 40);
  await waehle('st.fw', 800);
  await waehle('st.ff', 'mono');
  await page.click('#side [data-al="center"]');
  await setze('st.color', '#123456');
  await page.uncheck('#side [data-k="nobg"]');
  await setze('st.bg', '#abcdef');
  await setze('st.rot', 10);
  await setze('g.x', 200); await setze('g.y', 300); await setze('g.w', 500);
  const e = await el(page, h.id);
  assert.strictEqual(e.text, 'Unsere Werkstatt'); assert.strictEqual(e.lvl, 3);
  assert.deepStrictEqual([e.d.x, e.d.y, e.d.w, e.d.fs], [200, 300, 500, 40]);
  assert.deepStrictEqual([e.st.fw, e.st.ff, e.st.al, e.st.color, e.st.bg, e.st.rot], [800, 'mono', 'center', '#123456', '#abcdef', 10]);
  assert.strictEqual(await page.locator('#side [data-al="center"]').getAttribute('aria-pressed'), 'true');
  const st = await page.locator(`.el[data-id="${h.id}"]`).getAttribute('style');
  for (const s of ['font-size:40px', 'font-weight:800', 'text-align:center', 'color:#123456', 'background:#abcdef', 'rotate:10deg', 'left:200px', 'top:300px', 'width:500px']) assert.ok(st.includes(s), `Fläche: ${s}`);
  let out = await blocks();
  // ZUS-07: Farbe, Hintergrund, Stärke und Ausrichtung als native Block-Einstellungen
  assert.match(out, /<h3 class="wp-block-heading has-text-align-center pl-el pl-e\w+ has-text-color has-background" style="color:#123456;background-color:#abcdef;font-weight:800">Unsere Werkstatt<\/h3>/);
  for (const s of ['"textAlign":"center"', '"style":{"color":{"text":"#123456","background":"#abcdef"},"typography":{"fontWeight":"800"}}', 'rotate:10deg', 'ui-monospace']) assert.ok(out.includes(s), `Export: ${s}`);
  // alle Schriften und Stärken
  for (const [ff, css] of [['theme', null], ['sans', 'system-ui'], ['serif', 'Georgia'], ['mono', 'ui-monospace']]) {
    await waehle('st.ff', ff);
    const fam = await page.locator(`.el[data-id="${h.id}"]`).evaluate((n) => n.style.fontFamily);
    if (css) assert.ok(fam.includes(css), `${ff}: ${fam}`); else assert.strictEqual(fam, 'inherit', 'Schrift des Themes');
  }
  assert.deepStrictEqual(await page.locator('#side [data-k="st.ff"] option').allTextContents(), ['Schrift des Themes', 'Sans (System)', 'Serif', 'Mono']);
  assert.deepStrictEqual(await page.locator('#side [data-k="st.fw"] option').evaluateAll((o) => o.map((x) => +x.value)), [400, 500, 600, 700, 800]);
  await page.check('#side [data-k="nobg"]');
  assert.strictEqual((await el(page, h.id)).st.bg, '', 'Hintergrund abschaltbar');

  const b = await neu(page, 'btn');
  await setze('href', 'https://example.org/kurs');
  await setze('st.rad', 4);
  out = await blocks();
  assert.ok(out.includes('href="https://example.org/kurs"'), 'Link im Export');
  assert.strictEqual((await el(page, b.id)).st.rad, 4);

  await page.evaluate(() => { const S = window.__sp; S.doc.els.push({ ...JSON.parse(JSON.stringify(S.doc.els[0])), id: 'imgx', type: 'img', text: '', src: 'data:image/png;base64,iVBORw0KGgo=' }); S.sel = 'imgx'; S.commit(); S.renderAll(); });
  await setze('alt', 'Gelbe Schale');
  await setze('g.h', 250);
  out = await blocks();
  assert.ok(out.includes('alt="Gelbe Schale"'), 'Alternativtext im Export');
  assert.strictEqual((await el(page, 'imgx')).d.h, 250);
  assert.deepStrictEqual(E.fehler, []);
});

test('FA-12 Seiten-Einstellungen ohne Auswahl: Hintergrund, Desktop-Höhe mind. 400 px, Mobil-Höhe angezeigt', async () => {
  assert.match(await page.textContent('#side'), /Die Mobil-Höhe ergibt sich automatisch, sobald Elemente da sind\./, 'leere Szene');
  await neu(page, 'p');
  await page.click('#stage', { position: { x: 5, y: 5 } });
  await setze('doc.bg', '#ff0000');
  await setze('doc.h', 120);
  const d = await page.evaluate(() => ({ bg: window.__sp.doc.bg, h: window.__sp.doc.h, mh: window.__sp.doc.mh }));
  assert.deepStrictEqual([d.bg, d.h], ['#ff0000', 400]);
  assert.match(await page.textContent('#side'), new RegExp(`Mobil-Höhe ergibt sich automatisch: ${d.mh} px`));
  assert.match(await page.locator('#canvas').getAttribute('style'), /background: rgb\(255, 0, 0\)/);
  assert.ok((await blocks()).includes('background:#ff0000'));
});
