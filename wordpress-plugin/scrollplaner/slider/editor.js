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
