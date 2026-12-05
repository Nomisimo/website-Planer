// Tests der WordPress-Anbindung (wp.js) gegen einen nachgebauten WordPress-Server. Start: npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { client, replaceScene, slug } = require('../wp');
const { start } = require('./mockwp');

const scene = (id, t) => `<!-- wp:group {"align":"full","className":"pl-scene pl-s${id}","layout":{"type":"default"}} -->\n<div class="wp-block-group alignfull pl-scene pl-s${id}">\n<!-- wp:group {"className":"pl-el pl-eaa","layout":{"type":"default"}} -->\n<div class="wp-block-group pl-el pl-eaa"></div>\n<!-- /wp:group -->\n<!-- wp:paragraph -->\n<p>${t}</p>\n<!-- /wp:paragraph -->\n</div>\n<!-- /wp:group -->`;
const PASS = 'abcd abcd abcd abcd';
let wp;
before(async () => { wp = await start(); });
after(() => wp.srv.close());

test('WP-01 Verbinden mit Anwendungspasswort, deutsche Fehlertexte', async () => {
  await assert.rejects(client({ url: wp.url, user: 'anna', pass: 'falsch' }).me(), /^Error: Anmeldung abgelehnt\. Benutzername oder Anwendungspasswort prüfen\.$/);
  assert.throws(() => client({ url: 'meine-seite.de', user: 'anna', pass: PASS }), /Bitte die vollständige Adresse mit https:\/\/ angeben\./);
  const me = await client({ url: wp.url + '/', user: 'anna', pass: PASS }).me(); // Schrägstrich am Ende und Leerzeichen im Passwort egal
  assert.strictEqual(me.name, 'Anna Beispiel');
});

test('WP-02 Rückfall auf ?rest_route= ohne schöne Permalinks', async () => {
  const plain = await start({ pretty: false });
  try {
    const c = client({ url: plain.url, user: 'anna', pass: PASS });
    assert.strictEqual((await c.me()).name, 'Anna Beispiel');
    assert.strictEqual((await c.pages())[0].title, 'Startseite');
  } finally { plain.srv.close(); }
});

test('WP-03 Seitenliste mit Status und Szenen-Hinweis', async () => {
  const list = await client({ url: wp.url, user: 'anna', pass: PASS }).pages();
  assert.deepStrictEqual(list.map((p) => [p.id, p.title, p.status, p.hasScene]), [[7, 'Startseite', 'publish', false]]);
});

test('WP-05 Senden ersetzt nur die Szene, der Rest der Seite bleibt', async () => {
  const page = `<!-- wp:paragraph -->\n<p>Vorher</p>\n<!-- /wp:paragraph -->\n\n${scene('abc', 'alt')}\n\n<!-- wp:group -->\n<div class="wp-block-group"><p>Nachher</p></div>\n<!-- /wp:group -->`;
  const out = replaceScene(page, 'abc', scene('abc', 'neu'));
  assert(out.includes('<p>Vorher</p>') && out.includes('<p>Nachher</p>') && out.includes('<p>neu</p>') && !out.includes('<p>alt</p>'));
  assert.strictEqual((out.match(/pl-sabc/g) || []).length, 2, 'Szene genau einmal (Kommentar + div)');
  assert.strictEqual(replaceScene('<p>x</p>', 'zz', 'BLOCK'), '<p>x</p>\n\nBLOCK', 'ohne Szene unten anfügen');
  assert.strictEqual(replaceScene('', 'zz', 'BLOCK'), 'BLOCK');

  const c = client({ url: wp.url, user: 'anna', pass: PASS });
  assert.strictEqual((await c.push({ pageId: 7, title: 'x', block: scene('abc', 'eins'), sceneId: 'abc' })).created, false);
  await c.push({ pageId: 7, title: 'x', block: scene('abc', 'zwei'), sceneId: 'abc' });
  const raw = (await c.pull(7)).raw;
  assert(raw.includes('Intro bleibt') && raw.includes('<p>zwei</p>') && !raw.includes('<p>eins</p>'));
});

test('WP-06 Als neuen Entwurf anlegen', async () => {
  const r = await client({ url: wp.url, user: 'anna', pass: PASS }).push({ pageId: null, title: 'Neue Szene', block: scene('q1', 'x'), sceneId: 'q1' });
  assert.strictEqual(r.created, true);
  assert.strictEqual(wp.pages[r.id].status, 'draft');
  assert.strictEqual(wp.pages[r.id].title.raw, 'Neue Szene');
});

test('WP-07 Medien-Upload mit lesbarem Dateinamen', async () => {
  const up = await client({ url: wp.url, user: 'anna', pass: PASS }).upload({ src: 'data:image/png;base64,iVBORw0KGgo=', name: 'Große Vase' });
  const m = wp.media[wp.media.length - 1];
  assert.deepStrictEqual([m.name, m.type], ['grosse-vase.png', 'image/png']);
  assert(up.url.endsWith('/grosse-vase.png'));
  assert.strictEqual(slug('Äpfel & Öl'), 'apfel-ol');
});

test('WP-09 Beiträge zusätzlich zu Seiten: auflisten, laden, Szene ersetzen, neuen Beitrag anlegen', async () => {
  const c = client({ url: wp.url, user: 'anna', pass: PASS });
  const posts = await c.posts();
  assert.deepStrictEqual(posts.map((p) => [p.id, p.type, p.title, p.status]), [[9, 'post', 'Neuigkeiten', 'draft']]);
  assert.ok((await c.pages()).every((p) => p.type === 'page'));
  const r = await c.push({ pageId: 9, type: 'post', title: 'x', block: scene('ab', 'Szene im Beitrag'), sceneId: 'ab' });
  assert.deepStrictEqual([r.id, r.type, r.created], [9, 'post', false]);
  const raw = wp.posts[9].content.raw;
  assert.ok(raw.includes('Beitrag bleibt') && raw.includes('Szene im Beitrag'));
  assert.strictEqual((await c.pull(9, 'post')).raw, raw);
  const n = await c.push({ type: 'post', title: 'Neuer Beitrag', block: scene('cd', 'neu'), sceneId: 'cd' });
  assert.ok(n.created && wp.posts[n.id] && wp.posts[n.id].status === 'draft');
  assert.ok(!wp.pages[n.id], 'nicht als Seite angelegt');
});

test('WP-01 ZUS-03 Anwendungspasswort nie über http (außer localhost)', () => {
  assert.throws(() => client({ url: 'http://seite.de', user: 'a', pass: 'b' }), /kein HTTPS/);
  assert.throws(() => client({ url: 'http://localhost.evil.example', user: 'a', pass: 'b' }), /kein HTTPS/);
  assert.doesNotThrow(() => client({ url: 'http://127.0.0.1:8080', user: 'a', pass: 'b' }));
  assert.doesNotThrow(() => client({ url: 'http://localhost', user: 'a', pass: 'b' }));
  assert.doesNotThrow(() => client({ url: 'https://seite.de', user: 'a', pass: 'b' }));
});

test('ZUS-08 Status setzen: Entwurf, veröffentlichen, planen; Zeitpunkt in der Vergangenheit abgelehnt', async () => {
  const c = client({ url: wp.url, user: 'anna', pass: PASS });
  const { id } = await c.push({ pageId: null, title: 'Status-Test', block: scene('st1', 'x'), sceneId: 'st1' });
  const jetzt = Date.now(), morgen = new Date(jetzt + 864e5).toISOString();
  let r = await c.setStatus({ pageId: id, status: 'future', gmt: morgen });
  assert.strictEqual(r.status, 'future');
  assert.strictEqual(wp.pages[id].anfragen.at(-1).date_gmt, morgen.slice(0, 19), 'Zeitpunkt als date_gmt (UTC)');
  // geplante Seite sofort veröffentlichen: Datum auf jetzt
  r = await c.setStatus({ pageId: id, status: 'publish' });
  assert.strictEqual(r.status, 'publish');
  assert.ok(wp.pages[id].anfragen.at(-1).date_gmt <= new Date().toISOString().slice(0, 19));
  r = await c.setStatus({ pageId: id, status: 'draft' });
  assert.strictEqual(r.status, 'draft');
  assert.ok(!('date_gmt' in wp.pages[id].anfragen.at(-1)), 'Entwurf ändert das Datum nicht');
  await assert.rejects(c.setStatus({ pageId: id, status: 'future', gmt: new Date(jetzt - 6e4).toISOString() }), /liegt nicht in der Zukunft\. Bitte einen späteren wählen oder sofort veröffentlichen\./);
  await assert.rejects(c.setStatus({ pageId: id, status: 'future', gmt: 'morgen' }), /Kein gültiger Zeitpunkt/);
  await assert.rejects(c.setStatus({ pageId: id, status: 'trash' }), /Unbekannter Status/);
  const liste = await c.pages();
  assert.ok(liste.every((p) => 'date' in p && 'mod' in p), 'Liste mit Datum und Änderungszeit');
});

test('ZUS-10 Senden erkennt Änderungen in WordPress seit dem Laden und überschreibt nur mit force', async () => {
  const c = client({ url: wp.url, user: 'anna', pass: PASS });
  const geladen = await c.pull(7);
  assert.ok(geladen.mod, 'Änderungszeit beim Laden');
  let r = await c.push({ pageId: 7, title: 'x', block: scene('k1', 'eins'), sceneId: 'k1', seit: geladen.mod });
  assert.ok(!r.konflikt && r.mod && r.mod !== geladen.mod, 'eigene Änderung: neue Änderungszeit');
  // jemand ändert die Seite in WordPress
  wp.pages[7].content.raw = wp.pages[7].content.raw.replace('eins', 'in WordPress'); wp.pages[7].modified_gmt = wp.stempel();
  r = await c.push({ pageId: 7, title: 'x', block: scene('k1', 'zwei'), sceneId: 'k1', seit: geladen.mod });
  assert.ok(r.konflikt && r.konflikt.am === wp.pages[7].modified_gmt, 'Konflikt gemeldet');
  assert.ok(wp.pages[7].content.raw.includes('in WordPress'), 'nichts überschrieben');
  r = await c.push({ pageId: 7, title: 'x', block: scene('k1', 'zwei'), sceneId: 'k1', seit: geladen.mod, force: true });
  assert.ok(!r.konflikt && wp.pages[7].content.raw.includes('<p>zwei</p>'), 'Trotzdem senden');
  // ohne Plugin gibt es keine Sperr-Auskunft
  assert.strictEqual(await c.sperre(7), null);
});

test('ZUS-10 Mit Plugin: Sperre lesen, setzen, wer zuletzt geändert hat', async () => {
  const w2 = await start({ plugin: true });
  try {
    const c = client({ url: w2.url, user: 'anna', pass: PASS });
    assert.deepStrictEqual(await c.sperre(7), { gesperrt: false, von: '', zuletzt: { von: '', am: '' } });
    w2.sperren[7] = { gesperrt: true, von: 'Bernd', zuletzt: { von: 'Bernd', am: '2026-12-05T08:00:00' } };
    assert.strictEqual((await c.sperre(7)).von, 'Bernd');
    assert.deepStrictEqual(await c.sperreSetzen(7), { gesetzt: false, von: 'Bernd' }, 'fremde Sperre nicht überschreiben');
    const g = await c.pull(7); w2.pages[7].modified_gmt = w2.stempel();
    const r = await c.push({ pageId: 7, title: 'x', block: scene('k2', 'x'), sceneId: 'k2', seit: g.mod });
    assert.strictEqual(r.konflikt.von, 'Bernd', 'Konflikt nennt, wer zuletzt geändert hat');
  } finally { w2.srv.close(); }
});
