// Stile der Website für den Block-Editor der App (ZUS-86): wp.js seitenStile() mit nachgebautem fetch
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { seitenStile } = require('../wp');

const SITE = 'https://beispiel.de/wp';
function fetchMit(seiten) {
  const abrufe = [];
  const f = async (url, opt) => { abrufe.push({ url, opt }); const s = seiten[url]; return { ok: !!s, status: s ? 200 : 404, text: async () => s || 'nicht da' }; };
  return { f, abrufe };
}
const HTML = `<!DOCTYPE html><html><head>
<link rel='stylesheet' id='admin-bar-css' href='${SITE}/wp-includes/css/admin-bar.min.css' media='all' />
<link rel='stylesheet' id='theme-css' href='${SITE}/wp-content/themes/t/style.css?ver=1&amp;x=2' media='all' />
<link rel='stylesheet' id='fremd-css' href='https://fonts.example.com/css?family=X' media='all' />
<link rel='stylesheet' id='druck-css' href='${SITE}/druck.css' media='print' />
<link rel='stylesheet' id='schmal-css' href='${SITE}/schmal.css' media='(max-width: 600px)' />
<style id="global-styles-inline-css">:root{--wp--preset--color--base:#fff}body{background:var(--wp--preset--color--base)}</style>
<style id="block-style-variation-styles-inline-css">:root :where(.is-style-section-2--3){background-color:#f6cff4}:root :where(.is-style-section-2--3 a){color:red}</style>
<style id="admin-bar-inline-css">html{margin-top:32px}</style>
<style id="fonts">@font-face{font-family:M;src:url('../wp-content/themes/t/m.woff2') format('woff2')}</style>
</head><body><div class="x"><style>.aus-dem-inhalt{color:red}</style></div>
<style id="core-block-supports-inline-css">.wp-container-1{gap:1px}</style>
<style id="spaet-inline-css">.spaet{color:blue}</style>
</body></html>`;

test('ZUS-86 Stile der Website: Reihenfolge, nur eigene Dateien, Adressen absolut, Abschnitts-Stile ohne Instanz-Nummer', async () => {
  const { f, abrufe } = fetchMit({
    [SITE + '/seite/']: HTML,
    [SITE + '/wp-content/themes/t/style.css?ver=1&x=2']: '.logo{background:url(img/logo.png)}@import "teil.css";',
    [SITE + '/schmal.css']: '.s{display:none}',
  });
  const r = await seitenStile(SITE + '/seite/', SITE, f);
  assert.strictEqual(r.url, SITE + '/seite/');
  const ids = r.css.map((c) => c.id);
  assert.deepStrictEqual(ids, ['theme-css', 'schmal-css', 'global-styles-inline-css', 'block-style-variation-styles-inline-css', 'fonts', 'spaet-inline-css']);
  const css = Object.fromEntries(r.css.map((c) => [c.id, c.css]));
  assert.match(css['theme-css'], /url\(https:\/\/beispiel\.de\/wp\/wp-content\/themes\/t\/img\/logo\.png\)/);
  assert.match(css['theme-css'], /@import "https:\/\/beispiel\.de\/wp\/wp-content\/themes\/t\/teil\.css"/);
  assert.strictEqual(css['schmal-css'], '@media (max-width: 600px){.s{display:none}}');
  assert.match(css['block-style-variation-styles-inline-css'], /:where\(\.is-style-section-2\)\{background-color:#f6cff4\}/);
  assert.doesNotMatch(css['block-style-variation-styles-inline-css'], /--3/);
  assert.match(css.fonts, /url\('https:\/\/beispiel\.de\/wp\/wp-content\/themes\/t\/m\.woff2'\)/);
  assert.ok(!JSON.stringify(r).includes('aus-dem-inhalt'), 'Stile aus dem Seiteninhalt nicht übernommen');
  assert.ok(!abrufe.some((a) => /fonts\.example|admin-bar|druck/.test(a.url)), 'keine fremden Dienste, keine Admin-Leiste, kein Druck');
  assert.ok(abrufe.every((a) => !a.opt.headers.Authorization), 'öffentliche Seite ohne Anmeldedaten gelesen');
});

test('ZUS-86 Stile der Website: Entwurf ohne öffentliche Adresse nimmt die Startseite, fremde Adresse wird ignoriert', async () => {
  const { f, abrufe } = fetchMit({ [SITE + '/']: '<html><head><style id="global-styles-inline-css">a{}</style></head></html>' });
  const r = await seitenStile(SITE + '/?page_id=9', SITE, f);
  assert.strictEqual(r.url, SITE + '/');
  assert.deepStrictEqual(r.css.map((c) => c.id), ['global-styles-inline-css']);
  const r2 = await seitenStile('https://andere.de/x', SITE, f);
  assert.strictEqual(r2.url, SITE + '/');
  assert.ok(!abrufe.some((a) => a.url.startsWith('https://andere.de')));
  await assert.rejects(seitenStile('', 'https://leer.de', fetchMit({}).f), /Website ließ sich nicht lesen/);
});
