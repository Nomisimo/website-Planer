// Kopiert renderer/svgimport.js in den Editor (renderer/index.html bleibt eine einzelne Datei, auch als Browser-Version).
// Aufruf nach jeder Änderung am SVG-Import: node scripts/svg-einbetten.js (Test FA-91 prüft, dass beide gleich sind).
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..', 'renderer');
const modul = fs.readFileSync(path.join(R, 'svgimport.js'), 'utf8').trim();
if (/<\/script/i.test(modul)) throw new Error('svgimport.js darf kein </script enthalten.');
const datei = path.join(R, 'index.html');
const html = fs.readFileSync(datei, 'utf8');
const re = /(\/\* SVGIMPORT START[^\n]*\*\/\n)[\s\S]*?(\/\* SVGIMPORT ENDE \*\/)/;
if (!re.test(html)) throw new Error('Marken SVGIMPORT START/ENDE fehlen in renderer/index.html.');
fs.writeFileSync(datei, html.replace(re, (_, a, b) => a + modul + '\n' + b));
console.log('SVG-Import in renderer/index.html eingebettet.');
