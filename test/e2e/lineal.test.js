// Lineal per Tastenkürzel in der App (ZUS-41): Umschalt+Cmd/Strg+R läuft über den Menüeintrag.
// Der Editor darf die Taste nicht abfangen, sonst blockiert er auf dem Mac den Menü-Kurzbefehl.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { startApp } = require('./app');

test('ZUS-41 App: Menü „Lineal ein/aus“ hat Umschalt+Cmd/Strg+R, Klick schaltet um, der Editor fängt die Taste nicht ab', async () => {
  const A = await startApp();
  try {
    const { app, w } = A;
    const eintrag = await app.evaluate(({ Menu }) => { let r = null; (function such(m) { (m ? m.items : []).forEach((i) => { if (i.label === 'Lineal ein/aus') r = { acc: i.accelerator }; such(i.submenu); }); })(Menu.getApplicationMenu()); return r; });
    assert.deepStrictEqual(eintrag, { acc: 'CmdOrCtrl+Shift+R' });
    const an = () => w.evaluate(() => !!document.querySelector('.lineal, #lineal, .lo, .ll') || localStorage.getItem('scrollplaner-lineal') === '1');
    const vorher = await w.evaluate(() => localStorage.getItem('scrollplaner-lineal'));
    await app.evaluate(({ Menu }) => { (function such(m) { (m ? m.items : []).forEach((i) => { if (i.label === 'Lineal ein/aus') i.click(); such(i.submenu); }); })(Menu.getApplicationMenu()); });
    await w.waitForFunction((v) => localStorage.getItem('scrollplaner-lineal') !== v, vorher);
    assert.ok(await an());
    const abgefangen = await w.evaluate(() => { const e = new KeyboardEvent('keydown', { key: 'R', shiftKey: true, metaKey: true, ctrlKey: true, bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; });
    assert.strictEqual(abgefangen, false, 'Editor blockiert den Menü-Kurzbefehl nicht');
  } finally { await A.close(); }
});
