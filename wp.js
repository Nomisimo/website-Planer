// WordPress-REST-Anbindung (läuft im Hauptprozess, daher keine CORS-Probleme)
const fs = require('fs');
const path = require('path');
const { fileURLToPath } = require('url');

const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml',
  mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };
const EXT = Object.fromEntries(Object.entries(MIME).map(([e, m]) => [m, e]));

function client({ url, user, pass }, fetchImpl = fetch) {
  const site = String(url || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(site)) throw new Error('Bitte die vollständige Adresse mit https:// angeben.');
  // Anwendungspasswort nie unverschlüsselt übertragen (nur lokale Testumgebungen ohne HTTPS)
  if (/^http:/i.test(site) && !/^http:\/\/(localhost|127\.\d+\.\d+\.\d+|\[::1\])(:\d+)?(\/|$)/i.test(site)) throw new Error('Die Website nutzt kein HTTPS. Verbinden geht nur verschlüsselt: beim Hoster ein Zertifikat aktivieren und die Adresse mit https:// eingeben.');
  const auth = 'Basic ' + Buffer.from(`${user}:${String(pass || '').replace(/\s+/g, '')}`).toString('base64');
  let pretty = true; // /wp-json/… oder ?rest_route=… (bei „einfachen“ Permalinks)

  const build = (p, ns) => {
    const [route, q] = p.split('?');
    return pretty ? `${site}/wp-json/${ns}${route}${q ? '?' + q : ''}` : `${site}/?rest_route=/${ns}${route}${q ? '&' + q : ''}`;
  };
  async function req(p, opt = {}, retry = true, ns = 'wp/v2') {
    let r;
    try { r = await fetchImpl(build(p, ns), { ...opt, headers: { Authorization: auth, Accept: 'application/json', ...(opt.headers || {}) } }); }
    catch (e) { throw new Error(`Website nicht erreichbar (${e.cause?.code || e.message}).`); }
    const txt = await r.text();
    let j;
    try { j = JSON.parse(txt); } catch {
      if (retry && pretty) { pretty = false; return req(p, opt, false, ns); }
      throw new Error(`Die Adresse antwortet nicht wie eine WordPress-REST-API (HTTP ${r.status}).`);
    }
    if (r.status === 404 && j && j.code === 'rest_no_route' && retry && pretty && ns === 'wp/v2') { pretty = false; return req(p, opt, false, ns); }
    if (r.status === 404 && j && j.code === 'rest_no_route' && ns !== 'wp/v2') return null; // Plugin-Route fehlt (Plugin nicht aktiv)
    if (!r.ok) {
      if (r.status === 401) throw new Error('Anmeldung abgelehnt. Benutzername oder Anwendungspasswort prüfen.');
      throw new Error((j && j.message ? j.message.replace(/<[^>]+>/g, '') : 'Fehler') + ` (HTTP ${r.status})`);
    }
    return j;
  }

  return {
    site,
    me: () => req('/users/me?context=edit'),
    // ZUS-77: nur lesende Anfragen der Blöcke im Block-Editor der App (Navigation, Seitenliste, Abfrage …), nur wp/v2 und wp-block-editor/v1
    async lesen(pfad) {
      const m = /^\/?(wp\/v2|wp-block-editor\/v1)(\/[^#\s]*)?$/.exec(String(pfad || ''));
      if (!m || /\/users(\/|\?|$)(?!me\b)/.test(m[2] || '')) throw new Error('Diese Anfrage beantwortet die App nicht.');
      return req(m[2] || '/', { method: 'GET' }, true, m[1]);
    },
    // Seiten (type 'page') bzw. Beiträge (type 'post', WP-09), je bis 500, alle Status
    async pages(type = 'page') {
      const r = route(type), out = [];
      for (let page = 1; page <= 5; page++) {
        const list = await req(`/${r}?per_page=100&page=${page}&context=edit&status=publish,draft,private,pending,future&orderby=modified&order=desc&_fields=id,title,status,link,date,modified,modified_gmt,parent,menu_order,content`);
        list.forEach((p) => out.push({ id: p.id, type, title: p.title?.raw ?? p.title?.rendered ?? '', status: p.status, date: p.date, link: p.link, modified: p.modified, mod: p.modified_gmt, parent: p.parent || 0, order: p.menu_order || 0, hasScene: hatSzene(p.content?.raw || '') }));
        if (list.length < 100) break;
      }
      return out;
    },
    posts() { return this.pages('post'); },
    // Ist das Website-Planer-Plugin aktiv? (Block-Typ scrollplaner/szene registriert, FA-64)
    async hasPlugin() {
      try { const b = await req('/block-types/scrollplaner/szene'); return !!(b && b.name === 'scrollplaner/szene'); } catch (_) { return false; }
    },
    async pull(id, type = 'page') {
      const p = await req(`/${route(type)}/${id}?context=edit`);
      return { raw: p.content?.raw || '', title: p.title?.raw || '', link: p.link, type, status: p.status, date: p.date, mod: p.modified_gmt };
    },
    /* seit = modified_gmt beim Laden bzw. letzten Senden (ZUS-10): wurde die Seite inzwischen in WordPress geändert,
       nichts überschreiben, sondern { konflikt } melden; force = trotzdem senden */
    async push({ pageId, type = 'page', title, block, sceneId, seit, force, inhalt }) {
      // inhalt (ZUS-13): ganze Seite aus der App, ersetzt den kompletten Inhalt; sonst nur die Szene
      const ganz = typeof inhalt === 'string';
      const r = route(type);
      if (pageId) {
        const cur = await req(`/${r}/${pageId}?context=edit`);
        if (seit && cur.modified_gmt && cur.modified_gmt !== seit && !force) {
          const info = await this.sperre(pageId).catch(() => null);
          return { konflikt: { am: cur.modified_gmt, von: (info && info.zuletzt && info.zuletzt.von) || '' } };
        }
        const content = ganz ? inhalt : replaceScene(cur.content?.raw || '', sceneId, block);
        const p = await req(`/${r}/${pageId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content }) });
        return { id: p.id, type, link: p.link, title: p.title?.raw || title, created: false, status: p.status, date: p.date, mod: p.modified_gmt };
      }
      // Blöcke sind sofort nutzbar (ein Entwurf erscheint auf keiner Seite), Seiten und Beiträge starten als Entwurf
      const p = await req(`/${r}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, content: ganz ? inhalt : block, status: type === 'wp_block' ? 'publish' : 'draft' }) });
      return { id: p.id, type, link: p.link, title: p.title?.raw || title, created: true, status: p.status, date: p.date, mod: p.modified_gmt };
    },
    /* Status setzen (ZUS-08): draft, publish oder future mit Zeitpunkt (gmt = ISO-Zeit in UTC, muss in der Zukunft liegen) */
    async setStatus({ pageId, type = 'page', status, gmt }, jetzt = Date.now()) {
      if (!['draft', 'publish', 'future'].includes(status)) throw new Error('Unbekannter Status. Bitte Entwurf, Veröffentlichen oder Planen wählen.');
      const r = route(type), body = { status };
      if (status === 'future') {
        const t = Date.parse(String(gmt || '') + (/Z|[+-]\d\d:\d\d$/.test(String(gmt || '')) ? '' : 'Z'));
        if (!Number.isFinite(t)) throw new Error('Kein gültiger Zeitpunkt. Bitte Datum und Uhrzeit wählen.');
        if (t <= jetzt + 60000) throw new Error('Der Zeitpunkt liegt nicht in der Zukunft. Bitte einen späteren wählen oder sofort veröffentlichen.');
        body.date_gmt = new Date(t).toISOString().slice(0, 19);
      }
      if (status === 'publish') {
        // geplante Seite sofort veröffentlichen: Datum auf jetzt, sonst bliebe sie geplant
        const cur = await req(`/${r}/${pageId}?context=edit&_fields=status`);
        if (cur.status === 'future') body.date_gmt = new Date(jetzt).toISOString().slice(0, 19);
      }
      const p = await req(`/${r}/${pageId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      return { id: p.id, status: p.status, date: p.date, link: p.link, mod: p.modified_gmt };
    },
    /* Bearbeitungssperre über das Plugin (ZUS-10); ohne Plugin null */
    sperre: (id) => req(`/sperre/${+id}`, {}, true, 'scrollplaner/v1'),
    sperreSetzen: (id) => req(`/sperre/${+id}`, { method: 'POST' }, true, 'scrollplaner/v1'),
    sperreFrei: (id) => req(`/sperre/${+id}`, { method: 'DELETE' }, true, 'scrollplaner/v1'),
    /* Baupläne eigener Blöcke (FA-81): lesen, speichern (nur Administratoren), löschen; Theme-Farben und Schriftgrößen */
    bausteine: () => req('/bausteine', {}, true, 'scrollplaner/v1'),
    bausteinSenden: (b) => req('/bausteine', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }, true, 'scrollplaner/v1'),
    bausteinLoeschen: (name) => req(`/bausteine/${encodeURIComponent(name)}`, { method: 'DELETE' }, true, 'scrollplaner/v1'),
    theme: () => req('/theme', {}, true, 'scrollplaner/v1'),
    /* Einstellungen des aktiven Themes (Farben, Schriftgrößen, Abstände, Inhaltsbreite) für den Block-Editor der App; ohne Rechte null */
    async themeEinstellungen() {
      try {
        const t = await req('/themes?status=active&_fields=stylesheet');
        const ss = Array.isArray(t) && t[0] && t[0].stylesheet;
        if (!ss || !/^[a-z0-9_.-]+$/i.test(ss)) return null;
        const g = await req(`/global-styles/themes/${encodeURIComponent(ss)}?context=edit&_fields=settings`);
        return g && g.settings && typeof g.settings === 'object' ? g.settings : null;
      } catch (_) { return null; }
    },
    /* So sieht die Website aus: Stile der Seite (oder der Startseite), siehe seitenStile() */
    stile: (link) => seitenStile(link, site, fetchImpl),
    async upload({ src, name }) {
      const { buf, mime, file } = readMedia(src, name);
      const j = await req('/media', { method: 'POST', headers: { 'Content-Type': mime, 'Content-Disposition': `attachment; filename="${file}"` }, body: buf });
      return { url: j.source_url, id: j.id };
    },
  };
}

// ZUS-131: wp_block = wiederverwendbarer Block (synchronisierte Vorlage) aus einer Szene
const route = (type) => (type === 'post' ? 'posts' : type === 'wp_block' ? 'blocks' : 'pages');
const TYPEN = ['page', 'post', 'wp_block'];
const typ = (t) => (TYPEN.includes(t) ? t : 'page');
const hatSzene = (raw) => /class="pl-data"|<!-- wp:scrollplaner\/szene /.test(raw);

function slug(s) {
  return String(s || 'medium').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 60) || 'medium';
}
function readMedia(src, name) {
  if (src.startsWith('data:')) {
    const m = src.match(/^data:([^;,]+)((?:;[^;,]+)*?)(;base64)?,(.*)$/s);
    if (!m) throw new Error('Ungültige Bilddaten.');
    const buf = m[3] ? Buffer.from(m[4], 'base64') : Buffer.from(decodeURIComponent(m[4]));
    return { buf, mime: m[1], file: `${slug(name)}.${EXT[m[1]] || 'bin'}` };
  }
  if (src.startsWith('file:')) {
    const p = fileURLToPath(src);
    if (!fs.existsSync(p)) throw new Error(`Datei nicht gefunden: ${p}`);
    const ext = path.extname(p).slice(1).toLowerCase();
    return { buf: fs.readFileSync(p), mime: MIME[ext] || 'application/octet-stream', file: `${slug(path.basename(p, path.extname(p)))}.${ext}` };
  }
  throw new Error('Dieses Medium kann nicht hochgeladen werden.');
}

// Ersetzt genau die Szene (äußerer wp:group-Block mit Klasse pl-s<ID>) und lässt den Rest der Seite stehen.
function replaceScene(content, sceneId, block) {
  // Plugin-Block (FA-64): <!-- wp:scrollplaner/szene {"sceneId":"<ID>",…} --> … <!-- /wp:scrollplaner/szene -->
  const pm = new RegExp(`<!-- wp:scrollplaner/szene \\{[^\\n]*?"sceneId":"${sceneId}"[^\\n]*?-->`).exec(content);
  if (pm) {
    const end = content.indexOf('<!-- /wp:scrollplaner/szene -->', pm.index);
    if (end < 0) throw new Error('Die Szene auf der Seite ist unvollständig (schließender Block fehlt).');
    return content.slice(0, pm.index) + block + content.slice(end + '<!-- /wp:scrollplaner/szene -->'.length);
  }
  const open = new RegExp(`<!-- wp:group \\{[^\\n]*?"className":"[^"]*\\bpl-s${sceneId}\\b[^"]*"[^\\n]*?-->`);
  const m = open.exec(content);
  if (!m) return (content.trim() ? content.replace(/\s+$/, '') + '\n\n' : '') + block;
  const tok = /<!-- (\/?)wp:group\b[^]*?(\/?)-->/g;
  tok.lastIndex = m.index;
  let depth = 0, t;
  while ((t = tok.exec(content))) {
    if (t[1] === '/') depth--; else if (t[2] !== '/') depth++;
    if (depth === 0) return content.slice(0, m.index) + block + content.slice(t.index + t[0].length);
  }
  throw new Error('Die Szene auf der Seite ist unvollständig (schließender Block fehlt).');
}

/* Stile der Website für die originalgetreue Anzeige im Block-Editor der App.
   Liest die öffentliche Seite (ohne Anmeldung) wie ein Besucher: alle Stylesheets und <style>-Blöcke in ihrer Reihenfolge.
   Nur Dateien derselben Website (keine fremden Dienste), höchstens 40 Dateien und 6 MB. Relative Adressen in url() werden absolut.
   Klassen für Abschnitts-Stile je Block (is-style-section-2--3) gelten im Editor für alle Blöcke mit dem Stil (is-style-section-2). */
const STIL_WEG = /^(admin-bar|dashicons|wp-emoji-styles|wp-block-template-skip-link|core-block-supports|core-block-supports-duotone|wp-img-auto-sizes-contain|query-monitor)(-inline)?-css$/;
const entity = (s) => String(s).replace(/&amp;/g, '&').replace(/&#0?38;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
const attr = (tag, n) => { const m = new RegExp('\\s' + n + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag); return m ? entity(m[1] ?? m[2] ?? m[3] ?? '') : ''; };
function absolut(css, basis) {
  const fix = (u) => { u = u.trim(); if (!u || /^(data:|#|[a-z][a-z0-9+.-]*:)/i.test(u)) return u; try { return new URL(u, basis).href; } catch (_) { return u; } };
  return String(css)
    .replace(/url\(\s*(['"]?)([^'")]*)\1\s*\)/gi, (_, q, u) => `url(${q}${fix(u)}${q})`)
    .replace(/@import\s+(['"])([^'"]+)\1/gi, (_, q, u) => `@import ${q}${fix(u)}${q}`);
}
const ohneInstanz = (css) => css.replace(/(\.is-style-[a-z0-9_-]+?)--\d+(?![a-z0-9_-])/gi, '$1');
async function seitenStile(link, site, fetchImpl = fetch) {
  const basis = new URL(String(site || '').replace(/\/*$/, '/'));
  let ziel = basis.href;
  try { const u = new URL(String(link || '')); if (u.origin === basis.origin) ziel = u.href; } catch (_) {}
  const holen = async (u, max) => {
    const r = await fetchImpl(u, { headers: { Accept: 'text/html,text/css,*/*' }, redirect: 'follow' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const t = await r.text();
    if (t.length > max) throw new Error('zu groß');
    return t;
  };
  let html;
  try { html = await holen(ziel, 3e6); } catch (e) {
    if (ziel === basis.href) throw new Error(`Die Website ließ sich nicht lesen (${e.message}). Verbindung prüfen und die Seite erneut öffnen.`);
    ziel = basis.href; html = await holen(ziel, 3e6);
  }
  // Kopf ganz; im Seitenkörper nur von WordPress eingereihte Stile (id …-css), nicht Stile aus dem Inhalt
  const k = html.search(/<\/head>/i), head = k < 0 ? html : html.slice(0, k) +
    (html.slice(k).match(/<style\b[^>]*>[\s\S]*?<\/style>|<link\b[^>]*>/gi) || []).filter((t) => /-css$/.test(attr(t.slice(0, t.indexOf('>') + 1), 'id'))).join('');
  const out = [];
  let dateien = 0, summe = 0;
  const re = /<link\b[^>]*>|<style\b([^>]*)>([\s\S]*?)<\/style>/gi;
  let m;
  while ((m = re.exec(head))) {
    const tag = m[0], id = attr(tag, 'id');
    if (id && STIL_WEG.test(id)) continue;
    let css = '', media = '';
    if (/^<link/i.test(tag)) {
      if (!/(^|\s)stylesheet(\s|$)/i.test(attr(tag, 'rel'))) continue;
      media = attr(tag, 'media');
      if (/^\s*print\s*$/i.test(media)) continue;
      let u;
      try { u = new URL(attr(tag, 'href'), ziel); } catch (_) { continue; }
      if (u.origin !== basis.origin || dateien >= 40) continue;
      dateien++;
      try { css = absolut(await holen(u.href, 2e6), u.href); } catch (_) { continue; }
    } else {
      if (/type\s*=/i.test(m[1]) && !/text\/css/i.test(m[1])) continue;
      media = attr(tag, 'media');
      css = absolut(m[2], ziel);
    }
    if (/^\s*print\s*$/i.test(media)) continue;
    css = ohneInstanz(css.replace(/\/\*# sourceURL=[^*]*\*\//g, ''));
    if (media && !/^\s*all\s*$/i.test(media)) css = `@media ${media.replace(/[{};]/g, '')}{${css}}`;
    summe += css.length;
    if (summe > 6e6) break;
    if (css.trim()) out.push({ id: id || 'stil-' + out.length, css });
  }
  return { url: ziel, css: out };
}

module.exports = { typ, client, replaceScene, readMedia, slug, hatSzene, seitenStile };
