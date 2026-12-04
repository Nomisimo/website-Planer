// Editor-Tests im Browser (Playwright-Chromium, file://, ohne Electron). Start: npm test
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E;
before(async () => { E = await editor(); });
after(() => E && E.close());

test('NFA-05 Editor läuft als reine Browser-Version ohne Konsolenfehler und ohne window.planer', async () => {
  const r = await E.page.evaluate(() => ({
    planer: typeof window.planer,
    app: document.documentElement.classList.contains('is-app'),
    els: window.__sp.doc.els.length,
    blocks: window.__sp.buildBlocks().length,
  }));
  assert.strictEqual(r.planer, 'undefined');
  assert.strictEqual(r.app, false);
  assert.ok(r.els > 0, 'Beispielszene hat Elemente');
  assert.ok(r.blocks > 1000, 'Export liefert Markup');
  assert.deepStrictEqual(E.fehler, []);
});
