// Bilder und Videos für die Anleitung im README neu aufnehmen.
// Alle:   xvfb-run -a node tools/readme/aufnahmen.js
// Einzeln: xvfb-run -a node tools/readme/aufnahmen.js ueberblick keyframes
// Ergebnis: docs/bilder/*.png (hell und -dunkel) und docs/bilder/*.gif
'use strict';
const { app, aufnahme } = require('./werkzeug');

const THEMES = [['light', ''], ['dark', '-dunkel']];
const MARKER_HH = 'ghxqb', BAYERN = 'g99lx';

const SZENEN = {};

// Editor mit dem Beispiel Deutschlandkarte, Marker Hamburg mit gewähltem Keyframe
SZENEN.ueberblick = async () => {
  for (const [theme, s] of THEMES) {
    const A = await app({ theme });
    await A.beispiel();
    await A.w.click('#zmFit');
    await A.w.click(`.kf[data-id="${MARKER_HH}"][data-i="1"]`);
    await A.warte(400);
    await A.foto('editor' + s);
    // Keyframe-Felder rechts mit der Auswahl „+ Eigenschaft“
    await A.w.click('[data-act="kpMenu"]');
    await A.w.evaluate(() => document.querySelector('#kfSec').scrollIntoView({ block: 'start' }));
    await A.warte(300);
    await A.foto('keyframe' + s);
    await A.close();
  }
};

// Ansichten Tablet und Mobil (automatisch aus Desktop abgeleitet)
SZENEN.ansichten = async () => {
  for (const [theme, s] of THEMES) {
    const A = await app({ theme });
    await A.beispiel();
    await A.w.evaluate(() => window.__sp.setP(0.5));
    for (const [bp, n] of [['#bpT', 'tablet'], ['#bpM', 'mobil']]) {
      await A.w.click(bp); await A.w.evaluate((m) => window.__sp.setZoomF(m ? 60 : 0), bp === '#bpM'); await A.warte(500);
      await A.foto(n + s);
    }
    await A.close();
  }
};

// Seite: Szene anheften, Scrolldauer, Lineal
SZENEN.anheften = async () => {
  for (const [theme, s] of THEMES) {
    const A = await app({ theme });
    await A.beispiel();
    await A.menu('lineal');
    await A.w.evaluate(() => window.__sp.setP(0.12));
    await A.w.click('#zmFit'); await A.warte(500);
    await A.foto('anheften' + s);
    await A.close();
  }
};

// Vorschau wie auf der Website
SZENEN.vorschau = async () => {
  for (const [theme, s] of THEMES) {
    const A = await app({ theme });
    await A.beispiel();
    await A.w.click('#openPv'); await A.warte(1200);
    await A.w.evaluate(() => { const p = document.querySelector('#pvs'); p.scrollTop = 2400; p.dispatchEvent(new Event('scroll')); });
    await A.warte(800);
    await A.foto('vorschau' + s);
    await A.close();
  }
};

// Seiten für das nachgebaute WordPress: Entwürfe bekommen ihr Vorschaubild aus der Vorschau der App
const SEITEN = {
  7: ['Startseite', 'draft', '<!-- wp:cover {"customOverlayColor":"#1f3b33","isDark":true} -->\n<div class="wp-block-cover is-dark"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-100 has-background-dim" style="background-color:#1f3b33"></span><div class="wp-block-cover__inner-container"><!-- wp:heading {"level":1} -->\n<h1 class="wp-block-heading">Willkommen bei Atelier Nord</h1>\n<!-- /wp:heading --></div></div>\n<!-- /wp:cover -->\n\n<!-- wp:paragraph -->\n<p>Tassen, Schalen und Vasen aus kleinen Serien.</p>\n<!-- /wp:paragraph -->', '2026-12-04T10:12:00'],
  8: ['Über uns', 'draft', '<!-- wp:heading -->\n<h2 class="wp-block-heading">Wer wir sind</h2>\n<!-- /wp:heading -->\n\n<!-- wp:paragraph -->\n<p>Drei Leute, eine Werkstatt am Hafen. Seit 2014 drehen wir jedes Stück von Hand.</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:buttons -->\n<div class="wp-block-buttons"><!-- wp:button -->\n<div class="wp-block-button"><a class="wp-block-button__link wp-element-button">Team kennenlernen</a></div>\n<!-- /wp:button --></div>\n<!-- /wp:buttons -->', '2026-12-06T16:40:00'],
  11: ['Kontakt', 'draft', '<!-- wp:heading -->\n<h2 class="wp-block-heading">Schreib uns</h2>\n<!-- /wp:heading -->\n\n<!-- wp:paragraph -->\n<p>Hafenstraße 14, Kiel. Donnerstag bis Samstag, 11 bis 18 Uhr.</p>\n<!-- /wp:paragraph -->', '2026-11-28T09:05:00'],
};
async function mitWordPress(theme) {
  const A = await app({ theme, wordpress: true });
  for (const [id, [titel, status, raw, mod]] of Object.entries(SEITEN)) {
    A.wp.pages[id] = { id: +id, title: { raw: titel }, status, link: A.wp.url + '/?page_id=' + id, parent: 0, menu_order: 0, date: mod, modified_gmt: mod, content: { raw } };
  }
  await A.app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 0 }); });
  await A.beispiel();
  await A.menu('wp');
  await A.w.fill('#wpUrl', A.wp.url); await A.w.fill('#wpUser', 'anna'); await A.w.fill('#wpPass', 'abcd abcd abcd abcd');
  await A.w.click('#wpGo'); await A.w.waitForSelector('#wpList [data-pull="7"]');
  return A;
}

// WordPress verbinden und senden, Startbildschirm, Speichern-Dialog
SZENEN.wordpress = async () => {
  for (const [theme, s] of THEMES) {
    const A = await mitWordPress(theme);
    await A.w.click('#wpNew');
    await A.w.waitForFunction(() => window.__sp.doc.wp && window.__sp.doc.wp.page, null, { timeout: 30000 });
    await A.warte(800);
    await A.foto('wordpress' + s);
    await A.w.click('#mClose');
    await A.menu('start');
    await A.w.waitForSelector('#stWeb .stp');
    await A.w.waitForFunction(() => [...document.querySelectorAll('#stWeb .stp img')].filter((i) => !i.hidden).length >= 4, null, { timeout: 60000 }).catch(() => {});
    await A.warte(600);
    await A.foto('startbildschirm' + s);
    await A.w.click('#stWeb .stp:has-text("Deutschlandkarte")');
    await A.w.waitForFunction(() => !document.querySelector('#start'));
    await A.w.evaluate(() => window.__sp.setP(0.6));
    await A.w.evaluate(() => window.__sp.cmd('speichern'));
    await A.warte(600);
    await A.foto('speichern' + s);
    await A.close();
  }
};

// Fenster „Blöcke bauen“: eigener Block aus einer Vorlage, Teil mit Keyframes
async function bloeckeFenster(A) {
  const neu = A.app.waitForEvent('window');
  await A.app.evaluate(({ Menu }) => {
    const such = (m) => { for (const i of m.items) { if (/Blöcke bauen/.test(i.label)) return i; if (i.submenu) { const r = such(i.submenu); if (r) return r; } } return null; };
    such(Menu.getApplicationMenu()).click();
  });
  const B = await neu;
  await B.waitForFunction(() => window.__bloecke);
  await A.overlay(B);
  return B;
}
SZENEN.bloecke = async () => {
  for (const [theme, s] of [THEMES[0]]) { // das Fenster ist immer hell
    const A = await app({ theme });
    const B = await bloeckeFenster(A);
    await B.selectOption('#vorlage', 'zeitstrahl'); await B.click('#neu');
    await B.waitForFunction(() => document.querySelector('#vorschau').contentDocument.querySelector('.plb'));
    await B.waitForTimeout(500);
    await A.foto('bloecke-bauen' + s, B);
    await A.close();
  }
};

// WordPress-Seite mit normalen Blöcken (Fluss), Block gewählt, Einstellungen rechts im Stil der App
SZENEN.fluss = async () => {
  for (const [theme, s] of THEMES) {
    const A = await mitWordPress(theme);
    await A.w.click('#mClose');
    await A.menu('start');
    await A.w.waitForSelector('#stWeb .stp');
    await A.w.click('#stWeb .stp:has-text("Über uns")');
    await A.w.waitForFunction(() => !document.querySelector('#start'));
    await A.warte(2500);
    const b = A.w.locator('#canvas h2, #stage h2').first();
    if (await b.count()) { await b.click(); await A.warte(600); }
    await A.foto('fluss' + s);
    await A.close();
  }
};

// Eigene Handy-Keyframes: Häkchen „Keyframes vom Desktop übernehmen“ (Beispiel Atelier Nord, nicht angeheftet)
SZENEN.mobil = async () => {
  for (const [theme, s] of THEMES) {
    const A = await app({ theme });
    await A.w.click('#bpM'); await A.warte(300);
    await A.w.evaluate(() => window.__sp.setZoomF(60));
    await A.w.click('.tn[data-id]:has-text("Keramik")'); await A.warte(300);
    await A.w.click('[data-k="kfmAuto"]'); await A.warte(300);
    await A.w.evaluate(() => document.querySelector('[data-k="kfmAuto"]').scrollIntoView({ block: 'center' }));
    await A.warte(300);
    await A.foto('mobil-keyframes' + s);
    await A.close();
  }
};

// ---------- kurze Videos (GIF) ----------
// Punkt auf dem Lineal der Timeline für einen Anteil 0..1
async function lineal(A, t) {
  const b = await A.w.locator('#tlg .ruler').boundingBox();
  return [b.x + 8 + t * (b.width - 16), b.y + b.height / 2];
}
async function zieheMaus(A, [x1, y1], [x2, y2], schritte = 30, pause = 12) {
  await A.hin(x1, y1); await A.w.mouse.down();
  for (let i = 1; i <= schritte; i++) { await A.w.mouse.move(x1 + (x2 - x1) * i / schritte, y1 + (y2 - y1) * i / schritte); await A.warte(pause); }
  await A.w.mouse.up();
}

// SVG importieren: die Karte zerfällt in Teile
SZENEN.svgGif = async () => {
  const A = await app();
  await A.menu('new'); await A.warte(300);
  await A.w.evaluate(() => window.__sp.setZoomF(0));
  await A.zeiger(true); await A.hin(700, 400, 2);
  const R = await aufnahme(A.w);
  await A.text('SVG in der Werkzeugleiste wählen', 'Jede Form im SVG wird ein eigenes Element');
  await A.warte(700);
  await A.klick('[data-add="svg"]').catch(() => {});
  await A.w.setInputFiles('#svgFile', require('path').join(__dirname, '..', '..', 'docs', 'beispiele', 'deutschland-bundeslaender.svg'));
  await A.warte(1200);
  await A.text('21 Teile, zusammen ausgewählt als Gruppe', 'In der Timeline hat jedes Bundesland eine eigene Zeile');
  await A.hin(760, 520); await A.warte(1800);
  await R.stopp('svg-import');
  await A.close();
};

// Keyframes setzen: Abspielkopf, K, Element ziehen, Abspielkopf ziehen
SZENEN.keyframesGif = async () => {
  const A = await app();
  await A.menu('new'); await A.warte(300);
  await A.w.click('[data-add="h"]'); await A.warte(300);
  await A.w.evaluate(() => { const S = window.__sp, e = S.doc.els.at(-1); e.text = 'Hallo Scroll'; e.d.x = 160; e.d.y = 200; S.doc.pin = true; S.commit(); S.renderAll(); S.setZoomF(0); });
  await A.zeiger(true); await A.hin(600, 500, 2);
  const R = await aufnahme(A.w);
  await A.text('1. Abspielkopf auf 0 px, K drücken', 'Der erste Keyframe hält die Ausgangslage fest');
  await A.hin(...(await lineal(A, 0.02))); await A.w.mouse.click(...(await lineal(A, 0.02)));
  await A.warte(400); await A.w.keyboard.press('k'); await A.warte(1200);
  await A.text('2. Abspielkopf weiter, wieder K', 'Der neue Keyframe ist gleich ausgewählt');
  const p2 = await lineal(A, 0.3); await A.hin(...p2); await A.w.mouse.click(...p2);
  await A.warte(400); await A.w.keyboard.press('k'); await A.warte(1000);
  await A.text('3. Element ziehen', 'Die Änderung landet im gewählten Keyframe');
  const id = await A.w.evaluate(() => window.__sp.doc.els.at(-1).id);
  const h = await A.w.locator(`.el[data-id="${id}"]`).boundingBox();
  await zieheMaus(A, [h.x + h.width / 2, h.y + h.height / 2], [h.x + h.width / 2 + 220, h.y + h.height / 2 + 160]);
  await A.warte(800);
  await A.text('4. Abspielkopf ziehen: so läuft es beim Scrollen');
  await zieheMaus(A, await lineal(A, 0.3), await lineal(A, 0.0), 40, 20);
  await zieheMaus(A, await lineal(A, 0.0), await lineal(A, 0.35), 40, 20);
  await A.warte(1000);
  await R.stopp('keyframes-setzen');
  await A.close();
};

// Ergebnis: die Deutschlandkarte in der Vorschau durchscrollen
SZENEN.karteGif = async () => {
  const A = await app();
  await A.beispiel();
  await A.w.click('#openPv'); await A.warte(1500);
  const R = await aufnahme(A.w);
  for (let y = 0; y <= 5200; y += 30) {
    await A.w.evaluate((y) => { const p = document.querySelector('#pvs'); p.scrollTop = y; p.dispatchEvent(new Event('scroll')); }, y);
    await A.warte(30);
  }
  await A.warte(1200);
  await R.stopp('deutschlandkarte', { breite: 800, fps: 15 });
  await A.close();
};

// Ansichten wechseln: Desktop, Tablet, Mobil
SZENEN.ansichtenGif = async () => {
  const A = await app();
  await A.beispiel();
  await A.w.evaluate(() => window.__sp.setP(0.5));
  await A.zeiger(true); await A.hin(900, 300, 2);
  const R = await aufnahme(A.w);
  await A.text('Tablet und Mobil rechnet die App aus dem Desktop');
  for (const bp of ['#bpT', '#bpM', '#bpD']) {
    await A.klick(bp); await A.w.evaluate((m) => window.__sp.setZoomF(m ? 60 : 0), bp === '#bpM'); await A.warte(1600);
  }
  await R.stopp('ansichten');
  await A.close();
};

const nur = process.argv.slice(2);
(async () => {
  for (const [name, f] of Object.entries(SZENEN)) {
    if (nur.length && !nur.includes(name)) continue;
    const t = Date.now();
    await f();
    console.log(`${name}: fertig in ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
})().catch((e) => { console.error(e); process.exit(1); });
