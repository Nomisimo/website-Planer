// Ruhige obere Leiste (ZUS-56): feste Zeilen, Knöpfe bleiben an ihrem Platz
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

const lage = (page) => page.evaluate(() => Object.fromEntries(['#home', '#modus', '#scBtn', '[data-add="h"]', '[data-add="wp"]', '#bpD', '#openEx', '#undo', '#zmF'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [s, [Math.round(r.left), Math.round(r.top)]]; })));

test('ZUS-56 Obere Leiste: zwei Zeilen ohne Überlauf, Knöpfe springen beim Wechsel Frei/Fluss, Seite und Szene nicht', async () => {
  for (const w of [1440, 1200, 1000]) {
    const E = await editor({ width: w });
    try {
      const p = E.page;
      const z = await p.evaluate(() => [...document.querySelectorAll('.top .zeile')].map((x) => ({ ueber: x.scrollWidth - x.clientWidth, h: x.getBoundingClientRect().height })));
      assert.strictEqual(z.length, 2);
      assert.ok(z.every((x) => x.ueber <= 1 && x.h < 50), w + ' px: ' + JSON.stringify(z));
      const vorher = await lage(p);
      await p.evaluate(() => { const l = document.querySelector('#seiteLbl'); l.hidden = false; l.textContent = 'Seite: Eine sehr lange Seitenüberschrift für den Test'; });
      await p.evaluate(() => window.__sp.modusSetzen('fluss')); await p.click('#mUmw');
      assert.deepStrictEqual(await lage(p), vorher, w + ' px: Lage nach Fluss und Seitenhinweis');
      assert.deepStrictEqual(E.fehler, []);
    } finally { await E.close(); }
  }
});
