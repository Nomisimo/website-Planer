// Leerer Bildrahmen: Bild hineinziehen oder hineinklicken (ZUS-42)
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu, el } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

// Datei-Drop im Browser nachstellen: DataTransfer mit einer kleinen PNG-Datei
async function fallenLassen(selector, x, y, typ = 'image/png', name = 'foto.png') {
  await page.evaluate(async ([sel, x, y, typ, name]) => {
    const c = document.createElement('canvas'); c.width = 40; c.height = 20; c.getContext('2d').fillRect(0, 0, 40, 20);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
    const dt = new DataTransfer(); dt.items.add(new File([blob], name, { type: typ }));
    const t = document.querySelector(sel), r = t.getBoundingClientRect(), o = { bubbles: true, cancelable: true, dataTransfer: dt, clientX: r.left + x, clientY: r.top + y };
    t.dispatchEvent(new DragEvent('dragover', o)); t.dispatchEvent(new DragEvent('drop', o));
  }, [selector, x, y, typ, name]);
}

test('ZUS-42 „Bild“ legt einen leeren Rahmen an; Bild hineinziehen füllt genau diesen Rahmen', async () => {
  const a = await neu(page, 'img');
  assert.strictEqual(a.src, '');
  assert.match(await page.textContent(`.el[data-id="${a.id}"]`), /Bild hierher ziehen oder klicken/);
  await fallenLassen(`.el[data-id="${a.id}"] .leerbild`, 20, 20);
  await page.waitForFunction((id) => window.__sp.doc.els.find((e) => e.id === id).src, a.id);
  const e = await el(page, a.id);
  assert.match(e.src, /^data:image\/png/); assert.strictEqual(e.alt, 'foto');
  assert.strictEqual(e.d.h, Math.round(e.d.w / 2), 'Höhe nach Seitenverhältnis');
  assert.strictEqual((await page.evaluate(() => window.__sp.doc.els)).length, 1, 'kein zweites Element');
});

test('ZUS-42 Bild auf eine freie Stelle ziehen legt dort ein neues Bild an; Nicht-Bilder melden die Ursache', async () => {
  await page.locator('#stage').evaluate((n) => { n.scrollTop = 0; });
  const z = await page.evaluate(() => window.__sp.z);
  await fallenLassen('#canvas', 300 * z, 200 * z);
  await page.waitForFunction(() => window.__sp.doc.els.length === 1 && window.__sp.doc.els[0].src);
  const e = (await page.evaluate(() => window.__sp.doc.els))[0];
  assert.strictEqual(e.type, 'img');
  assert.ok(Math.abs(e.d.x - 300) <= 2 && Math.abs(e.d.y - 200) <= 2, `${e.d.x}/${e.d.y}`);
  await fallenLassen('#canvas', 50, 50, 'text/plain', 'notiz.txt');
  assert.match(await page.textContent('#note'), /„notiz.txt“ ist kein Bild.*Bilddatei wählen/);
  assert.deepStrictEqual(E.fehler, []);
});
