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
