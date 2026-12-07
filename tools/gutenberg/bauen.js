// Baut renderer/vendor/gutenberg.js und gutenberg.css. Aufruf: npm run build (in tools/gutenberg).
const path = require( 'path' ), fs = require( 'fs' );
const ziel = path.join( __dirname, '..', '..', 'renderer', 'vendor' );
fs.mkdirSync( ziel, { recursive: true } );
require( 'esbuild' ).build( {
	entryPoints: [ path.join( __dirname, 'eintrag.js' ) ],
	bundle: true, minify: true, format: 'iife', target: 'chrome130',
	outfile: path.join( ziel, 'gutenberg.js' ), legalComments: 'none',
	define: { 'process.env.NODE_ENV': '"production"', 'process.env.IS_GUTENBERG_PLUGIN': 'false', 'process.env.IS_WORDPRESS_CORE': 'true', 'globalThis.IS_GUTENBERG_PLUGIN': 'false', 'globalThis.SCRIPT_DEBUG': 'false' },
	loader: { '.js': 'jsx' },
	// Schwere Teile, die die App nicht braucht (Bildverarbeitung per WASM im Browser,
	// Videoumwandlung, Zeitzonen-Datenbank), durch leere Module ersetzen.
	plugins: [ { name: 'weglassen', setup( b ) {
		b.onResolve( { filter: /^@wordpress\/(vips|video-conversion)(\/.*)?$|^moment-timezone\/data\// }, ( a ) => ( { path: a.path, namespace: 'leer' } ) );
		b.onResolve( { filter: /data\/packed\/latest\.json$/ }, ( a ) => ( { path: 'tz', namespace: 'leer-tz' } ) );
		b.onLoad( { filter: /.*/, namespace: 'leer-tz' }, () => ( { contents: '{"version":"leer","zones":[],"links":[]}', loader: 'json' } ) );
		b.onLoad( { filter: /.*/, namespace: 'leer' }, () => ( { contents: 'export default {};', loader: 'js' } ) );
	} },
	// CommonJS-Pakete mit __esModule: aus .mjs heraus liefert esbuild sonst das ganze Modulobjekt statt des Standard-Exports.
	// Block-Editor im iframe (Seite wie auf der Website): Gutenberg lädt das iframe aus einer blob:-Adresse.
	// Unter file:// (Electron) ist so ein Rahmen ein fremder Ursprung, er kann weder window.frameElement noch Dateien der App lesen.
	// Mit srcdoc erbt das iframe den Ursprung der App, sonst bleibt alles wie in Gutenberg.
	{ name: 'iframe-srcdoc', setup( b ) {
		b.onLoad( { filter: /block-editor[\\/]build-module[\\/]components[\\/]iframe[\\/]index\.mjs$/ }, ( a ) => {
			let t = fs.readFileSync( a.path, 'utf8' );
			const ersetzen = ( alt, neu ) => { if ( ! t.includes( alt ) ) throw new Error( 'iframe-srcdoc: Stelle nicht gefunden: ' + alt ); t = t.replace( alt, neu ); };
			ersetzen( 'src = URL.createObjectURL(new Blob([html], { type: "text/html" }));', 'src = html;' );
			ersetzen( '(url) => URL.revokeObjectURL(url)', '() => {}' );
			ersetzen( '        tabIndex,\n        src,\n', '        tabIndex,\n        srcDoc: src,\n' );
			return { contents: t, loader: 'js', resolveDir: path.dirname( a.path ) };
		} );
	} },
	{ name: 'cjs-standard', setup( b ) {
		b.onResolve( { filter: /^react-autosize-textarea$/ }, ( a ) => a.namespace === 'cjs-standard' ? undefined : { path: a.path, namespace: 'cjs-standard' } );
		b.onLoad( { filter: /.*/, namespace: 'cjs-standard' }, ( a ) => ( { contents: 'import * as m from ' + JSON.stringify( a.path ) + '; const d = m.default && m.default.default ? m.default.default : m.default; export default d;', resolveDir: __dirname, loader: 'js' } ) );
	} } ], jsx: 'automatic', logLevel: 'warning', metafile: true,
} ).then( ( r ) => {
	fs.writeFileSync( path.join( __dirname, 'meta.json' ), JSON.stringify( r.metafile ) );
	const nm = ( p ) => path.join( __dirname, 'node_modules', '@wordpress', p );
	const css = [ 'components/build-style/style.css', 'block-editor/build-style/style.css', 'block-editor/build-style/content.css', 'block-library/build-style/style.css', 'block-library/build-style/editor.css', 'block-library/build-style/theme.css', 'format-library/build-style/style.css' ]
		.filter( ( f ) => fs.existsSync( nm( f ) ) ).map( ( f ) => '/* @wordpress/' + f + ' */\n' + fs.readFileSync( nm( f ), 'utf8' ) ).join( '\n' );
	fs.writeFileSync( path.join( ziel, 'gutenberg.css' ), css );
	// Inhalt der Seite im iframe (Seite wie auf der Website): nur Block-Stile, keine Oberfläche des Editors
	const inhalt = [ 'components/build-style/style.css', 'block-editor/build-style/content.css', 'block-library/build-style/style.css', 'block-library/build-style/editor.css' ]
		.filter( ( f ) => fs.existsSync( nm( f ) ) ).map( ( f ) => '/* @wordpress/' + f + ' */\n' + fs.readFileSync( nm( f ), 'utf8' ) ).join( '\n' );
	fs.writeFileSync( path.join( ziel, 'gutenberg-inhalt.css' ), inhalt );
	for ( const f of [ 'gutenberg.js', 'gutenberg.css', 'gutenberg-inhalt.css' ] ) console.log( f, ( fs.statSync( path.join( ziel, f ) ).size / 1024 / 1024 ).toFixed( 2 ) + ' MB' );
} ).catch( ( e ) => { console.error( e.message ); process.exit( 1 ); } );
