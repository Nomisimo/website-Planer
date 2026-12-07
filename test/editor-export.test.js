// Export-Aufbau, Laufzeit ES5/mehrere Szenen, Kopieren-Knopf (FA-40, FA-42, FA-46)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E, page, out;
before(async () => {
  E = await editor(); page = E.page;
  await page.click('#side [data-act="sample"]').catch(async () => { await page.click('#stage', { position: { x: 3, y: 3 } }); await page.click('#side [data-act="sample"]'); });
  out = await page.evaluate(() => { window.__sp.doc.els[3].st.rot = 12; return window.__sp.buildBlocks(); });
});
after(() => E && E.close());

// Block-Kommentare in Reihenfolge: [name, attrs|null, tiefe]
function bloecke(s) {
  const r = [], re = /<!-- (\/?)wp:([a-z/-]+)( (\{.*?\}))? (\/)?-->/g; let m, tiefe = 0;
  while ((m = re.exec(s))) { if (m[1]) { tiefe--; continue; } r.push([m[2], m[4] ? JSON.parse(m[4]) : null, tiefe]); if (!m[5]) tiefe++; }
  return r;
}

test('FA-40 ZUS-07 Export: Gruppe alignfull pl-scene, Core-Blöcke mit className und nativen Block-Einstellungen, am Ende wp:html mit Style, Daten und Laufzeit', async () => {
  const b = bloecke(out);
  const id = await page.evaluate(() => window.__sp.doc.id);
  assert.deepStrictEqual(b[0], ['group', { align: 'full', className: `pl-scene pl-s${id}`, layout: { type: 'default' } }, 0]);
  assert.match(out, new RegExp(`^<!-- wp:group[^\\n]*-->\\n<div class="wp-block-group alignfull pl-scene pl-s${id}">`));
  const innen = b.slice(1);
  assert.strictEqual(innen.at(-1)[0], 'html'); assert.strictEqual(innen.at(-1)[2], 1);
  const erlaubt = new Set(['heading', 'paragraph', 'image', 'video', 'group', 'buttons', 'button', 'html']);
  for (const [n, at] of innen) {
    assert.ok(erlaubt.has(n), `Core-Block ${n}`);
    if (!at) { assert.ok(n === 'buttons' || n === 'html', `${n} ohne Attribute`); continue; }
    // className plus ganz normale Block-Einstellungen (ZUS-07): Ausrichtung, Farben, Schriftstärke, Ecken. Keine Geometrie, keine Animation.
    const keys = Object.keys(at).filter((k) => !(k === 'level' && n === 'heading') && !(k === 'layout' && n === 'group' && at.layout.type === 'default')
      && !(k === 'textAlign' && n === 'heading') && !(k === 'align' && n === 'paragraph') && k !== 'style');
    assert.deepStrictEqual(keys, ['className'], `${n}: ${JSON.stringify(at)}`);
    if (at.style) for (const [gruppe, werte] of Object.entries(at.style)) for (const k of Object.keys(werte))
      assert.ok(['color.text', 'color.background', 'typography.fontWeight', 'border.radius'].includes(`${gruppe}.${k}`), `${n}: style.${gruppe}.${k}`);
    assert.match(at.className, /^pl-el pl-e[a-z0-9]+$/);
  }
  const els = await page.evaluate(() => window.__sp.doc.els.length);
  assert.strictEqual(innen.filter(([n]) => n !== 'html' && n !== 'buttons').length, els, 'je Element ein Block');
  const html = out.slice(out.lastIndexOf('<!-- wp:html -->'));
  assert.match(html, /<style>\n\.pl-s\w+\{position:relative/);
  assert.match(html, /<script type="application\/json" class="pl-data">\{"v":1,/);
  assert.match(html, /<script>\(function\(\)\{var plInterp=function plInterp/);
  // Inline-Styles nur so, wie Gutenberg sie für die nativen Einstellungen selbst schreibt
  for (const [, st] of out.replace(html, '').matchAll(/style="([^"]*)"/g)) for (const d of st.split(';'))
    assert.match(d, /^(color|background-color|font-weight|border-radius):/, `Inline-Style ${d}`);
});

test('FA-42 Laufzeit ES5 ohne Bibliothek, Drehung per CSS rotate, Animation per transform/opacity, mehrere Szenen je Seite', async () => {
  const run = out.slice(out.lastIndexOf('<script>') + 8, out.lastIndexOf('</script>'));
  for (const [re, was] of [[/=>/, 'Pfeilfunktion'], [/\b(let|const|class)\s/, 'let/const/class'], [/`/, 'Template-String'], [/\.\.\./, 'Spread'], [/\bfor\s*\([^)]*\bof\b/, 'for…of'], [/\bimport\b|\brequire\(/, 'Modul']]) assert.ok(!re.test(run), `kein ${was}`);
  assert.ok(!/https?:\/\//.test(run), 'keine externe Quelle');
  assert.match(out, /\.pl-e\w+\{[^}]*rotate:12deg;/);
  assert.match(run, /style\.transform=/); assert.match(run, /style\.opacity=/);
  // zwei Szenen auf einer Seite: beide laufen einmal
  const zweite = await page.evaluate(() => { const S = window.__sp, alt = S.doc; S.doc = { ...JSON.parse(JSON.stringify(alt)), id: 'zweite' }; const b = S.buildBlocks(); S.doc = alt; return b; });
  const p2 = await E.ctx.newPage();
  const fehler = []; p2.on('pageerror', (e) => fehler.push(e.message));
  await p2.setContent(`<!doctype html><body style="margin:0">${out}${zweite}</body>`);
  await p2.waitForTimeout(200);
  const r = await p2.evaluate(() => [...document.querySelectorAll('.pl-scene')].map((s) => ({ on: s.getAttribute('data-pl-on'), u: s.style.getPropertyValue('--u'), anim: [...s.querySelectorAll('.pl-el')].some((n) => n.style.transform || n.getAnimations().length) })));
  assert.deepStrictEqual(r.map((x) => x.on), ['1', '1']);
  assert.ok(r.every((x) => x.u && x.anim), JSON.stringify(r));
  assert.deepStrictEqual(fehler, []);
  await p2.close();
});

test('FA-46 Kopieren-Knopf im Export, ohne Zwischenablage: Text markiert mit Hinweis', async () => {
  await page.click('#openEx');
  assert.strictEqual(await page.textContent('#exCopy'), 'Kopieren');
  assert.strictEqual(await page.inputValue('#exTa'), out.replace(/"data-pl-on"/, '"data-pl-on"'));
  await E.ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'null' }).catch(() => {});
  // Zwischenablage verweigern → Hinweis und Markierung
  await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('nein')) }, configurable: true }); });
  await page.click('#exCopy');
  assert.strictEqual(await page.textContent('#exMsg'), 'Text ist markiert. Mit Strg+C (Mac: Cmd+C) kopieren.');
  const markiert = await page.evaluate(() => { const t = document.querySelector('#exTa'); return t.selectionEnd - t.selectionStart === t.value.length && document.activeElement === t; });
  assert.ok(markiert, 'ganzer Text markiert');
  // Zwischenablage klappt → „Kopiert.“
  await page.evaluate(() => { window.__kopie = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.__kopie = t; return Promise.resolve(); } }, configurable: true }); });
  await page.click('#exCopy');
  assert.strictEqual(await page.textContent('#exMsg'), 'Kopiert.');
  assert.strictEqual(await page.evaluate(() => window.__kopie.length), out.length);
  await page.click('#mClose');
  assert.deepStrictEqual(E.fehler, []);
});

test('FA-41 HTML-Block übersteht die WordPress-Inhaltsfilter: kein „&“ in Bereichen, die wptexturize für Tags hält', async () => {
  // wp_html_split: alles von „<“ bis zum nächsten „>“ gilt als Tag; dort wird „&“ zu „&#038;“ (zerstört && in der Laufzeit).
  const html = /<!-- wp:html -->\n([\s\S]*?)\n<!-- \/wp:html -->/.exec(out)[1];
  const teile = html.split(/(<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<[^>]*>?)/);
  const tags = teile.filter((t, i) => i % 2 === 1 && !t.startsWith('<!--'));
  for (const t of tags) assert.ok(!t.includes('&'), 'Tag-Bereich mit &: ' + t.slice(0, 120));
  for (const t of tags) assert.match(t, /^<\/?(style|script)\b[^>]*>$/, 'nur echte Tags: ' + t.slice(0, 120));
  // auch Texte mit < und & in den Daten bleiben unschädlich
  const mitZeichen = await page.evaluate(() => { const S = window.__sp, alt = JSON.stringify(S.doc); S.doc.name = 'A < B & C'; const b = S.buildBlocks(); S.doc = JSON.parse(alt); return b; });
  const h2 = /<!-- wp:html -->\n([\s\S]*?)\n<!-- \/wp:html -->/.exec(mitZeichen)[1];
  assert.ok(h2.split(/(<[^>]*>?)/).filter((t, i) => i % 2).every((t) => !t.includes('&')));
});
