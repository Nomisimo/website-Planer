// Baut renderer/vendor/plugin-bloecke.js: die Editor-Skripte der eigenen Blöcke des Plugins (Slider, Folie, Scroll-Animation, Bausteine)
// für den Block-Editor der App (ZUS-37). Gleicher Code wie in WordPress, nur mit den Daten, die dort PHP mitgibt.
// Aufruf nach jeder Änderung am Plugin: node scripts/plugin-bloecke.js (Test ZUS-37 prüft, dass die Datei aktuell ist).
'use strict';
const fs = require('fs');
const path = require('path');
const P = path.join(__dirname, '..', 'wordpress-plugin', 'scrollplaner');
const lies = (f) => fs.readFileSync(path.join(P, f), 'utf8');
function inhalt() {
  const json = (f) => JSON.stringify(JSON.parse(lies(f)));
  return `/* Erzeugt von scripts/plugin-bloecke.js aus wordpress-plugin/scrollplaner. Nicht von Hand ändern. */
window.plPluginBloecke = function ( bausteine ) {
	'use strict';
	var wp = window.wp;
	// Wie register_block_type( block.json ) in PHP: Metadaten zuerst, dann registriert editor.js Bearbeiten und Speichern.
	wp.blocks.unstable__bootstrapServerSideBlockDefinitions( { 'scrollplaner/slider': ${json('slider/block.json')}, 'scrollplaner/folie': ${json('slider/folie/block.json')}, 'scrollplaner/animation': ${json('animation/block.json')} } );
	window.scrollplanerSliderRegeln = ${json('slider/regeln.json')};
	window.scrollplanerBausteine = Array.isArray( bausteine ) ? bausteine : [];
	/* slider/editor.js */
	${lies('slider/editor.js').trim()}
	/* animation/editor.js */
	${lies('animation/editor.js').trim()}
	/* bausteine/editor.js */
	${lies('bausteine/editor.js').trim()}
};
window.plPluginCss = ${JSON.stringify(lies('slider/slider.css') + '\n' + lies('bausteine/bausteine.css'))};
`;
}
module.exports = { inhalt };
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, '..', 'renderer', 'vendor', 'plugin-bloecke.js'), inhalt());
  console.log('renderer/vendor/plugin-bloecke.js geschrieben.');
}
