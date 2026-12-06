/* Erzeugt von scripts/plugin-bloecke.js aus wordpress-plugin/scrollplaner. Nicht von Hand ändern. */
window.plPluginBloecke = function ( bausteine ) {
	'use strict';
	var wp = window.wp;
	// Wie register_block_type( block.json ) in PHP: Metadaten zuerst, dann registriert editor.js Bearbeiten und Speichern.
	wp.blocks.unstable__bootstrapServerSideBlockDefinitions( { 'scrollplaner/slider': {"$schema":"https://schemas.wp.org/trunk/block.json","apiVersion":3,"name":"scrollplaner/slider","title":"Website-Planer-Slider","category":"design","icon":"slides","description":"Slider mit Folien: manuell, mit Autoplay oder beim Scrollen. Pfeile, Navigation, Übergänge und Design stellst du in der Seitenleiste ein.","keywords":["slider","karussell","galerie","folien"],"textdomain":"scrollplaner","attributes":{"modus":{"type":"string"},"autoplay":{"type":"boolean"},"intervall":{"type":"number"},"loop":{"type":"boolean"},"ziehen":{"type":"boolean"},"scrollLaenge":{"type":"number"},"proD":{"type":"number"},"proT":{"type":"number"},"proM":{"type":"number"},"abstand":{"type":"number"},"anschnitt":{"type":"number"},"hoehe":{"type":"string"},"hoehePx":{"type":"number"},"verhaeltnis":{"type":"string"},"uebergang":{"type":"string"},"dauer":{"type":"number"},"kurve":{"type":"string"},"pfeile":{"type":"boolean"},"pfeilStil":{"type":"string"},"pfeilGroesse":{"type":"number"},"pfeilPos":{"type":"string"},"pfeilFarbe":{"type":"string"},"pfeilHg":{"type":"string"},"nav":{"type":"string"},"navPos":{"type":"string"},"navGroesse":{"type":"number"},"navFarbe":{"type":"string"},"navAktiv":{"type":"string"},"rundung":{"type":"number"},"schatten":{"type":"string"},"rahmen":{"type":"number"},"rahmenFarbe":{"type":"string"},"innen":{"type":"number"},"folieHg":{"type":"string"},"label":{"type":"string"},"align":{"type":"string"}},"supports":{"align":["wide","full"],"anchor":true,"html":false,"reusable":true,"color":{"background":true,"text":true,"gradients":true,"link":true},"spacing":{"margin":true,"padding":true},"typography":{"fontSize":true,"lineHeight":true},"__experimentalBorder":{"radius":true,"color":true,"width":true,"style":true}},"editorScript":"scrollplaner-slider-editor","style":"scrollplaner-slider"}, 'scrollplaner/folie': {"$schema":"https://schemas.wp.org/trunk/block.json","apiVersion":3,"name":"scrollplaner/folie","title":"Folie","category":"design","icon":"slides","parent":["scrollplaner/slider"],"description":"Eine Folie im Website-Planer-Slider. Nimmt beliebige Blöcke auf.","textdomain":"scrollplaner","attributes":{"ausrichtung":{"type":"string"}},"supports":{"html":false,"reusable":false,"anchor":true,"color":{"background":true,"text":true,"gradients":true,"link":true},"spacing":{"padding":true},"typography":{"fontSize":true,"lineHeight":true},"__experimentalBorder":{"radius":true,"color":true,"width":true,"style":true},"shadow":true}}, 'scrollplaner/animation': {"$schema":"https://schemas.wp.org/trunk/block.json","apiVersion":3,"name":"scrollplaner/animation","title":"Website-Planer-Scroll-Animation","category":"design","icon":"image-flip-vertical","description":"Animiert den nächsten Block beim Scrollen (Keyframes aus dem Website Planer). Auf der Website unsichtbar.","keywords":["animation","scroll","keyframes"],"textdomain":"scrollplaner","attributes":{"k":{"type":"array","default":[]}},"supports":{"html":false,"reusable":false,"className":false,"customClassName":false},"editorScript":"scrollplaner-animation-editor"} } );
	window.scrollplanerSliderRegeln = {"slider":{"modus":{"typ":"wahl","werte":["manuell","scroll"],"std":"manuell"},"autoplay":{"typ":"bool","std":false},"intervall":{"typ":"zahl","min":2,"max":20,"std":5},"loop":{"typ":"bool","std":true},"ziehen":{"typ":"bool","std":true},"scrollLaenge":{"typ":"zahl","min":0.5,"max":2,"std":1},"proD":{"typ":"zahl","min":1,"max":6,"std":1,"ganz":true},"proT":{"typ":"zahl","min":1,"max":6,"std":1,"ganz":true},"proM":{"typ":"zahl","min":1,"max":6,"std":1,"ganz":true},"abstand":{"typ":"zahl","min":0,"max":80,"std":16,"ganz":true},"anschnitt":{"typ":"zahl","min":0,"max":160,"std":0,"ganz":true},"hoehe":{"typ":"wahl","werte":["auto","fest","verhaeltnis"],"std":"auto"},"hoehePx":{"typ":"zahl","min":120,"max":1200,"std":480,"ganz":true},"verhaeltnis":{"typ":"wahl","werte":["16/9","21/9","3/2","4/3","1/1","3/4"],"std":"16/9"},"uebergang":{"typ":"wahl","werte":["schieben","blenden","zoom","stapel"],"std":"schieben"},"dauer":{"typ":"zahl","min":100,"max":2000,"std":500,"ganz":true},"kurve":{"typ":"wahl","werte":["weich","linear","schnell"],"std":"weich"},"pfeile":{"typ":"bool","std":true},"pfeilStil":{"typ":"wahl","werte":["kreis","quadrat","symbol"],"std":"kreis"},"pfeilGroesse":{"typ":"zahl","min":24,"max":80,"std":44,"ganz":true},"pfeilPos":{"typ":"wahl","werte":["innen","aussen","unten"],"std":"innen"},"pfeilFarbe":{"typ":"farbe","std":""},"pfeilHg":{"typ":"farbe","std":""},"nav":{"typ":"wahl","werte":["punkte","striche","zahlen","balken","keine"],"std":"punkte"},"navPos":{"typ":"wahl","werte":["unten","innen"],"std":"unten"},"navGroesse":{"typ":"zahl","min":6,"max":24,"std":10,"ganz":true},"navFarbe":{"typ":"farbe","std":""},"navAktiv":{"typ":"farbe","std":""},"rundung":{"typ":"zahl","min":0,"max":48,"std":0,"ganz":true},"schatten":{"typ":"wahl","werte":["kein","leicht","mittel","stark"],"std":"kein"},"rahmen":{"typ":"zahl","min":0,"max":8,"std":0,"ganz":true},"rahmenFarbe":{"typ":"farbe","std":""},"innen":{"typ":"zahl","min":0,"max":80,"std":0,"ganz":true},"folieHg":{"typ":"farbe","std":""},"label":{"typ":"text","max":120,"std":""}},"folie":{"ausrichtung":{"typ":"wahl","werte":["oben","mitte","unten"],"std":"oben"}}};
	window.scrollplanerBausteine = Array.isArray( bausteine ) ? bausteine : [];
	/* slider/editor.js */
	/* Website-Planer-Slider im Block-Editor (FA-70, FA-76, FA-77, NFA-20). Ohne Build-Schritt: nutzt die wp.*-Globals.
   Gespeichert wird ein normaler Block-Wrapper mit den Inhalten (useBlockProps.save + InnerBlocks.Content), alles andere
   baut der Server. Standard-Einstellungen (Farbe, Abstände, Rahmen, Schrift, Anker) kommen aus block.json „supports“. */
( function ( window ) {
	var wp = window.wp, R = window.scrollplanerSliderRegeln;

	// ---- Werte prüfen: gleiche Regeln wie scrollplaner_slider_werte() in slider.php (beide lesen regeln.json) ----
	var N = '\\s*\\d{1,3}(?:\\.\\d+)?%?\\s*';
	var RGB = new RegExp( '^rgba?\\(' + N + ',' + N + ',' + N + '(?:,\\s*(?:0|1|0?\\.\\d+)\\s*)?\\)$', 'i' );
	function farbe( v ) {
		if ( typeof v !== 'string' || v.length > 80 ) return '';
		v = v.replace( /^[ \t\n\r\0\x0B]+|[ \t\n\r\0\x0B]+$/g, '' );
		if ( /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test( v ) || RGB.test( v ) || /^var\(--wp--preset--color--[a-z0-9-]{1,60}\)$/.test( v ) ) return v;
		return '';
	}
	function wert( r, v ) {
		switch ( r.typ ) {
			case 'wahl': return typeof v === 'string' && r.werte.indexOf( v ) >= 0 ? v : r.std;
			case 'bool': return typeof v === 'boolean' ? v : r.std;
			case 'zahl':
				if ( typeof v !== 'number' || ! isFinite( v ) ) return r.std;
				v = Math.max( r.min, Math.min( r.max, v ) );
				return r.ganz ? Math.round( v ) : Math.round( v * 100 ) / 100;
			case 'farbe': return farbe( v ) || r.std;
			case 'text':
				if ( typeof v !== 'string' ) return r.std;
				v = v.replace( /[\x00-\x1f\x7f<>"`]/g, '' ).replace( /^ +| +$/g, '' );
				return Array.from( v ).slice( 0, r.max ).join( '' );
		}
		return r.std;
	}
	function werte( a, art ) {
		var regeln = R[ art || 'slider' ], out = {};
		a = a && typeof a === 'object' ? a : {};
		Object.keys( regeln ).forEach( function ( k ) { out[ k ] = wert( regeln[ k ], Object.prototype.hasOwnProperty.call( a, k ) ? a[ k ] : null ); } );
		return out;
	}
	var KURVEN = { weich: 'cubic-bezier(.4,0,.2,1)', linear: 'linear', schnell: 'cubic-bezier(.2,.8,.2,1)' };
	function variablen( w ) {
		var s = w.uebergang === 'schieben', v = {
			'--spl-pv-d': s ? w.proD : 1, '--spl-pv-t': s ? w.proT : 1, '--spl-pv-m': s ? w.proM : 1,
			'--spl-gap': w.abstand + 'px', '--spl-peek': ( s ? w.anschnitt : 0 ) + 'px', '--spl-dauer': w.dauer + 'ms',
			'--spl-kurve': KURVEN[ w.kurve ], '--spl-pfeil': w.pfeilGroesse + 'px', '--spl-nav': w.navGroesse + 'px',
			'--spl-rund': w.rundung + 'px', '--spl-rahmen': w.rahmen + 'px', '--spl-innen': w.innen + 'px',
		};
		if ( w.hoehe === 'fest' ) v[ '--spl-h' ] = w.hoehePx + 'px';
		if ( w.hoehe === 'verhaeltnis' ) v[ '--spl-ratio' ] = w.verhaeltnis;
		[ [ 'pfeilFarbe', '--spl-pfeil-farbe' ], [ 'pfeilHg', '--spl-pfeil-hg' ], [ 'navFarbe', '--spl-nav-farbe' ], [ 'navAktiv', '--spl-nav-aktiv' ],
			[ 'rahmenFarbe', '--spl-rahmen-farbe' ], [ 'folieHg', '--spl-folie-hg' ] ].forEach( function ( p ) { if ( w[ p[ 0 ] ] ) v[ p[ 1 ] ] = w[ p[ 0 ] ]; } );
		return v;
	}
	function variablenText( w ) {
		var v = variablen( w );
		return Object.keys( v ).map( function ( k ) { return k + ':' + v[ k ] + ';'; } ).join( '' );
	}
	function klassen( w ) {
		return 'spl spl-u-' + w.uebergang + ' spl-m-' + w.modus + ' spl-h-' + w.hoehe + ' spl-p-' + ( w.pfeile ? w.pfeilPos : 'aus' ) +
			' spl-ps-' + w.pfeilStil + ' spl-n-' + w.nav + ' spl-np-' + w.navPos + ' spl-s-' + w.schatten;
	}
	window.scrollplanerSlider = { farbe: farbe, werte: werte, variablen: variablenText, klassen: klassen };
	if ( ! wp || ! wp.blocks || ! wp.blockEditor || ! R ) return;

	// ---- Block-Editor ----
	var el = wp.element.createElement, Fragment = wp.element.Fragment, useRef = wp.element.useRef;
	var be = wp.blockEditor, c = wp.components, data = wp.data;
	var __ = wp.i18n && wp.i18n.__ ? wp.i18n.__ : function ( s ) { return s; };
	var REG = R.slider;

	function useFarben() {
		var p = be.useSettings ? be.useSettings( 'color.palette' )[ 0 ] : ( be.useSetting ? be.useSetting( 'color.palette' ) : null );
		return Array.isArray( p ) ? p : [];
	}
	// Theme-Farben als Variable speichern (folgt Änderungen am Theme), eigene Farben als Hex
	function FarbFeld( p ) {
		var palette = useFarben(), wertJetzt = p.value || '';
		var m = /^var\(--wp--preset--color--([a-z0-9-]+)\)$/.exec( wertJetzt ), anzeige = wertJetzt;
		if ( m ) palette.forEach( function ( f ) { if ( f.slug === m[ 1 ] ) anzeige = f.color; } );
		return el( c.BaseControl, { label: p.label, __nextHasNoMarginBottom: true },
			el( c.ColorPalette, {
				colors: palette, value: anzeige || undefined, clearable: true,
				onChange: function ( v ) {
					var treffer = null;
					palette.forEach( function ( f ) { if ( v && f.color && f.color.toLowerCase() === String( v ).toLowerCase() ) treffer = f; } );
					p.onChange( treffer ? 'var(--wp--preset--color--' + treffer.slug + ')' : farbe( v || '' ) );
				},
			} ) );
	}
	function optionen( k, namen ) { return REG[ k ].werte.map( function ( x ) { return { value: x, label: namen[ x ] || x }; } ); }

	var VORLAGEN = [
		{ name: __( 'Schlicht', 'scrollplaner' ), a: {} },
		{ name: __( 'Karten', 'scrollplaner' ), a: { proD: 3, proT: 2, proM: 1, abstand: 24, rundung: 16, schatten: 'mittel', innen: 24, folieHg: 'var(--wp--preset--color--base)', pfeilPos: 'aussen', nav: 'striche' } },
		{ name: __( 'Vollbild', 'scrollplaner' ), a: { align: 'full', hoehe: 'verhaeltnis', verhaeltnis: '21/9', uebergang: 'blenden', dauer: 800, autoplay: true, intervall: 6, pfeilStil: 'symbol', pfeilGroesse: 56, pfeilFarbe: '#ffffff', nav: 'striche', navPos: 'innen', navFarbe: '#ffffff' } },
		{ name: __( 'Galerie', 'scrollplaner' ), a: { proD: 2, proT: 2, proM: 1, abstand: 12, anschnitt: 48, hoehe: 'verhaeltnis', verhaeltnis: '4/3', rundung: 12, nav: 'balken', pfeilPos: 'unten', pfeilStil: 'quadrat' } },
	];
	function vorlage( set, v ) {
		var a = {};
		Object.keys( REG ).forEach( function ( k ) { if ( k !== 'label' ) a[ k ] = undefined; } );
		Object.keys( v.a ).forEach( function ( k ) { a[ k ] = v.a[ k ]; } );
		set( a );
	}

	function Regler( w, set, k, label, hilfe ) {
		var r = REG[ k ];
		return el( c.RangeControl, { label: label, help: hilfe, value: w[ k ], min: r.min, max: r.max, step: r.ganz ? 1 : ( r.max <= 2 ? 0.1 : 0.5 ),
			onChange: function ( v ) { var o = {}; o[ k ] = typeof v === 'number' ? v : undefined; set( o ); }, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true } );
	}
	function Wahl( w, set, k, label, namen ) {
		return el( c.SelectControl, { label: label, value: w[ k ], options: optionen( k, namen ),
			onChange: function ( v ) { var o = {}; o[ k ] = v; set( o ); }, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true } );
	}
	function Schalter( w, set, k, label, hilfe ) {
		return el( c.ToggleControl, { label: label, help: hilfe, checked: !! w[ k ], onChange: function ( v ) { var o = {}; o[ k ] = !! v; set( o ); }, __nextHasNoMarginBottom: true } );
	}
	function Farbe( w, set, k, label ) {
		return el( FarbFeld, { label: label, value: w[ k ], onChange: function ( v ) { var o = {}; o[ k ] = v || undefined; set( o ); } } );
	}
	function Stapel() { return el.apply( null, [ c.__experimentalVStack || 'div', c.__experimentalVStack ? { spacing: 4 } : { style: { display: 'grid', gap: '16px' } } ].concat( [].slice.call( arguments ) ) ); }

	function Einstellungen( w, set ) {
		var schiebt = w.uebergang === 'schieben';
		return el( be.InspectorControls, null,
			el( c.PanelBody, { title: __( 'Vorlage', 'scrollplaner' ), initialOpen: false },
				el( 'p', null, __( 'Startpunkt wählen. Danach ist alles frei änderbar.', 'scrollplaner' ) ),
				el( 'div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } },
					VORLAGEN.map( function ( v ) { return el( c.Button, { key: v.name, variant: 'secondary', onClick: function () { vorlage( set, v ); } }, v.name ); } ) ) ),
			el( c.PanelBody, { title: __( 'Verhalten', 'scrollplaner' ) }, Stapel(
				Wahl( w, set, 'modus', __( 'Modus', 'scrollplaner' ), { manuell: __( 'Manuell (Pfeile, Wischen, Autoplay)', 'scrollplaner' ), scroll: __( 'Beim Scrollen der Seite', 'scrollplaner' ) } ),
				w.modus === 'scroll' ? Regler( w, set, 'scrollLaenge', __( 'Scroll-Länge je Folie (Bildschirmhöhen)', 'scrollplaner' ), __( 'Im Editor stehen die Folien nebeneinander. Den Scroll-Effekt zeigt die Vorschau der Seite.', 'scrollplaner' ) ) : null,
				w.modus === 'manuell' ? Schalter( w, set, 'autoplay', __( 'Autoplay', 'scrollplaner' ), __( 'Mit Pause-Knopf. Hält an, solange die Maus darüber ist oder der Slider den Fokus hat.', 'scrollplaner' ) ) : null,
				w.modus === 'manuell' && w.autoplay ? Regler( w, set, 'intervall', __( 'Intervall (Sekunden)', 'scrollplaner' ) ) : null,
				Schalter( w, set, 'loop', __( 'Endlos', 'scrollplaner' ), __( 'Nach der letzten Folie wieder die erste.', 'scrollplaner' ) ),
				Schalter( w, set, 'ziehen', __( 'Mit der Maus ziehen', 'scrollplaner' ), __( 'Wischen auf Touch-Geräten geht immer.', 'scrollplaner' ) ) ) ),
			el( c.PanelBody, { title: __( 'Übergang', 'scrollplaner' ), initialOpen: false }, Stapel(
				Wahl( w, set, 'uebergang', __( 'Art', 'scrollplaner' ), { schieben: __( 'Schieben', 'scrollplaner' ), blenden: __( 'Blenden', 'scrollplaner' ), zoom: __( 'Zoom', 'scrollplaner' ), stapel: __( 'Stapeln', 'scrollplaner' ) } ),
				Regler( w, set, 'dauer', __( 'Dauer (ms)', 'scrollplaner' ) ),
				Wahl( w, set, 'kurve', __( 'Kurve', 'scrollplaner' ), { weich: __( 'Weich', 'scrollplaner' ), linear: __( 'Linear', 'scrollplaner' ), schnell: __( 'Schnell, dann langsam', 'scrollplaner' ) } ) ) ),
			el( c.PanelBody, { title: __( 'Ansicht', 'scrollplaner' ), initialOpen: false }, Stapel(
				schiebt ? Regler( w, set, 'proD', __( 'Folien pro Ansicht: Desktop', 'scrollplaner' ) ) : el( 'p', null, __( 'Mehrere Folien pro Ansicht gibt es beim Übergang Schieben.', 'scrollplaner' ) ),
				schiebt ? Regler( w, set, 'proT', __( 'Tablet (bis 1024 px)', 'scrollplaner' ) ) : null,
				schiebt ? Regler( w, set, 'proM', __( 'Mobil (bis 600 px)', 'scrollplaner' ) ) : null,
				Regler( w, set, 'abstand', __( 'Abstand zwischen Folien (px)', 'scrollplaner' ) ),
				schiebt ? Regler( w, set, 'anschnitt', __( 'Anschnitt der Nachbarfolien (px)', 'scrollplaner' ) ) : null,
				Wahl( w, set, 'hoehe', __( 'Höhe', 'scrollplaner' ), { auto: __( 'Automatisch', 'scrollplaner' ), fest: __( 'Fest', 'scrollplaner' ), verhaeltnis: __( 'Seitenverhältnis', 'scrollplaner' ) } ),
				w.hoehe === 'fest' ? Regler( w, set, 'hoehePx', __( 'Höhe (px)', 'scrollplaner' ) ) : null,
				w.hoehe === 'verhaeltnis' ? Wahl( w, set, 'verhaeltnis', __( 'Seitenverhältnis', 'scrollplaner' ), {} ) : null ) ),
			el( c.PanelBody, { title: __( 'Pfeile', 'scrollplaner' ), initialOpen: false }, Stapel(
				Schalter( w, set, 'pfeile', __( 'Pfeile zeigen', 'scrollplaner' ) ),
				w.pfeile ? Wahl( w, set, 'pfeilStil', __( 'Stil', 'scrollplaner' ), { kreis: __( 'Kreis', 'scrollplaner' ), quadrat: __( 'Quadrat', 'scrollplaner' ), symbol: __( 'Nur Symbol', 'scrollplaner' ) } ) : null,
				w.pfeile ? Wahl( w, set, 'pfeilPos', __( 'Position', 'scrollplaner' ), { innen: __( 'Innen', 'scrollplaner' ), aussen: __( 'Außen', 'scrollplaner' ), unten: __( 'Unten', 'scrollplaner' ) } ) : null,
				w.pfeile ? Regler( w, set, 'pfeilGroesse', __( 'Größe (px)', 'scrollplaner' ) ) : null,
				w.pfeile ? Farbe( w, set, 'pfeilFarbe', __( 'Farbe', 'scrollplaner' ) ) : null,
				w.pfeile ? Farbe( w, set, 'pfeilHg', __( 'Hintergrund', 'scrollplaner' ) ) : null ) ),
			el( c.PanelBody, { title: __( 'Navigation', 'scrollplaner' ), initialOpen: false }, Stapel(
				Wahl( w, set, 'nav', __( 'Art', 'scrollplaner' ), { punkte: __( 'Punkte', 'scrollplaner' ), striche: __( 'Striche', 'scrollplaner' ), zahlen: __( 'Zahlen (2 / 5)', 'scrollplaner' ), balken: __( 'Fortschrittsbalken', 'scrollplaner' ), keine: __( 'Keine', 'scrollplaner' ) } ),
				w.nav !== 'keine' ? Wahl( w, set, 'navPos', __( 'Position', 'scrollplaner' ), { unten: __( 'Unter den Folien', 'scrollplaner' ), innen: __( 'In den Folien', 'scrollplaner' ) } ) : null,
				w.nav !== 'keine' ? Regler( w, set, 'navGroesse', __( 'Größe (px)', 'scrollplaner' ) ) : null,
				w.nav !== 'keine' ? Farbe( w, set, 'navFarbe', __( 'Farbe', 'scrollplaner' ) ) : null,
				w.nav !== 'keine' ? Farbe( w, set, 'navAktiv', __( 'Farbe aktiv', 'scrollplaner' ) ) : null ) ),
			el( c.PanelBody, { title: __( 'Alle Folien', 'scrollplaner' ), initialOpen: false }, Stapel(
				el( 'p', null, __( 'Gilt für alle Folien. Einzelne Folien stellst du über ihre eigenen Einstellungen (Farbe, Abstand, Rahmen, Schatten) anders ein.', 'scrollplaner' ) ),
				Farbe( w, set, 'folieHg', __( 'Hintergrund', 'scrollplaner' ) ),
				Regler( w, set, 'innen', __( 'Innenabstand (px)', 'scrollplaner' ) ),
				Regler( w, set, 'rundung', __( 'Rundung (px)', 'scrollplaner' ) ),
				Wahl( w, set, 'schatten', __( 'Schatten', 'scrollplaner' ), { kein: __( 'Kein', 'scrollplaner' ), leicht: __( 'Leicht', 'scrollplaner' ), mittel: __( 'Mittel', 'scrollplaner' ), stark: __( 'Stark', 'scrollplaner' ) } ),
				Regler( w, set, 'rahmen', __( 'Rahmen (px)', 'scrollplaner' ) ),
				w.rahmen > 0 ? Farbe( w, set, 'rahmenFarbe', __( 'Rahmenfarbe', 'scrollplaner' ) ) : null ) ),
			el( c.PanelBody, { title: __( 'Barrierefreiheit', 'scrollplaner' ), initialOpen: false },
				el( c.TextControl, { label: __( 'Name für Screenreader', 'scrollplaner' ), help: __( 'Zum Beispiel „Referenzen“. Ohne Angabe: „Slider“.', 'scrollplaner' ), value: w.label,
					onChange: function ( v ) { set( { label: v } ); }, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true } ) ) );
	}

	var SVG = function ( d ) { return el( 'svg', { viewBox: '0 0 24 24', 'aria-hidden': true, focusable: false }, el( 'path', { d: d, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } ) ); };

	function SliderEdit( props ) {
		var a = props.attributes, set = props.setAttributes, w = werte( a ), bahn = useRef();
		var n = data.useSelect( function ( s ) { return s( 'core/block-editor' ).getBlockCount( props.clientId ); }, [ props.clientId ] );
		// Im Editor stehen die Folien immer nebeneinander (S-05), Übergänge zeigt die Vorschau der Seite
		var ansicht = Object.assign( {}, w, { uebergang: 'schieben' } );
		var stil = variablen( w );
		var blockProps = be.useBlockProps( { className: klassen( ansicht ) + ' spl-an spl-editor', style: stil } );
		var bahnProps = be.useInnerBlocksProps( { className: 'spl-bahn', ref: bahn }, {
			allowedBlocks: [ 'scrollplaner/folie' ], orientation: 'horizontal', renderAppender: false,
			template: [ [ 'scrollplaner/folie' ], [ 'scrollplaner/folie' ], [ 'scrollplaner/folie' ] ],
		} );
		function blaettern( r ) { var b = bahn.current; if ( b ) b.scrollBy( { left: r * b.clientWidth, behavior: 'smooth' } ); }
		var pfeile = w.pfeile ? [
			el( 'button', { key: 'z', type: 'button', className: 'spl-pfeil spl-zurueck', 'aria-label': __( 'Vorherige Folie', 'scrollplaner' ), onClick: function () { blaettern( -1 ); } }, SVG( 'M15 5l-7 7 7 7' ) ),
			el( 'button', { key: 'w', type: 'button', className: 'spl-pfeil spl-weiter', 'aria-label': __( 'Nächste Folie', 'scrollplaner' ), onClick: function () { blaettern( 1 ); } }, SVG( 'M9 5l7 7-7 7' ) ),
		] : [];
		var nav = null, i;
		if ( w.nav === 'punkte' || w.nav === 'striche' ) {
			var punkte = [];
			for ( i = 0; i < n; i++ ) punkte.push( el( 'span', { key: i, className: 'spl-punkt', 'aria-current': i === 0 ? 'true' : undefined } ) );
			nav = el( 'div', { className: 'spl-nav', 'aria-hidden': true }, punkte );
		} else if ( w.nav === 'zahlen' ) nav = el( 'div', { className: 'spl-nav spl-zahl', 'aria-hidden': true }, el( 'span', { className: 'spl-akt' }, '1' ), ' / ' + n );
		else if ( w.nav === 'balken' ) nav = el( 'div', { className: 'spl-nav spl-balken', 'aria-hidden': true, style: { '--spl-fortschritt': ( 100 / Math.max( 1, n ) ) + '%' } }, el( 'span' ) );
		var pause = w.autoplay && w.modus === 'manuell' ? el( 'span', { className: 'spl-pause', 'aria-hidden': true }, SVG( 'M9 6v12M15 6v12' ) ) : null;
		var leiste = [ pause, nav ].concat( w.pfeilPos === 'unten' ? pfeile : [] );
		var leisteDa = !! ( pause || nav || ( w.pfeilPos === 'unten' && pfeile.length ) );
		function neu() { data.dispatch( 'core/block-editor' ).insertBlock( wp.blocks.createBlock( 'scrollplaner/folie' ), undefined, props.clientId ); }
		return el( Fragment, null,
			Einstellungen( w, set ),
			el( be.BlockControls, { group: 'other' },
				el( c.ToolbarButton, { icon: 'plus', label: __( 'Folie hinzufügen', 'scrollplaner' ), onClick: neu } ) ),
			el( 'div', blockProps,
				el( 'div', { className: 'spl-buehne' },
					el( 'div', { className: 'spl-rahmen' },
						w.pfeilPos === 'aussen' ? pfeile : null,
						el( 'div', bahnProps ),
						w.pfeilPos === 'innen' ? pfeile : null,
						w.navPos === 'innen' && leisteDa ? el( 'div', { className: 'spl-leiste spl-leiste-innen' }, leiste ) : null ),
					w.navPos !== 'innen' && leisteDa ? el( 'div', { className: 'spl-leiste' }, leiste ) : null ),
				props.isSelected ? el( 'div', { className: 'spl-editor-neu' },
					el( c.Button, { variant: 'secondary', icon: 'plus', onClick: neu }, __( 'Folie hinzufügen', 'scrollplaner' ) ) ) : null ) );
	}

	function FolieEdit( props ) {
		var w = werte( props.attributes, 'folie' ), set = props.setAttributes;
		var blockProps = be.useBlockProps( { className: 'spl-folie spl-a-' + w.ausrichtung } );
		var innen = be.useInnerBlocksProps( { className: 'spl-folie-inhalt' }, {
			template: [ [ 'core/heading', { level: 3, placeholder: __( 'Titel der Folie', 'scrollplaner' ) } ], [ 'core/paragraph', { placeholder: __( 'Text der Folie …', 'scrollplaner' ) } ] ],
		} );
		return el( Fragment, null,
			el( be.BlockControls, { group: 'block' },
				el( be.BlockVerticalAlignmentToolbar || 'span', {
					value: { oben: 'top', mitte: 'center', unten: 'bottom' }[ w.ausrichtung ],
					onChange: function ( v ) { set( { ausrichtung: { top: 'oben', center: 'mitte', bottom: 'unten' }[ v ] } ); },
				} ) ),
			el( 'div', blockProps, el( 'div', innen ) ) );
	}

	function SpeichernMitWrapper() { return el( 'div', be.useBlockProps.save(), el( be.InnerBlocks.Content ) ); }

	wp.blocks.registerBlockType( 'scrollplaner/slider', { edit: SliderEdit, save: SpeichernMitWrapper } );
	wp.blocks.registerBlockType( 'scrollplaner/folie', { edit: FolieEdit, save: SpeichernMitWrapper } );
} )( window );
	/* animation/editor.js */
	/* Website-Planer-Scroll-Animation im Block-Editor (ZUS-45). Ohne Build-Schritt: nutzt die wp.*-Globals.
   Dynamischer Block (save = null): zeigt nur einen schmalen Hinweis, die Keyframes bearbeitest du im Website Planer. */
( function ( window ) {
	var wp = window.wp, h = wp.element.createElement, __ = wp.i18n.__, sprintf = wp.i18n.sprintf;
	wp.blocks.registerBlockType( 'scrollplaner/animation', {
		edit: function ( props ) {
			var k = props.attributes.k || [];
			return h( 'div', wp.blockEditor.useBlockProps( { className: 'scrollplaner-animation-hinweis', style: { fontSize: '13px', padding: '4px 8px', border: '1px dashed #9aa0a8', borderRadius: '4px', color: '#5c6270' } } ),
				/* translators: %d: number of keyframes */
				sprintf( __( 'Scroll-Animation für den nächsten Block (%d Keyframes). Bearbeiten im Website Planer.', 'scrollplaner' ), k.length ) );
		},
		save: function () { return null; },
	} );
}( window ) );
	/* bausteine/editor.js */
	/* Eigene Blöcke aus Bauplänen im Block-Editor (FA-82, FA-83).
   Jeder Bauplan wird zu einem Block „scrollplaner-baustein/<name>“, der normale Kern-Blöcke in fester Struktur enthält
   (Gruppe, Überschrift, Absatz, Bild, Buttons). Texte, Bilder und alle Standard-Einstellungen bearbeitet man wie gewohnt.
   Für jede Wiederholung gibt es einen Listen-Block und einen Eintrags-Block; Einträge lassen sich hinzufügen und verschieben.
   Gespeichert wird nur ein normaler Wrapper mit den Inhalten; die Gestaltung kommt vom Server (CSS aus dem Bauplan),
   deshalb bleiben Blöcke gültig, wenn der Bauplan sich ändert. Baupläne prüft der Server, hier werden sie nur gelesen. */
( function () {
	var wp = window.wp, liste = window.scrollplanerBausteine;
	if ( ! wp || ! wp.blocks || ! Array.isArray( liste ) ) {
		return;
	}
	var el = wp.element.createElement, be = wp.blockEditor, __ = wp.i18n.__, sprintf = wp.i18n.sprintf;
	var RAHMEN = { radius: true, color: true, width: true, style: true };

	function speichern() {
		return el( 'div', be.useBlockProps.save(), el( be.InnerBlocks.Content ) );
	}

	// Vorlage (InnerBlocks-template) aus einem Knoten
	function vorlage( k, n, wurzelName ) {
		var kl = 'plb-' + n + '__' + k.id;
		switch ( k.typ ) {
			case 'gruppe':
				return [ 'core/group', { className: kl }, kinderVorlage( k, n, wurzelName ) ];
			case 'ueberschrift':
				return [ 'core/heading', { level: k.ebene || 3, placeholder: k.platzhalter || __( 'Überschrift', 'scrollplaner' ), className: kl } ];
			case 'text':
				return [ 'core/paragraph', { placeholder: k.platzhalter || __( 'Text', 'scrollplaner' ), className: kl } ];
			case 'bild':
				return [ 'core/image', { className: kl } ];
			case 'svg':
				return [ wurzelName + '--' + k.id, {} ];
			case 'button':
				return [ 'core/buttons', { className: kl }, [ [ 'core/button', { placeholder: k.platzhalter || __( 'Button', 'scrollplaner' ) } ] ] ];
			case 'wiederholung':
				var eintraege = [];
				for ( var i = 0; i < ( k.anzahl || 3 ); i++ ) {
					eintraege.push( [ wurzelName + '--' + k.id, {}, kinderVorlage( k, n, wurzelName ) ] );
				}
				return [ wurzelName + '--' + k.id + '-liste', {}, eintraege ];
		}
		return [ 'core/paragraph', {} ];
	}
	function kinderVorlage( k, n, wurzelName ) {
		return ( k.kinder || [] ).map( function ( c ) { return vorlage( c, n, wurzelName ); } );
	}

	function hinweis( text ) {
		var c = wp.components;
		if ( ! be.InspectorControls || ! c || ! c.PanelBody ) {
			return null;
		}
		return el( be.InspectorControls, {}, el( c.PanelBody, { title: __( 'Gestaltung', 'scrollplaner' ) }, el( 'p', {}, text ) ) );
	}

	function anmelden( b ) {
		var n = b.name, wurzelName = 'scrollplaner-baustein/' + n;
		var tpl = kinderVorlage( b.wurzel, n, wurzelName );
		// Vorlagen lesbar für Prüfwerkzeuge (tools/blockpruefung).
		window.scrollplanerBausteinVorlagen = window.scrollplanerBausteinVorlagen || {};
		window.scrollplanerBausteinVorlagen[ wurzelName ] = tpl;
		wp.blocks.registerBlockType( wurzelName, {
			apiVersion: 3,
			title: b.titel,
			description: b.beschreibung,
			category: 'design',
			icon: b.symbol,
			supports: {
				align: [ 'wide', 'full' ], anchor: true, html: false,
				color: { background: true, text: true, link: true, gradients: true },
				spacing: { padding: true, margin: true },
				typography: { fontSize: true, lineHeight: true },
				__experimentalBorder: RAHMEN
			},
			edit: function () {
				var props = be.useInnerBlocksProps( be.useBlockProps( { className: 'plb plb-' + n } ), { template: tpl, templateLock: 'all' } );
				return el( wp.element.Fragment, {},
					hinweis( sprintf( /* translators: %s: Name des Bauplans. */ __( 'Aufbau, Abstände und Formen dieses Blocks kommen aus dem Bauplan „%s“ (Website Planer, Blöcke bauen). Texte, Bilder, Farben und Abstände der einzelnen Teile änderst du hier wie bei jedem Block.', 'scrollplaner' ), b.titel ) ),
					el( 'div', props ) );
			},
			save: speichern
		} );
		var wdh = [];
		( function such( k ) {
			if ( k.typ === 'wiederholung' ) { wdh.push( k ); }
			( k.kinder || [] ).forEach( such );
		} )( b.wurzel );
		// ZUS-53: SVG-Teile (dynamisch, das SVG kommt bereinigt vom Server)
		var svgs = [];
		( function such( k ) {
			if ( k.typ === 'svg' ) { svgs.push( k ); }
			( k.kinder || [] ).forEach( such );
		} )( b.wurzel );
		svgs.forEach( function ( k ) {
			wp.blocks.registerBlockType( wurzelName + '--' + k.id, {
				apiVersion: 3,
				title: b.titel + ': SVG',
				category: 'design',
				icon: b.symbol,
				ancestor: [ wurzelName ],
				supports: { html: false, inserter: false, reusable: false },
				edit: function () {
					return el( 'div', be.useBlockProps( { className: 'plb-svg plb-' + n + '__' + k.id, dangerouslySetInnerHTML: { __html: k.svg } } ) );
				},
				save: function () { return null; }
			} );
		} );
		wdh.forEach( function ( w ) {
			var eintrag = wurzelName + '--' + w.id, listeName = eintrag + '-liste';
			var eTpl = kinderVorlage( w, n, wurzelName ), lTpl = [];
			for ( var i = 0; i < ( w.anzahl || 3 ); i++ ) { lTpl.push( [ eintrag, {}, eTpl ] ); }
			wp.blocks.registerBlockType( listeName, {
				apiVersion: 3,
				title: sprintf( /* translators: %s: Name des Blocks. */ __( '%s: Liste', 'scrollplaner' ), b.titel ),
				category: 'design',
				icon: b.symbol,
				ancestor: [ wurzelName ],
				supports: { html: false, inserter: false, reusable: false },
				edit: function () {
					var props = be.useInnerBlocksProps( be.useBlockProps( { className: 'plb-liste plb-' + n + '__' + w.id + '-liste' } ), {
						allowedBlocks: [ eintrag ], template: lTpl, templateLock: false,
						renderAppender: be.InnerBlocks.ButtonBlockAppender
					} );
					return el( 'div', props );
				},
				save: speichern
			} );
			wp.blocks.registerBlockType( eintrag, {
				apiVersion: 3,
				title: b.titel + ': ' + w.titel,
				category: 'design',
				icon: b.symbol,
				parent: [ listeName ],
				supports: {
					html: false, reusable: false, anchor: true,
					color: { background: true, text: true, link: true },
					spacing: { padding: true },
					__experimentalBorder: RAHMEN,
					shadow: true
				},
				edit: function () {
					var props = be.useInnerBlocksProps( be.useBlockProps( { className: 'plb-eintrag plb-' + n + '__' + w.id } ), { template: eTpl, templateLock: 'all' } );
					return el( 'div', props );
				},
				save: speichern
			} );
		} );
	}

	liste.forEach( function ( b ) {
		try {
			anmelden( b );
		} catch ( e ) {
			if ( window.console ) { window.console.warn( 'scrollplaner-baustein ' + b.name, e ); }
		}
	} );
}() );
};
window.plPluginCss = "/* Website-Planer-Slider (FA-70 bis FA-78). Website und Block-Editor.\n   Werte kommen als CSS-Variablen vom Server (render_callback) bzw. aus der Vorschau im Editor.\n   Standardfarben aus dem Theme (--wp--preset--color--*), alles mit niedriger Spezifität, damit Theme-CSS leicht übersteuert. */\n\n/* Basis: Folien pro Ansicht nach Breite */\n.spl { --spl-pv: var(--spl-pv-d, 1); }\n@media (max-width: 1024px) { .spl { --spl-pv: var(--spl-pv-t, 1); } }\n@media (max-width: 600px) { .spl { --spl-pv: var(--spl-pv-m, 1); } }\n\n:where(.spl) {\n\tposition: relative;\n\tbox-sizing: border-box;\n\t--spl-farbe: var(--wp--preset--color--contrast, currentColor);\n\t--spl-grund: var(--wp--preset--color--base, #fff);\n\t--spl-fokus: var(--spl-nav-aktiv, var(--wp--preset--color--primary, #2f5bff));\n}\n:where(.spl) *, :where(.spl) *::before, :where(.spl) *::after { box-sizing: border-box; }\n:where(.spl .spl-rahmen) { position: relative; }\n\n/* Bahn: Folien nebeneinander, einrastend (auch ohne JavaScript) */\n:where(.spl .spl-bahn) {\n\tdisplay: flex;\n\tgap: var(--spl-gap, 16px);\n\toverflow-x: auto;\n\toverflow-y: hidden;\n\tscroll-snap-type: x mandatory;\n\tscroll-padding-inline: var(--spl-peek, 0px);\n\tpadding-inline: var(--spl-peek, 0px);\n\toverscroll-behavior-x: contain;\n\tscrollbar-width: thin;\n\toutline: none;\n}\n:where(.spl-an .spl-bahn) { scrollbar-width: none; }\n.spl-an .spl-bahn::-webkit-scrollbar { display: none; }\n:where(.spl .spl-bahn):focus-visible { outline: 2px solid var(--spl-fokus); outline-offset: 2px; }\n.spl-s-leicht .spl-bahn { padding-block: 4px 8px; }\n.spl-s-mittel .spl-bahn { padding-block: 8px 24px; }\n.spl-s-stark .spl-bahn { padding-block: 16px 44px; }\n\n:where(.spl .spl-folie) {\n\tflex: 0 0 calc((100% - (var(--spl-pv) - 1) * var(--spl-gap, 16px)) / var(--spl-pv));\n\tmin-width: 0;\n\tmargin: 0;\n\tscroll-snap-align: start;\n\tdisplay: flex;\n\tflex-direction: column;\n\tpadding: var(--spl-innen, 0px);\n\tbackground: var(--spl-f-hg, var(--spl-folie-hg, transparent));\n\tborder: var(--spl-rahmen, 0px) solid var(--spl-rahmen-farbe, currentColor);\n\tborder-radius: var(--spl-rund, 0px);\n\toverflow: hidden;\n}\n.spl-s-leicht .spl-folie { box-shadow: 0 1px 3px rgba(0, 0, 0, .12), 0 1px 2px rgba(0, 0, 0, .08); }\n.spl-s-mittel .spl-folie { box-shadow: 0 6px 20px rgba(0, 0, 0, .14); }\n.spl-s-stark .spl-folie { box-shadow: 0 18px 40px rgba(0, 0, 0, .24); }\n:where(.spl .spl-a-mitte) { justify-content: center; }\n:where(.spl .spl-a-unten) { justify-content: flex-end; }\n\n/* Inhalte einer Folie: Abstände wie im Theme, Bild oder Cover allein füllt die Folie */\n:where(.spl .spl-folie-inhalt) { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }\n:where(.spl-a-mitte .spl-folie-inhalt) { justify-content: center; }\n:where(.spl-a-unten .spl-folie-inhalt) { justify-content: flex-end; }\n:where(.spl .spl-folie-inhalt > *) { margin-block: 0; }\n:where(.spl .spl-folie-inhalt > * + *) { margin-block-start: var(--wp--style--block-gap, 1em); }\n:where(.spl .spl-folie-inhalt > :is(.wp-block-image, .wp-block-cover, .wp-block-video):only-child) { flex: 1 1 auto; margin: 0; min-height: 0; }\n:where(.spl .spl-folie-inhalt > .wp-block-image:only-child img) { display: block; width: 100%; height: auto; }\n:where(.spl:is(.spl-h-fest, .spl-h-verhaeltnis) .spl-folie-inhalt > .wp-block-image:only-child img) { height: 100%; object-fit: cover; }\n:where(.spl-h-fest .spl-folie) { height: var(--spl-h, 480px); }\n:where(.spl-h-verhaeltnis .spl-folie) { aspect-ratio: var(--spl-ratio, 16/9); }\n\n/* Ohne JavaScript: Bedienelemente aus, Bahn bleibt scrollbar */\n.spl:not(.spl-an) :is(.spl-pfeil, .spl-leiste, .spl-pause) { display: none; }\n\n/* Übergänge Blenden, Zoom, Stapeln: Folien übereinander */\n.spl-an:is(.spl-u-blenden, .spl-u-zoom, .spl-u-stapel) .spl-bahn {\n\tdisplay: grid;\n\toverflow: hidden;\n\tscroll-snap-type: none;\n\tpadding-inline: 0;\n\ttouch-action: pan-y;\n\t/* Gleiche Rundung wie die Folien: eine vergrößerte Folie (Zoom, Stapeln) wird sonst eckig abgeschnitten. */\n\tborder-radius: var(--spl-rund, 0px);\n}\n.spl-an:is(.spl-u-blenden, .spl-u-zoom, .spl-u-stapel) .spl-folie {\n\tgrid-area: 1 / 1;\n\topacity: 0;\n\tvisibility: hidden;\n\ttransition: opacity var(--spl-dauer, 500ms) var(--spl-kurve, ease), transform var(--spl-dauer, 500ms) var(--spl-kurve, ease), visibility 0s linear var(--spl-dauer, 500ms);\n}\n.spl-an:is(.spl-u-blenden, .spl-u-zoom, .spl-u-stapel) .spl-folie.spl-aktiv {\n\topacity: 1;\n\tvisibility: visible;\n\tz-index: 1;\n\ttransform: none;\n\ttransition-delay: 0s;\n}\n.spl-an.spl-u-zoom .spl-folie { transform: scale(1.08); }\n.spl-an.spl-u-zoom .spl-folie.spl-vorher { transform: scale(.94); }\n.spl-an.spl-u-stapel .spl-folie { transform: translateX(12%); }\n.spl-an.spl-u-stapel .spl-folie.spl-vorher { transform: scale(.92); }\n\n/* Ziehen mit der Maus */\n.spl-ziehen .spl-bahn { cursor: grab; }\n.spl-zieht .spl-bahn { cursor: grabbing; scroll-snap-type: none; user-select: none; -webkit-user-select: none; }\n\n/* Pfeile */\n:where(.spl .spl-pfeil) {\n\tappearance: none;\n\t-webkit-appearance: none;\n\tdisplay: inline-grid;\n\tplace-items: center;\n\twidth: var(--spl-pfeil, 44px);\n\theight: var(--spl-pfeil, 44px);\n\tmargin: 0;\n\tpadding: 0;\n\tborder: 0;\n\tborder-radius: 50%;\n\tcolor: var(--spl-pfeil-farbe, var(--spl-farbe));\n\tbackground: var(--spl-pfeil-hg, var(--spl-grund));\n\tbox-shadow: 0 1px 4px rgba(0, 0, 0, .2);\n\tcursor: pointer;\n\ttransition: opacity .2s, scale .2s;\n}\n:where(.spl .spl-pfeil svg) { width: 50%; height: 50%; display: block; }\n:where(.spl .spl-pfeil):hover { scale: 1.06; }\n:where(.spl .spl-pfeil):focus-visible, :where(.spl .spl-punkt):focus-visible, :where(.spl .spl-pause):focus-visible { outline: 2px solid var(--spl-fokus); outline-offset: 2px; }\n:where(.spl .spl-pfeil):disabled { opacity: .35; cursor: default; scale: 1; }\n:where(.spl-ps-quadrat .spl-pfeil) { border-radius: 6px; }\n:where(.spl-ps-symbol .spl-pfeil) { background: var(--spl-pfeil-hg, transparent); box-shadow: none; }\n:where(.spl-ps-symbol .spl-pfeil svg) { width: 80%; height: 80%; }\n\n.spl-p-innen .spl-rahmen > .spl-pfeil, .spl-p-aussen .spl-rahmen > .spl-pfeil { position: absolute; top: 50%; translate: 0 -50%; z-index: 3; }\n.spl-p-innen .spl-rahmen > .spl-zurueck { left: 12px; }\n.spl-p-innen .spl-rahmen > .spl-weiter { right: 12px; }\n/* Pfeile innen liegen nie über Text: Inhalt der Folien rückt so weit ein, wie der Pfeil breit ist (FA-77).\n   Ein Bild, Cover oder Video allein in der Folie bleibt randlos, der Pfeil liegt dann über dem Bild. */\n.spl-p-innen .spl-folie-inhalt { padding-inline: max(0px, calc(var(--spl-pfeil, 44px) + 20px - var(--spl-innen, 0px))); }\n.spl-p-innen .spl-folie-inhalt:has(> :is(.wp-block-image, .wp-block-cover, .wp-block-video):only-child) { padding-inline: 0; }\n.spl-p-aussen .spl-rahmen { padding-inline: calc(var(--spl-pfeil, 44px) + 12px); }\n.spl-p-aussen .spl-rahmen > .spl-zurueck { left: 0; }\n.spl-p-aussen .spl-rahmen > .spl-weiter { right: 0; }\n/* Handy: Pfeile und Leiste nie über dem Inhalt (FA-77). Reihe unter der Bahn: zurück, Navigation, weiter. */\n@media (max-width: 600px) {\n\t.spl-an .spl-rahmen { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; }\n\t.spl-an .spl-rahmen > .spl-bahn { flex: 0 0 100%; min-width: 0; }\n\t.spl-p-aussen .spl-rahmen { padding-inline: 0; }\n\t.spl-p-innen .spl-rahmen > .spl-pfeil, .spl-p-aussen .spl-rahmen > .spl-pfeil { position: static; translate: none; order: 1; }\n\t.spl-rahmen > .spl-weiter { order: 3; }\n\t.spl-p-innen .spl-folie-inhalt { padding-inline: 0; }\n\t.spl .spl-rahmen > .spl-leiste-innen { position: static; order: 2; flex: 0 1 auto; margin: 0; pointer-events: auto; }\n\t:where(.spl .spl-rahmen) ~ .spl-leiste { margin-top: 12px; }\n}\n\n/* Leiste unter oder in der Bahn: Pause, Pfeile (Position unten), Navigation */\n:where(.spl .spl-leiste) { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 12px; margin-top: 16px; color: var(--spl-nav-farbe, var(--spl-farbe)); }\n:where(.spl .spl-leiste-innen) { position: absolute; left: 0; right: 0; bottom: 14px; margin: 0; z-index: 3; pointer-events: none; }\n:where(.spl .spl-leiste-innen > *) { pointer-events: auto; }\n:where(.spl .spl-leiste .spl-pause) { order: -2; }\n:where(.spl .spl-leiste .spl-zurueck) { order: -1; }\n:where(.spl .spl-leiste .spl-weiter) { order: 1; }\n\n/* Navigation */\n:where(.spl .spl-nav) { display: flex; align-items: center; gap: calc(var(--spl-nav, 10px) * .8); }\n:where(.spl .spl-punkt) {\n\tappearance: none;\n\t-webkit-appearance: none;\n\tposition: relative;\n\twidth: var(--spl-nav, 10px);\n\theight: var(--spl-nav, 10px);\n\tmargin: 0;\n\tpadding: 0;\n\tborder: 0;\n\tborder-radius: 50%;\n\tbackground: var(--spl-nav-farbe, var(--spl-farbe));\n\topacity: .35;\n\tcursor: pointer;\n\ttransition: opacity .2s, width .2s;\n}\n:where(.spl .spl-punkt)::after { content: \"\"; position: absolute; inset: -8px; }\n:where(.spl .spl-punkt)[aria-current=\"true\"] { opacity: 1; background: var(--spl-nav-aktiv, var(--spl-nav-farbe, var(--spl-farbe))); }\n:where(.spl-n-striche .spl-punkt) { width: calc(var(--spl-nav, 10px) * 2.4); height: max(3px, calc(var(--spl-nav, 10px) * .4)); border-radius: 99px; }\n:where(.spl-n-striche .spl-punkt)[aria-current=\"true\"] { width: calc(var(--spl-nav, 10px) * 4.4); }\n:where(.spl .spl-zahl) { font-variant-numeric: tabular-nums; font-size: max(13px, calc(var(--spl-nav, 10px) * 1.5)); line-height: 1; }\n:where(.spl .spl-akt) { color: var(--spl-nav-aktiv, inherit); font-weight: 600; }\n:where(.spl .spl-balken) { position: relative; width: min(240px, 60%); height: max(3px, calc(var(--spl-nav, 10px) * .4)); border-radius: 99px; overflow: hidden; }\n:where(.spl .spl-balken)::before { content: \"\"; position: absolute; inset: 0; background: var(--spl-nav-farbe, var(--spl-farbe)); opacity: .25; }\n:where(.spl .spl-balken > span) { position: absolute; left: 0; top: 0; bottom: 0; width: var(--spl-fortschritt, 0%); background: var(--spl-nav-aktiv, var(--spl-nav-farbe, var(--spl-farbe))); transition: width var(--spl-dauer, 500ms) var(--spl-kurve, ease); }\n\n/* Pause-Knopf (Autoplay) */\n:where(.spl .spl-pause) {\n\tappearance: none;\n\t-webkit-appearance: none;\n\tdisplay: inline-grid;\n\tplace-items: center;\n\twidth: 32px;\n\theight: 32px;\n\tmargin: 0;\n\tpadding: 0;\n\tborder: 1.5px solid currentColor;\n\tborder-radius: 50%;\n\tbackground: transparent;\n\tcolor: inherit;\n\tcursor: pointer;\n}\n:where(.spl .spl-pause svg) { width: 55%; height: 55%; }\n\n/* Modus „Beim Scrollen“: Bühne bleibt stehen, Höhe setzt die Laufzeit */\n.spl-scroll .spl-buehne {\n\tposition: sticky;\n\ttop: var(--wp-admin--admin-bar--height, 0px);\n\tmin-height: calc(100vh - var(--wp-admin--admin-bar--height, 0px));\n\tdisplay: flex;\n\tflex-direction: column;\n\tjustify-content: center;\n}\n.spl-scroll .spl-bahn { overflow: hidden; scroll-snap-type: none; }\n\n/* Nur für Screenreader */\n.spl-ansage { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }\n\n@media (prefers-reduced-motion: reduce) {\n\t.spl *, .spl *::before, .spl *::after { transition: none !important; scroll-behavior: auto !important; }\n}\n\n/* Block-Editor: Folien nebeneinander zum Bearbeiten */\n.spl-editor .spl-bahn { scrollbar-width: thin; scroll-snap-type: x proximity; }\n.spl-editor .spl-bahn > .spl-folie { min-height: 120px; }\n.spl-editor .spl-folie.is-selected, .spl-editor .spl-folie.has-child-selected { outline: 1px dashed var(--wp-admin-theme-color, #2f5bff); outline-offset: -1px; }\n.spl-editor-neu { margin-top: 8px; display: flex; justify-content: center; }\n\n/* Grundregeln für eigene Blöcke aus Bauplänen (FA-84, FA-86). Die Gestaltung je Bauplan erzeugt bausteine.php als Inline-CSS.\n   Animation nur, wenn die Laufzeit läuft (Klasse plb-js); ohne JavaScript ist alles sichtbar. */\n:where(.plb), :where(.plb) * { box-sizing: border-box; }\n:where(.plb) img { max-width: 100%; height: auto; }\n.plb-js[data-plb-anim=\"einblenden\"] .plb-ziel { opacity: 0; transition: opacity .6s ease; }\n.plb-js[data-plb-anim=\"von-unten\"] .plb-ziel,\n.plb-js[data-plb-anim=\"linie\"] .plb-ziel { opacity: 0; transform: translateY(24px); transition: opacity .6s ease, transform .6s ease; }\n.plb-js .plb-ziel.plb-da { opacity: 1; transform: none; }\n@media (prefers-reduced-motion: reduce) {\n\t.plb-js .plb-ziel { opacity: 1 !important; transform: none !important; transition: none !important; }\n\t.plb-js .plb-liste { --plb-p: 1 !important; }\n}\n";
