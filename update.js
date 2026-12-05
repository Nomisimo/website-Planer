// Update-Hinweis wie in der Planer-Familie (REL-02, REL-03 aus Planer-Lager-Core): Versionsvergleich mit Vorabversionen,
// neueste Version aus den GitHub-Releases, Abschnitt „Was ist neu?“ aus CHANGELOG.md.
'use strict';

const RELEASES = 'https://api.github.com/repos/Nomisimo/website-Planer/releases?per_page=30';

const teile = (v) => {
  const t = String(v || '').replace(/^v/, '').split('+')[0];
  const i = t.indexOf('-');
  const kern = i < 0 ? t : t.slice(0, i), vor = i < 0 ? '' : t.slice(i + 1);
  return { kern: kern.split('.').map((x) => Number(x) || 0), vor: vor ? vor.split(/[.-]/) : [] };
};

/** < 0, wenn a älter ist; 0 gleich; > 0, wenn a neuer ist. 0.0.1-beta-2 < 0.0.1-beta-10 < 0.0.1. */
function vergleicheVersion(a, b) {
  const x = teile(a), y = teile(b);
  for (let i = 0; i < 3; i++) if ((x.kern[i] || 0) !== (y.kern[i] || 0)) return (x.kern[i] || 0) - (y.kern[i] || 0);
  if (!x.vor.length || !y.vor.length) return (x.vor.length ? -1 : 0) - (y.vor.length ? -1 : 0);
  for (let i = 0; i < Math.max(x.vor.length, y.vor.length); i++) {
    const p = x.vor[i], q = y.vor[i];
    if (p === undefined) return -1;
    if (q === undefined) return 1;
    const np = /^\d+$/.test(p), nq = /^\d+$/.test(q);
    if (np && nq && Number(p) !== Number(q)) return Number(p) - Number(q);
    if (np !== nq) return np ? -1 : 1;
    if (p !== q) return p < q ? -1 : 1;
  }
  return 0;
}

/** Neueste veröffentlichte Version (keine Entwürfe), wenn sie neuer als `aktuell` ist, sonst null. */
function neuereVersion(releases, aktuell) {
  let best = null;
  for (const r of Array.isArray(releases) ? releases : []) {
    if (!r || r.draft || !r.tag_name) continue;
    const v = String(r.tag_name).replace(/^v/, '');
    if (!best || vergleicheVersion(v, best.version) > 0) best = { version: v, url: /^https:\/\/github\.com\//.test(r.html_url || '') ? r.html_url : '' };
  }
  return best && vergleicheVersion(best.version, aktuell) > 0 ? best : null;
}

/** Abschnitt „## [<version>] …“ aus CHANGELOG.md ohne Überschrift, "" wenn nicht vorhanden. */
function changelogAbschnitt(md, version) {
  const zeilen = String(md || '').split(/\r?\n/);
  const v = String(version).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const start = zeilen.findIndex((z) => new RegExp(`^##\\s*\\[?v?${v}\\]?(\\s|$)`).test(z));
  if (start < 0) return '';
  const rest = zeilen.slice(start + 1), ende = rest.findIndex((z) => /^##\s/.test(z));
  return (ende < 0 ? rest : rest.slice(0, ende)).join('\n').trim();
}

/** Fragt GitHub nach Releases; offline oder Fehler → null (kein Hinweis). */
async function pruefen(aktuell, holen = fetch, url = RELEASES) {
  try {
    const r = await holen(url, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Website-Planer' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    return neuereVersion(await r.json(), aktuell);
  } catch (_) { return null; }
}

module.exports = { RELEASES, vergleicheVersion, neuereVersion, changelogAbschnitt, pruefen };
