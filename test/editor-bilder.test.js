// Bilder verkleinern, Beispiel und leere Szene (FA-10, FA-11)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { editor, leer, png } = require('./hilfe');

let E, page, tmp;
before(async () => { E = await editor(); page = E.page; tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-bild-')); });
after(() => E && E.close());
beforeEach(() => leer(page));

async function bildWaehlen(datei) {
  // ZUS-42: „Bild“ legt einen leeren Rahmen an, Klick hinein öffnet die Dateiauswahl
  await page.click('[data-add="img"]');
  const id = await page.evaluate(() => window.__sp.doc.els.at(-1).id);
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click(`.el[data-id="${id}"] .leerbild`)]);
  await fc.setFiles(datei);
  await page.waitForFunction((id) => window.__sp.doc.els.find((e) => e.id === id).src, id);
  return page.evaluate(async () => {
    const e = window.__sp.doc.els.at(-1);
    const im = new Image(); im.src = e.src; await im.decode();
    return { src: e.src.slice(0, 30), w: im.naturalWidth, h: im.naturalHeight, dw: e.d.w, dh: e.d.h, alt: e.alt, sel: window.__sp.sel === e.id };
  });
}

test('FA-10 ZUS-74 Bilder über 1600 px werden auf 1600 px verkleinert (PNG bleibt PNG, damit Transparenz bleibt), kleinere und SVG bleiben', async () => {
  let r = await bildWaehlen(await png(page, path.join(tmp, 'gross.png'), 2400, 1200));
  assert.match(r.src, /^data:image\/png/);
  assert.deepStrictEqual([r.w, r.h], [1600, 800]);
  assert.strictEqual(r.dh, Math.round(r.dw * 1200 / 2400), 'Seitenverhältnis auf der Fläche');
  assert.strictEqual(r.alt, 'gross'); assert.ok(r.sel);
  r = await bildWaehlen(await png(page, path.join(tmp, 'hoch.png'), 900, 2000));
  assert.deepStrictEqual([r.w, r.h], [720, 1600], 'längste Seite zählt');
  r = await bildWaehlen(await png(page, path.join(tmp, 'klein.png'), 800, 600));
  assert.match(r.src, /^data:image\/png/);
  assert.deepStrictEqual([r.w, r.h], [800, 600]);
  const svg = path.join(tmp, 'form.svg');
  fs.writeFileSync(svg, '<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="2000"><rect width="3000" height="2000" fill="#e9b949"/></svg>');
  r = await bildWaehlen(svg);
  assert.match(r.src, /^data:image\/svg\+xml/);
});

test('FA-11 „Beispiel laden“ (Atelier Nord) und „Leere Szene“ ohne Auswahl im Seitenbereich', async () => {
  await page.click('#side [data-act="sample"]');
  let d = await page.evaluate(() => ({ name: window.__sp.doc.name, n: window.__sp.doc.els.length, t: window.__sp.doc.els.map((e) => e.text).join(' ') }));
  assert.strictEqual(d.name, 'Atelier Nord');
  assert.ok(d.n >= 10 && /Keramik/.test(d.t));
  assert.strictEqual(await page.inputValue('#docName'), 'Atelier Nord');
  await page.click('#side [data-act="blank"]');
  d = await page.evaluate(() => ({ n: window.__sp.doc.els.length }));
  assert.strictEqual(d.n, 0);
  assert.match(await page.textContent('#tlg'), /Noch keine Elemente\. Oben eine Überschrift, einen Text oder ein Bild hinzufügen\./);
  assert.deepStrictEqual(E.fehler, []);
});
