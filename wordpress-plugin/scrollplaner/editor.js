/* Website-Planer-Block im Block-Editor: Live-Vorschau des Layouts, Inhalte als normale Core-Blöcke (FA-64).
   Ohne Build-Schritt: nutzt die wp.*-Globals von WordPress. */
( function ( wp ) {
	var el = wp.element.createElement, useRef = wp.element.useRef, useEffect = wp.element.useEffect;
	var be = wp.blockEditor, InnerBlocks = be.InnerBlocks;
	var __ = wp.i18n && wp.i18n.__ ? wp.i18n.__ : function ( s ) { return s; };

	// Gleiche Regeln wie scrollplaner_css() in scrollplaner.php: nur Regeln dieser Szene, keine @-Regeln, nur sichere Funktionen.
	// Wichtig, weil hier jeder Autor das Attribut setzen kann und die Vorschau im Editor anderer Nutzer läuft.
	var FUNKTIONEN = [ 'calc', 'var', 'min', 'max', 'clamp', 'rgb', 'rgba', 'hsl', 'hsla' ];
	function sid( id ) { return String( id || '' ).replace( /[^a-z0-9]/gi, '' ).slice( 0, 12 ); }
	function selektorOk( sel, id ) {
		if ( ! sel || ! /^[\w\s.,:()*-]+$/.test( sel ) ) return false;
		var re = new RegExp( '^\\.pl-s' + id + '(?![\\w-])' );
		return sel.split( ',' ).every( function ( t ) { return re.test( t.trim() ); } );
	}
	function deklOk( d ) {
		var m = /^\s*(--[\w-]+|-?[a-z][a-z-]*)\s*:\s*(\S[\s\S]*)$/i.exec( d );
		if ( ! m ) return false;
		var prop = m[ 1 ].toLowerCase(), wert = m[ 2 ];
		if ( [ 'behavior', '-moz-binding', 'binding', 'contain', 'isolation' ].indexOf( prop ) >= 0 || /[@{}]|javascript|expression/i.test( wert ) ) return false;
		var kern = wert.replace( /!\s*important\s*$/i, '' ).trim().toLowerCase();
		if ( prop === 'position' && [ 'relative', 'absolute', 'static', 'sticky' ].indexOf( kern ) < 0 ) return false;
		if ( prop.indexOf( 'overflow' ) === 0 && [ 'clip', 'hidden' ].indexOf( kern ) < 0 ) return false;
		if ( prop === 'z-index' && ! /^-?\d{1,4}$/.test( kern ) ) return false;
		var f, re = /([a-z-]*)\s*\(/gi;
		while ( ( f = re.exec( wert ) ) ) { if ( FUNKTIONEN.indexOf( f[ 1 ].toLowerCase() ) < 0 ) return false; }
		return true;
	}
	function sauberCss( css, id ) {
		id = sid( id ); css = String( css || '' );
		if ( ! id || css.length > 200000 ) return '';
		css = css.replace( /[<>\\]/g, '' ).replace( /\/\*[\s\S]*?(\*\/|$)/g, '' );
		var out = [], i = 0, n = css.length;
		while ( i < n ) {
			var auf = css.indexOf( '{', i ); if ( auf < 0 ) break;
			var sel = css.slice( i, auf ).trim(), tiefe = 0, j = auf;
			for ( ; j < n; j++ ) { if ( css[ j ] === '{' ) tiefe++; else if ( css[ j ] === '}' ) { tiefe--; if ( ! tiefe ) break; } }
			var body = css.slice( auf + 1, j ); i = j + 1;
			if ( body.indexOf( '{' ) >= 0 || ! selektorOk( sel, id ) ) continue;
			var decl = body.split( ';' ).filter( deklOk ).map( function ( d ) { return d.trim(); } );
			if ( decl.length ) out.push( sel + '{' + decl.join( ';' ) + '}' );
		}
		out.push( '.pl-s' + id + '{position:relative!important;overflow:clip!important;contain:paint!important;isolation:isolate!important}' );
		return out.join( '\n' );
	}
	if ( typeof window !== 'undefined' ) window.scrollplanerCss = sauberCss;

	// Maßstab und Ansicht wie die Laufzeit auf der Website setzen (--u, --ox, .pl-m, Höhe)
	function layout( node, data ) {
		if ( ! node || ! data || ! data.d ) return;
		var w = node.clientWidth, mode = w < ( data.bp || 768 ) ? 'm' : 'd', L = data[ mode ] || data.d;
		var u = ( mode === 'd' ? Math.min( w, L.w ) : w ) / L.w;
		node.classList.toggle( 'pl-m', mode === 'm' );
		node.style.setProperty( '--u', u + 'px' );
		node.style.setProperty( '--ox', Math.max( 0, ( w - L.w * u ) / 2 ) + 'px' );
		node.style.height = L.h * u + 'px';
	}

	function Edit( props ) {
		var a = props.attributes, ref = useRef();
		var blockProps = be.useBlockProps( { ref: ref, className: 'pl-scene pl-s' + sid( a.sceneId ) } );
		useEffect( function () {
			var n = ref.current; if ( ! n ) return;
			var go = function () { layout( n, a.data ); };
			go();
			var ro = new ( n.ownerDocument.defaultView.ResizeObserver )( go ); ro.observe( n );
			return function () { ro.disconnect(); };
		}, [ a.data ] );
		return el( wp.element.Fragment, null,
			el( be.InspectorControls, null,
				el( 'div', { style: { padding: '0 16px 16px' } },
					el( 'p', null, __( 'Texte, Bilder, Videos und Buttons bearbeitest du direkt hier. Position, Farben und Animation stellst du im Website Planer ein und sendest die Szene erneut.', 'scrollplaner' ) ) ) ),
			el( 'div', blockProps,
				el( 'style', null, sauberCss( a.css, a.sceneId ) ),
				el( InnerBlocks, null ) ) );
	}

	function Save( props ) {
		var a = props.attributes;
		return el( 'div', be.useBlockProps.save( { className: 'pl-scene pl-s' + sid( a.sceneId ) } ), el( InnerBlocks.Content ) );
	}

	wp.blocks.registerBlockType( 'scrollplaner/szene', { edit: Edit, save: Save } );
} )( window.wp );
