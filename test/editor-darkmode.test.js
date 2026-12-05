// Dark Mode / Erscheinungsbild (ZUS-06)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E;
before(async () => { E = await editor({ colorScheme: 'light' }); });
after(() => E && E.close());
const zustand = (p) => p.evaluate(() => ({ t: document.documentElement.dataset.theme || 'system', bg: getComputedStyle(document.body).backgroundColor, label: document.querySelector('#theme').getAttribute('aria-label') }));
const dunkel = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).map(Number); return r + g + b < 200; };

test('ZUS-06 Erscheinungsbild umschalten: wie System → Hell → Dunkel, gemerkt nach Neuladen', async () => {
  const p = E.page;
  await p.evaluate(() => localStorage.removeItem('scrollplaner-theme')); await p.reload(); await p.waitForFunction(() => window.__sp);
  let z = await zustand(p);
  assert.deepStrictEqual([z.t, z.label, dunkel(z.bg)], ['system', 'Erscheinungsbild: wie System', false]);
  await p.click('#theme'); z = await zustand(p);
  assert.deepStrictEqual([z.t, z.label, dunkel(z.bg)], ['light', 'Erscheinungsbild: Hell', false]);
  await p.click('#theme'); z = await zustand(p);
  assert.deepStrictEqual([z.t, z.label, dunkel(z.bg)], ['dark', 'Erscheinungsbild: Dunkel', true]);
  await p.reload(); await p.waitForFunction(() => window.__sp);
  z = await zustand(p);
  assert.deepStrictEqual([z.t, dunkel(z.bg)], ['dark', true], 'nach Neuladen weiter dunkel');
  await p.click('#theme'); z = await zustand(p);
  assert.strictEqual(z.t, 'system');
  // System dunkel: „wie System“ folgt dem Betriebssystem
  await p.emulateMedia({ colorScheme: 'dark' }); z = await zustand(p);
  assert.ok(dunkel(z.bg));
  await p.click('#theme'); z = await zustand(p);
  assert.deepStrictEqual([z.t, dunkel(z.bg)], ['light', false], 'Hell überstimmt dunkles System');
  await p.emulateMedia({ colorScheme: 'light' });
  assert.deepStrictEqual(E.fehler, []);
});
