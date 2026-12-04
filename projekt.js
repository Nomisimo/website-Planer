// Portable Projekte (FA-63): Medien beim Speichern neben die Projektdatei kopieren und relativ verlinken,
// beim Öffnen relative Pfade wieder zu file://-Adressen machen. Reines Node, ohne Electron testbar.
'use strict';
const fs = require('fs');
const path = require('path');
const { fileURLToPath, pathToFileURL } = require('url');

const ENDUNG = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif', 'image/svg+xml': '.svg' };
const ordnerName = (projPfad) => path.basename(projPfad).replace(/\.[^.]+$/, '') + '-medien';
const sauber = (s) => String(s || 'medium').normalize('NFKD').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'medium';

// text: Projekt-JSON ({app, v, doc}); liefert neues JSON mit relativen Medienpfaden
function portabel(text, projPfad) {
  const daten = JSON.parse(text), doc = daten.doc || daten;
  const dir = path.dirname(projPfad), name = ordnerName(projPfad), ziel = path.join(dir, name);
  const vergeben = new Map(); // Quelle → relativer Pfad
  const belegt = new Set();
  const frei = (basis, endung) => { let n = 0, f; do { f = basis + (n ? '-' + n : '') + endung; n++; } while (belegt.has(f)); belegt.add(f); return f; };
  for (const e of doc.els || []) {
    const src = typeof e.src === 'string' ? e.src : '';
    if (!src || /^https?:/i.test(src)) continue;
    if (vergeben.has(src)) { e.src = vergeben.get(src); continue; }
    let rel = null;
    try {
      if (src.startsWith('file:')) {
        const quelle = fileURLToPath(src);
        if (path.dirname(quelle) === ziel) { rel = name + '/' + path.basename(quelle); belegt.add(path.basename(quelle)); }
        else {
          const p = path.parse(quelle), f = frei(sauber(p.name), p.ext.toLowerCase());
          fs.mkdirSync(ziel, { recursive: true }); fs.copyFileSync(quelle, path.join(ziel, f)); rel = name + '/' + f;
        }
      } else if (src.startsWith('data:')) {
        const m = /^data:([^;,]+)(?:;(?!base64)[^;,]*)*(;base64)?,(.*)$/s.exec(src);
        if (m && ENDUNG[m[1]]) {
          const f = frei(sauber(e.alt || (e.type === 'img' ? 'bild' : 'medium')), ENDUNG[m[1]]);
          const inhalt = m[2] ? Buffer.from(m[3], 'base64') : Buffer.from(decodeURIComponent(m[3]), 'utf8');
          fs.mkdirSync(ziel, { recursive: true }); fs.writeFileSync(path.join(ziel, f), inhalt); rel = name + '/' + f;
        }
      }
    } catch (_) { rel = null; } // fehlende Datei: Adresse bleibt, wie sie ist
    if (rel) { vergeben.set(src, rel); e.src = rel; }
  }
  return JSON.stringify(daten, null, 1);
}

// relative Medienpfade (ohne Schema) neben der Projektdatei zu file://-Adressen
function aufloesen(text, projPfad) {
  let daten; try { daten = JSON.parse(text); } catch (_) { return text; }
  const doc = daten && (daten.doc || daten);
  if (!doc || !Array.isArray(doc.els)) return text;
  const dir = path.dirname(projPfad);
  for (const e of doc.els) {
    if (typeof e.src !== 'string' || !e.src || /^[a-z][a-z0-9+.-]*:/i.test(e.src) || e.src.startsWith('/')) continue;
    const abs = path.resolve(dir, e.src);
    if (!abs.startsWith(dir + path.sep)) continue; // nichts außerhalb des Projektordners
    e.src = pathToFileURL(abs).href;
  }
  return JSON.stringify(daten);
}

module.exports = { portabel, aufloesen, ordnerName };
