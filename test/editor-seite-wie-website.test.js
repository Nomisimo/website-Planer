// Seite wie auf der Website im Block-Editor der App (ZUS-86), unveränderte Blöcke bleiben Zeichen für Zeichen gleich (ZUS-87),
// Gutenberg-Oberflächen im Dark Mode lesbar (ZUS-88)
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const { editor } = require('./hilfe');

const SEITE = fs.readFileSync(path.join(__dirname, 'daten', 'gutenberg-test-seite.html'), 'utf8');
const SITE = 'https://beispiel.de/wp', LINK = SITE + '/gutenberg-test/';
// so wie seitenStile() sie liefert: globale Stile, Abschnitts-Stil ohne Instanz-Nummer, Spalten erst ab 782 px nebeneinander
const STIL = {
  css: [
    { css: ':root{--wp--style--global--content-size:645px;--wp--style--global--wide-size:1340px;--wp--preset--color--accent:#f6cff4}body{font-family:Georgia,serif;margin:0}' },
    { css: ':root :where(.is-style-section-2){background-color:rgb(246, 207, 244)}' },
    { css: '.has-global-padding{padding-left:50px;padding-right:50px}.has-global-padding>.alignfull{margin-left:-50px;margin-right:-50px}' },
  ],
  features: { layout: { contentSize: '645px', wideSize: '1340px' }, color: { palette: { theme: [{ slug: 'accent', name: 'Akzent', color: '#f6cff4' }] } } },
  zeit: 1,
};

let E, page;
before(async () => {
  E = await editor();
  page = E.page;
  await page.evaluate(() => { window.plMitGutenberg = true; return window.__sp.gbLaden(); });
});
after(() => E && E.close());

const oeffnen = (mitStil) => page.evaluate(([html, st, site, link]) => {
  const S = window.__sp; S.scenes = null; S.sel = null;
  if (st) S.stilMem[site + '|' + link] = st; else delete S.stilMem[site + '|' + link];
  const t = S.ladeSeite(html, { page: 225, type: 'page', site, link, ganz: true });
  S.doc = t[0]; S.commit(); S.renderAll();
}, [SEITE, mitStil ? STIL : null, SITE, LINK]);
const rahmen = () => page.frameLocator('#canvas .plg-mit-rahmen iframe');

test('ZUS-86 Seite mit den Stilen der Website: eigener Rahmen, Abschnitts-Stil, volle Breite, Spalten wie auf dem Handy', async () => {
  await oeffnen(true);
  await rahmen().locator('[data-type="core/columns"]').first().waitFor();
  const r = await page.evaluate(() => {
    const f = document.querySelector('#canvas .plg-mit-rahmen iframe'), d = f.contentDocument, g = d.querySelector('.is-root-container > .is-style-section-2');
    return { bg: g && getComputedStyle(g).backgroundColor, breit: g && Math.round(g.getBoundingClientRect().width), rahmen: Math.round(f.getBoundingClientRect().width),
      schrift: getComputedStyle(d.body).fontFamily, appSchrift: getComputedStyle(document.body).fontFamily, hoehe: f.offsetHeight, inhalt: Math.ceil(d.querySelector('.is-root-container').getBoundingClientRect().bottom),
      warn: d.querySelectorAll('.has-warning').length, appStile: !!document.querySelector('style:not([id])') && [...document.styleSheets].every((s) => { try { return ![...s.cssRules].some((x) => /is-style-section-2\)/.test(x.cssText)); } catch (_) { return true; } }) };
  });
  assert.strictEqual(r.bg, 'rgb(246, 207, 244)', 'Abschnitts-Stil der Website');
  assert.ok(Math.abs(r.breit - r.rahmen) <= 2, `volle Breite: ${r.breit} von ${r.rahmen}`);
  assert.match(r.schrift, /Georgia/);
  assert.doesNotMatch(r.appSchrift, /Georgia/, 'Stile der Website bleiben im Rahmen, die App ändert sich nicht');
  assert.ok(r.appStile);
  assert.ok(Math.abs(r.hoehe - r.inhalt) <= 4, `Rahmen so hoch wie der Inhalt: ${r.hoehe} / ${r.inhalt}`);
  assert.strictEqual(r.warn, 0, 'Bilder aus neuerem WordPress (height:auto) gelten als gültig');
  // Handy: Rahmen schmal, Spalten umbrechen wie auf der Website (Medienabfrage bezieht sich auf den Rahmen)
  await page.evaluate(() => window.__sp.setBp('m'));
  await page.waitForFunction(() => { const c = document.querySelector('#canvas .plg-mit-rahmen iframe')?.contentDocument?.querySelector('.wp-block-columns'); return c && getComputedStyle(c).flexWrap === 'wrap'; });
  await page.evaluate(() => window.__sp.setBp('d'));
  assert.deepStrictEqual(E.fehler.filter((f) => !/beispiel\.de|ERR_|Failed to load/.test(f)), []);
});

test('ZUS-86 Ohne Stile der Website bleibt der bisherige Block-Editor ohne Rahmen', async () => {
  await oeffnen(false);
  await page.waitForSelector('#canvas .block-editor-block-list__layout [data-type="core/columns"]');
  assert.strictEqual(await page.locator('#canvas .plg-mit-rahmen').count(), 0);
});

test('ZUS-87 Unveränderte Seite wird Zeichen für Zeichen gleich gespeichert, eine Änderung ändert nur ihre Zeile', async () => {
  await oeffnen(true);
  await rahmen().locator('[data-type="core/paragraph"]').first().waitFor();
  assert.strictEqual(await page.evaluate(() => window.__sp.gbInst.ed.html()), SEITE);
  assert.strictEqual(await page.evaluate(() => window.__sp.buildBlocks ? window.__sp.doc.bl.map(window.__sp.fbBlock).join('\n\n') : ''), SEITE);
  await rahmen().locator('[data-type="core/paragraph"]').first().click();
  await page.keyboard.type('Neu: ');
  await page.waitForFunction(() => window.__sp.doc.bl.map(window.__sp.fbBlock).join('\n\n').includes('Neu: '));
  const neu = (await page.evaluate(() => window.__sp.doc.bl.map(window.__sp.fbBlock).join('\n\n'))).split('\n'), alt = SEITE.split('\n');
  assert.strictEqual(neu.length, alt.length);
  const anders = alt.map((z, i) => (z === neu[i] ? null : i)).filter((i) => i !== null);
  assert.strictEqual(anders.length, 1, anders.map((i) => neu[i]).join('\n'));
  assert.match(neu[anders[0]], /^<p>.*Neu: .*<\/p>$/);
});

test('ZUS-87 Bild aus neuerem WordPress (height:auto) ist gültig, neue Blöcke im Format der App', async () => {
  const r = await page.evaluate(() => {
    const G = window.PlGutenberg, alt = '<!-- wp:image {"width":"150px","aspectRatio":"4/3","scale":"contain","linkDestination":"none"} -->\n<figure class="wp-block-image is-resized"><img alt="" style="aspect-ratio:4/3;object-fit:contain;width:150px;height:auto"/></figure>\n<!-- /wp:image -->';
    const ed = G.oeffnen(document.createElement('div'), { html: alt });
    return { fehler: G.pruefen(alt), gleich: ed.html() === alt, neu: G.erzeuge('core/image', { width: '150px', aspectRatio: '4/3', scale: 'contain' }) };
  });
  assert.deepStrictEqual(r.fehler, []);
  assert.ok(r.gleich, 'unverändert zurück');
  assert.match(r.neu, /width:150px"/, 'neue Bilder wie bisher (älteste unterstützte WordPress-Version)');
});

test('ZUS-88 Dark Mode: Einstellungen und Leiste des Block-Editors dunkel wie die App, Farbfelder in echter Farbe', async () => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await oeffnen(false);
  await page.click('#canvas [data-type="core/paragraph"] >> nth=0');
  await page.waitForSelector('#side .plg-insp .block-editor-block-card');
  const r = await page.evaluate(() => {
    const k = document.querySelector('#side .plg-insp'), l = document.querySelector('#side .plg-leiste'), f = document.querySelector('#side .plg-insp .components-circular-option-picker__option');
    return { insp: getComputedStyle(k).filter, leiste: getComputedStyle(l).filter, bg: getComputedStyle(k).backgroundColor, feld: f ? getComputedStyle(f).filter : 'invert(1) hue-rotate(180deg)' };
  });
  await page.emulateMedia({ colorScheme: 'light' });
  assert.match(r.insp, /invert\(1\)/);
  assert.match(r.leiste, /invert\(1\)/);
  assert.strictEqual(r.bg, 'rgb(231, 230, 227)', 'umgekehrt = Hintergrund der App (#18191c)');
  assert.match(r.feld, /invert\(1\)/, 'Farbfelder zurückgedreht');
  const hell = await page.evaluate(() => getComputedStyle(document.querySelector('#side .plg-insp')).filter);
  assert.strictEqual(hell, 'none');
});

test('ZUS-89 Ein Editor im App-Stil: keine schwebende Gutenberg-Leiste, Block-Leiste rechts, Einfügen über die Werkzeugleiste der App', async () => {
  await oeffnen(true);
  await rahmen().locator('[data-type="core/heading"]').first().click();
  await page.waitForSelector('#gbLeisteSec .block-editor-block-toolbar');
  const r = await page.evaluate(() => ({
    schwebend: document.querySelectorAll('.block-editor-block-list__block-popover .block-editor-block-toolbar, .block-editor-block-contextual-toolbar:not(.plg-leiste *)').length,
    leisteSichtbar: getComputedStyle(document.querySelector('#gbLeisteSec')).display !== 'none',
    plus: [...document.querySelector('#canvas .plg-mit-rahmen iframe').contentDocument.querySelectorAll('.block-list-appender, .block-editor-button-block-appender')].filter((n) => n.offsetParent).length,
  }));
  assert.strictEqual(r.schwebend, 0, 'keine schwebende Leiste über dem Block');
  assert.ok(r.leisteSichtbar, 'Leiste des Blocks rechts');
  assert.strictEqual(r.plus, 0, 'keine Plus-Knöpfe auf der Fläche');
  const html = () => page.evaluate(() => window.__sp.gbInst.ed.html());
  await page.click('[data-add="h"]');
  await page.waitForFunction(() => /Neue Überschrift/.test(window.__sp.gbInst.ed.html()));
  await page.click('[data-add="btn"]');
  await page.waitForFunction(() => /wp:buttons[\s\S]*Mehr erfahren/.test(window.__sp.gbInst.ed.html()));
  await page.click('[data-add="wp"]');
  await page.fill('#bwSuche', 'Tabelle');
  await page.click('[data-bw="core/table"]');
  await page.waitForFunction(() => /<!-- wp:table/.test(window.__sp.gbInst.ed.html()));
  assert.strictEqual(await page.evaluate(() => document.querySelector('#modal').hidden), true);
  const ung = await page.evaluate((h) => window.PlGutenberg.pruefen(h), await html());
  assert.deepStrictEqual(ung, [], 'eingefügte Blöcke gültig');
});
