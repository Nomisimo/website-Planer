// ZUS-106: Text aus einer Fläche (oder einem Bild) ausstanzen. Im Editor und auf der Website (Export) scheint durch die
// Buchstaben durch, was hinter der Fläche liegt. Geprüft über die Pixel: Szene rot, Fläche grün, Text schwarz.
'use strict';
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const { editor, leer } = require('./hilfe');

let E, page;
before(async () => { E = await editor(); page = E.page; });
after(() => E && E.close());
beforeEach(() => leer(page));

// Szene rot, Fläche grün über die ganze Breite, große schwarze Überschrift darüber; ko = ausstanzen
const GRUEN = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="40"><rect width="100" height="40" fill="#00ff00"/></svg>');
const bau = (ko, mehr, bild) => page.evaluate(([ko, mehr, bild]) => {
  const S = window.__sp; S.doc.bg = '#ff0000'; S.doc.h = 2400;
  const b = S.mk(bild ? 'img' : 'box', 100, 100); Object.assign(b.d, { w: 1000, h: 400 }); b.st.bg = '#00ff00'; if (bild) b.src = bild;
  const h = S.mk('h', 150, 180); h.text = 'HOHLE WELT'; Object.assign(h.d, { w: 900, fs: 140 }); h.st.color = '#000000'; h.st.fw = 800;
  if (ko) h.ko = b.id;
  if (mehr) S.doc.pin = true;
  if (mehr) h.kf = [{ t: 0, o: 1, x: 0, y: 0, s: 1, r: 0, e: 0 }, { t: 1, o: 1, x: 120, y: 60, s: 0.8, r: 12, e: 0 }];
  S.doc.els.push(b, h); S.guess(); S.commit(); S.renderAll();
  return { b: b.id, h: h.id };
}, [ko, mehr, bild]);

// Pixel eines Bildschirmfotos zählen: rot (Szene scheint durch), grün (Fläche), schwarz (Text)
async function zaehle(p, clip) {
  const buf = await p.screenshot({ clip });
  return page.evaluate(async (b64) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
    const n = { rot: 0, gruen: 0, schwarz: 0 };
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, bl] = [d[i], d[i + 1], d[i + 2]];
      if (r > 200 && g < 60 && bl < 60) n.rot++; else if (g > 200 && r < 60 && bl < 60) n.gruen++; else if (r < 50 && g < 50 && bl < 50) n.schwarz++;
    }
    return n;
  }, buf.toString('base64'));
}

test('ZUS-106 Panel: Text bietet Fläche dahinter zum Ausstanzen an, Auswahl wird gespeichert', async () => {
  const { b, h } = await bau(false);
  await page.evaluate((h) => { window.__sp.sel = h; window.__sp.renderAll(); }, h);
  const sel = page.locator('#side select[data-k="ko"]');
  assert.strictEqual(await sel.count(), 1, 'Auswahl „Text ausstanzen aus“ da');
  const opts = await sel.locator('option').evaluateAll((o) => o.map((x) => x.value));
  assert.deepStrictEqual(opts, ['', b]);
  await sel.selectOption(b);
  assert.strictEqual(await page.evaluate((h) => window.__sp.doc.els.find((e) => e.id === h).ko, h), b);
  // bleibt beim Laden (cleanDoc) erhalten, ungültige Ziele fallen im Export weg
  const d = await page.evaluate(() => window.__sp.cleanDoc(JSON.parse(JSON.stringify(window.__sp.doc))));
  assert.strictEqual(d.els.find((e) => e.id === h).ko, b);
  assert.deepStrictEqual(await page.evaluate(() => window.__sp.pack().ko), { [h]: b });
  // Fläche über den Text legen: dann kein gültiges Ziel mehr
  await page.evaluate(() => { const S = window.__sp; S.doc.els.reverse(); S.renderAll(); });
  assert.strictEqual(await page.evaluate(() => window.__sp.pack().ko), undefined);
  await sel.count();
  assert.deepStrictEqual(E.fehler, []);
});

test('ZUS-106 Editor: Text stanzt ein Loch in die Fläche, die Szene scheint durch', async () => {
  const { b } = await bau(false);
  const clip = await page.locator(`.el[data-id="${b}"]`).boundingBox();
  const ohne = await zaehle(page, clip);
  assert.ok(ohne.schwarz > 500 && ohne.rot === 0, 'ohne Ausstanzen: schwarzer Text auf Grün ' + JSON.stringify(ohne));
  await page.evaluate(() => { const S = window.__sp; S.doc.els[1].ko = S.doc.els[0].id; S.renderAll(); });
  const mit = await zaehle(page, clip);
  assert.ok(mit.rot > ohne.schwarz * 0.6, 'Loch zeigt die rote Szene ' + JSON.stringify(mit));
  assert.ok(mit.schwarz < ohne.schwarz * 0.05, 'Text selbst ist unsichtbar ' + JSON.stringify(mit));
  assert.ok(mit.gruen > ohne.gruen * 0.8, 'Rest der Fläche bleibt grün');
  // ausschalten stellt alles wieder her
  await page.evaluate(() => { const S = window.__sp; delete S.doc.els[1].ko; S.renderAll(); });
  const zurueck = await zaehle(page, clip);
  assert.ok(zurueck.rot === 0 && zurueck.schwarz > ohne.schwarz * 0.9, JSON.stringify(zurueck));
  assert.deepStrictEqual(E.fehler, []);
});

async function exportSeite(blocks, vorher = '') {
  const p = await E.ctx.newPage();
  await p.setViewportSize({ width: 1280, height: 800 });
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
  await p.setContent(`<!DOCTYPE html><html><head><style>body{margin:0;font-family:sans-serif}</style><script>${vorher}</script></head><body>${blocks}<div style="height:2000px"></div></body></html>`);
  await p.waitForTimeout(150);
  return { p, fehler };
}

test('ZUS-106 Website: Loch im Export, folgt Bewegung, Drehung und Größe des Textes beim Scrollen', async () => {
  const { b, h } = await bau(true, true);
  const blocks = await page.evaluate(() => window.__sp.buildBlocks());
  assert.ok(blocks.includes('function plKo'), 'Laufzeit enthält plKo');
  assert.ok(/"ko":\{"\w+":"\w+"\}/.test(blocks), 'Daten nennen Text und Fläche');
  const { p, fehler } = await exportSeite(blocks);
  const clip = await p.locator(`.pl-e${b}`).boundingBox();
  const stand = async () => ({ px: await zaehle(p, clip), m: await p.evaluate(() => document.querySelector('.pl-scene mask g').getAttribute('transform')),
    fill: await p.evaluate((h) => getComputedStyle(document.querySelector('.pl-e' + h)).webkitTextFillColor, h) });
  const a = await stand();
  assert.ok(a.px.rot > 2000 && a.px.schwarz < a.px.rot * 0.05, 'Loch am Anfang ' + JSON.stringify(a.px));
  assert.strictEqual(a.fill, 'rgba(0, 0, 0, 0)');
  // der Text bleibt im Dokument (Suchmaschinen, Screenreader)
  assert.strictEqual(await p.locator(`.pl-e${h}`).innerText(), 'HOHLE WELT');
  await p.evaluate(() => scrollTo(0, 700));
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const z = await stand();
  assert.notStrictEqual(z.m, a.m, 'Maske folgt dem Text');
  const clip2 = await p.locator(`.pl-e${b}`).boundingBox();
  const z2 = await zaehle(p, clip2);
  assert.ok(z2.rot > 1000 && z2.schwarz < z2.rot * 0.05, 'Loch auch gedreht und verschoben ' + JSON.stringify(z2));
  // gedrehtes Loch liegt genau dort, wo der Text ohne Ausstanzen stünde: Schwerpunkt der roten Pixel = Schwerpunkt des schwarzen Textes
  const schwerpunkt = async (farbe) => page.evaluate(async ([b64, farbe]) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let sx = 0, sy = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const ok = farbe === 'rot' ? d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60 : d[i] < 50 && d[i + 1] < 50 && d[i + 2] < 50;
      if (ok) { const k = i / 4; sx += k % c.width; sy += Math.floor(k / c.width); n++; }
    }
    return [sx / n, sy / n, n];
  }, [(await p.screenshot({ clip: clip2 })).toString('base64'), farbe]);
  const loch = await schwerpunkt('rot');
  await p.evaluate(([b, h]) => { document.querySelector('.pl-e' + b).style.removeProperty('mask'); document.querySelector('.pl-e' + b).style.removeProperty('-webkit-mask'); document.querySelector('.pl-e' + h).style.removeProperty('-webkit-text-fill-color'); }, [b, h]);
  const text = await schwerpunkt('schwarz');
  if (process.env.KO_BILD) await p.screenshot({ path: '/tmp/ko/web2.png' });
  assert.ok(Math.abs(loch[0] - text[0]) < 3 && Math.abs(loch[1] - text[1]) < 3, `Loch bei ${loch}, Text bei ${text}`);
  assert.ok(Math.abs(loch[2] - text[2]) < text[2] * 0.1, `Fläche des Lochs ${loch[2]} wie die des Textes ${text[2]}`);
  assert.deepStrictEqual(fehler, []);
  await p.close();
});

test('ZUS-106 Website: Bild als Ziel', async () => {
  const { b } = await bau(true, false, GRUEN);
  assert.strictEqual(Object.keys(await page.evaluate(() => window.__sp.pack().ko)).length, 1, 'Bild ist gültiges Ziel');
  const { p, fehler } = await exportSeite(await page.evaluate(() => window.__sp.buildBlocks()));
  const n = await zaehle(p, await p.locator(`.pl-e${b}`).boundingBox());
  assert.ok(n.rot > 2000 && n.schwarz < n.rot * 0.05, 'Loch im Bild ' + JSON.stringify(n));
  assert.deepStrictEqual(fehler, []);
  await p.close();
});

for (const bild of [false, true]) test(`ZUS-106 Website: Handy-Ansicht stanzt ebenso (${bild ? 'Bild' : 'Fläche'} bleibt hinter dem Text)`, async () => {
  const { b } = await bau(true, false, bild ? GRUEN : null);
  const { p, fehler } = await exportSeite(await page.evaluate(() => window.__sp.buildBlocks()));
  await p.setViewportSize({ width: 390, height: 760 });
  await p.waitForTimeout(150);
  const n = await zaehle(p, await p.locator(`.pl-e${b}`).boundingBox());
  assert.ok(n.rot > 300 && n.schwarz < n.rot * 0.05, 'Handy: Loch ' + JSON.stringify(n));
  assert.deepStrictEqual(fehler, []);
  await p.close();
});

// Safari wendet url(#…) an HTML nicht an: dort kommt die Maske als SVG-Bild (window.plKoBild erzwingt das hier in Chromium)
test('ZUS-106 Website: Maske als Bild (Weg für Safari) stanzt ebenso und folgt dem Text', async () => {
  const { b } = await bau(true, true);
  const { p, fehler } = await exportSeite(await page.evaluate(() => window.__sp.buildBlocks()), 'window.plKoBild=1');
  const clip = await p.locator(`.pl-e${b}`).boundingBox();
  const a = await zaehle(p, clip);
  const bild = await p.evaluate((b) => document.querySelector('.pl-e' + b).style.getPropertyValue('-webkit-mask-image'), b);
  assert.ok(bild.startsWith('url("data:image/svg+xml'), 'Maske als Bild: ' + bild.slice(0, 40));
  assert.ok(a.rot > 2000 && a.schwarz < a.rot * 0.05, 'Loch ' + JSON.stringify(a));
  await p.evaluate(() => scrollTo(0, 700));
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const bild2 = await p.evaluate((b) => document.querySelector('.pl-e' + b).style.getPropertyValue('-webkit-mask-image'), b);
  assert.notStrictEqual(bild2, bild, 'Maske folgt dem Text');
  const z = await zaehle(p, await p.locator(`.pl-e${b}`).boundingBox());
  assert.ok(z.rot > 1000 && z.schwarz < z.rot * 0.05, 'Loch nach dem Scrollen ' + JSON.stringify(z));
  assert.deepStrictEqual(fehler, []);
  await p.close();
});
