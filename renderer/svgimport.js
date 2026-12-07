/* SVG-Import (FA-90 bis FA-93): ein SVG sicher einlesen und in einzelne Teile zerlegen.
 * Läuft im Editor (renderer/index.html, eingebettete Kopie) und im Fenster „Blöcke bauen“ (renderer/bloecke.html).
 * Sicherheit: nur erlaubte Elemente und Attribute werden neu aufgebaut. Skripte, Ereignisse (on…), foreignObject,
 * externe Links und externe CSS-Ressourcen fallen weg. Verweise sind nur intern (#id) oder eingebettete Rasterbilder.
 * Ergebnis: { breite, hoehe, teile:[{ art:'flaeche'|'text'|'bild', x, y, w, h, … }] } in SVG-Einheiten (1 Einheit = 1 px). */
(function ( wurzel, fabrik ) {
	if ( typeof module === 'object' && module.exports ) module.exports = fabrik();
	else wurzel.SvgImport = fabrik();
}( typeof self !== 'undefined' ? self : this, function () {
	'use strict';
	var NS = 'http://www.w3.org/2000/svg';
	var MAX_BYTES = 2 * 1024 * 1024, MAX_TEILE = 60, MAX_KNOTEN = 5000;
	var ELEMENTE = {};
	( 'svg g defs symbol use path rect circle ellipse line polyline polygon text tspan textPath image ' +
		'linearGradient radialGradient stop clipPath mask pattern marker title desc style' ).split( ' ' ).forEach( function ( n ) { ELEMENTE[ n.toLowerCase() ] = n; } );
	var DARSTELLUNG = ( 'fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset ' +
		'stroke-miterlimit stroke-opacity opacity clip-path clip-rule mask display visibility stop-color stop-opacity ' +
		'font-family font-size font-weight font-style text-anchor dominant-baseline letter-spacing text-decoration ' +
		'marker-start marker-mid marker-end paint-order vector-effect' ).split( ' ' );
	var GEOMETRIE = ( 'id x y width height rx ry cx cy r fx fy x1 y1 x2 y2 points d transform viewBox preserveAspectRatio ' +
		'offset gradientUnits gradientTransform spreadMethod clipPathUnits maskUnits maskContentUnits patternUnits ' +
		'patternContentUnits patternTransform markerWidth markerHeight markerUnits refX refY orient dx dy rotate ' +
		'textLength lengthAdjust startOffset pathLength' ).split( ' ' );
	var ERLAUBT = {};
	DARSTELLUNG.concat( GEOMETRIE ).forEach( function ( a ) { ERLAUBT[ a.toLowerCase() ] = a; } );
	var BERECHNET = [ 'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray',
		'stroke-dashoffset', 'stroke-miterlimit', 'stroke-opacity', 'opacity', 'stop-color', 'stop-opacity', 'font-family', 'font-size',
		'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'letter-spacing', 'clip-path', 'mask', 'paint-order' ];
	var RASTER = /^data:image\/(?:png|jpeg|jpg|gif|webp);base64,[a-z0-9+\/=\s]+$/i;

	function fehler( text ) { var e = new Error( text ); e.svgImport = true; return e; }

	// Wert eines Attributs oder einer CSS-Angabe: keine externen Ressourcen, kein Code
	function sichererWert( v ) {
		v = String( v );
		if ( /[<>\\]|javascript:|expression\s*\(|@import|behavior\s*:/i.test( v ) ) return null;
		var urls = v.match( /url\s*\(/gi );
		if ( urls && ! /^\s*url\(\s*["']?#[\w.:-]+["']?\s*\)(\s+\S+)?\s*$/i.test( v ) ) return null;
		return v.trim().slice( 0, 4000 );
	}
	// <style>: Regeln ohne @-Regeln, Kommentare und externe URLs; wird nur zum Messen gebraucht und danach als Attribute übernommen
	function sichererStil( css ) {
		css = String( css ).replace( /\/\*[\s\S]*?\*\//g, '' );
		if ( /@|[<\\]|javascript:|expression\s*\(/i.test( css ) ) return '';
		if ( /url\s*\(\s*["']?(?!#)/i.test( css ) ) return '';
		return css.slice( 0, 20000 );
	}
	function styleAttribut( v ) {
		var out = [];
		String( v ).split( ';' ).forEach( function ( d ) {
			var i = d.indexOf( ':' ); if ( i < 1 ) return;
			var k = d.slice( 0, i ).trim().toLowerCase(), w = sichererWert( d.slice( i + 1 ) );
			if ( DARSTELLUNG.indexOf( k ) >= 0 && w !== null && w !== '' ) out.push( [ k, w ] );
		} );
		return out;
	}

	// Baut aus dem fremden Baum einen neuen, nur aus erlaubten Teilen (Allowlist)
	function bereinigen( quelle, ziel, z ) {
		var n = quelle.localName ? quelle.localName.toLowerCase() : '';
		// Links und Schalter werden zu einfachen Gruppen (Inhalt bleibt, das Ziel fällt weg)
		if ( n === 'a' || n === 'switch' ) n = 'g';
		if ( quelle.namespaceURI !== NS || ! ELEMENTE[ n ] ) return null;
		if ( ++z.n > MAX_KNOTEN ) throw fehler( 'Das SVG ist zu groß (mehr als ' + MAX_KNOTEN + ' Teile). In einem Grafikprogramm vereinfachen und neu exportieren.' );
		var el = ziel.createElementNS( NS, ELEMENTE[ n ] );
		if ( n === 'style' ) { el.textContent = sichererStil( quelle.textContent ); return el; }
		for ( var i = 0; i < quelle.attributes.length; i++ ) {
			var a = quelle.attributes[ i ], name = a.localName.toLowerCase(), w;
			if ( quelle.localName.toLowerCase() === 'a' && ( name === 'href' || name === 'target' ) ) continue;
			if ( name === 'href' && ( ! a.namespaceURI || a.namespaceURI === 'http://www.w3.org/1999/xlink' ) ) {
				w = a.value.trim();
				if ( /^#[\w.:-]+$/.test( w ) || ( n === 'image' && RASTER.test( w ) ) ) el.setAttribute( 'href', w );
				continue;
			}
			if ( a.namespaceURI && a.namespaceURI !== NS ) continue;
			if ( name === 'class' ) { w = a.value.replace( /[^\w\s-]/g, '' ).slice( 0, 200 ); if ( w ) el.setAttribute( 'class', w ); continue; }
			if ( name === 'style' ) { styleAttribut( a.value ).forEach( function ( p ) { el.setAttribute( p[ 0 ], p[ 1 ] ); } ); continue; }
			if ( ! ERLAUBT[ name ] ) continue;
			w = sichererWert( a.value );
			if ( w !== null ) el.setAttribute( ERLAUBT[ name ], w );
		}
		if ( n === 'image' && ! el.getAttribute( 'href' ) ) return null;
		for ( var k = quelle.firstChild; k; k = k.nextSibling ) {
			if ( k.nodeType === 1 ) { var c = bereinigen( k, ziel, z ); if ( c ) el.appendChild( c ); }
			else if ( k.nodeType === 3 && ( n === 'text' || n === 'tspan' || n === 'textpath' || n === 'title' || n === 'desc' ) ) el.appendChild( ziel.createTextNode( k.data ) );
		}
		return el;
	}

	// Text einlesen und bereinigen (ohne Messen). Liefert das neue <svg>-Element in einem eigenen XML-Dokument.
	function lesen( text ) {
		if ( typeof text !== 'string' || ! text.trim() ) throw fehler( 'Die Datei ist leer. Ein SVG aus Illustrator, Figma oder Inkscape wählen.' );
		if ( text.length > MAX_BYTES ) throw fehler( 'Das SVG ist größer als 2 MB. Eingebettete Bilder entfernen oder die Grafik vereinfachen.' );
		// DOCTYPE mit Entitäten nicht auflösen lassen
		text = text.replace( /<!DOCTYPE[^>[]*(\[[\s\S]*?\])?\s*>/i, '' );
		var roh = new DOMParser().parseFromString( text, 'image/svg+xml' ), w = roh.documentElement;
		if ( ! w || roh.getElementsByTagName( 'parsererror' ).length || w.localName !== 'svg' ) {
			throw fehler( 'Die Datei ist kein gültiges SVG. In Illustrator, Figma oder Inkscape als SVG neu exportieren.' );
		}
		var ziel = document.implementation.createDocument( NS, 'svg', null );
		var sauber = bereinigen( w, ziel, { n: 0 } );
		ziel.replaceChild( sauber, ziel.documentElement );
		return sauber;
	}

	function zahl( v ) { var n = parseFloat( v ); return isFinite( n ) ? n : null; }
	function masse( svg ) {
		var vb = ( svg.getAttribute( 'viewBox' ) || '' ).trim().split( /[\s,]+/ ).map( Number );
		var w = zahl( svg.getAttribute( 'width' ) ), h = zahl( svg.getAttribute( 'height' ) );
		if ( /%/.test( svg.getAttribute( 'width' ) || '' ) ) w = null;
		if ( /%/.test( svg.getAttribute( 'height' ) || '' ) ) h = null;
		if ( vb.length === 4 && vb.every( isFinite ) && vb[ 2 ] > 0 && vb[ 3 ] > 0 ) return { x: vb[ 0 ], y: vb[ 1 ], w: vb[ 2 ], h: vb[ 3 ] };
		return { x: 0, y: 0, w: w > 0 ? w : 800, h: h > 0 ? h : 600 };
	}
	function hex( c ) {
		var m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s\/]+([\d.]+%?))?\s*\)$/.exec( c || '' );
		if ( ! m ) return null;
		if ( m[ 4 ] !== undefined && parseFloat( m[ 4 ] ) < ( /%/.test( m[ 4 ] ) ? 100 : 1 ) ) return null;
		return '#' + [ m[ 1 ], m[ 2 ], m[ 3 ] ].map( function ( x ) { return ( '0' + Math.round( +x ).toString( 16 ) ).slice( -2 ); } ).join( '' );
	}
	function schriftArt( f ) {
		f = String( f || '' ).toLowerCase();
		if ( /mono|courier|consolas|menlo/.test( f ) ) return 'mono';
		if ( /serif/.test( f ) && ! /sans/.test( f ) || /georgia|times|garamond|playfair|merriweather/.test( f ) ) return 'serif';
		return 'sans';
	}
	// Gruppe ohne eigene Wirkung (Maske, Beschnitt, Deckkraft)
	function wirkungslos( g ) {
		return g.localName === 'g' && ! /url/.test( ( g.getAttribute( 'mask' ) || '' ) + ( g.getAttribute( 'clip-path' ) || '' ) ) && ( g.getAttribute( 'opacity' ) || '1' ) === '1';
	}
	var NUR_DEKO = { defs: 1, title: 1, desc: 1, style: 1, metadata: 1, lineargradient: 1, radialgradient: 1, clippath: 1, mask: 1, pattern: 1, marker: 1, symbol: 1 };

	// Zerlegen: misst im Dokument (unsichtbar) und liefert die Teile
	function zerlegen( text, opt ) {
		opt = opt || {};
		var svg = lesen( text ), m = masse( svg );
		var halter = document.createElement( 'div' );
		halter.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + m.w + 'px;height:' + m.h + 'px;visibility:hidden;pointer-events:none';
		var bild = document.importNode( svg, true );
		bild.setAttribute( 'viewBox', m.x + ' ' + m.y + ' ' + m.w + ' ' + m.h );
		bild.setAttribute( 'width', m.w ); bild.setAttribute( 'height', m.h );
		bild.setAttribute( 'preserveAspectRatio', 'none' );
		bild.style.display = 'block';
		halter.appendChild( bild ); document.body.appendChild( halter );
		try {
			// berechnete Darstellung (auch aus <style>-Klassen und Vererbung) als Attribute festschreiben
			var alle = bild.querySelectorAll( '*' );
			for ( var i = 0; i < alle.length; i++ ) {
				var el = alle[ i ], ln = el.localName;
				if ( ln === 'style' || ln === 'title' || ln === 'desc' ) continue;
				var cs = getComputedStyle( el );
				BERECHNET.forEach( function ( p ) {
					var v = cs.getPropertyValue( p );
					if ( v && sichererWert( v ) !== null ) el.setAttribute( p, v.replace( /url\("(#[^"]+)"\)/g, 'url($1)' ).replace( /url\([^)]*?(#[\w.:-]+)\)/g, 'url($1)' ) );
				} );
				if ( cs.display === 'none' ) el.setAttribute( 'display', 'none' );
			}
			var stile = bild.querySelectorAll( 'style' );
			for ( var s = 0; s < stile.length; s++ ) stile[ s ].parentNode.removeChild( stile[ s ] );
			for ( var j = 0; j < alle.length; j++ ) alle[ j ].removeAttribute( 'class' );

			var defs = '', ser = new XMLSerializer();
			Array.prototype.forEach.call( bild.querySelectorAll( 'defs,linearGradient,radialGradient,clipPath,mask,pattern,marker,symbol' ), function ( d ) {
				if ( d.parentNode === bild || d.parentNode.localName !== 'defs' ) defs += ser.serializeToString( d );
			} );

			// Teile: Kinder der Wurzel; eine einzelne Gruppe ohne eigene Wirkung wird aufgeklappt
			var ebene = bild;
			for ( ;; ) {
				var kinder = Array.prototype.filter.call( ebene.children, function ( k ) { return ! NUR_DEKO[ k.localName.toLowerCase() ]; } );
				if ( kinder.length === 1 && wirkungslos( kinder[ 0 ] ) ) ebene = kinder[ 0 ];
				else break;
			}
			var kandidaten = Array.prototype.filter.call( ebene.children, function ( k ) { return ! NUR_DEKO[ k.localName.toLowerCase() ] && k.getAttribute( 'display' ) !== 'none'; } );
			var rahmen = bild.getBoundingClientRect(), wurzelM = bild.getScreenCTM().inverse();
			var teile = [];
			kandidaten.forEach( function ( k ) {
				var r = k.getBoundingClientRect();
				if ( ! ( r.width > 0.01 || r.height > 0.01 ) ) return;
				var strich = k.getAttribute( 'stroke' ) && k.getAttribute( 'stroke' ) !== 'none' ? ( zahl( k.getAttribute( 'stroke-width' ) ) || 1 ) / 2 : 0;
				var b = { x: r.left - rahmen.left + m.x - strich, y: r.top - rahmen.top + m.y - strich, w: r.width + 2 * strich, h: r.height + 2 * strich };
				teile.push( { k: k, b: b } );
			} );
			if ( ! teile.length ) throw fehler( 'Im SVG ist nichts Sichtbares. Grafik prüfen und neu exportieren.' );

			function rund( v ) { return Math.round( v * 100 ) / 100; }
			function bildTeil( liste, b ) {
				var inhalt = '';
				liste.forEach( function ( k ) {
					var pm = wurzelM.multiply( k.parentNode.getScreenCTM() );
					var t = [ pm.a, pm.b, pm.c, pm.d, pm.e, pm.f ].map( function ( x ) { return rund( x ); } ).join( ' ' );
					inhalt += '<g transform="matrix(' + t + ')">' + ser.serializeToString( k ).replace( / xmlns="[^"]*"/g, '' ) + '</g>';
				} );
				var vb = [ b.x, b.y, b.w, b.h ].map( rund ).join( ' ' );
				return '<svg xmlns="' + NS + '" viewBox="' + vb + '" width="' + rund( b.w ) + '" height="' + rund( b.h ) + '">' + ( defs ? '<defs>' + defs.replace( /<defs[^>]*>|<\/defs>/g, '' ).replace( / xmlns="[^"]*"/g, '' ) + '</defs>' : '' ) + inhalt + '</svg>';
			}
			function gerade( k ) {
				var c = wurzelM.multiply( k.getScreenCTM() );
				return Math.abs( c.b ) < 1e-6 && Math.abs( c.c ) < 1e-6 && c.a > 0 && c.d > 0 ? c : null;
			}
			function einfarbig( k ) {
				var f = hex( k.getAttribute( 'fill' ) );
				if ( ! f ) return null;
				if ( ( k.getAttribute( 'stroke' ) || 'none' ) !== 'none' ) return null;
				if ( +( k.getAttribute( 'opacity' ) || 1 ) < 1 || +( k.getAttribute( 'fill-opacity' ) || 1 ) < 1 ) return null;
				if ( /url/.test( ( k.getAttribute( 'clip-path' ) || '' ) + ( k.getAttribute( 'mask' ) || '' ) ) ) return null;
				return f;
			}
			function deuten( k, b ) {
				// Gruppe mit nur einem Teil (z. B. aus einem Link): das Teil selbst deuten
				while ( wirkungslos( k ) ) {
					var nur = Array.prototype.filter.call( k.children, function ( x ) { return ! NUR_DEKO[ x.localName.toLowerCase() ]; } );
					if ( nur.length !== 1 ) break;
					k = nur[ 0 ];
				}
				var ln = k.localName, c, f;
				if ( ( ln === 'rect' || ln === 'circle' || ln === 'ellipse' ) && ( c = gerade( k ) ) && ( f = einfarbig( k ) ) ) {
					var rad = 0;
					if ( ln === 'rect' ) rad = Math.min( zahl( k.getAttribute( 'rx' ) ) || zahl( k.getAttribute( 'ry' ) ) || 0, b.w / 2, b.h / 2 ) * c.a;
					else if ( Math.abs( b.w - b.h ) < 0.5 ) rad = b.w / 2;
					else return null;
					return { art: 'flaeche', farbe: f, rund: rund( rad ) };
				}
				if ( ln === 'text' && ( c = gerade( k ) ) && Math.abs( c.a - c.d ) < 1e-6 ) {
					var zeilen = k.querySelectorAll( 'tspan[y],tspan[dy],textPath' );
					if ( zeilen.length > 1 || k.querySelector( 'textPath' ) ) return null;
					var t = k.textContent.replace( /\s+/g, ' ' ).trim();
					f = hex( k.getAttribute( 'fill' ) );
					if ( ! t || ! f || +( k.getAttribute( 'opacity' ) || 1 ) < 1 ) return null;
					var fw = k.getAttribute( 'font-weight' ) || '400';
					fw = fw === 'bold' ? 700 : fw === 'normal' ? 400 : Math.round( ( zahl( fw ) || 400 ) / 100 ) * 100;
					var anker = k.getAttribute( 'text-anchor' );
					return { art: 'text', text: t.slice( 0, 2000 ), farbe: f, groesse: rund( ( zahl( k.getAttribute( 'font-size' ) ) || 16 ) * c.a ),
						gewicht: Math.max( 100, Math.min( 900, fw ) ), schrift: schriftArt( k.getAttribute( 'font-family' ) ),
						ausrichtung: anker === 'middle' ? 'center' : anker === 'end' ? 'right' : 'left' };
				}
				return null;
			}

			var max = opt.maxTeile || MAX_TEILE, rest = teile.length > max ? teile.splice( max - 1 ) : [];
			var out = teile.map( function ( t, i ) {
				var d = opt.alsBild ? null : deuten( t.k, t.b ), o = { nr: i + 1, x: rund( t.b.x - m.x ), y: rund( t.b.y - m.y ), w: rund( t.b.w ), h: rund( t.b.h ) };
				if ( d ) { for ( var key in d ) o[ key ] = d[ key ]; return o; }
				o.art = 'bild'; o.svg = bildTeil( [ t.k ], t.b ); return o;
			} );
			if ( rest.length ) {
				var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
				rest.forEach( function ( t ) { x0 = Math.min( x0, t.b.x ); y0 = Math.min( y0, t.b.y ); x1 = Math.max( x1, t.b.x + t.b.w ); y1 = Math.max( y1, t.b.y + t.b.h ); } );
				var bb = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
				out.push( { nr: out.length + 1, art: 'bild', zusammen: rest.length, x: rund( bb.x - m.x ), y: rund( bb.y - m.y ), w: rund( bb.w ), h: rund( bb.h ), svg: bildTeil( rest.map( function ( t ) { return t.k; } ), bb ) } );
			}
			return { breite: rund( m.w ), hoehe: rund( m.h ), teile: out, ganz: bildTeil( kandidaten, { x: m.x, y: m.y, w: m.w, h: m.h } ) };
		} finally {
			document.body.removeChild( halter );
		}
	}

	// ZUS-76: SVG für „Pfad zeichnen“ vorbereiten. svg = Ergebnis von lesen().
	// 1. Farben aus <style>-Klassen als Attribute festschreiben (sonst würde alles schwarz, weil Stil-Elemente wegfallen).
	// 2. Jede Form bekommt pathLength="1" (Linien zeichnen sich über stroke-dash).
	// 3. Gefüllte Formen ohne Kontur (z. B. in Illustrator umgewandelte Linien) zeichnen sich über eine Maske:
	//    ihre Umrisslinie, so breit wie die Form, läuft vom Startpunkt los und deckt die Form nach und nach auf.
	var FEST = [ 'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-opacity', 'opacity', 'stop-color', 'stop-opacity', 'display' ];
	var FORMEN = 'path,line,polyline,polygon,circle,ellipse,rect';
	function zeichnen( svg, praefix ) {
		var m = masse( svg ), halter = document.createElement( 'div' );
		halter.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + Math.min( 4000, m.w ) + 'px;height:' + Math.min( 4000, m.h ) + 'px;visibility:hidden;pointer-events:none;overflow:hidden';
		var bild = document.importNode( svg, true );
		bild.setAttribute( 'width', '100%' ); bild.setAttribute( 'height', '100%' ); if ( ! bild.getAttribute( 'viewBox' ) ) bild.setAttribute( 'viewBox', m.x + ' ' + m.y + ' ' + m.w + ' ' + m.h );
		halter.appendChild( bild ); document.body.appendChild( halter );
		praefix = String( praefix || 'pz' ).replace( /[^a-z0-9]/gi, '' ) || 'pz';
		try {
			var hatStil = !! bild.querySelector( 'style' ), alle = bild.querySelectorAll( '*' ), i;
			if ( hatStil ) {
				for ( i = 0; i < alle.length; i++ ) {
					var el = alle[ i ], ln = el.localName;
					if ( ln === 'style' || ln === 'title' || ln === 'desc' || ln === 'defs' ) continue;
					var cs = getComputedStyle( el );
					FEST.forEach( function ( p ) {
						var v = cs.getPropertyValue( p ); if ( ! v || sichererWert( v ) === null ) return;
						if ( p === 'display' ) { if ( v === 'none' ) el.setAttribute( 'display', 'none' ); return; }
						el.setAttribute( p, v.replace( /url\("(#[^"]+)"\)/g, 'url($1)' ).replace( /url\([^)]*?(#[\w.:-]+)\)/g, 'url($1)' ) );
					} );
				}
				for ( i = 0; i < alle.length; i++ ) alle[ i ].removeAttribute( 'class' );
			}
			var defs = null, nr = 0, formen = bild.querySelectorAll( FORMEN );
			for ( i = 0; i < formen.length; i++ ) {
				var f = formen[ i ], im = f.parentNode; while ( im && im !== bild && [ 'mask', 'clipPath', 'defs', 'pattern', 'marker', 'symbol' ].indexOf( im.localName ) < 0 ) im = im.parentNode;
				if ( im && im !== bild ) continue;
				var fill = getComputedStyle( f ).getPropertyValue( 'fill' ), stroke = getComputedStyle( f ).getPropertyValue( 'stroke' );
				if ( f.localName !== 'line' && f.localName !== 'polyline' && fill && fill !== 'none' && ( ! stroke || stroke === 'none' ) && ! f.getAttribute( 'mask' ) && f.getTotalLength ) {
					var L = 0, A = 0, n = 240, j, p0, p1, bb;
					try { L = f.getTotalLength(); bb = f.getBBox(); } catch ( e ) { L = 0; }
					if ( L > 0 && bb ) {
						p0 = f.getPointAtLength( 0 );
						for ( j = 1; j <= n; j++ ) { p1 = f.getPointAtLength( L * j / n ); A += p0.x * p1.y - p1.x * p0.y; p0 = p1; }
						A = Math.abs( A / 2 );
						var breite = Math.max( L / 2000, Math.min( Math.max( bb.width, bb.height ), 2 * A / L ) ) * 1.7;
						if ( ! defs ) { defs = document.createElementNS( NS, 'defs' ); bild.insertBefore( defs, bild.firstChild ); }
						var id = praefix + '-m' + ( nr++ ), mk = document.createElementNS( NS, 'mask' ), k = f.cloneNode( false ), r = breite;
						mk.setAttribute( 'id', id ); mk.setAttribute( 'maskUnits', 'userSpaceOnUse' );
						mk.setAttribute( 'x', bb.x - r ); mk.setAttribute( 'y', bb.y - r ); mk.setAttribute( 'width', bb.width + 2 * r ); mk.setAttribute( 'height', bb.height + 2 * r );
						[ 'id', 'transform', 'class', 'style', 'mask', 'clip-path', 'opacity', 'fill-opacity', 'stroke-opacity', 'stroke-dasharray', 'stroke-dashoffset' ].forEach( function ( a ) { k.removeAttribute( a ); } );
						k.setAttribute( 'fill', 'none' ); k.setAttribute( 'stroke', '#fff' ); k.setAttribute( 'stroke-width', String( Math.round( breite * 100 ) / 100 ) );
						k.setAttribute( 'stroke-linecap', 'butt' ); k.setAttribute( 'stroke-linejoin', 'round' ); k.setAttribute( 'pathLength', '1' ); k.setAttribute( 'class', 'zgm' );
						mk.appendChild( k ); defs.appendChild( mk ); f.setAttribute( 'mask', 'url(#' + id + ')' );
					}
				}
				// ZUS-100: Klasse zgp trägt die Strich-Regel (Attribut-Selektoren lässt der CSS-Filter des Plugins nicht durch)
				f.setAttribute( 'pathLength', '1' ); f.classList.add( 'zgp' );
			}
			var st = bild.querySelectorAll( 'style,script' );
			for ( i = 0; i < st.length; i++ ) st[ i ].parentNode.removeChild( st[ i ] );
		} finally { document.body.removeChild( halter ); }
		return bild;
	}

	return { lesen: lesen, zerlegen: zerlegen, zeichnen: zeichnen, sichererWert: sichererWert, MAX_TEILE: MAX_TEILE };
} ) );
