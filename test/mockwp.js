// Kleiner Nachbau der WordPress-REST-API für Tests
const http = require('http');
function start({ port = 0, pretty = true, plugin = false } = {}) {
  const pages = { 7: { id: 7, title: { raw: 'Startseite' }, status: 'publish', link: 'http://wp.test/start/', content: { raw: '<!-- wp:paragraph -->\n<p>Intro bleibt</p>\n<!-- /wp:paragraph -->' } } };
  const posts = { 9: { id: 9, title: { raw: 'Neuigkeiten' }, status: 'draft', link: 'http://wp.test/?p=9', content: { raw: '<!-- wp:paragraph -->\n<p>Beitrag bleibt</p>\n<!-- /wp:paragraph -->' } } };
  const blocks = {}; // wp_block (ZUS-131)
  const media = []; let next = 100, takt = 0;
  // modified_gmt wie WordPress: bei jeder Änderung neu (ZUS-10)
  const stempel = () => new Date(Date.UTC(2026, 11, 1, 10, 0, takt++)).toISOString().slice(0, 19);
  for (const x of [...Object.values(pages), ...Object.values(posts)]) { x.modified_gmt = stempel(); x.date = '2026-11-30T09:00:00'; }
  const sperren = {}; // id → { gesperrt, von, zuletzt } (Website-Planer-Plugin, ZUS-10)
  const auth = 'Basic ' + Buffer.from('anna:abcdabcdabcdabcd').toString('base64');
  const srv = http.createServer((req, res) => {
    const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => {
      const body = Buffer.concat(chunks), url = new URL(req.url, 'http://x');
      // Hochgeladene Medien ausliefern, damit die App sie nach dem Upload anzeigen kann
      const up = /^\/wp-content\/uploads\/(.+)$/.exec(url.pathname);
      if (up && req.method === 'GET') { const m = media.find((x) => x.name === decodeURIComponent(up[1])); res.writeHead(m ? 200 : 404, { 'content-type': m ? m.type : 'text/plain' }); return res.end(m ? m.body : ''); }
      // Ohne „schöne“ Permalinks gibt es /wp-json nicht, nur /?rest_route=…
      const rr = url.searchParams.get('rest_route');
      if (rr) { url.pathname = '/wp-json' + rr; url.searchParams.delete('rest_route'); }
      else if (!pretty && url.pathname.startsWith('/wp-json')) { res.writeHead(404, { 'Content-Type': 'text/html' }); return res.end('<html>Seite nicht gefunden</html>'); }
      const j = (code, o) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
      const sp = /^\/wp-json\/scrollplaner\/v1\/sperre\/(\d+)$/.exec(url.pathname);
      if (sp && plugin) {
        if (req.headers.authorization !== auth) return j(401, { code: 'rest_not_logged_in', message: 'Sie sind nicht angemeldet.' });
        const s = sperren[sp[1]] || { gesperrt: false, von: '', zuletzt: { von: '', am: '' } };
        if (req.method === 'POST') { s.app = (s.app || 0) + 1; sperren[sp[1]] = s; return j(200, s.gesperrt ? { gesetzt: false, von: s.von } : { gesetzt: true }); }
        if (req.method === 'DELETE') return j(200, { frei: true });
        return j(200, s);
      }
      if (url.pathname.startsWith('/wp-json/') && !url.pathname.startsWith('/wp-json/wp/v2')) return j(404, { code: 'rest_no_route', message: 'Keine Route' });
      // Öffentliche Seiten als HTML (Vorschaubilder im Startbildschirm, ZUS-82)
      const oeff = !url.pathname.startsWith('/wp-json') && req.method === 'GET' && Object.values(pages).find((x) => x.status === 'publish' && x.link && new URL(x.link).host === req.headers.host && new URL(x.link).pathname === url.pathname);
      if (oeff) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(`<!doctype html><html><body style="margin:0;background:#2f5bff;color:#fff;font:48px sans-serif"><h1 style="margin:0;padding:80px">${oeff.title.raw}</h1></body></html>`); }
      if (!url.pathname.startsWith('/wp-json/wp/v2')) { res.writeHead(404, { 'Content-Type': 'text/html' }); return res.end('<html>nope</html>'); }
      if (req.headers.authorization !== auth) return j(401, { code: 'rest_not_logged_in', message: 'Sie sind nicht angemeldet.' });
      const p = url.pathname.slice('/wp-json/wp/v2'.length);
      if (p === '/users/me') return j(200, { id: 1, name: 'Anna Beispiel' });
      if (p === '/block-types/scrollplaner/szene') return plugin ? j(200, { name: 'scrollplaner/szene', title: 'Website-Planer-Szene' }) : j(404, { code: 'block_invalid', message: 'Ungültiger Blocktyp.' });
      const coll = /^\/(pages|posts|blocks)(?:\/(\d+))?$/.exec(p), C = coll && ({ pages, posts, blocks })[coll[1]];
      if (coll && !coll[2] && req.method === 'GET') return j(200, Object.values(C));
      if (coll && !coll[2] && req.method === 'POST') { const d = JSON.parse(body); const id = next++; C[id] = { id, title: { raw: d.title }, status: d.status, link: `http://wp.test/?${coll[1] === 'pages' ? 'page_id' : coll[1] === 'blocks' ? 'wp_block' : 'p'}=${id}`, content: { raw: d.content }, date: '2026-12-01T10:00:00', modified_gmt: stempel() }; return j(201, C[id]); }
      if (coll && coll[2] && C[coll[2]]) {
        if (req.method === 'POST') {
          const d = JSON.parse(body), x = C[coll[2]];
          if ('content' in d) x.content.raw = d.content;
          if (d.date_gmt) x.date = d.date_gmt; // Website-Zeitzone im Nachbau: UTC
          if (d.status) x.status = d.status === 'publish' && x.date > new Date().toISOString() ? 'future' : d.status === 'future' && x.date <= new Date().toISOString() ? 'publish' : d.status;
          x.modified_gmt = stempel(); x.anfragen = (x.anfragen || []).concat([d]);
        }
        return j(200, C[coll[2]]);
      }
      if (p === '/media' && req.method === 'POST') { const id = next++; const name = /filename="([^"]+)"/.exec(req.headers['content-disposition'])[1]; media.push({ id, name, type: req.headers['content-type'], size: body.length, body }); return j(201, { id, source_url: `http://${req.headers.host}/wp-content/uploads/${name}` }); }
      j(404, { code: 'rest_no_route', message: 'Keine Route' });
    });
  });
  return new Promise((ok) => srv.listen(port, '127.0.0.1', () => ok({ srv, pages, posts, blocks, media, sperren, stempel, url: `http://127.0.0.1:${srv.address().port}` })));
}
module.exports = { start };
