// Oberfläche: Deutsch, Breiten, Hell/Dunkel, aria-label und Fokus (UI-01 bis UI-04). Screenshots → e2e/artefakte/
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { editor } = require('./hilfe');

const ART = path.join(__dirname, '..', 'e2e', 'artefakte');
fs.mkdirSync(ART, { recursive: true });
let E;
before(async () => { E = await editor(); });
after(() => E && E.close());

// sichtbarer Text der ganzen Oberfläche in mehreren Zuständen (nichts gewählt, Element, Keyframe, Export, Import, Vorschau)
async function alleTexte(page) {
  const t = [];
  const nimm = async () => t.push(await page.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('[title],[aria-label],[placeholder]')].map((n) => [n.title, n.getAttribute('aria-label'), n.placeholder].join(' ')).join(' ') + ' ' + [...document.querySelectorAll('option')].map((o) => o.textContent).join(' ')));
  await nimm();
  await page.click('.el.t-h'); await nimm();
  await page.click('#side [data-kf="0"]').catch(() => {}); await nimm();
  await page.click('.el.t-img'); await nimm();
  for (const b of ['#openEx', '#openIm', '#openPv']) { await page.click(b); await nimm(); await page.click('#mClose'); }
  await page.click('#bpM'); await nimm(); await page.click('#bpD');
  return t.join('\n');
}

test('UI-01 Oberfläche Deutsch, ohne Emojis, Prozent mit Leerzeichen', async () => {
  const text = await alleTexte(E.page);
  assert.ok(!/\p{Extended_Pictographic}/u.test(text), 'keine Emojis');
  const ohneLeer = text.match(/\d%/g); assert.strictEqual(ohneLeer, null, `„35 %“: ${ohneLeer}`);
  const englisch = text.match(/\b(Save|Open|Cancel|Delete|Undo|Redo|Settings|Loading|Error|Preview|Import file|Copy|Close|Height|Width)\b/g);
  assert.strictEqual(englisch, null, `englische Wörter: ${englisch}`);
  assert.strictEqual(await E.page.getAttribute('html', 'lang'), 'de');
  assert.ok(!/\bSie\b|\bIhre?\b/.test(text), 'Du-Form');
});

test('UI-02 Ab 860 px dreigeteilt, darunter gestapelt, nie waagerechtes Scrollen der Seite', async () => {
  const p = E.page;
  for (const w of [1440, 1100, 860, 859, 700, 400]) {
    await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(150);
    const r = await p.evaluate(() => { const b = (s) => document.querySelector(s).getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, st: b('#stage'), sd: b('#side'), tl: b('.tl') }; });
    assert.ok(r.sw <= r.cw, `${w} px: kein waagerechtes Scrollen (${r.sw} > ${r.cw})`);
    if (w >= 860) {
      assert.ok(r.sd.left >= r.st.right - 1 && Math.abs(r.sd.width - 296) < 2, `${w} px: Eigenschaften rechts, 296 px`);
      assert.ok(r.tl.top >= r.st.bottom - 1 && r.tl.width >= w - 2, `${w} px: Timeline unten, volle Breite`);
    } else {
      assert.ok(r.tl.top >= r.st.bottom - 1 && r.sd.top >= r.tl.bottom - 1, `${w} px: Fläche, Timeline, Eigenschaften untereinander ${JSON.stringify([r.st.bottom, r.tl.top, r.tl.bottom, r.sd.top])}`);
      assert.ok(r.sd.width >= w - 2, `${w} px: Eigenschaften volle Breite`);
    }
    await p.click('.el.t-h');
    const zuBreit = await p.evaluate(() => [...document.querySelectorAll('#side button')].filter((b) => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > document.querySelector('#side').getBoundingClientRect().right + 1).map((b) => b.textContent));
    assert.deepStrictEqual(zuBreit, [], `${w} px: Knöpfe im Eigenschaften-Bereich passen`);
    await p.screenshot({ path: path.join(ART, `ui-breite-${w}.png`), fullPage: w < 860 });
  }
  await p.setViewportSize({ width: 1440, height: 900 });
});

test('UI-03 Hell- und Dunkelmodus nach System-Einstellung', async () => {
  const farben = {};
  for (const cs of ['light', 'dark']) {
    const ctx = await E.browser.newContext({ colorScheme: cs, viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage(); await p.goto(require('./hilfe').EDITOR); await p.waitForFunction(() => window.__sp);
    farben[cs] = await p.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, ink: getComputedStyle(document.body).color }));
    await p.screenshot({ path: path.join(ART, `ui-${cs === 'light' ? 'hell' : 'dunkel'}.png`) });
    await ctx.close();
  }
  assert.strictEqual(farben.light.bg, 'rgb(255, 255, 255)');
  assert.strictEqual(farben.dark.bg, 'rgb(24, 25, 28)');
  assert.notStrictEqual(farben.light.ink, farben.dark.ink);
});

test('UI-04 Symbolknöpfe mit aria-label, Tastatur-Fokus überall sichtbar', async () => {
  const p = E.page;
  const ohne = await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => !b.textContent.trim() && !b.getAttribute('aria-label')).map((b) => b.id || b.outerHTML.slice(0, 60)));
  assert.deepStrictEqual(ohne, [], 'Knöpfe ohne Text brauchen aria-label');
  for (const [id, l] of [['#undo', 'Rückgängig'], ['#redo', 'Wiederholen'], ['#play', 'Abspielen']]) assert.strictEqual(await p.getAttribute(id, 'aria-label'), l);
  // per Tab durch die Oberfläche: jedes fokussierte Element zeigt einen sichtbaren Fokus
  await p.click('.el.t-h'); await p.mouse.click(2, 2);
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  const unsichtbar = [];
  for (let i = 0; i < 40; i++) {
    await p.keyboard.press('Tab');
    const r = await p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const cs = getComputedStyle(a); return { n: a.id || a.tagName + '.' + a.className, o: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2, b: cs.borderColor }; });
    if (r && !r.o) unsichtbar.push(r.n);
  }
  assert.deepStrictEqual(unsichtbar, [], 'Fokus sichtbar');
  await p.keyboard.press('Escape');
});
