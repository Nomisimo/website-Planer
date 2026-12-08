// Farbwähler öffnet immer mit Hex-Feld (ZUS-106)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E;
before(async () => { E = await editor(); });
after(() => E && E.close());
const bgFeld = '#side input[type=color][data-k="doc.bg"]';

test('ZUS-106 Farbwähler öffnet mit markiertem Hex-Feld, Eingabe setzt die Farbe, Esc bricht ab', async () => {
  const p = E.page;
  await p.evaluate(() => { window.__sp.sel = null; window.__sp.renderAll(); });
  await p.waitForSelector(bgFeld);
  const vorher = await p.evaluate(() => window.__sp.doc.bg);
  await p.click(bgFeld);
  await p.waitForSelector('.fw');
  const z = await p.evaluate(() => { const h = document.activeElement; return { cls: h.className, v: h.value, sel: h.selectionStart === 0 && h.selectionEnd === h.value.length }; });
  assert.deepStrictEqual(z, { cls: 'hex', v: (vorher || '').toLowerCase() || z.v, sel: true }, 'Hex-Feld hat den Fokus und ist markiert');
  assert.match(z.v, /^#[0-9a-f]{6}$/);
  // Hex tippen (auch ohne # und kurz)
  await p.keyboard.type('f00');
  assert.strictEqual(await p.inputValue(bgFeld), '#ff0000');
  await p.keyboard.press('Enter');
  assert.strictEqual(await p.$('.fw'), null, 'Enter schließt');
  assert.strictEqual(await p.evaluate(() => window.__sp.doc.bg), '#ff0000');
  // erneut öffnen: wieder Hex, zuletzt benutzte Farbe sichtbar; Esc nimmt die Änderung zurück
  await p.click(bgFeld);
  await p.waitForSelector('.fw [data-fwz="#ff0000"]');
  assert.strictEqual(await p.evaluate(() => document.activeElement.className), 'hex');
  await p.keyboard.type('#00ff00');
  assert.strictEqual(await p.inputValue(bgFeld), '#00ff00');
  await p.keyboard.press('Escape');
  assert.strictEqual(await p.$('.fw'), null);
  assert.strictEqual(await p.inputValue(bgFeld), '#ff0000');
  assert.strictEqual(await p.evaluate(() => window.__sp.doc.bg), '#ff0000');
  // Farbfeld ziehen ändert die Farbe, Klick daneben übernimmt sie
  await p.click(bgFeld);
  const sv = await (await p.$('.fw .sv')).boundingBox();
  await p.mouse.click(sv.x + sv.width - 1, sv.y + 1);
  const h = await p.inputValue('.fw .hex');
  assert.match(h, /^#[0-9a-f]{6}$/);
  await p.mouse.click(5, 5);
  assert.strictEqual(await p.$('.fw'), null);
  assert.strictEqual(await p.evaluate(() => window.__sp.doc.bg), h);
  assert.deepStrictEqual(E.fehler, []);
});
