/* Website-Planer-Slider: Laufzeit auf der Website (FA-71 bis FA-78). ES5, ohne Abhängigkeiten.
   Liest die Einstellungen aus data-spl (vom Server erzeugt), setzt nur Klassen, ARIA-Attribute, scrollLeft und Höhe. */
( function () {
	'use strict';
	var RM = window.matchMedia ? window.matchMedia( '(prefers-reduced-motion: reduce)' ) : null;

	function kurve( name, f ) {
		if ( name === 'linear' ) return f;
		if ( name === 'schnell' ) return 1 - Math.pow( 1 - f, 3 );
		return f < 0.5 ? 4 * f * f * f : 1 - Math.pow( -2 * f + 2, 3 ) / 2;
	}
	function begrenzt( v, a, b ) { return Math.max( a, Math.min( b, v ) ); }
	function hatKlasse( n, k ) { return ( ' ' + n.className + ' ' ).indexOf( ' ' + k + ' ' ) >= 0; }
	function schalte( n, k, an ) { if ( n.classList ) n.classList[ an ? 'add' : 'remove' ]( k ); }
	function attr( n, k, v ) { if ( v === null ) n.removeAttribute( k ); else n.setAttribute( k, v ); }

	function start( root ) {
		if ( root.getAttribute( 'data-spl-on' ) ) return;
		root.setAttribute( 'data-spl-on', '1' );
		var cfg;
		try { cfg = JSON.parse( root.getAttribute( 'data-spl' ) || '{}' ) || {}; } catch ( e ) { cfg = {}; }
		// Übersetzte Texte kommen vom Server (cfg.t), sonst Deutsch.
		var T = cfg.t || {};
		function text( k, std, a, b ) { return String( T[ k ] || std ).replace( '%1$s', a ).replace( '%2$s', b ); }
		// Nur eigene Elemente (Slider dürfen in Folien verschachtelt sein)
		function eigene( sel ) {
			var l = root.querySelectorAll( sel ), out = [], i;
			for ( i = 0; i < l.length; i++ ) if ( l[ i ].closest( '.spl' ) === root ) out.push( l[ i ] );
			return out;
		}
		var bahn = eigene( '.spl-bahn' )[ 0 ], buehne = eigene( '.spl-buehne' )[ 0 ];
		if ( ! bahn || ! buehne ) return;
		var folien = [], c;
		for ( c = bahn.firstElementChild; c; c = c.nextElementSibling ) if ( hatKlasse( c, 'spl-folie' ) ) folien.push( c );
		var n = folien.length;
		if ( ! n ) return;

		var reduziert = !! ( RM && RM.matches );
		var schiebt = ! cfg.uebergang || cfg.uebergang === 'schieben';
		var scroll = cfg.modus === 'scroll' && ! reduziert;
		var loop = cfg.loop !== false, dauer = reduziert ? 0 : ( +cfg.dauer || 500 );
		var akt = -1, timer = 0, anim = 0, gestoppt = reduziert, hover = false, fokus = false, sichtbar = true;
		var zurueck = eigene( '.spl-zurueck' ), weiter = eigene( '.spl-weiter' ), punkte = eigene( '.spl-punkt' );
		var zahl = eigene( '.spl-akt' )[ 0 ], balken = eigene( '.spl-balken' )[ 0 ], pause = eigene( '.spl-pause' )[ 0 ], ansage = eigene( '.spl-ansage' )[ 0 ];

		schalte( root, 'spl-an', true );
		if ( scroll ) schalte( root, 'spl-scroll', true );
		if ( cfg.ziehen !== false && schiebt && ! scroll ) schalte( root, 'spl-ziehen', true );

		function proAnsicht() {
			if ( ! schiebt ) return 1;
			var v = parseFloat( window.getComputedStyle( root ).getPropertyValue( '--spl-pv' ) );
			return begrenzt( Math.round( v ) || 1, 1, n );
		}
		function letzte() { return Math.max( 0, n - proAnsicht() ); }

		// Zustand und Bedienelemente auf Folie i setzen
		function setze( i, wer ) {
			var pv = proAnsicht(), k, f, sicht;
			i = begrenzt( i, 0, letzte() );
			var neu = i !== akt;
			akt = i;
			for ( k = 0; k < n; k++ ) {
				f = folien[ k ];
				sicht = k >= i && k < i + pv;
				schalte( f, 'spl-aktiv', k === i );
				schalte( f, 'spl-vorher', k < i );
				f.setAttribute( 'aria-label', text( 'von', '%1$s von %2$s', k + 1, n ) );
				attr( f, 'aria-hidden', sicht ? null : 'true' );
				attr( f, 'inert', sicht ? null : '' );
			}
			for ( k = 0; k < punkte.length; k++ ) {
				attr( punkte[ k ], 'aria-current', k >= i && k < i + pv ? 'true' : null );
			}
			if ( zahl ) zahl.textContent = String( i + 1 );
			if ( balken ) balken.style.setProperty( '--spl-fortschritt', ( Math.min( n, i + pv ) / n * 100 ) + '%' );
			for ( k = 0; k < zurueck.length; k++ ) zurueck[ k ].disabled = ! loop && i <= 0;
			for ( k = 0; k < weiter.length; k++ ) weiter[ k ].disabled = ! loop && i >= letzte();
			if ( neu && wer === 'nutzer' && ansage ) ansage.textContent = text( 'folie', 'Folie %1$s von %2$s', i + 1, n );
		}

		function abstandLinks() { return parseFloat( window.getComputedStyle( bahn ).paddingLeft ) || 0; }
		function zielVon( i ) {
			var r = folien[ i ].getBoundingClientRect(), b = bahn.getBoundingClientRect();
			return begrenzt( bahn.scrollLeft + r.left - b.left - abstandLinks(), 0, bahn.scrollWidth - bahn.clientWidth );
		}
		function naechste() {
			var b = bahn.getBoundingClientRect().left + abstandLinks(), best = 0, d = Infinity, k, x;
			for ( k = 0; k < n; k++ ) { x = Math.abs( folien[ k ].getBoundingClientRect().left - b ); if ( x < d - 1 ) { d = x; best = k; } }
			return best;
		}
		function schiebeZu( ziel ) {
			if ( anim ) cancelAnimationFrame( anim );
			var von = bahn.scrollLeft, t0 = 0;
			if ( ! dauer || Math.abs( ziel - von ) < 1 ) { bahn.scrollLeft = ziel; anim = 0; return; }
			bahn.style.scrollSnapType = 'none';
			function schritt( t ) {
				if ( ! t0 ) t0 = t;
				var f = begrenzt( ( t - t0 ) / dauer, 0, 1 );
				bahn.scrollLeft = von + ( ziel - von ) * kurve( cfg.kurve, f );
				if ( f < 1 ) anim = requestAnimationFrame( schritt );
				else { anim = 0; bahn.style.scrollSnapType = ''; }
			}
			anim = requestAnimationFrame( schritt );
		}

		// Modus „Beim Scrollen“: Seite scrollt, Folien folgen
		function stufen() { return Math.max( 1, letzte() ); }
		function scrollLage() {
			var r = root.getBoundingClientRect(), oben = parseFloat( window.getComputedStyle( buehne ).top ) || 0;
			return { r: r, oben: oben, spanne: Math.max( 1, r.height - buehne.offsetHeight ) };
		}
		// Weicher Start und Halt: am Anfang und Ende hält die Bühne kurz (RUHE Bildschirmhöhen), dazwischen
		// beschleunigen und bremsen die Folien sanft (Smoothstep), statt sofort mit voller Geschwindigkeit zu laufen.
		var RUHE = 0.3;
		function weich( p ) { return p * p * ( 3 - 2 * p ); }
		function umkehr( y ) { var a = 0, b = 1, m, k; for ( k = 0; k < 24; k++ ) { m = ( a + b ) / 2; if ( weich( m ) < y ) a = m; else b = m; } return ( a + b ) / 2; }
		function ruhe() { return RUHE * window.innerHeight; }
		function scrollHoehe() {
			root.style.height = '';
			root.style.height = ( buehne.offsetHeight + ( stufen() * ( +cfg.scrollLaenge || 1 ) + 2 * RUHE ) * window.innerHeight ) + 'px';
		}
		var tickAuf = 0;
		function scrollTick() {
			tickAuf = 0;
			var L = scrollLage(), h = ruhe(), p = weich( begrenzt( ( L.oben - L.r.top - h ) / Math.max( 1, L.spanne - 2 * h ), 0, 1 ) );
			if ( schiebt ) bahn.scrollLeft = p * ( bahn.scrollWidth - bahn.clientWidth );
			setze( Math.round( p * stufen() ), 'scroll' );
		}

		function geh( i, wer ) {
			var max = letzte();
			if ( i < 0 ) i = loop ? max : 0;
			else if ( i > max ) i = loop ? 0 : max;
			if ( scroll ) {
				var L = scrollLage(), h = ruhe();
				window.scrollTo( { top: window.pageYOffset + L.r.top - L.oben + h + umkehr( i / stufen() ) * Math.max( 1, L.spanne - 2 * h ), behavior: reduziert ? 'auto' : 'smooth' } );
				return;
			}
			if ( schiebt ) schiebeZu( zielVon( i ) );
			setze( i, wer );
			plane();
		}

		// Autoplay (FA-72)
		function laeuft() { return !! cfg.autoplay && ! scroll && ! gestoppt && ! hover && ! fokus && sichtbar && ! document.hidden; }
		function plane() {
			clearTimeout( timer );
			timer = 0;
			if ( ! laeuft() ) return;
			timer = setTimeout( function () {
				if ( ! loop && akt >= letzte() ) return;
				geh( akt + 1, 'auto' );
			}, ( +cfg.intervall || 5 ) * 1000 );
		}
		function zeigePause() {
			if ( ! pause ) return;
			pause.setAttribute( 'aria-label', gestoppt ? text( 'start', 'Autoplay starten' ) : text( 'stop', 'Autoplay anhalten' ) );
			var p = pause.querySelector( 'path' );
			if ( p ) p.setAttribute( 'd', gestoppt ? 'M8 5l11 7-11 7z' : 'M9 6v12M15 6v12' );
			schalte( root, 'spl-gestoppt', gestoppt );
		}
		if ( pause ) {
			if ( ! cfg.autoplay || scroll ) pause.parentNode.removeChild( pause );
			else pause.addEventListener( 'click', function () { gestoppt = ! gestoppt; zeigePause(); plane(); } );
		}
		zeigePause();
		root.addEventListener( 'mouseenter', function () { hover = true; plane(); } );
		root.addEventListener( 'mouseleave', function () { hover = false; plane(); } );
		root.addEventListener( 'focusin', function () { fokus = true; plane(); } );
		root.addEventListener( 'focusout', function ( e ) { if ( ! e.relatedTarget || ! root.contains( e.relatedTarget ) ) { fokus = false; plane(); } } );
		document.addEventListener( 'visibilitychange', plane );
		if ( window.IntersectionObserver ) {
			new IntersectionObserver( function ( es ) { sichtbar = es[ es.length - 1 ].isIntersecting; plane(); }, { threshold: 0.3 } ).observe( root );
		}

		// Pfeile, Navigation, Tastatur (FA-71)
		var k;
		for ( k = 0; k < zurueck.length; k++ ) zurueck[ k ].addEventListener( 'click', function () { geh( akt - 1, 'nutzer' ); } );
		for ( k = 0; k < weiter.length; k++ ) weiter[ k ].addEventListener( 'click', function () { geh( akt + 1, 'nutzer' ); } );
		for ( k = 0; k < punkte.length; k++ ) ( function ( i ) { punkte[ i ].addEventListener( 'click', function () { geh( Math.min( i, letzte() ), 'nutzer' ); } ); } )( k );
		root.addEventListener( 'keydown', function ( e ) {
			var t = e.target, tag = t && t.tagName;
			if ( tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ( t && t.isContentEditable ) ) return;
			if ( t && t.closest && t.closest( '.spl' ) !== root ) return;
			var ziel = { ArrowLeft: akt - 1, ArrowRight: akt + 1, Home: 0, End: letzte() }[ e.key ];
			if ( ziel === undefined ) return;
			e.preventDefault();
			if ( ! loop && ( ziel < 0 || ziel > letzte() ) ) return;
			geh( ziel, 'nutzer' );
		} );

		// Schieben: Lage aus dem Scrollen der Bahn (Wischen auf Touch ist natives Scrollen)
		var scrollAuf = 0;
		if ( schiebt && ! scroll ) {
			bahn.addEventListener( 'scroll', function () {
				if ( anim || scrollAuf ) return;
				scrollAuf = requestAnimationFrame( function () { scrollAuf = 0; setze( naechste(), 'wischen' ); plane(); } );
			}, { passive: true } );
		}

		// Ziehen mit der Maus (Schieben) und Wischen (Blenden, Zoom, Stapeln)
		var zug = null, gezogen = false;
		bahn.addEventListener( 'pointerdown', function ( e ) {
			if ( scroll || e.button !== 0 ) return;
			if ( schiebt && ( e.pointerType !== 'mouse' || cfg.ziehen === false ) ) return;
			zug = { x: e.clientX, y: e.clientY, links: bahn.scrollLeft, id: e.pointerId };
			gezogen = false;
		} );
		bahn.addEventListener( 'pointermove', function ( e ) {
			if ( ! zug || e.pointerId !== zug.id ) return;
			var dx = e.clientX - zug.x;
			if ( ! gezogen && Math.abs( dx ) > 6 ) {
				gezogen = true;
				if ( schiebt ) { schalte( root, 'spl-zieht', true ); try { bahn.setPointerCapture( e.pointerId ); } catch ( _ ) {} }
			}
			if ( gezogen && schiebt ) { if ( anim ) { cancelAnimationFrame( anim ); anim = 0; } bahn.scrollLeft = zug.links - dx; }
		} );
		function zugEnde( e ) {
			if ( ! zug || e.pointerId !== zug.id ) return;
			var dx = e.clientX - zug.x, dy = e.clientY - zug.y;
			zug = null;
			schalte( root, 'spl-zieht', false );
			if ( schiebt ) {
				if ( ! gezogen ) return;
				var i = naechste();
				if ( Math.abs( dx ) > 40 && i === akt ) i = akt + ( dx < 0 ? 1 : -1 );
				geh( begrenzt( i, 0, letzte() ), 'nutzer' );
			} else if ( Math.abs( dx ) > 40 && Math.abs( dx ) > Math.abs( dy ) ) {
				geh( akt + ( dx < 0 ? 1 : -1 ), 'nutzer' );
			}
		}
		bahn.addEventListener( 'pointerup', zugEnde );
		bahn.addEventListener( 'pointercancel', function () { zug = null; schalte( root, 'spl-zieht', false ); } );
		// Nach dem Ziehen keinen Link in der Folie auslösen, Bilder nicht als Datei ziehen
		bahn.addEventListener( 'click', function ( e ) { if ( gezogen ) { e.preventDefault(); e.stopPropagation(); gezogen = false; } }, true );
		bahn.addEventListener( 'dragstart', function ( e ) { if ( schiebt && cfg.ziehen !== false ) e.preventDefault(); } );

		// Größe: Folien pro Ansicht ändern sich mit der Breite
		function groesse() {
			if ( scroll ) { scrollHoehe(); scrollTick(); return; }
			var i = Math.min( akt < 0 ? 0 : akt, letzte() );
			if ( schiebt ) bahn.scrollLeft = zielVon( i );
			akt = -1;
			setze( i, 'start' );
		}
		if ( scroll ) {
			window.addEventListener( 'scroll', function () { if ( ! tickAuf ) tickAuf = requestAnimationFrame( scrollTick ); }, { passive: true } );
			window.addEventListener( 'resize', groesse );
		}
		if ( window.ResizeObserver ) {
			var breite = -1;
			new ResizeObserver( function () { if ( root.clientWidth !== breite ) { breite = root.clientWidth; groesse(); } } ).observe( root );
		} else window.addEventListener( 'resize', groesse );
		groesse();
		plane();
	}

	function alle() {
		var l = document.querySelectorAll( '.spl[data-spl]' ), i;
		for ( i = 0; i < l.length; i++ ) start( l[ i ] );
	}
	if ( document.readyState === 'loading' ) document.addEventListener( 'DOMContentLoaded', alle );
	else alle();
} )();
