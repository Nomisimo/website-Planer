// Update-Hinweis wie in der Planer-Familie (ZUS-16)
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const u = require('../update');

test('ZUS-16 Versionsvergleich mit Vorabversionen: beta-2 < beta-10 < fertige Version', () => {
  assert.ok(u.vergleicheVersion('0.0.1-beta-2', '0.0.1-beta-10') < 0);
  assert.ok(u.vergleicheVersion('0.0.1-beta-10', '0.0.1') < 0);
  assert.ok(u.vergleicheVersion('v0.1.0', '0.0.9') > 0);
  assert.strictEqual(u.vergleicheVersion('0.0.1-beta-3', 'v0.0.1-beta-3'), 0);
});

test('ZUS-16 neuere Version aus der Releases-Liste, Entwürfe zählen nicht, nur GitHub-Links', () => {
  const liste = [
    { tag_name: 'v0.0.1-beta-2', html_url: 'https://github.com/Nomisimo/website-Planer/releases/tag/v0.0.1-beta-2' },
    { tag_name: 'v0.0.1-beta-9', draft: true, html_url: 'https://github.com/x' },
    { tag_name: 'v0.0.1-beta-4', html_url: 'https://github.com/Nomisimo/website-Planer/releases/tag/v0.0.1-beta-4' },
    { tag_name: 'v0.0.1-beta-5', html_url: 'javascript:alert(1)' },
  ];
  assert.deepStrictEqual(u.neuereVersion(liste, '0.0.1-beta-3'), { version: '0.0.1-beta-5', url: '' });
  assert.strictEqual(u.neuereVersion(liste, '0.0.1-beta-5'), null);
  assert.strictEqual(u.neuereVersion(null, '0.0.1'), null);
});

test('ZUS-16 „Was ist neu?“ liest den Abschnitt der Version aus CHANGELOG.md', () => {
  const md = require('fs').readFileSync(require('path').join(__dirname, '..', 'CHANGELOG.md'), 'utf8');
  const v = require('../package.json').version;
  assert.match(u.changelogAbschnitt(md, v), /^- \S/, 'CHANGELOG hat einen Abschnitt für die aktuelle Version');
  assert.match(u.changelogAbschnitt(md, '0.0.1-beta-3'), /Update-Hinweis/);
  assert.strictEqual(u.changelogAbschnitt('## [1.0.0]\n- a\n## [0.9]\n- b', '1.0.0'), '- a');
  assert.strictEqual(u.changelogAbschnitt('', '1.0.0'), '');
});

test('ZUS-16 Prüfung offline oder bei Fehler ohne Hinweis', async () => {
  assert.strictEqual(await u.pruefen('0.0.1', async () => { throw new Error('offline'); }), null);
  assert.strictEqual(await u.pruefen('0.0.1', async () => ({ ok: false })), null);
  const r = await u.pruefen('0.0.1-beta-3', async (url, o) => { assert.strictEqual(o.headers.Accept, 'application/vnd.github+json'); return { ok: true, json: async () => [{ tag_name: 'v0.0.1-beta-4', html_url: 'https://github.com/a' }] }; });
  assert.deepStrictEqual(r, { version: '0.0.1-beta-4', url: 'https://github.com/a' });
});
