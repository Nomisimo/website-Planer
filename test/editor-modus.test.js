// Ein Editor: Schalter Frei/Fluss je Abschnitt mit Umwandlung (ZUS-55)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());

const LISTE = '<!-- wp:list -->\n<ul class="wp-block-list"><!-- wp:list-item -->\n<li>Eins</li>\n<!-- /wp:list-item --></ul>\n<!-- /wp:list -->';

test('ZUS-55 Frei → Fluss: Elemente werden Blöcke in Lese-Reihenfolge, Keyframes werden Block-Animation, Verlust wird vorher genannt, Cmd/Strg+Z nimmt es zurück', async () => {
  const vorher = await page.evaluate((raw) => {
    const S = window.__sp; S.sel = null; S.sample();
    const e = S.mk('wp', 96, 1500); e.raw = raw; e.name = 'core/list'; e.d.h = 240; e.kf = [{ t: 0.4, o: 0, x: 0, y: 60, s: 1, r: 0, e: 1 }, { t: 0.6, o: 1, x: 0, y: 0, s: 1, r: 0, e: 1 }];
    S.doc.els.push(e); S.commit(); S.renderAll();
    return { n: S.doc.els.length, id: S.doc.id, name: S.doc.name, boxen: S.doc.els.filter((x) => x.type === 'box').length };
  }, LISTE);
  assert.strictEqual(await page.getAttribute('#modus [data-modus="frei"]', 'aria-pressed'), 'true');
  await page.click('#modus [data-modus="fluss"]');
  await page.waitForSelector('#mUmw');
  const text = await page.textContent('#mbd');
  assert.match(text, /fällt weg: .*Fläche/, 'Flächen werden genannt');
  // Abbrechen ändert nichts
  await page.click('#mAbbr');
  assert.strictEqual(await page.evaluate(() => window.__sp.doc.kind), undefined);
  await page.click('#modus [data-modus="fluss"]');
  await page.click('#mUmw');
  const r = await page.evaluate(() => { const S = window.__sp, d = S.doc; return { kind: d.kind, id: d.id, name: d.name, bl: d.bl.map((b) => ({ t: b.t, name: b.name, text: b.text, raw: b.raw })), html: S.buildBlocks() }; });
  assert.strictEqual(r.kind, 'bloecke'); assert.strictEqual(r.id, vorher.id); assert.strictEqual(r.name, vorher.name);
  assert.strictEqual(await page.getAttribute('#modus [data-modus="fluss"]', 'aria-pressed'), 'true');
  const typen = r.bl.map((b) => b.t);
  assert.ok(typen.includes('h') && typen.includes('p') && typen.includes('btn') && typen.includes('img'), typen.join());
  // die Liste steht nach den Elementen darüber, direkt davor ihre Animation
  const i = r.bl.findIndex((b) => b.name === 'core/list');
  assert.ok(i > 0); assert.strictEqual(r.bl[i - 1].name, 'scrollplaner/animation');
  const k = JSON.parse(/\{.*\}/.exec(r.bl[i - 1].raw)[0]).k;
  assert.strictEqual(k.length, 2); assert.ok(k.every((q) => q.t >= 0 && q.t <= 1)); assert.ok(k[0].t < k[1].t);
  assert.strictEqual(k[0].y, 60);
  assert.ok(r.html.includes(LISTE));
  assert.ok(!/pl-scene|<script|<style/.test(r.html), 'Fluss ohne Szenen-Code');
  // rückgängig
  await page.keyboard.press('Control+z');
  const z = await page.evaluate(() => ({ kind: window.__sp.doc.kind, n: window.__sp.doc.els.length }));
  assert.deepStrictEqual(z, { kind: undefined, n: vorher.n });
});

test('ZUS-55 Fluss → Frei: Blöcke werden Elemente untereinander, Block-Animation wird zu Keyframes, Hin und Zurück behält die Animation', async () => {
  await page.click('#modus [data-modus="fluss"]'); await page.click('#mUmw');
  const fluss = await page.evaluate(() => window.__sp.doc.bl.map((b) => b.raw).find((x) => /scrollplaner\/animation/.test(x)));
  await page.click('#modus [data-modus="frei"]');
  const r = await page.evaluate(() => { const d = window.__sp.doc; return { kind: d.kind, h: d.h, els: d.els.map((e) => ({ type: e.type, y: e.d.y, kf: e.kf.length, raw: e.raw })) }; });
  assert.strictEqual(r.kind, undefined);
  const ys = r.els.map((e) => e.y);
  assert.deepStrictEqual(ys, [...ys].sort((a, b) => a - b), 'untereinander');
  assert.ok(r.h > ys[ys.length - 1]);
  const w = r.els.find((e) => e.type === 'wp');
  assert.ok(w && w.raw.includes('wp:list') && w.kf === 2);
  // zurück in den Fluss: gleiche Animation (das Block-Element passt seine Höhe dem Inhalt an, daher kleine Abweichung)
  await page.click('#modus [data-modus="fluss"]'); await page.click('#mUmw');
  const zurueck = await page.evaluate(() => window.__sp.doc.bl.map((b) => b.raw).find((x) => /scrollplaner\/animation/.test(x)));
  const a = JSON.parse(/\{.*\}/.exec(fluss)[0]).k, b = JSON.parse(/\{.*\}/.exec(zurueck)[0]).k;
  a.forEach((q, i) => { assert.ok(Math.abs(q.t - b[i].t) < 0.05, q.t + ' / ' + b[i].t); assert.strictEqual(q.o, b[i].o); });
  assert.deepStrictEqual(E.fehler, []);
});
