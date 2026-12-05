// Direkt verbinden (ZUS-02, ZUS-03): WordPress-Freigabe für Anwendungen („Authorize Application“).
// Ablauf: Adresse → REST-Index liest die Freigabe-Adresse → Browser öffnet sie → Nutzer genehmigt →
// WordPress leitet auf scrollplaner://verbunden?state=…&site_url=…&user_login=…&password=… → App prüft und speichert.
// Reines Node, ohne Electron testbar.
'use strict';
const crypto = require('crypto');

const SCHEMA = 'scrollplaner';
const APP_ID = '6f1d3c2e-8b4a-4c55-9e0f-5c7a2d9b1e44'; // feste UUID der App (WordPress zeigt sie beim Genehmigen)
const GUELTIG_MS = 10 * 60 * 1000;

const lokal = (host) => /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/i.test(host);

// Adresse prüfen: vollständig, https (http nur für localhost), ohne Zugangsdaten in der Adresse
function adresse(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch (_) { throw new Error('Bitte die vollständige Adresse mit https:// angeben.'); }
  if (!/^https?:$/.test(u.protocol)) throw new Error('Bitte die vollständige Adresse mit https:// angeben.');
  if (u.username || u.password) throw new Error('Die Adresse darf keinen Benutzernamen oder kein Passwort enthalten.');
  if (u.protocol === 'http:' && !lokal(u.hostname)) throw new Error('Die Website nutzt kein HTTPS. Verbinden geht nur verschlüsselt: beim Hoster ein Zertifikat aktivieren und die Adresse mit https:// eingeben.');
  u.hash = ''; u.search = '';
  return u.origin + u.pathname.replace(/\/+$/, '');
}

// REST-Index lesen und die Freigabe-Adresse finden (mit und ohne „schöne“ Permalinks)
async function finden(url, fetchImpl = fetch) {
  const site = adresse(url);
  let j = null;
  for (const p of [`${site}/wp-json/`, `${site}/?rest_route=/`]) {
    try {
      const r = await fetchImpl(p, { headers: { Accept: 'application/json' }, redirect: 'follow' });
      j = JSON.parse(await r.text());
      if (j && typeof j === 'object' && (j.namespaces || j.authentication)) break;
      j = null;
    } catch (e) {
      if (e && e.cause && /ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|CERT/.test(e.cause.code || '')) throw new Error(`Website nicht erreichbar (${e.cause.code}). Adresse prüfen und erneut versuchen.`);
    }
  }
  if (!j) throw new Error('Unter dieser Adresse antwortet kein WordPress. Adresse prüfen (z. B. https://meine-seite.de).');
  const ap = j.authentication && j.authentication['application-passwords'];
  const auth = ap && ap.endpoints && ap.endpoints.authorization;
  if (!auth) throw new Error('Diese Website bietet keine Freigabe für Apps an (Anwendungspasswörter aus oder WordPress älter als 5.6). Melde dich unten von Hand mit einem Anwendungspasswort an.');
  let a;
  try { a = new URL(auth); } catch (_) { throw new Error('Die Website meldet eine ungültige Freigabe-Adresse.'); }
  const s = new URL(site);
  // Freigabe nur auf derselben Website (Schutz vor umgeleiteten oder gefälschten Antworten)
  if (a.host !== s.host || (a.protocol !== 'https:' && !(a.protocol === 'http:' && lokal(a.hostname)))) throw new Error('Die Freigabe-Adresse gehört nicht zu dieser Website. Verbindung abgebrochen.');
  return { site, auth: a.href };
}

// Anfrage anlegen: Einmal-Code und Freigabe-Adresse für den Browser
// name: eindeutig je Verbindung, sonst lehnt WordPress ein zweites „Website Planer“ ab („Each application name should be unique“)
function anfrage(site, auth, jetzt = Date.now(), geraet = '') {
  const state = crypto.randomBytes(24).toString('base64url');
  const u = new URL(auth);
  const zeit = new Date(jetzt).toISOString().slice(0, 16).replace('T', ' ');
  const g = String(geraet || '').replace(/[^\w .-]/g, '').slice(0, 40);
  u.searchParams.set('app_name', `Website Planer (${g ? g + ', ' : ''}${zeit})`);
  u.searchParams.set('app_id', APP_ID);
  u.searchParams.set('success_url', `${SCHEMA}://verbunden?state=${state}`);
  u.searchParams.set('reject_url', `${SCHEMA}://abgelehnt?state=${state}`);
  return { offen: { site, state, bis: jetzt + GUELTIG_MS }, url: u.href };
}

const gleich = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const ohneSchluss = (s) => String(s || '').replace(/\/+$/, '');

// Rückmeldung prüfen. Liefert {site, user, pass}; wirft mit verständlicher Meldung.
function rueckmeldung(link, offen, jetzt = Date.now()) {
  let u;
  try { u = new URL(link); } catch (_) { throw new Error('Ungültige Rückmeldung aus dem Browser.'); }
  if (u.protocol !== SCHEMA + ':') throw new Error('Ungültige Rückmeldung aus dem Browser.');
  if (!offen) throw new Error('Es läuft gerade keine Verbindungsanfrage. In der App unter „WordPress“ erneut „Im Browser verbinden“ wählen.');
  const q = u.searchParams;
  if (!gleich(q.get('state') || '', offen.state)) throw new Error('Die Rückmeldung gehört nicht zur aktuellen Anfrage und wurde ignoriert. Bitte erneut verbinden.');
  if (jetzt > offen.bis) throw new Error('Die Anfrage ist abgelaufen (älter als 10 Minuten). Bitte erneut verbinden.');
  if (u.hostname === 'abgelehnt') throw new Error('In WordPress abgelehnt. Die App ist nicht verbunden.');
  if (u.hostname !== 'verbunden') throw new Error('Ungültige Rückmeldung aus dem Browser.');
  const site = q.get('site_url'), user = q.get('user_login'), pass = q.get('password');
  if (!site || !user || !pass) throw new Error('Die Rückmeldung von WordPress ist unvollständig. Bitte erneut verbinden.');
  let a, b;
  try { a = new URL(site); b = new URL(offen.site); } catch (_) { throw new Error('Die Rückmeldung von WordPress ist unvollständig. Bitte erneut verbinden.'); }
  const pa = ohneSchluss(a.pathname), pb = ohneSchluss(b.pathname); // home_url und Website-Adresse dürfen sich im Unterordner unterscheiden
  const pfadOk = pa === pb || pb.startsWith(pa + '/'); // home_url darf übergeordnet sein (WordPress im Unterordner)
  if (a.host !== b.host || a.protocol !== b.protocol || !pfadOk) {
    throw new Error('Die Rückmeldung stammt von einer anderen Website als angefragt und wurde ignoriert.');
  }
  return { site: offen.site, user, pass };
}

// Link aus Programmstart-Argumenten (Windows/Linux) finden
const ausArgs = (argv) => (argv || []).find((a) => typeof a === 'string' && a.startsWith(SCHEMA + '://')) || null;

module.exports = { SCHEMA, APP_ID, adresse, finden, anfrage, rueckmeldung, ausArgs };
