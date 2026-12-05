#!/usr/bin/env node
// Erzeugt wordpress-plugin/scrollplaner/laufzeit.js aus der Laufzeit im Editor (plInterp, plRun), damit beide gleich bleiben.
// Aufruf: node scripts/plugin-laufzeit.js [--pruefen]   (--pruefen: Fehler, wenn die Datei veraltet ist)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const lf = (t) => t.replace(/\r\n/g, '\n'); // Windows-Checkout mit CRLF
const html = lf(fs.readFileSync(path.join(ROOT, 'renderer', 'index.html'), 'utf8'));
const m = /<script>\n\/\* Laufzeit[\s\S]*?\*\/\n([\s\S]*?)<\/script>/.exec(html);
if (!m) { console.error('Laufzeit im Editor nicht gefunden.'); process.exit(1); }
const code = `/* Website-Planer-Laufzeit für den Block scrollplaner/szene. Erzeugt aus renderer/index.html, nicht von Hand ändern. */
(function () {
${m[1].trim()}
function plStart() { var l = document.querySelectorAll('.pl-scene'); for (var i = 0; l.length > i; i++) { var s = l[i]; if (!s.getAttribute('data-pl-on') && s.querySelector('.pl-data')) { s.setAttribute('data-pl-on', '1'); try { plRun(s); } catch (e) {} } } }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', plStart); else plStart();
})();
`;
const ziel = path.join(ROOT, 'wordpress-plugin', 'scrollplaner', 'laufzeit.js');
if (process.argv.includes('--pruefen')) {
  if (!fs.existsSync(ziel) || lf(fs.readFileSync(ziel, 'utf8')) !== code) { console.error('laufzeit.js ist veraltet: node scripts/plugin-laufzeit.js'); process.exit(1); }
  console.log('laufzeit.js aktuell');
} else { fs.writeFileSync(ziel, code); console.log('geschrieben:', path.relative(ROOT, ziel)); }
