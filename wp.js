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

  const build = (p) => {
    const [route, q] = p.split('?');
    return pretty ? `${site}/wp-json/wp/v2${route}${q ? '?' + q : ''}` : `${site}/?rest_route=/wp/v2${route}${q ? '&' + q : ''}`;
  };
  async function req(p, opt = {}, retry = true) {
    let r;
    try { r = await fetchImpl(build(p), { ...opt, headers: { Authorization: auth, Accept: 'application/json', ...(opt.headers || {}) } }); }
    catch (e) { throw new Error(`Website nicht erreichbar (${e.cause?.code || e.message}).`); }
    const txt = await r.text();
    let j;
    try { j = JSON.parse(txt); } catch {
      if (retry && pretty) { pretty = false; return req(p, opt, false); }
      throw new Error(`Die Adresse antwortet nicht wie eine WordPress-REST-API (HTTP ${r.status}).`);
    }
    if (r.status === 404 && j && j.code === 'rest_no_route' && retry && pretty) { pretty = false; return req(p, opt, false); }
    if (!r.ok) {
      if (r.status === 401) throw new Error('Anmeldung abgelehnt. Benutzername oder Anwendungspasswort prüfen.');
      throw new Error((j && j.message ? j.message.replace(/<[^>]+>/g, '') : 'Fehler') + ` (HTTP ${r.status})`);
    }
    return j;
  }

  return {
    site,
    me: () => req('/users/me?context=edit'),
    // Seiten (type 'page') bzw. Beiträge (type 'post', WP-09), je bis 500, alle Status
    async pages(type = 'page') {
      const r = route(type), out = [];
      for (let page = 1; page <= 5; page++) {
        const list = await req(`/${r}?per_page=100&page=${page}&context=edit&status=publish,draft,private,pending,future&orderby=modified&order=desc&_fields=id,title,status,link,modified,content`);
        list.forEach((p) => out.push({ id: p.id, type, title: p.title?.raw ?? p.title?.rendered ?? '', status: p.status, link: p.link, modified: p.modified, hasScene: hatSzene(p.content?.raw || '') }));
        if (list.length < 100) break;
      }
      return out;
    },
    posts() { return this.pages('post'); },
    // Ist das Scrollplaner-Plugin aktiv? (Block-Typ scrollplaner/szene registriert, FA-64)
    async hasPlugin() {
      try { const b = await req('/block-types/scrollplaner/szene'); return !!(b && b.name === 'scrollplaner/szene'); } catch (_) { return false; }
    },
    async pull(id, type = 'page') {
      const p = await req(`/${route(type)}/${id}?context=edit`);
      return { raw: p.content?.raw || '', title: p.title?.raw || '', link: p.link, type };
    },
    async push({ pageId, type = 'page', title, block, sceneId }) {
      const r = route(type);
      if (pageId) {
        const cur = await req(`/${r}/${pageId}?context=edit`);
        const content = replaceScene(cur.content?.raw || '', sceneId, block);
        const p = await req(`/${r}/${pageId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content }) });
        return { id: p.id, type, link: p.link, title: p.title?.raw || title, created: false };
      }
      const p = await req(`/${r}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, content: block, status: 'draft' }) });
      return { id: p.id, type, link: p.link, title: p.title?.raw || title, created: true };
    },
    async upload({ src, name }) {
      const { buf, mime, file } = readMedia(src, name);
      const j = await req('/media', { method: 'POST', headers: { 'Content-Type': mime, 'Content-Disposition': `attachment; filename="${file}"` }, body: buf });
      return { url: j.source_url, id: j.id };
    },
  };
}

const route = (type) => (type === 'post' ? 'posts' : 'pages');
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

module.exports = { client, replaceScene, readMedia, slug, hatSzene };
