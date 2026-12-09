// Rechte Leiste: Scroll-Lage beim Elementwechsel (ZUS-120), Bereiche verschieben und einklappen (ZUS-121)
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

const waehle = (p, i) => p.evaluate((i) => { const s = window.__sp; s.sel = s.doc.els[i].id; s.renderAll(); }, i);
const bereiche = (p) => p.evaluate(() => [...document.querySelectorAll('#side > .sec[data-sk]')].map((n) => n.dataset.sk));

test('ZUS-120 Rechte Leiste bleibt beim Wechsel zwischen Elementen an ihrer Scroll-Stelle', async () => {
  const E = await editor({ width: 1440, height: 700 });
  try {
    const p = E.page;
    await waehle(p, 0);
    const top = await p.evaluate(() => { const s = document.querySelector('#side'); s.scrollTop = Math.min(300, s.scrollHeight - s.clientHeight); return s.scrollTop; });
    assert.ok(top > 50, 'Leiste scrollt (' + top + ')');
    await waehle(p, 1);
    await p.waitForTimeout(50);
    const nach = await p.evaluate(() => document.querySelector('#side').scrollTop);
    assert.ok(Math.abs(nach - top) <= 1, `Scroll-Lage ${top} bleibt, ist ${nach}`);
    // Klick auf ein Element der Fläche
    await p.locator('.el').nth(2).click();
    const klick = await p.evaluate(() => document.querySelector('#side').scrollTop);
    assert.ok(klick > 50, 'nach Klick auf der Fläche nicht nach oben gesprungen (' + klick + ')');
    assert.deepStrictEqual(E.fehler, []);
  } finally { await E.close(); }
});

test('ZUS-121 Bereiche der rechten Leiste lassen sich verschieben und einklappen, gemerkt', async () => {
  const E = await editor({ width: 1440, height: 900 });
  try {
    const p = E.page;
    await waehle(p, 0);
    const vorher = await bereiche(p);
    assert.ok(vorher.includes('Position') && vorher.includes('Stil') && vorher.indexOf('Stil') === vorher.indexOf('kfSec') - 1, JSON.stringify(vorher));
    // Element-Kopf ohne Überschrift h3 bleibt oben und ohne Griff
    assert.strictEqual(await p.evaluate(() => !!document.querySelector('#side > .sec:first-child [data-secz]')), false);
    // mit der Maus: Keyframe-Bereich über Stil ziehen
    const griff = p.locator('#kfSec [data-secz]');
    await griff.scrollIntoViewIfNeeded();
    const ziel = await p.locator('#side > .sec[data-sk="Stil"] > h3.mitgriff').boundingBox();
    const g = await griff.boundingBox();
    await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
    await p.mouse.down();
    await p.mouse.move(g.x + g.width / 2, ziel.y + 2, { steps: 8 });
    await p.mouse.up();
    let jetzt = await bereiche(p);
    assert.ok(jetzt.indexOf('kfSec') < jetzt.indexOf('Stil'), 'gezogen: ' + JSON.stringify(jetzt));
    // bleibt nach Elementwechsel und Neuaufbau
    await waehle(p, 1); await waehle(p, 0);
    jetzt = await bereiche(p);
    assert.ok(jetzt.indexOf('kfSec') < jetzt.indexOf('Stil'), 'gemerkt: ' + JSON.stringify(jetzt));
    // Tastatur: Pfeil runter schiebt zurück
    await p.locator('#kfSec [data-secz]').focus();
    await p.keyboard.press('ArrowDown');
    jetzt = await bereiche(p);
    assert.ok(jetzt.indexOf('kfSec') > jetzt.indexOf('Stil'), 'Pfeiltaste: ' + JSON.stringify(jetzt));
    // Einklappen: Inhalt verschwindet, Überschrift bleibt, gemerkt
    await p.locator('#side > .sec[data-sk="Position"] [data-seck]').click();
    const zu = await p.evaluate(() => { const n = document.querySelector('#side > .sec[data-sk="Position"]'); return { zu: n.classList.contains('zu'), h: n.getBoundingClientRect().height, exp: n.querySelector('[data-seck]').getAttribute('aria-expanded') }; });
    assert.ok(zu.zu && zu.h < 60 && zu.exp === 'false', JSON.stringify(zu));
    // Gespeichert: nach Neuladen gleiche Reihenfolge und eingeklappt
    await p.reload();
    await p.waitForFunction(() => window.__sp && document.querySelector('.el'));
    await waehle(p, 0);
    assert.strictEqual(await p.evaluate(() => document.querySelector('#side > .sec[data-sk="Position"]').classList.contains('zu')), true);
    // Ausklappen geht wieder, Eingaben sind da
    await p.locator('#side > .sec[data-sk="Position"] [data-seck]').click();
    assert.ok(await p.locator('#side [data-k="g.x"]').isVisible());
    assert.deepStrictEqual(E.fehler, []);
  } finally { await E.close(); }
});
