/* Baupläne für eigene Blöcke (Block-Builder, FA-80 bis FA-87, NFA-21).
   Gleiche Prüfung und gleiches CSS wie wordpress-plugin/scrollplaner/bausteine/bausteine.php (Test vergleicht beide).
   Läuft im Fenster „Blöcke bauen“ (window.Bauplan) und in Node (module.exports). Keine Abhängigkeiten. */
( function ( global ) {
	'use strict';

	// Muss identisch mit bausteine/regeln.json sein (Test FA-80).
	var REGELN = {
		v: 1,
		typen: [ 'gruppe', 'ueberschrift', 'text', 'bild', 'button', 'wiederholung', 'svg' ],
		symbole: [ 'block-default', 'list-view', 'grid-view', 'clock', 'calendar-alt', 'star-filled', 'format-quote', 'editor-help', 'chart-bar', 'groups', 'admin-site', 'images-alt2' ],
		animationen: [ 'keine', 'einblenden', 'von-unten', 'linie' ],
		grenzen: { tiefe: 6, knoten: 80, bytes: 60000, titel: 60, beschreibung: 200, platzhalter: 80, svg: 40000 },
		stil: {
			layout: { typ: 'wahl', werte: [ 'stapel', 'reihe', 'raster', 'frei' ], std: 'stapel' },
			spalten: { typ: 'zahl', min: 1, max: 6, std: 3 },
			mobil: { typ: 'wahl', werte: [ 'stapel', 'gleich' ], std: 'stapel' },
			abstand: { typ: 'zahl', min: 0, max: 120, std: 16 },
			innen: { typ: 'zahl', min: 0, max: 120, std: 0 },
			ausrichten: { typ: 'wahl', werte: [ 'strecken', 'start', 'mitte', 'ende' ], std: 'strecken' },
			breite: { typ: 'zahl', min: 0, max: 1600, std: 0 },
			hg: { typ: 'farbe', std: '' },
			farbe: { typ: 'farbe', std: '' },
			rundung: { typ: 'zahl', min: 0, max: 64, std: 0 },
			rahmen: { typ: 'zahl', min: 0, max: 8, std: 0 },
			rahmenFarbe: { typ: 'farbe', std: '' },
			schatten: { typ: 'wahl', werte: [ 'kein', 'leicht', 'mittel', 'stark' ], std: 'kein' },
			schrift: { typ: 'slug', std: '' },
			textAusrichtung: { typ: 'wahl', werte: [ '', 'links', 'mitte', 'rechts' ], std: '' },
			deko: { typ: 'wahl', werte: [ 'keine', 'linie', 'linie-mitte', 'punkt', 'nummer' ], std: 'keine' },
			dekoFarbe: { typ: 'farbe', std: '' },
			dekoGroesse: { typ: 'zahl', min: 6, max: 48, std: 14 },
			hoehe: { typ: 'zahl', min: 0, max: 3000, std: 320 },
			x: { typ: 'zahl', min: 0, max: 1000, std: 0 },
			y: { typ: 'zahl', min: 0, max: 3000, std: 0 },
			w: { typ: 'zahl', min: 0, max: 1000, std: 0 },
			h: { typ: 'zahl', min: 0, max: 3000, std: 0 }
		}
	};
	var R = REGELN;

	function fehler( code, text ) { return { __fehler: code, text: text }; }
	function istFehler( x ) { return !! ( x && typeof x === 'object' && x.__fehler ); }
	function istObjekt( x ) { return !! x && typeof x === 'object'; }
	function bytes( s ) { return unescape( encodeURIComponent( s ) ).length; }
	// PHP trim(): nur " \t\n\r\0\x0B"
	function phpTrim( s ) { return s.replace( /^[ \t\n\r\0\x0B]+|[ \t\n\r\0\x0B]+$/g, '' ); }

	function text( v, max, std ) {
		if ( typeof v !== 'string' ) return std === undefined ? '' : std;
		v = v.replace( /[\x00-\x1f\x7f<>"`]/g, '' ).replace( /^ +| +$/g, '' );
		return Array.from( v ).slice( 0, max ).join( '' );
	}

	var WS = '[ \\t\\n\\x0B\\f\\r]';
	var N = WS + '*\\d{1,3}(?:\\.\\d+)?%?' + WS + '*';
	var RE_HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
	var RE_RGB = new RegExp( '^rgba?\\(' + N + ',' + N + ',' + N + '(?:,' + WS + '*(?:0|1|0?\\.\\d+)' + WS + '*)?\\)$', 'i' );
	var RE_VAR = /^var\(--wp--preset--color--[a-z0-9-]{1,60}\)$/;
	function farbe( v ) {
		if ( typeof v !== 'string' || bytes( v ) > 80 ) return '';
		v = phpTrim( v );
		return RE_HEX.test( v ) || RE_RGB.test( v ) || RE_VAR.test( v ) ? v : '';
	}

	function stil( s ) {
		s = istObjekt( s ) && ! Array.isArray( s ) ? s : {};
		var out = {};
		Object.keys( R.stil ).forEach( function ( k ) {
			var r = R.stil[ k ], v = Object.prototype.hasOwnProperty.call( s, k ) ? s[ k ] : null;
			if ( r.typ === 'wahl' ) v = typeof v === 'string' && r.werte.indexOf( v ) >= 0 ? v : r.std;
			else if ( r.typ === 'zahl' ) v = typeof v === 'number' && isFinite( v ) ? Math.round( Math.max( r.min, Math.min( r.max, v ) ) ) : r.std;
			else if ( r.typ === 'farbe' ) v = farbe( v );
			else if ( r.typ === 'slug' ) v = typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test( v ) ? v : '';
			if ( v !== r.std ) out[ k ] = v;
		} );
		return out;
	}

	// Keyframes eines Teils (ZUS-49), wie scrollplaner_baustein_keyframes
	function zahlOk( v ) { return typeof v === 'number' && isFinite( v ); }
	function keyframes( k ) {
		var out = [];
		if ( ! Array.isArray( k ) ) return out;
		function z( a, n, std, min, max ) { var v = Object.prototype.hasOwnProperty.call( a, n ) ? a[ n ] : null; return zahlOk( v ) ? Math.max( min, Math.min( max, v ) ) : std; }
		k.slice( 0, 20 ).forEach( function ( a ) {
			if ( ! istObjekt( a ) || Array.isArray( a ) || ! Object.keys( a ).length ) return;
			var e = Object.prototype.hasOwnProperty.call( a, 'e' ) ? a.e : 0;
			var neu = { t: z( a, 't', 0, 0, 1 ), o: z( a, 'o', 1, 0, 1 ), x: z( a, 'x', 0, -3000, 3000 ), y: z( a, 'y', 0, -3000, 3000 ), s: z( a, 's', 1, 0, 10 ), r: z( a, 'r', 0, -3600, 3600 ), e: Number.isInteger( e ) && e >= 0 && e <= 3 ? e : 0 };
			if ( zahlOk( a.d ) ) neu.d = Math.max( 0, Math.min( 1, a.d ) );
			var c = a.c;
			if ( Array.isArray( c ) && c.length === 4 && c.every( zahlOk ) ) neu.c = [ Math.max( 0, Math.min( 1, c[ 0 ] ) ), Math.max( -2, Math.min( 3, c[ 1 ] ) ), Math.max( 0, Math.min( 1, c[ 2 ] ) ), Math.max( -2, Math.min( 3, c[ 3 ] ) ) ];
			out.push( neu );
		} );
		return out.sort( function ( a, b ) { return a.t - b.t; } );
	}
	// Alle Keyframes eines Bauplans als { id: [ … ] } (für die Laufzeit auf der Website)
	function keyframesAlle( b ) {
		var m = {}, n = 0;
		( function such( k ) { if ( k.k && k.k.length ) { m[ k.id ] = k.k; n++; } ( k.kinder || [] ).forEach( such ); } )( b.wurzel );
		return n ? m : null;
	}
	function knoten( k, tiefe, inWdh, z, ids ) {
		if ( ! istObjekt( k ) ) return fehler( 'baustein_knoten', 'Ein Teil des Bauplans ist kein Objekt. Bauplan in der App neu speichern.' );
		if ( tiefe > R.grenzen.tiefe ) return fehler( 'baustein_tiefe', 'Der Bauplan ist zu tief verschachtelt (höchstens ' + R.grenzen.tiefe + ' Ebenen). Gruppen zusammenfassen.' );
		if ( ++z.n > R.grenzen.knoten ) return fehler( 'baustein_knoten', 'Der Bauplan hat zu viele Teile (höchstens ' + R.grenzen.knoten + '). Teile entfernen.' );
		var typ = k.typ;
		if ( typeof typ !== 'string' || R.typen.indexOf( typ ) < 0 ) return fehler( 'baustein_typ', 'Unbekannter Bauteil-Typ. Erlaubt sind Gruppe, Überschrift, Text, Bild, Button, Wiederholung und SVG.' );
		var id = k.id;
		if ( typeof id !== 'string' || ! /^[a-z0-9]{1,12}$/.test( id ) || ids[ id ] ) return fehler( 'baustein_id', 'Ein Bauteil hat keine gültige oder eine doppelte Kennung. Bauplan in der App neu speichern.' );
		ids[ id ] = true;
		if ( typ === 'wiederholung' && inWdh ) return fehler( 'baustein_wdh', 'Eine Wiederholung darf nicht in einer anderen Wiederholung stehen.' );
		var out = { id: id, typ: typ, stil: stil( k.stil ) };
		var kf = keyframes( k.k );
		if ( kf.length ) out.k = kf;
		if ( typ === 'ueberschrift' ) {
			var e = k.ebene === undefined ? 3 : k.ebene;
			out.ebene = Number.isInteger( e ) && e >= 1 && e <= 6 ? e : 3;
		}
		// ZUS-53: SVG-Teil; bereinigt wird beim Einlesen (App) und bei der Ausgabe (Plugin, wp_kses)
		if ( typ === 'svg' ) {
			var sv = k.svg;
			if ( typeof sv !== 'string' || ! /^\s*<svg[\s>]/i.test( sv ) || bytes( sv ) > R.grenzen.svg ) return fehler( 'baustein_svg', 'Ein SVG-Teil ist leer oder größer als ' + R.grenzen.svg / 1000 + ' KB. Ein kleineres SVG wählen.' );
			out.svg = sv;
		}
		if ( typ === 'ueberschrift' || typ === 'text' || typ === 'button' ) out.platzhalter = text( k.platzhalter === undefined ? '' : k.platzhalter, R.grenzen.platzhalter );
		if ( typ === 'wiederholung' ) {
			var a = k.anzahl === undefined ? 3 : k.anzahl;
			out.anzahl = Number.isInteger( a ) && a >= 1 && a <= 12 ? a : 3;
			out.titel = text( k.titel === undefined ? '' : k.titel, 40, 'Eintrag' ) || 'Eintrag';
		}
		if ( typ === 'gruppe' || typ === 'wiederholung' ) {
			out.kinder = [];
			var kinder = istObjekt( k.kinder ) ? ( Array.isArray( k.kinder ) ? k.kinder : Object.keys( k.kinder ).map( function ( x ) { return k.kinder[ x ]; } ) ) : [];
			for ( var i = 0; i < kinder.length; i++ ) {
				var x = knoten( kinder[ i ], tiefe + 1, inWdh || typ === 'wiederholung', z, ids );
				if ( istFehler( x ) ) return x;
				out.kinder.push( x );
			}
			if ( typ === 'wiederholung' && ! out.kinder.length ) return fehler( 'baustein_leer', 'Eine Wiederholung braucht mindestens ein Bauteil (z. B. Überschrift und Text).' );
		}
		return out;
	}

	function pruefen( roh ) {
		if ( typeof roh === 'string' ) {
			if ( bytes( roh ) > R.grenzen.bytes ) return fehler( 'baustein_gross', 'Der Bauplan ist zu groß. Teile entfernen.' );
			try { roh = JSON.parse( roh ); } catch ( e ) { roh = null; }
		}
		if ( ! istObjekt( roh ) ) return fehler( 'baustein_format', 'Der Bauplan ist kein gültiges JSON-Objekt. Datei in der App neu speichern.' );
		if ( bytes( JSON.stringify( roh ) ) > R.grenzen.bytes ) return fehler( 'baustein_gross', 'Der Bauplan ist zu groß. Teile entfernen.' );
		var name = roh.name;
		if ( typeof name !== 'string' || ! /^[a-z][a-z0-9-]{1,39}$/.test( name ) || name.indexOf( '--' ) >= 0 || name.slice( -1 ) === '-' ) {
			return fehler( 'baustein_name', 'Der Name darf nur Kleinbuchstaben, Ziffern und einzelne Bindestriche enthalten, beginnt mit einem Buchstaben und hat 2 bis 40 Zeichen.' );
		}
		var wurz = knoten( roh.wurzel === undefined ? null : roh.wurzel, 1, false, { n: 0 }, {} );
		if ( istFehler( wurz ) ) return wurz;
		if ( wurz.typ !== 'gruppe' ) return fehler( 'baustein_wurzel', 'Der oberste Teil eines Blocks muss eine Gruppe sein.' );
		var titel = text( roh.titel === undefined ? '' : roh.titel, R.grenzen.titel );
		return {
			v: 1,
			name: name,
			titel: titel !== '' ? titel : name,
			beschreibung: text( roh.beschreibung === undefined ? '' : roh.beschreibung, R.grenzen.beschreibung ),
			symbol: typeof roh.symbol === 'string' && R.symbole.indexOf( roh.symbol ) >= 0 ? roh.symbol : 'block-default',
			anim: typeof roh.anim === 'string' && R.animationen.indexOf( roh.anim ) >= 0 ? roh.anim : 'keine',
			wurzel: wurz
		};
	}

	// ---------- CSS (wie scrollplaner_baustein_css) ----------
	function voll( s ) {
		var out = {};
		Object.keys( R.stil ).forEach( function ( k ) { out[ k ] = Object.prototype.hasOwnProperty.call( s, k ) ? s[ k ] : R.stil[ k ].std; } );
		return out;
	}
	function cssContainer( s ) {
		var d = [], l = s.deko === 'linie-mitte' ? 'stapel' : s.layout;
		// Frei: Kinder liegen an festen Stellen (ZUS-47); auf dem Handy untereinander, außer „Wie Desktop“
		if ( l === 'frei' ) return s.mobil === 'stapel' ? [ 'display:flex', 'flex-direction:column', 'gap:' + s.abstand + 'px' ] : [ 'position:relative', 'min-height:' + s.hoehe + 'px' ];
		if ( l === 'stapel' ) d.push( 'display:flex', 'flex-direction:column' );
		else if ( l === 'reihe' ) d.push( 'display:flex', 'flex-direction:row', 'flex-wrap:wrap' );
		else d.push( 'display:grid', 'grid-template-columns:repeat(' + s.spalten + ',minmax(0,1fr))' );
		d.push( 'gap:' + s.abstand + 'px' );
		var a = { start: 'flex-start', mitte: 'center', ende: 'flex-end' };
		if ( a[ s.ausrichten ] ) d.push( 'align-items:' + a[ s.ausrichten ] );
		return d;
	}
	function cssBox( s ) {
		var d = [];
		if ( s.innen > 0 ) d.push( 'padding:' + s.innen + 'px' );
		if ( s.breite > 0 ) d.push( 'max-width:' + s.breite + 'px', 'margin-inline:auto' );
		if ( s.hg !== '' ) d.push( 'background:' + s.hg );
		if ( s.farbe !== '' ) d.push( 'color:' + s.farbe );
		if ( s.rundung > 0 ) d.push( 'border-radius:' + s.rundung + 'px' );
		if ( s.rahmen > 0 ) d.push( 'border:' + s.rahmen + 'px solid ' + ( s.rahmenFarbe !== '' ? s.rahmenFarbe : 'currentColor' ) );
		var sch = { leicht: '0 1px 3px rgba(0,0,0,.12)', mittel: '0 6px 20px rgba(0,0,0,.14)', stark: '0 18px 40px rgba(0,0,0,.24)' };
		if ( sch[ s.schatten ] ) d.push( 'box-shadow:' + sch[ s.schatten ] );
		if ( s.schrift !== '' ) d.push( 'font-size:var(--wp--preset--font-size--' + s.schrift + ')' );
		var ta = { links: 'left', mitte: 'center', rechts: 'right' };
		if ( ta[ s.textAusrichtung ] ) d.push( 'text-align:' + ta[ s.textAusrichtung ] );
		return d;
	}
	// Freie Anordnung: Lage in Promille der Breite (x, w) und in px (y, h), Höhe der Fläche in px
	function cssFrei( k, s, sel, root, n, out ) {
		var r = [];
		( k.kinder || [] ).forEach( function ( c ) {
			var c2 = voll( c.stil ), cs = root + ' .plb-' + n + '__' + c.id + ( c.typ === 'wiederholung' ? '-liste' : '' );
			var d = [ 'position:absolute', 'left:' + c2.x / 10 + '%', 'top:' + c2.y + 'px', 'margin:0' ];
			if ( c2.w > 0 ) d.push( 'width:' + c2.w / 10 + '%' );
			if ( c2.h > 0 ) d.push( 'height:' + c2.h + 'px' );
			r.push( cs + '{' + d.join( ';' ) + '}' );
			if ( c.typ === 'bild' && c2.h > 0 ) r.push( cs + ' img{height:100%;object-fit:cover}' );
		} );
		if ( s.mobil === 'stapel' ) out.push( '@media (min-width:601px){' + sel + '{display:block;position:relative;min-height:' + s.hoehe + 'px}' + r.join( '' ) + '}' );
		else Array.prototype.push.apply( out, r );
	}
	function regel( out, sel, d ) { if ( d.length ) out.push( sel + '{' + d.join( ';' ) + '}' ); }
	function cssKnoten( k, root, n, istWurzel, out ) {
		var s = voll( k.stil ), sel = istWurzel ? root : root + ' .plb-' + n + '__' + k.id;
		if ( k.typ === 'gruppe' ) {
			regel( out, sel, cssContainer( s ).concat( cssBox( s ) ) );
			out.push( sel + '>*{margin-block:0}' );
			if ( s.layout === 'frei' ) cssFrei( k, s, sel, root, n, out );
			if ( s.layout === 'reihe' ) out.push( sel + '>*{flex:1 1 0;min-width:0}' );
			if ( s.mobil === 'stapel' && s.layout !== 'stapel' ) out.push( '@media (max-width:600px){' + sel + '{display:flex;flex-direction:column}}' );
		} else if ( k.typ === 'wiederholung' ) {
			if ( s.layout === 'frei' ) s.layout = 'stapel';
			var L = sel + '-liste', E = sel, dl = cssContainer( s );
			if ( s.deko !== 'keine' ) {
				dl.push( '--plb-g:' + s.dekoGroesse + 'px' );
				dl.push( '--plb-f:' + ( s.dekoFarbe !== '' ? s.dekoFarbe : 'currentColor' ) );
			}
			regel( out, L, dl );
			out.push( L + '>*{margin-block:0}' );
			if ( s.layout === 'reihe' && s.deko !== 'linie-mitte' ) out.push( L + '>*{flex:1 1 0;min-width:0}' );
			if ( s.mobil === 'stapel' && s.layout !== 'stapel' && s.deko !== 'linie-mitte' ) out.push( '@media (max-width:600px){' + L + '{display:flex;flex-direction:column}}' );
			regel( out, E, [ 'display:flex', 'flex-direction:column', 'gap:' + Math.min( s.abstand, 16 ) + 'px' ].concat( cssBox( s ) ) );
			out.push( E + '>*{margin-block:0}' );
			var punkt = 'content:"";position:absolute;top:.4em;width:var(--plb-g);height:var(--plb-g);border-radius:50%;background:var(--plb-f,currentColor)';
			if ( s.deko === 'linie' ) {
				out.push( L + '{position:relative;padding-left:calc(var(--plb-g)*2)}' );
				out.push( L + '::before{content:"";position:absolute;left:calc(var(--plb-g) - 1px);top:0;bottom:0;width:2px;background:var(--plb-f,currentColor);transform-origin:top;transform:scaleY(var(--plb-p,1))}' );
				out.push( E + '{position:relative}' );
				out.push( E + '::before{' + punkt + ';left:calc(var(--plb-g)*-1.5)}' );
			} else if ( s.deko === 'linie-mitte' ) {
				out.push( L + '{position:relative}' );
				out.push( L + '::before{content:"";position:absolute;left:calc(50% - 1px);top:0;bottom:0;width:2px;background:var(--plb-f,currentColor);transform-origin:top;transform:scaleY(var(--plb-p,1))}' );
				out.push( E + '{position:relative;width:calc(50% - var(--plb-g)*1.5)}' );
				out.push( E + ':nth-child(odd){align-self:flex-start}' );
				out.push( E + ':nth-child(even){align-self:flex-end}' );
				out.push( E + '::before{' + punkt + '}' );
				out.push( E + ':nth-child(odd)::before{right:calc(var(--plb-g)*-2)}' );
				out.push( E + ':nth-child(even)::before{left:calc(var(--plb-g)*-2)}' );
				out.push( '@media (max-width:600px){' + L + '{padding-left:calc(var(--plb-g)*2)}' + L + '::before{left:calc(var(--plb-g) - 1px)}'
					+ E + ',' + E + ':nth-child(n){width:auto;align-self:stretch}' + E + ':nth-child(n)::before{left:calc(var(--plb-g)*-1.5);right:auto}}' );
			} else if ( s.deko === 'punkt' ) {
				out.push( E + '{position:relative;padding-left:calc(var(--plb-g)*2)}' );
				out.push( E + '::before{' + punkt + ';left:0}' );
			} else if ( s.deko === 'nummer' ) {
				out.push( L + '{counter-reset:plb}' );
				out.push( E + '{position:relative;counter-increment:plb;padding-left:calc(var(--plb-g)*3)}' );
				out.push( E + '::before{content:counter(plb);position:absolute;left:0;top:0;width:calc(var(--plb-g)*2);height:calc(var(--plb-g)*2);border-radius:50%;background:var(--plb-f,currentColor);color:#fff;display:grid;place-items:center;font-size:var(--plb-g);font-weight:600;line-height:1}' );
			}
		} else if ( k.typ === 'svg' ) {
			regel( out, sel, cssBox( s ) );
			out.push( sel + ' svg{display:block;width:100%;height:auto}' );
			out.push( sel + ' [pathLength]{stroke-dasharray:1 1;stroke-dashoffset:calc(1 - var(--pd,1))}' );
			// ZUS-76: Masken gefüllter Formen decken die Form auf (Umrisslinie halb = ganze Form)
			// ZUS-100: echte Länge (--pl, setzt die Laufzeit) statt pathLength, sonst hakt der Strich in Safari
			out.push( sel + ' .zgp{stroke-dasharray:var(--pl,1) var(--pl,1);stroke-dashoffset:calc(var(--pl,1) - var(--pl,1) * var(--pd,1))}' );
			out.push( sel + ' .zgm{stroke-dasharray:calc(var(--pl,1) * var(--pd,1) * .5) calc(var(--pl,1) * 2);stroke-dashoffset:0}' );
		} else if ( k.typ === 'button' ) {
			var ta = { links: 'flex-start', mitte: 'center', rechts: 'flex-end' };
			if ( ta[ s.textAusrichtung ] ) out.push( sel + '{justify-content:' + ta[ s.textAusrichtung ] + '}' );
			s.textAusrichtung = '';
			s.breite = 0;
			regel( out, sel + ' .wp-block-button__link', cssBox( s ) );
		} else {
			regel( out, sel, cssBox( s ) );
			if ( k.typ === 'bild' && s.rundung > 0 ) out.push( sel + ' img{border-radius:inherit}' );
		}
		( k.kinder || [] ).forEach( function ( c ) { cssKnoten( c, root, n, false, out ); } );
	}
	function css( b ) {
		var out = [];
		cssKnoten( b.wurzel, '.plb-' + b.name, b.name, true, out );
		return out.join( '\n' );
	}

	// ---------- Vorschau-Markup wie WordPress es ausgibt (Kern-Blöcke mit className) ----------
	function esc( s ) { return String( s ).replace( /[&<>"']/g, function ( c ) { return '&#' + c.charCodeAt( 0 ) + ';'; } ); }
	var BILD = 'data:image/svg+xml,' + encodeURIComponent( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><rect width="16" height="9" fill="#c9ced6"/><path d="M0 9l5-5 4 4 2-2 5 3z" fill="#9aa3ae"/></svg>' );
	function vorschauKnoten( k, n, i ) {
		var kl = 'plb-' + n + '__' + k.id, inhalt = ( k.kinder || [] ).map( function ( c ) { return vorschauKnoten( c, n, i ); } ).join( '' );
		var nr = i ? ' ' + i : '';
		switch ( k.typ ) {
			case 'gruppe': return '<div class="wp-block-group ' + kl + '">' + inhalt + '</div>';
			case 'ueberschrift': return '<h' + k.ebene + ' class="wp-block-heading ' + kl + '">' + esc( ( k.platzhalter || 'Überschrift' ) + nr ) + '</h' + k.ebene + '>';
			case 'text': return '<p class="' + kl + '">' + esc( k.platzhalter || 'Text' ) + '</p>';
			case 'bild': return '<figure class="wp-block-image ' + kl + '"><img src="' + BILD + '" alt=""></figure>';
			case 'svg': return '<div class="plb-svg ' + kl + '">' + k.svg + '</div>';
			case 'button': return '<div class="wp-block-buttons ' + kl + '"><div class="wp-block-button"><a class="wp-block-button__link wp-element-button">' + esc( k.platzhalter || 'Button' ) + '</a></div></div>';
			case 'wiederholung':
				var e = [];
				for ( var j = 1; j <= k.anzahl; j++ ) {
					e.push( '<div class="plb-eintrag ' + kl + '">' + ( k.kinder || [] ).map( function ( c ) { return vorschauKnoten( c, n, j ); } ).join( '' ) + '</div>' );
				}
				return '<div class="plb-liste ' + kl + '-liste">' + e.join( '' ) + '</div>';
		}
		return '';
	}
	function vorschau( b ) {
		return '<div class="plb plb-' + b.name + '"' + ( b.anim !== 'keine' ? ' data-plb-anim="' + b.anim + '"' : '' ) + '>'
			+ ( b.wurzel.kinder || [] ).map( function ( c ) { return vorschauKnoten( c, b.name, 0 ); } ).join( '' ) + '</div>';
	}

	// ---------- Vorlagen (FA-87) ----------
	var VORLAGEN = {
		zeitstrahl: {
			name: 'zeitstrahl', titel: 'Zeitstrahl', beschreibung: 'Stationen untereinander an einer Linie, abwechselnd links und rechts.', symbol: 'clock', anim: 'linie',
			wurzel: { id: 'w', typ: 'gruppe', stil: { abstand: 24 }, kinder: [
				{ id: 'kopf', typ: 'ueberschrift', ebene: 2, platzhalter: 'Unsere Geschichte', stil: { textAusrichtung: 'mitte' } },
				{ id: 'st', typ: 'wiederholung', titel: 'Station', anzahl: 4, stil: { abstand: 32, deko: 'linie-mitte', dekoFarbe: 'var(--wp--preset--color--contrast)', innen: 20, rundung: 12, schatten: 'leicht', hg: 'var(--wp--preset--color--base)' }, kinder: [
					{ id: 'jahr', typ: 'text', platzhalter: '2026', stil: { schrift: 'small' } },
					{ id: 'ti', typ: 'ueberschrift', ebene: 3, platzhalter: 'Meilenstein' },
					{ id: 'tx', typ: 'text', platzhalter: 'Was in diesem Jahr passiert ist.' }
				] }
			] }
		},
		karten: {
			name: 'karten', titel: 'Karten-Raster', beschreibung: 'Karten mit Bild, Titel, Text und Button im Raster.', symbol: 'grid-view', anim: 'von-unten',
			wurzel: { id: 'w', typ: 'gruppe', kinder: [
				{ id: 'k', typ: 'wiederholung', titel: 'Karte', anzahl: 3, stil: { layout: 'raster', spalten: 3, abstand: 24, innen: 16, rundung: 12, schatten: 'mittel', hg: 'var(--wp--preset--color--base)' }, kinder: [
					{ id: 'bi', typ: 'bild', stil: { rundung: 8 } },
					{ id: 'ti', typ: 'ueberschrift', ebene: 3, platzhalter: 'Titel' },
					{ id: 'tx', typ: 'text', platzhalter: 'Kurzer Text zur Karte.' },
					{ id: 'bt', typ: 'button', platzhalter: 'Mehr erfahren' }
				] }
			] }
		},
		faq: {
			name: 'faq', titel: 'Fragen und Antworten', beschreibung: 'Nummerierte Fragen mit Antworten.', symbol: 'editor-help', anim: 'einblenden',
			wurzel: { id: 'w', typ: 'gruppe', stil: { breite: 760 }, kinder: [
				{ id: 'kopf', typ: 'ueberschrift', ebene: 2, platzhalter: 'Häufige Fragen' },
				{ id: 'f', typ: 'wiederholung', titel: 'Frage', anzahl: 4, stil: { abstand: 20, deko: 'nummer', dekoFarbe: 'var(--wp--preset--color--contrast)' }, kinder: [
					{ id: 'fr', typ: 'ueberschrift', ebene: 3, platzhalter: 'Frage' },
					{ id: 'an', typ: 'text', platzhalter: 'Antwort.' }
				] }
			] }
		},
		frei: {
			name: 'freie-flaeche', titel: 'Freie Fläche', beschreibung: 'Teile frei platziert wie im Szenen-Editor, auf dem Handy untereinander.', symbol: 'block-default', anim: 'von-unten',
			wurzel: { id: 'w', typ: 'gruppe', stil: { layout: 'frei', hoehe: 360, abstand: 16 }, kinder: [
				{ id: 'ti', typ: 'ueberschrift', ebene: 2, platzhalter: 'Überschrift', stil: { x: 50, y: 40, w: 450 } },
				{ id: 'tx', typ: 'text', platzhalter: 'Text', stil: { x: 50, y: 120, w: 400 } },
				{ id: 'bt', typ: 'button', platzhalter: 'Mehr erfahren', stil: { x: 50, y: 240 } },
				{ id: 'bi', typ: 'bild', stil: { x: 550, y: 40, w: 400, h: 280, rundung: 12 } }
			] }
		},
		zahlen: {
			name: 'zahlen', titel: 'Zahlen und Fakten', beschreibung: 'Große Kennzahlen nebeneinander.', symbol: 'chart-bar', anim: 'von-unten',
			wurzel: { id: 'w', typ: 'gruppe', kinder: [
				{ id: 'z', typ: 'wiederholung', titel: 'Kennzahl', anzahl: 3, stil: { layout: 'reihe', abstand: 24, innen: 24, rundung: 16, textAusrichtung: 'mitte', rahmen: 1, rahmenFarbe: 'var(--wp--preset--color--contrast)' }, kinder: [
					{ id: 'za', typ: 'ueberschrift', ebene: 2, platzhalter: '120+', stil: { schrift: 'xx-large' } },
					{ id: 'be', typ: 'text', platzhalter: 'Projekte' }
				] }
			] }
		}
	};

	// ---------- SVG als Startpunkt (FA-92) ----------
	// Macht aus den Teilen von SvgImport.zerlegen() einen Bauplan: Flächen, die andere Teile enthalten, werden Gruppen
	// mit Hintergrund, nebeneinander liegende Teile Reihen, Texte Überschriften oder Text, Grafiken Bild-Platzhalter.
	function ausSvg( r, dateiname ) {
		var teile = ( r && r.teile ) || [], B = r && r.breite || 1, H = r && r.hoehe || 1, n = 0;
		var name = String( dateiname || 'svg-block' ).toLowerCase().replace( /ä/g, 'ae' ).replace( /ö/g, 'oe' ).replace( /ü/g, 'ue' ).replace( /ß/g, 'ss' )
			.replace( /[^a-z0-9]+/g, '-' ).replace( /^[^a-z]+|-+$/g, '' ).slice( 0, 40 ).replace( /-+$/, '' );
		if ( name.length < 2 ) name = 'svg-block';
		function id() { return 's' + ( ++n ); }
		function enthaelt( a, b ) { return a !== b && b.x >= a.x - 0.5 && b.y >= a.y - 0.5 && b.x + b.w <= a.x + a.w + 0.5 && b.y + b.h <= a.y + a.h + 0.5 && a.w * a.h > b.w * b.h; }
		function ausr( a ) { return a === 'center' ? 'mitte' : a === 'right' ? 'rechts' : ''; }
		var wurzelStil = {}, liste = teile.slice();
		// Hintergrund über die ganze Fläche → Hintergrund des Blocks
		liste = liste.filter( function ( t ) {
			if ( t.art === 'flaeche' && t.w >= B * 0.95 && t.h >= H * 0.95 && ! wurzelStil.hg ) { wurzelStil.hg = t.farbe; if ( t.rund ) wurzelStil.rundung = Math.min( 64, Math.round( t.rund ) ); return false; }
			return true;
		} );
		// jedes Teil in die kleinste Fläche, die es enthält
		liste.forEach( function ( t ) {
			var best = null;
			liste.forEach( function ( c ) { if ( c.art === 'flaeche' && enthaelt( c, t ) && ( ! best || c.w * c.h < best.w * best.h ) ) best = c; } );
			t.__in = best;
		} );
		function kinderVon( c ) { return liste.filter( function ( t ) { return t.__in === c; } ); }
		function blatt( t ) {
			if ( t.art === 'text' ) {
				var gross = t.groesse >= 28, st = {};
				if ( t.farbe ) st.farbe = t.farbe;
				if ( ausr( t.ausrichtung ) ) st.textAusrichtung = ausr( t.ausrichtung );
				var k = { id: id(), typ: gross ? 'ueberschrift' : 'text', platzhalter: text( t.text, R.grenzen.platzhalter ), stil: st };
				if ( gross ) k.ebene = t.groesse >= 40 ? 2 : 3;
				return k;
			}
			if ( t.art === 'bild' ) return { id: id(), typ: 'bild', stil: {} };
			var innen = kinderVon( t );
			// Fläche mit genau einem kurzen Text: Button
			if ( innen.length === 1 && innen[ 0 ].art === 'text' && innen[ 0 ].text.length <= 30 && t.h <= 90 ) {
				var bs = { hg: t.farbe, farbe: innen[ 0 ].farbe };
				if ( t.rund ) bs.rundung = Math.min( 64, Math.round( t.rund ) );
				return { id: id(), typ: 'button', platzhalter: text( innen[ 0 ].text, R.grenzen.platzhalter ), stil: bs };
			}
			if ( ! innen.length ) return null; // reine Deko-Fläche ohne Inhalt
			var g = gruppe( innen, t );
			g.stil.hg = t.farbe;
			if ( t.rund ) g.stil.rundung = Math.min( 64, Math.round( t.rund ) );
			var rand = Math.min.apply( null, innen.map( function ( c ) { return Math.min( c.x - t.x, c.y - t.y, t.x + t.w - c.x - c.w, t.y + t.h - c.y - c.h ); } ) );
			g.stil.innen = Math.max( 0, Math.min( 120, Math.round( rand ) ) );
			return g;
		}
		// Teile einer Ebene in Zeilen (überlappen senkrecht) ordnen; Zeilen mit mehreren Teilen werden Reihen
		function gruppe( glieder ) {
			var g = { id: id(), typ: 'gruppe', stil: {}, kinder: [] };
			var sort = glieder.slice().sort( function ( a, b ) { return a.y - b.y || a.x - b.x; } ), zeilen = [];
			sort.forEach( function ( t ) {
				var z = zeilen.length ? zeilen[ zeilen.length - 1 ] : null;
				if ( z && t.y < z.unten - Math.min( t.h, z.unten - z.oben ) * 0.3 ) { z.t.push( t ); z.unten = Math.max( z.unten, t.y + t.h ); }
				else zeilen.push( { oben: t.y, unten: t.y + t.h, t: [ t ] } );
			} );
			var luecken = [];
			zeilen.forEach( function ( z, i ) {
				if ( i ) luecken.push( z.oben - zeilen[ i - 1 ].unten );
				var ks = z.t.sort( function ( a, b ) { return a.x - b.x; } ).map( blatt ).filter( Boolean );
				if ( ks.length === 1 ) g.kinder.push( ks[ 0 ] );
				else if ( ks.length > 1 ) {
					var zw = [];
					for ( var j = 1; j < z.t.length; j++ ) zw.push( z.t[ j ].x - z.t[ j - 1 ].x - z.t[ j - 1 ].w );
					var rs = { layout: 'reihe' }, ab = Math.round( Math.max( 0, Math.min.apply( null, zw ) ) );
					if ( ab !== 16 ) rs.abstand = Math.min( 120, ab );
					g.kinder.push( { id: id(), typ: 'gruppe', stil: rs, kinder: ks } );
				}
			} );
			if ( luecken.length ) { var m = luecken.sort( function ( a, b ) { return a - b; } )[ Math.floor( luecken.length / 2 ) ]; m = Math.max( 0, Math.min( 120, Math.round( m ) ) ); if ( m !== 16 ) g.stil.abstand = m; }
			return g;
		}
		var w = gruppe( liste.filter( function ( t ) { return ! t.__in; } ) );
		for ( var k in wurzelStil ) w.stil[ k ] = wurzelStil[ k ];
		w.id = 'w';
		liste.forEach( function ( t ) { delete t.__in; } );
		var titel = text( String( dateiname || 'SVG-Block' ), R.grenzen.titel ) || 'SVG-Block';
		return { name: name, titel: titel, beschreibung: 'Aus einem SVG erzeugt.', wurzel: w };
	}

	// Verlauf zwischen Keyframes, wie auf der Website (Kopie aus renderer/index.html, scripts/plugin-laufzeit.js hält sie gleich)
	/* plInterp-Anfang (erzeugt) */
	function plInterp(ks,p){
	  if(!ks||!ks.length)return null;
	  if(ks[0].t>=p)return ks[0];
	  for(var i=0;ks.length-1>i;i++){var a=ks[i],b=ks[i+1];
	    if(b.t>=p){var f=b.t>a.t?(p-a.t)/(b.t-a.t):1,c=a.c;
	      /* ZUS-43: eigene Kurve (kubische Bézierkurve wie in CSS, x per Halbierung gelöst); 3 = Halten bis zum nächsten Keyframe */
	      if(c&&c.length==4){var l=0,h=1,m=f,j,bz=function(t,p1,p2){var r=1-t;return 3*r*r*t*p1+3*r*t*t*p2+t*t*t};for(j=0;24>j;j++){m=(l+h)/2;if(bz(m,c[0],c[2])>f)h=m;else l=m}f=f>=1?1:bz(m,c[1],c[3])}
	      else f=a.e==1?f*f*(3-2*f):a.e==2?1-(1-f)*(1-f):a.e==3?(f>=1?1:0):f;
	      var w={o:a.o+(b.o-a.o)*f,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,s:a.s+(b.s-a.s)*f,r:a.r+(b.r-a.r)*f},q,A,B,
	        /* Zusatzwerte (Videozeit, Pfad, Zoom; ZUS-80: Ecken, Unschärfe, Helligkeit, Sättigung, Zeichenabstand, Farben): fehlt einer Seite der Wert, gilt der andere */
	        K=['v','d','z','rd','bl','hl','sa','ls','fc','tc','sh','ga'],hx=function(s,n){return parseInt(s.substr(1+n*2,2),16)};
	      for(j=0;K.length>j;j++){q=K[j];A=a[q];B=b[q];
	        if(A!=null&&B!=null){if(typeof A=='string'){var o3=[],n3;for(n3=0;3>n3;n3++)o3.push(Math.max(0,Math.min(255,Math.round(hx(A,n3)+(hx(B,n3)-hx(A,n3))*f))));w[q]='rgb('+o3.join(',')+')'}else w[q]=A+(B-A)*f}
	        else if(A!=null)w[q]=A;else if(B!=null)w[q]=B}
	      return w}}
	  return ks[ks.length-1];
	}
	/* plInterp-Ende */
	var api = { REGELN: REGELN, text: text, farbe: farbe, stil: stil, pruefen: pruefen, css: css, vorschau: vorschau, istFehler: istFehler, VORLAGEN: VORLAGEN, ausSvg: ausSvg, keyframesAlle: keyframesAlle, plInterp: plInterp };
	if ( typeof module === 'object' && module.exports ) module.exports = api;
	else global.Bauplan = api;
}( typeof window !== 'undefined' ? window : this ) );
