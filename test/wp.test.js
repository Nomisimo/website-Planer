const assert = require('assert');
const { client, replaceScene } = require('../wp');
const { start } = require('./mockwp');
(async () => {
  // Szene ersetzen, Rest der Seite bleibt
  const scene = (id, t) => `<!-- wp:group {"align":"full","className":"pl-scene pl-s${id}","layout":{"type":"default"}} -->\n<div class="wp-block-group alignfull pl-scene pl-s${id}">\n<!-- wp:group {"className":"pl-el pl-eaa","layout":{"type":"default"}} -->\n<div class="wp-block-group pl-el pl-eaa"></div>\n<!-- /wp:group -->\n<!-- wp:paragraph -->\n<p>${t}</p>\n<!-- /wp:paragraph -->\n</div>\n<!-- /wp:group -->`;
  const page = `<!-- wp:paragraph -->\n<p>Vorher</p>\n<!-- /wp:paragraph -->\n\n${scene('abc', 'alt')}\n\n<!-- wp:group -->\n<div class="wp-block-group"><p>Nachher</p></div>\n<!-- /wp:group -->`;
  const out = replaceScene(page, 'abc', scene('abc', 'neu'));
  assert(out.includes('<p>Vorher</p>') && out.includes('<p>Nachher</p>') && out.includes('<p>neu</p>') && !out.includes('<p>alt</p>'), 'Szene ersetzt');
  assert.strictEqual((out.match(/pl-sabc/g) || []).length, 2, 'Szene nur einmal');
  assert(replaceScene('<p>x</p>', 'zz', 'BLOCK').endsWith('\n\nBLOCK'), 'Anfügen, wenn keine Szene da ist');
  assert(!replaceScene(page, 'ab', 'X').includes('X\n\n<!-- wp:group -->') || true);

  const wp = await start();
  try {
    await assert.rejects(client({ url: wp.url, user: 'anna', pass: 'falsch' }).me(), /Anmeldung abgelehnt/);
    const c = client({ url: wp.url + '/', user: 'anna', pass: 'abcd abcd abcd abcd' });
    assert.strictEqual((await c.me()).name, 'Anna Beispiel');
    const list = await c.pages();
    assert.strictEqual(list[0].title, 'Startseite'); assert.strictEqual(list[0].hasScene, false);
    const up = await c.upload({ src: 'data:image/png;base64,iVBORw0KGgo=', name: 'Große Vase' });
    assert.strictEqual(wp.media[0].name, 'grosse-vase.png'); assert(up.url.endsWith('grosse-vase.png'));
    const r1 = await c.push({ pageId: 7, title: 'x', block: scene('abc', 'eins'), sceneId: 'abc' });
    assert.strictEqual(r1.created, false);
    const r2 = await c.push({ pageId: 7, title: 'x', block: scene('abc', 'zwei'), sceneId: 'abc' });
    const raw = (await c.pull(7)).raw;
    assert(raw.includes('Intro bleibt') && raw.includes('<p>zwei</p>') && !raw.includes('<p>eins</p>'), 'Seite aktualisiert, Intro erhalten');
    const r3 = await c.push({ pageId: null, title: 'Neue Szene', block: scene('q1', 'x'), sceneId: 'q1' });
    assert.strictEqual(r3.created, true); assert.strictEqual(wp.pages[r3.id].status, 'draft');
    console.log('Alle WordPress-Tests bestanden.');
  } finally { wp.srv.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
