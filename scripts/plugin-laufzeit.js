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
const code = `/* Website-Planer-Laufzeit für die Blöcke scrollplaner/szene und scrollplaner/animation. Erzeugt aus renderer/index.html, nicht von Hand ändern. */
(function () {
${m[1].trim()}
function plStart() { var l = document.querySelectorAll('.pl-scene'); for (var i = 0; l.length > i; i++) { var s = l[i]; if (!s.getAttribute('data-pl-on') && s.querySelector('.pl-data')) { s.setAttribute('data-pl-on', '1'); try { plRun(s); } catch (e) {} } }  var b = document.querySelectorAll('.pl-anim'); for (var j = 0; b.length > j; j++) { if (!b[j].getAttribute('data-pl-on')) { b[j].setAttribute('data-pl-on', '1'); try { plBlock(b[j]); } catch (e) {} } }  var t = document.querySelectorAll('.plb-k'); for (var q = 0; t.length > q; q++) { if (!t[q].getAttribute('data-pl-on')) { t[q].setAttribute('data-pl-on', '1'); try { plTeile(t[q]); } catch (e) {} } } }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', plStart); else plStart();
})();
`;
const ziel = path.join(ROOT, 'wordpress-plugin', 'scrollplaner', 'laufzeit.js');
// ZUS-28: dieselbe plInterp auch in editor.js (Schritte im Block-Editor)
const ip = /function plInterp[\s\S]*?\n}\n/.exec(m[1]);
if (!ip) { console.error('plInterp nicht gefunden.'); process.exit(1); }
const edZiel = path.join(ROOT, 'wordpress-plugin', 'scrollplaner', 'editor.js');
const edAlt = lf(fs.readFileSync(edZiel, 'utf8'));
// ZUS-49: dieselbe plInterp auch in renderer/bauplan.js (Vorschau in „Blöcke bauen“)
const bpZiel = path.join(ROOT, 'renderer', 'bauplan.js');
const bpAlt = lf(fs.readFileSync(bpZiel, 'utf8'));
const bpNeu = bpAlt.replace(/(\/\* plInterp-Anfang[^\n]*\n)[\s\S]*?(\t\/\* plInterp-Ende \*\/)/, (_, a, b) => a + ip[0].trim().split('\n').map((z) => '\t' + z).join('\n') + '\n' + b);
const edNeu = edAlt.replace(/(\/\* plInterp-Anfang[^\n]*\n)[\s\S]*?(\t\/\* plInterp-Ende \*\/)/, (_, a, b) => a + ip[0].trim().split('\n').map((z) => '\t' + z).join('\n') + '\n' + b);
// ZUS-80: plFx (Farben, Ecken, Filter) auch in editor.js, für die Schritte im Block-Editor
const fx = /function plFx[\s\S]*?\n}\n/.exec(m[1]);
if (!fx) { console.error('plFx nicht gefunden.'); process.exit(1); }
const edNeu2 = edNeu.replace(/(\/\* plFx-Anfang[^\n]*\n)[\s\S]*?(\t\/\* plFx-Ende \*\/)/, (_, a, b) => a + fx[0].trim().split('\n').map((z) => '\t' + z).join('\n') + '\n' + b);
if (process.argv.includes('--pruefen')) {
  if (!fs.existsSync(ziel) || lf(fs.readFileSync(ziel, 'utf8')) !== code || edAlt !== edNeu2 || bpAlt !== bpNeu) { console.error('laufzeit.js, editor.js oder bauplan.js ist veraltet: node scripts/plugin-laufzeit.js'); process.exit(1); }
  console.log('laufzeit.js aktuell');
} else { fs.writeFileSync(ziel, code); fs.writeFileSync(edZiel, edNeu2); fs.writeFileSync(bpZiel, bpNeu); console.log('geschrieben:', path.relative(ROOT, ziel), path.relative(ROOT, edZiel)); }
