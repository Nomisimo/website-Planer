// ZUS-107: Keyframe dockt an ein Element der Website an (ID oder Klasse); die Website misst das Ziel live und landet genau darauf.
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer, neu } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const K = (t, extra = {}) => ({ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t, ...extra });
const wert = (k) => page.inputValue(`#side [data-k="${k}"]`);
const setze = async (k, v) => { const f = page.locator(`#side [data-k="${k}"]`); await f.fill(String(v)); await f.press('Tab'); };

// Szene 3000 px hoch, Fläche 200 × 100 bei (500, 300); Keyframe bei 20 % dockt an
async function szene(dock, gruppe) {
  return page.evaluate(([dock, gruppe, ks]) => {
    const S = window.__sp; S.scenes = null; S.sel = null; S.blank(); S.doc.h = 3000;
    const a = S.mk('box', 500, 300); a.d.w = 200; a.d.h = 100; a.st.bg = '#ff0000';
    const b = S.mk('box', 760, 300); b.d.w = 100; b.d.h = 100;
    S.doc.els.push(a, b);
    if (gruppe) { a.grp = b.grp = 'gg'; S.doc.gruppen = [{ id: 'gg', name: 'Logo', kf: [ks[0], { ...ks[1], ...dock, ...(gruppe === 'a' ? { zr: a.id } : {}) }] }]; }
    else a.kf = [ks[0], { ...ks[1], ...dock }];
    S.guess(); S.commit(); S.renderAll();
    return { a: a.id, b: b.id, blocks: S.buildBlocks() };
  }, [dock, gruppe || null, [K(0), K(0.2, { x: -300, y: -200, s: 0.5 })]]);
}

// Website: fest stehendes Ziel oben links (wie ein Logo im Sticky-Header), danach die Szene
async function seite(blocks, width = 1280, ziel = '<img id="ziel" class="logo" alt="" style="position:fixed;left:40px;top:10px;width:80px;height:40px;z-index:9">') {
  const p = await E.ctx.newPage();
  await p.setViewportSize({ width, height: 800 });
  await p.setContent(`<!DOCTYPE html><html><head><style>body{margin:0}</style></head><body>${ziel}${blocks}<div style="height:2000px"></div></body></html>`);
  await p.waitForTimeout(150);
  return p;
}
async function scroll(p, y) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(120); }
const rect = (p, sel) => p.evaluate((s) => { const n = document.querySelector(s), r = n.getBoundingClientRect(); return { cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2, w: r.width, o: getComputedStyle(n).opacity }; }, sel);
// Scroll-Stelle des Andock-Keyframes (Element oder Gruppe gg) in der aktiven Ansicht: Strecke = (Höhe − angenommene Fensterhöhe) × u
const stelle = (p, id) => p.evaluate((id) => { const sc = document.querySelector('.pl-scene'), u = parseFloat(getComputedStyle(sc).getPropertyValue('--u')), D = JSON.parse(sc.querySelector('.pl-data').textContent), md = sc.classList.contains('pl-m') ? 'm' : 'd', L = D[md], ks = (D.a[id] && D.a[id].g ? D.g.gg : D.a[id])[md], t = ks[1].t; return Math.ceil(sc.getBoundingClientRect().top + scrollY + t * (L.h - Math.max(L.vh, innerHeight / u)) * u); }, id);

test('ZUS-107 Editor: Feld „Andocken an“ am Keyframe, Vorschlag Website-Logo, falsche Schreibweise abgelehnt, Übergabe-Häkchen', async () => {
  const a = await neu(page, 'box');
  await page.evaluate(([id, ks]) => { const S = window.__sp, e = S.doc.els.find((x) => x.id === id); e.kf = ks; S.commit(); S.renderAll(); }, [a.id, [K(0), K(0.5, { x: 80 })]]);
  await page.click(`#tlg .tt[data-id="${a.id}"] .kf[data-i="1"]`);
  assert.match(await page.textContent('#kfSec'), /Andocken an/);
  assert.strictEqual(await page.locator('#side [data-k="k.zu"]').count(), 0, 'Übergabe erst mit Ziel');
  await page.click('#side button[data-act="zlVor"]:has-text("Website-Logo")');
  const kf = () => page.evaluate((id) => window.__sp.doc.els.find((x) => x.id === id).kf[1], a.id);
  assert.strictEqual((await kf()).zl, '.wp-block-site-logo img');
  await setze('k.zl', '<script>alert(1)</script>');
  assert.strictEqual((await kf()).zl, '.wp-block-site-logo img', 'ungültiges Ziel bleibt draußen');
  assert.match(await page.textContent('#note'), /ID oder Klasse/);
  await setze('k.zl', '#kopf .logo');
  await page.locator('#side [data-k="k.zu"]').check();
  assert.deepStrictEqual([(await kf()).zl, (await kf()).zu], ['#kopf .logo', 1]);
  await setze('k.zl', '');
  assert.ok(!('zl' in (await kf())) && !('zu' in (await kf())), 'leer = kein Andocken');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-107 Andock-Ziel übersteht Speichern und Laden, unsichere Ziele fallen beim Laden weg', async () => {
  const r = await page.evaluate(() => {
    const S = window.__sp, K = (t, x) => ({ o: 1, x: 0, y: 0, s: 1, r: 0, e: 0, t, ...x });
    const d = S.cleanDoc({ id: 'x1', h: 2000, els: [{ id: 'a1', type: 'box', d: { x: 0, y: 0, w: 100, h: 100 }, st: {}, kf: [K(0), K(0.3, { zl: '.wp-block-site-logo img', zu: 1 })] },
      { id: 'a2', type: 'box', d: { x: 0, y: 0, w: 100, h: 100 }, st: {}, kf: [K(0), K(0.3, { zl: 'img[src=x] {}', zu: 1 })] }] });
    return d.els.map((e) => e.kf[1]);
  });
  assert.deepStrictEqual([r[0].zl, r[0].zu], ['.wp-block-site-logo img', 1]);
  assert.ok(!('zl' in r[1]) && !('zu' in r[1]));
});

for (const [name, breite] of [['Desktop', 1280], ['Handy', 390]]) {
  test(`ZUS-107 ${name}: Element landet beim Andock-Keyframe genau auf dem Ziel, so breit wie das Ziel; Übergabe tauscht Element und Ziel`, async () => {
    const r = await szene({ zl: '#ziel', zu: 1 });
    {
      const p = await seite(r.blocks, breite);
      assert.strictEqual((await rect(p, '#ziel')).o, '0', 'Ziel vor der Landung aus');
      const y = await stelle(p, r.a);
      await scroll(p, y - 40);
      const kurz = await rect(p, '.pl-e' + r.a), z = await rect(p, '#ziel');
      assert.ok(Math.hypot(kurz.cx - z.cx, kurz.cy - z.cy) < 60 && kurz.o === '1', 'kurz davor fast am Ziel und sichtbar');
      await scroll(p, y);
      const a = await rect(p, '.pl-e' + r.a), z2 = await rect(p, '#ziel');
      assert.ok(Math.abs(a.cx - z2.cx) <= 1.5 && Math.abs(a.cy - z2.cy) <= 1.5, `Mitte auf dem Ziel: ${JSON.stringify(a)} / ${JSON.stringify(z2)}`);
      assert.ok(Math.abs(a.w - z2.w) <= 1.5, `so breit wie das Ziel: ${a.w}`);
      assert.deepStrictEqual([a.o, z2.o], ['0', '1'], 'Übergabe: Element aus, Ziel an');
      await scroll(p, 0);
      assert.deepStrictEqual([(await rect(p, '.pl-e' + r.a)).o, (await rect(p, '#ziel')).o], ['1', '0'], 'zurückgescrollt wieder wie vorher');
      await p.close();
    }
  });
}

test('ZUS-107 Ohne Übergabe bleibt das Ziel sichtbar; fehlt das Ziel, gelten die gesetzten Werte', async () => {
  const r = await szene({ zl: '#ziel' });
  let p = await seite(r.blocks);
  assert.strictEqual((await rect(p, '#ziel')).o, '1');
  await p.close();
  p = await seite(r.blocks, 1280, '');
  await scroll(p, await stelle(p, r.a));
  const a = await rect(p, '.pl-e' + r.a), top = await p.evaluate(() => document.querySelector('.pl-scene').getBoundingClientRect().top);
  assert.ok(Math.abs(a.cx - (600 - 300)) <= 1.5 && Math.abs(a.cy - (top + 350 - 200)) <= 1.5 && Math.abs(a.w - 100) <= 1.5, JSON.stringify(a));
  await p.close();
});

test('ZUS-107 Ziele, die die Szene enthalten (body, html), werden nie ausgeblendet oder angeflogen', async () => {
  const r = await szene({ zl: 'body', zu: 1 });
  const p = await seite(r.blocks);
  await scroll(p, await stelle(p, r.a));
  assert.deepStrictEqual(await p.evaluate(() => [document.body.style.opacity, document.documentElement.style.opacity]), ['', '']);
  assert.strictEqual((await rect(p, '.pl-e' + r.a)).o, '1', 'ohne gültiges Ziel keine Übergabe');
  await p.close();
});

for (const [name, art] of [['ganze Gruppe', 'g'], ['Größe nach einem Element', 'a']]) {
  test(`ZUS-107 Gruppen-Keyframe dockt an (${name}), alle Mitglieder fliegen mit und übergeben zusammen`, async () => {
    const r = await szene({ zl: '#ziel', zu: 1 }, art);
    const p = await seite(r.blocks);
    await scroll(p, (await stelle(p, r.a)) - 1);
    const a = await rect(p, '.pl-e' + r.a), b = await rect(p, '.pl-e' + r.b), z = await rect(p, '#ziel');
    if (art === 'a') {
      assert.ok(Math.abs(a.cx - z.cx) <= 2 && Math.abs(a.cy - z.cy) <= 2 && Math.abs(a.w - z.w) <= 1.5, `Bezugs-Element auf dem Ziel: ${JSON.stringify(a)}`);
    } else {
      // Gruppe 500…860 × 300…400: Mitte (680, 350), Breite 360
      const l = a.cx - a.w / 2, rr = b.cx + b.w / 2;
      assert.ok(Math.abs((l + rr) / 2 - z.cx) <= 2 && Math.abs(a.cy - z.cy) <= 2 && Math.abs((rr - l) - z.w) <= 1.5, `Gruppe auf dem Ziel: ${l}…${rr}`);
    }
    assert.ok(Math.abs((b.cx - a.cx) / (a.w / 200) - 210) <= 2, 'Mitglieder bleiben im Verhältnis zusammen');
    await scroll(p, await stelle(p, r.a) + 5);
    assert.deepStrictEqual([(await rect(p, '.pl-e' + r.a)).o, (await rect(p, '.pl-e' + r.b)).o, (await rect(p, '#ziel')).o], ['0', '0', '1']);
    await p.close();
  });
}

test('ZUS-107 Gruppen-Panel: Andocken mit Auswahl „Größe nach“', async () => {
  const r = await szene({}, 'g');
  await page.click('#tlg .tt.gr .gkf[data-i="1"]');
  await page.click('#side button[data-act="zlVor"]:has-text("Header")');
  await page.selectOption('#side [data-k="gk.zr"]', r.a);
  await page.locator('#side [data-k="gk.zu"]').check();
  const k = await page.evaluate(() => window.__sp.doc.gruppen[0].kf[1]);
  assert.deepStrictEqual([k.zl, k.zr, k.zu], ['header', r.a, 1]);
});
