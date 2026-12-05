// Direkt verbinden über die WordPress-Freigabe für Apps (ZUS-02, ZUS-03): Adresse, Freigabe finden, Rückmeldung prüfen
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const v = require('../verbinden');

const index = (auth) => ({ name: 'X', namespaces: ['wp/v2'], authentication: auth === undefined ? { 'application-passwords': { endpoints: { authorization: 'https://seite.de/wp-admin/authorize-application.php' } } } : auth });
const fake = (antworten) => async (url) => {
  const a = antworten[url];
  if (a instanceof Error) throw a;
  return { status: a ? 200 : 404, text: async () => (a === undefined ? '<html>nicht gefunden</html>' : JSON.stringify(a)) };
};

test('ZUS-03 Adresse: nur https, http nur für localhost, keine Zugangsdaten in der Adresse', () => {
  assert.strictEqual(v.adresse(' https://seite.de/ '), 'https://seite.de');
  assert.strictEqual(v.adresse('https://seite.de/wordpress/?x=1#a'), 'https://seite.de/wordpress');
  assert.strictEqual(v.adresse('http://localhost:8099'), 'http://localhost:8099');
  assert.strictEqual(v.adresse('http://127.0.0.1/wp'), 'http://127.0.0.1/wp');
  assert.throws(() => v.adresse('http://seite.de'), /kein HTTPS/);
  assert.throws(() => v.adresse('seite.de'), /vollständige Adresse mit https/);
  assert.throws(() => v.adresse('javascript:alert(1)'), /vollständige Adresse/);
  assert.throws(() => v.adresse('https://a:b@seite.de'), /keinen Benutzernamen/);
});

test('ZUS-02 Freigabe-Adresse aus dem REST-Index, auch ohne schöne Permalinks; fremde Adressen werden abgelehnt', async () => {
  assert.deepStrictEqual(await v.finden('https://seite.de', fake({ 'https://seite.de/wp-json/': index() })), { site: 'https://seite.de', auth: 'https://seite.de/wp-admin/authorize-application.php' });
  assert.strictEqual((await v.finden('https://seite.de/', fake({ 'https://seite.de/?rest_route=/': index() }))).site, 'https://seite.de');
  await assert.rejects(v.finden('https://seite.de', fake({})), /kein WordPress/);
  await assert.rejects(v.finden('https://seite.de', fake({ 'https://seite.de/wp-json/': index({}) })), /keine Freigabe für Apps.*von Hand/);
  const fremd = index({ 'application-passwords': { endpoints: { authorization: 'https://evil.example/wp-admin/authorize-application.php' } } });
  await assert.rejects(v.finden('https://seite.de', fake({ 'https://seite.de/wp-json/': fremd })), /gehört nicht zu dieser Website/);
  const unsicher = index({ 'application-passwords': { endpoints: { authorization: 'http://seite.de/wp-admin/authorize-application.php' } } });
  await assert.rejects(v.finden('https://seite.de', fake({ 'https://seite.de/wp-json/': unsicher })), /gehört nicht zu dieser Website/);
  const netz = new Error('fetch failed'); netz.cause = { code: 'ENOTFOUND' };
  await assert.rejects(v.finden('https://gibtsnicht.de', fake({ 'https://gibtsnicht.de/wp-json/': netz })), /nicht erreichbar \(ENOTFOUND\)/);
});

test('ZUS-02 Anfrage: Freigabe-URL mit App-Name, App-ID, Rücksprung auf scrollplaner:// mit Einmal-Code', () => {
  const a = v.anfrage('https://seite.de', 'https://seite.de/wp-admin/authorize-application.php', 1000, 'Momos-Mac<script>');
  const u = new URL(a.url), q = u.searchParams;
  assert.strictEqual(u.origin + u.pathname, 'https://seite.de/wp-admin/authorize-application.php');
  assert.strictEqual(q.get('app_name'), 'Website Planer (Momos-Macscript, 1970-01-01 00:00)', 'eindeutiger Name, Gerätename bereinigt');
  assert.strictEqual(q.get('app_id'), v.APP_ID);
  assert.strictEqual(q.get('success_url'), `scrollplaner://verbunden?state=${a.offen.state}`);
  assert.strictEqual(q.get('reject_url'), `scrollplaner://abgelehnt?state=${a.offen.state}`);
  assert.ok(a.offen.state.length >= 32);
  assert.strictEqual(a.offen.bis, 1000 + 10 * 60 * 1000);
  assert.notStrictEqual(v.anfrage('https://seite.de', 'https://seite.de/x').offen.state, a.offen.state, 'jedes Mal neu');
});

test('ZUS-03 Rückmeldung nur mit passendem Einmal-Code, nicht abgelaufen, von der angefragten Website', () => {
  const offen = { site: 'https://seite.de/wordpress', state: 'S'.repeat(32), bis: 5000 };
  const link = (o = {}) => { const u = new URL(`scrollplaner://${o.host || 'verbunden'}`); const q = { state: offen.state, site_url: 'https://seite.de/wordpress', user_login: 'momo', password: 'abcd efgh ijkl mnop qrst uvwx', ...o.q }; for (const k in q) if (q[k] != null) u.searchParams.set(k, q[k]); return u.href; };
  assert.deepStrictEqual(v.rueckmeldung(link(), offen, 1000), { site: 'https://seite.de/wordpress', user: 'momo', pass: 'abcd efgh ijkl mnop qrst uvwx' });
  assert.strictEqual(v.rueckmeldung(link({ q: { site_url: 'https://seite.de' } }), offen, 1000).site, 'https://seite.de/wordpress', 'home_url im übergeordneten Ordner');
  assert.throws(() => v.rueckmeldung(link(), null, 1000), /keine Verbindungsanfrage/);
  assert.throws(() => v.rueckmeldung(link({ q: { state: 'X'.repeat(32) } }), offen, 1000), /nicht zur aktuellen Anfrage/);
  assert.throws(() => v.rueckmeldung(link({ q: { state: null } }), offen, 1000), /nicht zur aktuellen Anfrage/);
  assert.ok(v.rueckmeldung(link(), offen, 5000), 'genau an der Frist noch gültig');
  assert.throws(() => v.rueckmeldung(link(), offen, 5001), /abgelaufen/);
  assert.throws(() => v.rueckmeldung(link({ q: { site_url: 'https://seite.de/wordpress/unterordner' } }), offen, 1000), /anderen Website/);
  assert.throws(() => v.rueckmeldung(link({ host: 'abgelehnt', q: { password: null } }), offen, 1000), /abgelehnt/);
  assert.throws(() => v.rueckmeldung(link({ q: { site_url: 'https://evil.example/wordpress' } }), offen, 1000), /anderen Website/);
  assert.throws(() => v.rueckmeldung(link({ q: { site_url: 'http://seite.de/wordpress' } }), offen, 1000), /anderen Website/);
  assert.throws(() => v.rueckmeldung(link({ q: { site_url: 'https://seite.de/wordpress2' } }), offen, 1000), /anderen Website/);
  assert.throws(() => v.rueckmeldung(link({ q: { password: null } }), offen, 1000), /unvollständig/);
  assert.throws(() => v.rueckmeldung(link({ host: 'anderes' }), offen, 1000), /Ungültige Rückmeldung/);
  assert.throws(() => v.rueckmeldung('https://seite.de/?state=x', offen, 1000), /Ungültige Rückmeldung/);
  assert.strictEqual(v.ausArgs(['/app', '--x', 'scrollplaner://verbunden?state=1']), 'scrollplaner://verbunden?state=1');
  assert.strictEqual(v.ausArgs(['/app', 'datei.scrollplaner']), null);
});
