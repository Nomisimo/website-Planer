// Lineal mit Umschalt+Cmd/Strg+R, Hilfslinien aus dem Lineal ziehen, Einrasten, nicht im Export (ZUS-41)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; await page.evaluate(() => localStorage.removeItem('scrollplaner-lineal')); });
after(() => E && E.close());
beforeEach(() => leer(page));

test('ZUS-41 Lineal ein/aus, Hilfslinie ziehen, Element rastet ein, Löschen durch Zurückziehen', async () => {
  await page.reload(); await page.waitForFunction(() => window.__sp); await leer(page);
  assert.strictEqual(await page.locator('#linO').count(), 0, 'anfangs aus');
  await page.keyboard.press('Control+Shift+R');
  assert.strictEqual(await page.locator('#linO').count(), 1); assert.strictEqual(await page.locator('#linL').count(), 1);
  assert.match(await page.textContent('#linO'), /100/);
  await page.locator('#stage').evaluate((n) => { n.scrollTop = 0; });
  const z = await page.evaluate(() => window.__sp.z), c = await page.locator('#canvas').boundingBox(), lo = await page.locator('#linL').boundingBox();
  // senkrechte Hilfslinie bei x = 500
  await page.mouse.move(lo.x + 10, lo.y + 100); await page.mouse.down();
  await page.mouse.move(c.x + 500 * z, lo.y + 100, { steps: 5 }); await page.mouse.up();
  let hl = await page.evaluate(() => window.__sp.doc.hl);
  assert.deepStrictEqual(hl.d.x, [500]);
  assert.strictEqual(await page.locator('#canvas .hl.v').count(), 1);
  // Element nahe der Linie rastet ein
  const a = await neu(page, 'box');
  await page.evaluate((id) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id); Object.assign(e.d, { x: 300, y: 300, w: 200, h: 100 }); S.sel = id; S.renderAll(); }, a.id);
  const b = await page.locator(`.el[data-id="${a.id}"]`).boundingBox();
  await page.mouse.move(b.x + 20, b.y + 20); await page.mouse.down();
  await page.mouse.move(b.x + 20 + 197 * z, b.y + 20, { steps: 6 }); await page.mouse.up();
  const x = await page.evaluate((id) => window.__sp.doc.els.find((e) => e.id === id).d.x, a.id);
  assert.ok(x === 500 || x + 200 === 500 || x + 100 === 500, 'eingerastet: ' + x);
  // auf der Website unsichtbar (nur in den Editor-Daten zum Wiederbearbeiten), gespeichert
  assert.ok(!/class="[^"]*\bhl\b/.test(await page.evaluate(() => window.__sp.buildBlocks())));
  assert.deepStrictEqual(await page.evaluate(() => window.__sp.cleanDoc(JSON.parse(JSON.stringify(window.__sp.doc))).hl), { d: { x: [500], y: [] } });
  // zurück ins Lineal = löschen
  const h = await page.locator('#canvas .hl.v').boundingBox();
  await page.mouse.move(h.x + h.width / 2, c.y + 50); await page.mouse.down();
  await page.mouse.move(lo.x + 10, c.y + 50, { steps: 5 }); await page.mouse.up();
  hl = await page.evaluate(() => window.__sp.doc.hl);
  assert.deepStrictEqual(hl.d.x, []);
  await page.keyboard.press('Control+Shift+R');
  assert.strictEqual(await page.locator('#linO').count(), 0);
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-61 Hilfslinien verlängern den Scrollbereich nicht (Momo nach Beta 11: endloses Scrollen ins Leere)', async () => {
  await page.reload(); await page.waitForFunction(() => window.__sp); await leer(page);
  const mass = () => page.evaluate(() => { const s = document.querySelector('#stage'); return { h: s.scrollHeight, w: s.scrollWidth, ch: s.clientHeight, cw: s.clientWidth }; });
  for (const [ansicht, zoom] of [['d', 0], ['d', 200], ['m', 0], ['t', 50]]) {
    await page.evaluate(([b, zm]) => { const S = window.__sp; S.setBp(b); S.doc.hl = null; document.querySelector('#zmF').value = zm || 100; if (zm) document.querySelector('#zmF').dispatchEvent(new Event('input')); else document.querySelector('#zmFit').click(); S.renderAll(); }, [ansicht, zoom]);
    if (await page.locator('#linO').count()) { await page.keyboard.press('Control+Shift+R'); }
    const ohne = await mass();
    await page.keyboard.press('Control+Shift+R');
    await page.evaluate(() => { const S = window.__sp; S.doc.hl = { [S.bp]: { x: [200], y: [300] } }; S.renderAll(); });
    assert.strictEqual(await page.locator('#canvas .hl').count(), 2, 'Linien gezeichnet ' + ansicht);
    const mit = await mass();
    assert.strictEqual(mit.h, ohne.h, `Scrollhöhe bleibt (${ansicht}, Zoom ${zoom})`);
    assert.strictEqual(mit.w, ohne.w, `Scrollbreite bleibt (${ansicht}, Zoom ${zoom})`);
    // die senkrechte Linie reicht trotzdem über die ganze sichtbare Fläche
    const st = await page.locator('#stage').boundingBox(), v = await page.locator('#canvas .hl.v').boundingBox();
    await page.locator('#stage').evaluate((n) => { n.scrollTop = 0; });
    const v0 = await page.locator('#canvas .hl.v').boundingBox();
    assert.ok(v0.y <= st.y + 10 && v0.y + v0.height >= Math.min(st.y + st.height, v.y + v.height) - 10, 'Linie deckt die Ansicht ab');
    await page.keyboard.press('Control+Shift+R');
  }
  await page.evaluate(() => { window.__sp.setBp('d'); window.__sp.doc.hl = null; document.querySelector('#zmFit').click(); });
  assert.deepStrictEqual(E.fehler, []);
});
