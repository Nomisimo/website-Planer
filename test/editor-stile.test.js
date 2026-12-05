// Native Block-Einstellungen hin und zurück (ZUS-07)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { editor } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());

test('ZUS-07 In WordPress geänderte Farbe, Ausrichtung, Stärke und Ecken kommen beim Import in die App', async () => {
  const r = await page.evaluate(() => {
    const S = window.__sp; S.scenes = null; S.sel = null; S.doc.els = [];
    const add = (t, o, st) => { const e = S.mk(t, 100, 100); Object.assign(e, o); Object.assign(e.st, st); S.doc.els.push(e); return e.id; };
    const ids = [add('h', { text: 'Titel' }, { al: 'left', color: '#111111', bg: '', fw: 700 }), add('p', { text: 'Text' }, { al: 'left', color: '#222222', bg: '#eeeeee', fw: 400 }),
      add('btn', { text: 'Los' }, { color: '#ffffff', bg: '#000000', rad: 4 }), add('box', {}, { bg: '#cccccc', rad: 10 }), add('img', { src: 'https://example.org/a.jpg' }, { rad: 0 })];
    let out = S.buildBlocks();
    // So ändert der Block-Editor die Einstellungen (Seitenleiste „Farbe“, „Typografie“, Ausrichtung, „Rahmen“)
    out = out.replace('has-text-align-left pl-el pl-e' + ids[0] + ' has-text-color" style="color:#111111;font-weight:700"', 'has-text-align-center pl-el pl-e' + ids[0] + ' has-text-color" style="color:#aa0000;font-weight:500"')
      .replace('has-text-color has-background" style="color:#222222;background-color:#eeeeee;font-weight:400"', 'has-text-color" style="color:#222222;font-weight:400"').replace('has-text-align-left pl-el pl-e' + ids[1], 'has-text-align-right pl-el pl-e' + ids[1])
      .replace('style="border-radius:4px;color:#ffffff;background-color:#000000"', 'style="border-radius:20px;color:#ffffff;background-color:#0000ff"')
      .replace('style="border-radius:10px;background-color:#cccccc"', 'style="background-color:#dddddd"')
      .replace('alt=""/>', 'alt="" style="border-radius:8px"/>');
    S.importText(out);
    const st = ids.map((id) => S.doc.els.find((e) => e.id === id).st);
    // alte Exporte ohne native Einstellungen setzen nichts zurück
    S.doc.els = []; S.doc.els.push(Object.assign(S.mk('p', 1, 1), { text: 'Alt' })); S.doc.els[0].st.bg = '#123456';
    const alt = S.buildBlocks().replace('"ns":1,', '').replace(/ style="[^"]*"/, '');
    S.importText(alt);
    return { st, alt: S.doc.els[0].st.bg };
  });
  assert.deepStrictEqual([r.st[0].al, r.st[0].color, r.st[0].fw], ['center', '#aa0000', 500]);
  assert.deepStrictEqual([r.st[1].al, r.st[1].bg, r.st[1].color], ['right', '', '#222222'], 'Hintergrund in WordPress entfernt');
  assert.deepStrictEqual([r.st[2].bg, r.st[2].rad], ['#0000ff', 20]);
  assert.deepStrictEqual([r.st[3].bg, r.st[3].rad], ['#dddddd', 0]);
  assert.strictEqual(r.st[4].rad, 8);
  assert.strictEqual(r.alt, '#123456', 'alter Export ohne Kennung: Stil aus den Daten');
});

test('ZUS-07 Website-Planer-CSS überschreibt die nativen Einstellungen nicht', async () => {
  const css = await page.evaluate(() => {
    const S = window.__sp; S.doc.els = [];
    for (const t of ['h', 'p', 'btn', 'box', 'img']) { const e = S.mk(t, 1, 1); e.st.rad = 5; e.st.bg = '#ffffff'; S.doc.els.push(e); }
    const v = S.mk('vid', 1, 1); v.st.rad = 7; S.doc.els.push(v);
    return S.buildCSS();
  });
  const regeln = [...css.matchAll(/\.pl-e\w+( \.wp-block-button__link)?\{([^}]*)\}/g)].map((m) => m[2]).join('\n');
  for (const p of [/(^|;)color:/m, /background:/, /text-align:/, /border-radius:calc\(var\(--u\)\*5\)/]) assert.ok(!p.test(regeln), `kein ${p}`);
  assert.match(css, /\.wp-block-button__link\{[^}]*font-weight:/, 'Button-Stärke bleibt im CSS (WordPress 6.4 setzt sie am Wrapper)');
  assert.match(css, /border-radius:calc\(var\(--u\)\*7\)/, 'Video-Ecken bleiben im Website-Planer-CSS (Video hat keine Rahmen-Einstellung)');
});
