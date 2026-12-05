// Kleiner Nachbau der WordPress-REST-API für Tests
const http = require('http');
function start({ port = 0, pretty = true, plugin = false } = {}) {
  const pages = { 7: { id: 7, title: { raw: 'Startseite' }, status: 'publish', link: 'http://wp.test/start/', content: { raw: '<!-- wp:paragraph -->\n<p>Intro bleibt</p>\n<!-- /wp:paragraph -->' } } };
  const posts = { 9: { id: 9, title: { raw: 'Neuigkeiten' }, status: 'draft', link: 'http://wp.test/?p=9', content: { raw: '<!-- wp:paragraph -->\n<p>Beitrag bleibt</p>\n<!-- /wp:paragraph -->' } } };
  const media = []; let next = 100;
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
      if (!url.pathname.startsWith('/wp-json/wp/v2')) { res.writeHead(404, { 'Content-Type': 'text/html' }); return res.end('<html>nope</html>'); }
      if (req.headers.authorization !== auth) return j(401, { code: 'rest_not_logged_in', message: 'Sie sind nicht angemeldet.' });
      const p = url.pathname.slice('/wp-json/wp/v2'.length);
      if (p === '/users/me') return j(200, { id: 1, name: 'Anna Beispiel' });
      if (p === '/block-types/scrollplaner/szene') return plugin ? j(200, { name: 'scrollplaner/szene', title: 'Scrollplaner-Szene' }) : j(404, { code: 'block_invalid', message: 'Ungültiger Blocktyp.' });
      const coll = /^\/(pages|posts)(?:\/(\d+))?$/.exec(p), C = coll && (coll[1] === 'pages' ? pages : posts);
      if (coll && !coll[2] && req.method === 'GET') return j(200, Object.values(C));
      if (coll && !coll[2] && req.method === 'POST') { const d = JSON.parse(body); const id = next++; C[id] = { id, title: { raw: d.title }, status: d.status, link: `http://wp.test/?${coll[1] === 'pages' ? 'page_id' : 'p'}=${id}`, content: { raw: d.content } }; return j(201, C[id]); }
      if (coll && coll[2] && C[coll[2]]) { if (req.method === 'POST') C[coll[2]].content.raw = JSON.parse(body).content; return j(200, C[coll[2]]); }
      if (p === '/media' && req.method === 'POST') { const id = next++; const name = /filename="([^"]+)"/.exec(req.headers['content-disposition'])[1]; media.push({ id, name, type: req.headers['content-type'], size: body.length, body }); return j(201, { id, source_url: `http://${req.headers.host}/wp-content/uploads/${name}` }); }
      j(404, { code: 'rest_no_route', message: 'Keine Route' });
    });
  });
  return new Promise((ok) => srv.listen(port, '127.0.0.1', () => ok({ srv, pages, posts, media, url: `http://127.0.0.1:${srv.address().port}` })));
}
module.exports = { start };
