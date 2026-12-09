// ZUS-130 Fläche als Rahmen mit Ankern: Text auf einer 100vh-Fläche bleibt bei jeder Fenstergröße in der Fläche.
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

const S = (f, a) => page.evaluate(f, a);
const setze = async (k, v) => { const f = page.locator(`#side [data-k="${k}"]`); await f.fill(String(v)); await f.press('Tab'); };
const waehle = async (k, v) => { await page.selectOption(`#side [data-k="${k}"]`, v); };

// Fläche 100vw × 100vh oben, darauf drei Texte (oben, Mitte, unten) und eine kleine Fläche
async function szene(extra = {}) {
  return S((extra) => {
    const s = window.__sp; s.doc.h = 2000;
    const f = s.mk('box', 0, 0); Object.assign(f.d, { x: 0, y: 0, w: 1280, h: 800, wu: 'vw', wv: 100, hu: 'vh', hv: 100 }); f.st.bg = '#203040';
    const t = (y, txt, x = 140) => { const e = s.mk('p', x, y); e.text = txt; Object.assign(e.d, { x, y, w: 400, fs: 24 }); return e; };
    const o = t(60, 'Oben'), m = t(380, 'Mitte'), u = t(700, 'Unten'), r = t(700, 'Rechts unten', 820);
    const k = s.mk('box', 900, 80); Object.assign(k.d, { x: 900, y: 80, w: 200, h: 100 }); k.st.bg = '#ff5b2e';
    const n = t(1200, 'Darunter');
    s.doc.els.push(f, o, m, u, r, k, n); Object.assign(r, extra.r || {}); Object.assign(u, extra.u || {});
    s.guess(); s.commit(); s.renderAll();
    return { f: f.id, o: o.id, m: m.id, u: u.id, r: r.id, k: k.id, n: n.id, blocks: s.buildBlocks(), css: s.buildCSS() };
  }, extra);
}

async function website(blocks, width, height) {
  const p = await E.ctx.newPage();
  await p.setViewportSize({ width, height });
  await p.setContent(`<!DOCTYPE html><html><head><style>body{margin:0}</style></head><body>${blocks}<div style="height:1500px"></div></body></html>`);
  await p.waitForTimeout(150);
  return p;
}
const rect = (p, id) => p.$eval('.pl-e' + id, (n) => { const r = n.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; });

test('ZUS-130 Text auf einer Fläche hat sie als Rahmen, Anker nach Lage (oben, Mitte, unten)', async () => {
  const r = await szene();
  const v = await S((r) => { const s = window.__sp, b = (id) => s.doc.els.find((e) => e.id === id), f = (id) => (s.rahmenVon(b(id), 'd') || {}).id || null;
    const a = (id) => { const e = b(id), p = s.rahmenVon(e, 'd'); return p ? s.ankerV(e, e.d, s.hOf(e, 'd'), p.d, s.hOf(p, 'd')) : null; };
    return { o: f(r.o), u: f(r.u), k: f(r.k), n: f(r.n), ao: a(r.o), am: a(r.m), au: a(r.u) }; }, r);
  assert.deepStrictEqual(v, { o: r.f, u: r.f, k: r.f, n: null, ao: 'o', am: 'm', au: 'u' });
  // Panel: Häkchen und Anker-Auswahl
  await S((id) => { window.__sp.sel = id; window.__sp.renderAll(); }, r.u);
  assert.match(await page.textContent('#side'), /In der Fläche halten/);
  assert.match(await page.textContent('#side'), /Automatisch: Unten/);
  assert.ok(await page.isVisible('.rahmenbox'), 'Rahmen ist auf der Fläche markiert');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-130 Website: bei kleinerer Fensterhöhe bleibt Text in der 100vh-Fläche, bei 800 px wie im Editor', async () => {
  const r = await szene();
  const p800 = await website(r.blocks, 1280, 800);
  try {
    const f = await rect(p800, r.f), u = await rect(p800, r.u), o = await rect(p800, r.o);
    assert.strictEqual(Math.round(f.h), 800);
    assert.strictEqual(Math.round(u.y), 700, 'Unten wie im Editor');
    assert.strictEqual(Math.round(o.y), 60);
  } finally { await p800.close(); }
  for (const [w, h] of [[1280, 500], [1024, 420], [1600, 600]]) {
    const p = await website(r.blocks, w, h);
    try {
      const f = await rect(p, r.f);
      assert.strictEqual(Math.round(f.h), h, 'Fläche = Fensterhöhe');
      for (const id of [r.o, r.m, r.u, r.r, r.k]) {
        const e = await rect(p, id);
        assert.ok(e.y >= f.y - 1 && e.b <= f.b + 1, `${w}×${h}: Element ${id} bleibt in der Fläche (${e.y}…${e.b} in ${f.y}…${f.b})`);
        assert.ok(e.x >= f.x - 1 && e.r <= f.r + 1, `${w}×${h}: Element ${id} waagerecht in der Fläche`);
      }
      const u = await rect(p, r.u), s = 1280 > w ? w / 1280 : 1;
      assert.ok(Math.abs(f.b - u.b - (800 - 700 - 37) * s) < 12, 'Unten hält den Abstand zur Unterkante');
      const n = await rect(p, r.n);
      assert.ok(n.y >= f.b, 'Element unter der Fläche rückt mit (vh-Schub)');
    } finally { await p.close(); }
  }
});

test('ZUS-130 Anker von Hand: Oben, Mitte, Mitwachsen, Rechts; Häkchen aus = wie bisher', async () => {
  const r = await szene({ u: { av: 's' }, r: { av: 'o', ah: 'r' } });
  assert.match(r.css, new RegExp(`\\.pl-e${r.u}\\{[^}]*top:calc\\(calc\\(var\\(--u\\)\\*0\\) \\+ 100vh\\*0\\.875`), 'Mitwachsen: Anteil der Fensterhöhe');
  const p = await website(r.blocks, 1600, 400);
  try {
    const f = await rect(p, r.f), u = await rect(p, r.u), rr = await rect(p, r.r);
    assert.ok(Math.abs(u.y - 400 * 0.875) < 2, 'Mitwachsen: 87,5 % der Höhe');
    assert.ok(Math.abs(rr.y - 700) < 2, 'Oben: Abstand zur Oberkante bleibt (ragt bei sehr kleinem Fenster heraus)');
    assert.ok(Math.abs(f.r - rr.r - (1280 - 1220)) < 2, 'Rechts: Abstand zum rechten Rand der Fläche bleibt');
  } finally { await p.close(); }
  // Häkchen aus: Lage wie bisher relativ zur Szene
  await S((id) => { window.__sp.sel = id; window.__sp.renderAll(); }, r.m);
  await page.uncheck('#side [data-k="rf"]');
  const css = await S(() => window.__sp.buildCSS());
  assert.match(css, new RegExp(`\\.pl-e${r.m}\\{left:calc\\(var\\(--ox\\) \\+ var\\(--u\\)\\*140\\)!important;top:calc\\(var\\(--u\\)\\*380\\)!important`));
  assert.strictEqual(await S((id) => window.__sp.doc.els.find((e) => e.id === id).rf, r.m), '');
  await page.check('#side [data-k="rf"]');
  await waehle('av', 'o');
  assert.strictEqual(await S((id) => window.__sp.doc.els.find((e) => e.id === id).av, r.m), 'o');
  // bleibt beim Speichern und Laden erhalten
  const neu = await S((id) => { const s = window.__sp, d = s.cleanDoc(JSON.parse(JSON.stringify(s.doc))); return d.els.find((e) => e.id === id); }, r.m);
  assert.strictEqual(neu.av, 'o');
});

test('ZUS-130 Editor: Fläche verschieben nimmt Text mit, 100vh-Wert ändern zieht Text nach dem Anker nach', async () => {
  const r = await szene();
  const y = (id) => S((id) => window.__sp.doc.els.find((e) => e.id === id).d.y, id);
  await S(() => window.__sp.vhSetzen(600));
  assert.strictEqual(await y(r.u), 500, 'Unten rutscht mit der Unterkante hoch');
  assert.strictEqual(await y(r.o), 60, 'Oben bleibt');
  assert.ok(Math.abs((await y(r.m)) - 280) <= 1, 'Mitte bleibt mittig');
  await S(() => window.__sp.vhSetzen(800));
  assert.strictEqual(await y(r.u), 700);
  // kleine Fläche als eigener Rahmen: Y im Panel ändern nimmt den Text darauf mit
  const t = await S(() => { const s = window.__sp, e = s.mk('p', 920, 100); e.text = 'Auf Orange'; Object.assign(e.d, { x: 920, y: 100, w: 160, fs: 16 }); s.doc.els.push(e); s.commit(); s.renderAll(); return e.id; });
  assert.strictEqual(await S(([t]) => window.__sp.rahmenVon(window.__sp.doc.els.find((e) => e.id === t), 'd').id, [t]), r.k);
  await S((id) => { window.__sp.sel = id; window.__sp.renderAll(); }, r.k);
  await setze('g.y', 200);
  assert.strictEqual(await y(t), 220, 'Text wandert mit der Fläche');
  // Ziehen mit der Maus nimmt ihn ebenfalls mit
  const box = await page.locator(`.el[data-id="${r.k}"]`).boundingBox();
  await page.mouse.move(box.x + 10, box.y + box.height - 5); await page.mouse.down();
  await page.mouse.move(box.x + 10, box.y + box.height + 40, { steps: 4 }); await page.mouse.up();
  const dy = (await y(r.k)) - 200;
  assert.ok(dy > 0, 'Fläche wurde gezogen');
  assert.strictEqual(await y(t), 220 + dy, 'Text zieht mit');
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-130 Mobil: Text bleibt auch auf dem Handy in der 100vh-Fläche', async () => {
  const r = await szene();
  for (const h of [760, 560]) {
    const p = await website(r.blocks, 390, h);
    try {
      const f = await rect(p, r.f);
      for (const id of [r.o, r.m, r.u]) {
        const e = await rect(p, id);
        assert.ok(e.y >= f.y - 1 && e.b <= f.b + 1, `390×${h}: ${id} in der Fläche (${e.y}…${e.b} in ${f.y}…${f.b})`);
      }
    } finally { await p.close(); }
  }
});
