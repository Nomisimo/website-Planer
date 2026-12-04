// Portable Projekte (FA-63): Medien beim Speichern neben die Projektdatei kopieren und relativ verlinken,
// beim Öffnen relative Pfade wieder zu file://-Adressen machen. Reines Node, ohne Electron testbar.
'use strict';
const fs = require('fs');
const path = require('path');
const { fileURLToPath, pathToFileURL } = require('url');

const ENDUNG = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif', 'image/svg+xml': '.svg' };
const ordnerName = (projPfad) => path.basename(projPfad).replace(/\.[^.]+$/, '') + '-medien';
const sauber = (s) => String(s || 'medium').replace(/ß/g, 'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'medium';

// alle Szenen eines Projekts (FA-65: {scenes:[…]}, älter: {doc} oder das Dokument selbst)
const szenen = (daten) => (Array.isArray(daten.scenes) ? daten.scenes : [daten.doc || daten]);

// text: Projekt-JSON ({app, v, doc}); liefert neues JSON mit relativen Medienpfaden
function portabel(text, projPfad) {
  const daten = JSON.parse(text), docs = szenen(daten);
  const dir = path.dirname(projPfad), name = ordnerName(projPfad), ziel = path.join(dir, name);
  const vergeben = new Map(); // Quelle → relativer Pfad
  const belegt = new Set();
  // freier Dateiname: vorhandene Datei mit gleichem Inhalt wird wiederverwendet, eine andere nie überschrieben
  const frei = (basis, endung, inhalt) => {
    for (let n = 0; ; n++) {
      const f = basis + (n ? '-' + n : '') + endung, voll = path.join(ziel, f);
      if (belegt.has(f)) continue;
      if (fs.existsSync(voll)) { if (fs.readFileSync(voll).equals(inhalt)) { belegt.add(f); return { f, da: true }; } continue; }
      belegt.add(f); return { f, da: false };
    }
  };
  for (const e of docs.flatMap((d) => d.els || [])) {
    const src = typeof e.src === 'string' ? e.src : '';
    if (!src || /^https?:/i.test(src)) continue;
    if (vergeben.has(src)) { e.src = vergeben.get(src); continue; }
    let rel = null;
    try {
      if (src.startsWith('file:')) {
        const quelle = fileURLToPath(src);
        if (path.dirname(quelle) === ziel) { rel = name + '/' + path.basename(quelle); belegt.add(path.basename(quelle)); }
        else {
          const p = path.parse(quelle), { f, da } = frei(sauber(p.name), p.ext.toLowerCase(), fs.readFileSync(quelle));
          if (!da) { fs.mkdirSync(ziel, { recursive: true }); fs.copyFileSync(quelle, path.join(ziel, f)); }
          rel = name + '/' + f;
        }
      } else if (src.startsWith('data:')) {
        const m = /^data:([^;,]+)(?:;(?!base64)[^;,]*)*(;base64)?,(.*)$/s.exec(src);
        if (m && ENDUNG[m[1]]) {
          const inhalt = m[2] ? Buffer.from(m[3], 'base64') : Buffer.from(decodeURIComponent(m[3]), 'utf8');
          const { f, da } = frei(sauber(e.alt || (e.type === 'img' ? 'bild' : 'medium')), ENDUNG[m[1]], inhalt);
          if (!da) { fs.mkdirSync(ziel, { recursive: true }); fs.writeFileSync(path.join(ziel, f), inhalt); }
          rel = name + '/' + f;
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
  const els = daten ? szenen(daten).flatMap((d) => (d && Array.isArray(d.els) ? d.els : [])) : [];
  if (!els.length) return text;
  const dir = path.dirname(projPfad);
  for (const e of els) {
    if (typeof e.src !== 'string' || !e.src || /^[a-z][a-z0-9+.-]*:/i.test(e.src) || e.src.startsWith('/')) continue;
    const abs = path.resolve(dir, e.src);
    if (!abs.startsWith(dir + path.sep)) continue; // nichts außerhalb des Projektordners
    e.src = pathToFileURL(abs).href;
  }
  return JSON.stringify(daten);
}

module.exports = { portabel, aufloesen, ordnerName };
