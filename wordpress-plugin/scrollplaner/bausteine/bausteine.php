<?php
/**
 * Eigene Blöcke aus Bauplänen (Block-Builder, FA-80 bis FA-89, NFA-21).
 *
 * Ein Bauplan ist reine Daten (JSON): Name, Titel, Baum aus Knoten mit Stilwerten aus regeln.json.
 * Gespeichert in der Option „scrollplaner_bausteine“, angelegt nur von Administratoren über die REST-API.
 * Jeder Bauplan wird beim Speichern UND beim Laden geprüft. CSS erzeugt nur dieser Code aus geprüften Werten,
 * immer unter .plb-<name>. Gutenberg sieht normale Kern-Blöcke in fester Struktur (bausteine/editor.js).
 * Dieselbe Prüfung und dasselbe CSS stehen in renderer/bloecke.html (Vorschau in der App), Test vergleicht beide.
 *
 * @package WebsitePlaner
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'SCROLLPLANER_BAUSTEINE_OPTION', 'scrollplaner_bausteine' );

/**
 * Regeln für Baupläne aus regeln.json (einmal gelesen).
 */
function scrollplaner_bausteine_regeln() {
	static $r = null;
	if ( null === $r ) {
		$r = wp_json_file_decode( __DIR__ . '/regeln.json', array( 'associative' => true ) );
	}
	return $r;
}

/**
 * Fehler mit Ursache und nächstem Schritt (WP_Error, in Tests ein Array).
 *
 * @param string $code   Fehlercode.
 * @param string $text   Fehlertext.
 * @param int    $status HTTP-Status.
 */
function scrollplaner_baustein_fehler( $code, $text, $status = 400 ) {
	if ( class_exists( 'WP_Error' ) ) {
		return new WP_Error( $code, $text, array( 'status' => $status ) );
	}
	return array(
		'__fehler' => $code,
		'text'     => $text,
	);
}
/**
 * Ist der Wert ein Fehler?
 *
 * @param mixed $x Wert.
 */
function scrollplaner_baustein_ist_fehler( $x ) {
	return ( function_exists( 'is_wp_error' ) && is_wp_error( $x ) ) || ( is_array( $x ) && isset( $x['__fehler'] ) );
}

/**
 * Freitext: keine Steuerzeichen, keine spitzen Klammern oder Anführungszeichen, gekürzt.
 *
 * @param mixed  $v   Eingabewert.
 * @param int    $max Höchstlänge.
 * @param string $std Standardwert.
 */
function scrollplaner_baustein_text( $v, $max, $std = '' ) {
	if ( ! is_string( $v ) ) {
		return $std;
	}
	$v = preg_replace( '/[\x00-\x1f\x7f<>"`]/u', '', $v );
	if ( null === $v ) {
		return $std;
	}
	$v = trim( $v, ' ' );
	return function_exists( 'mb_substr' ) ? mb_substr( $v, 0, $max ) : substr( $v, 0, $max );
}

/**
 * Farbe wie beim Slider: #hex, rgb()/rgba() mit Zahlen, var(--wp--preset--color--slug).
 *
 * @param mixed $v Eingabewert.
 */
function scrollplaner_baustein_farbe( $v ) {
	if ( ! is_string( $v ) || strlen( $v ) > 80 ) {
		return '';
	}
	$v = trim( $v );
	$n = '\s*\d{1,3}(?:\.\d+)?%?\s*';
	if ( preg_match( '/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/iD', $v )
		|| preg_match( '/^rgba?\(' . $n . ',' . $n . ',' . $n . '(?:,\s*(?:0|1|0?\.\d+)\s*)?\)$/iD', $v )
		|| preg_match( '/^var\(--wp--preset--color--[a-z0-9-]{1,60}\)$/D', $v ) ) {
		return $v;
	}
	return '';
}

/**
 * Stilwerte eines Knotens: nur bekannte Schlüssel, nur Werte abweichend vom Standard.
 *
 * @param array $s Stilwerte.
 */
function scrollplaner_baustein_stil( $s ) {
	$regeln = scrollplaner_bausteine_regeln();
	$s      = is_array( $s ) ? $s : array();
	$out    = array();
	foreach ( $regeln['stil'] as $k => $r ) {
		$v = array_key_exists( $k, $s ) ? $s[ $k ] : null;
		switch ( $r['typ'] ) {
			case 'wahl':
				$v = is_string( $v ) && in_array( $v, $r['werte'], true ) ? $v : $r['std'];
				break;
			case 'zahl':
				$v = ( is_int( $v ) || is_float( $v ) ) && is_finite( $v ) ? (int) round( max( $r['min'], min( $r['max'], $v ) ) ) : $r['std'];
				break;
			case 'farbe':
				$v = scrollplaner_baustein_farbe( $v );
				break;
			case 'slug':
				$v = is_string( $v ) && preg_match( '/^[a-z0-9-]{1,40}$/D', $v ) ? $v : '';
				break;
		}
		if ( $v !== $r['std'] ) {
			$out[ $k ] = $v;
		}
	}
	return $out;
}

/**
 * Ein Knoten mit Kindern. $z zählt Knoten, $ids sammelt IDs (eindeutig).
 *
 * @param array $k      Knoten.
 * @param int   $tiefe  Ebene.
 * @param bool  $in_wdh Liegt in einer Wiederholung.
 * @param int   $z      Zähler der Knoten (Referenz).
 * @param array $ids    Bisherige Kennungen (Referenz).
 */
function scrollplaner_baustein_knoten( $k, $tiefe, $in_wdh, &$z, &$ids ) {
	$regeln = scrollplaner_bausteine_regeln();
	if ( ! is_array( $k ) ) {
		return scrollplaner_baustein_fehler( 'baustein_knoten', __( 'Ein Teil des Bauplans ist kein Objekt. Bauplan in der App neu speichern.', 'scrollplaner' ) );
	}
	if ( $tiefe > $regeln['grenzen']['tiefe'] ) {
		return scrollplaner_baustein_fehler( 'baustein_tiefe', sprintf( /* translators: %d: höchste Anzahl Ebenen. */ __( 'Der Bauplan ist zu tief verschachtelt (höchstens %d Ebenen). Gruppen zusammenfassen.', 'scrollplaner' ), $regeln['grenzen']['tiefe'] ) );
	}
	if ( ++$z > $regeln['grenzen']['knoten'] ) {
		return scrollplaner_baustein_fehler( 'baustein_knoten', sprintf( /* translators: %d: höchste Anzahl Teile. */ __( 'Der Bauplan hat zu viele Teile (höchstens %d). Teile entfernen.', 'scrollplaner' ), $regeln['grenzen']['knoten'] ) );
	}
	$typ = isset( $k['typ'] ) ? $k['typ'] : '';
	if ( ! is_string( $typ ) || ! in_array( $typ, $regeln['typen'], true ) ) {
		return scrollplaner_baustein_fehler( 'baustein_typ', __( 'Unbekannter Bauteil-Typ. Erlaubt sind Gruppe, Überschrift, Text, Bild, Button, Wiederholung und SVG.', 'scrollplaner' ) );
	}
	$id = isset( $k['id'] ) ? $k['id'] : '';
	if ( ! is_string( $id ) || ! preg_match( '/^[a-z0-9]{1,12}$/D', $id ) || isset( $ids[ $id ] ) ) {
		return scrollplaner_baustein_fehler( 'baustein_id', __( 'Ein Bauteil hat keine gültige oder eine doppelte Kennung. Bauplan in der App neu speichern.', 'scrollplaner' ) );
	}
	$ids[ $id ] = true;
	if ( 'wiederholung' === $typ && $in_wdh ) {
		return scrollplaner_baustein_fehler( 'baustein_wdh', __( 'Eine Wiederholung darf nicht in einer anderen Wiederholung stehen.', 'scrollplaner' ) );
	}
	$out = array(
		'id'   => $id,
		'typ'  => $typ,
		'stil' => scrollplaner_baustein_stil( isset( $k['stil'] ) ? $k['stil'] : null ),
	);

	$kf = scrollplaner_baustein_keyframes( isset( $k['k'] ) ? $k['k'] : null );
	if ( $kf ) {
		$out['k'] = $kf;
	}
	if ( 'ueberschrift' === $typ ) {
		$e            = isset( $k['ebene'] ) ? $k['ebene'] : 3;
		$out['ebene'] = is_int( $e ) && $e >= 1 && $e <= 6 ? $e : 3;
	}
	if ( 'svg' === $typ ) {
		// SVG-Teil (ZUS-53): hier nur Form und Größe; ausgegeben wird es nur über scrollplaner_baustein_svg_sicher().
		$sv = isset( $k['svg'] ) ? $k['svg'] : null;
		if ( ! is_string( $sv ) || ! preg_match( '/^\s*<svg[\s>]/i', $sv ) || strlen( $sv ) > $regeln['grenzen']['svg'] ) {
			/* translators: %d: höchste Größe in KB. */
			return scrollplaner_baustein_fehler( 'baustein_svg', sprintf( __( 'Ein SVG-Teil ist leer oder größer als %d KB. Ein kleineres SVG wählen.', 'scrollplaner' ), $regeln['grenzen']['svg'] / 1000 ) );
		}
		$out['svg'] = $sv;
	}
	if ( in_array( $typ, array( 'ueberschrift', 'text', 'button' ), true ) ) {
		$out['platzhalter'] = scrollplaner_baustein_text( isset( $k['platzhalter'] ) ? $k['platzhalter'] : '', $regeln['grenzen']['platzhalter'] );
	}
	if ( 'wiederholung' === $typ ) {
		$a             = isset( $k['anzahl'] ) ? $k['anzahl'] : 3;
		$out['anzahl'] = is_int( $a ) && $a >= 1 && $a <= 12 ? $a : 3;
		$out['titel']  = scrollplaner_baustein_text( isset( $k['titel'] ) ? $k['titel'] : '', 40, 'Eintrag' );
		if ( '' === $out['titel'] ) {
			$out['titel'] = 'Eintrag';
		}
	}
	if ( 'gruppe' === $typ || 'wiederholung' === $typ ) {
		$out['kinder'] = array();
		$kinder        = isset( $k['kinder'] ) && is_array( $k['kinder'] ) ? array_values( $k['kinder'] ) : array();
		foreach ( $kinder as $kind ) {
			$x = scrollplaner_baustein_knoten( $kind, $tiefe + 1, $in_wdh || 'wiederholung' === $typ, $z, $ids );
			if ( scrollplaner_baustein_ist_fehler( $x ) ) {
				return $x;
			}
			$out['kinder'][] = $x;
		}
		if ( 'wiederholung' === $typ && ! $out['kinder'] ) {
			return scrollplaner_baustein_fehler( 'baustein_leer', __( 'Eine Wiederholung braucht mindestens ein Bauteil (z. B. Überschrift und Text).', 'scrollplaner' ) );
		}
	}
	return $out;
}

/**
 * Keyframes eines Teils (ZUS-49): höchstens 20, nur Zahlen in festen Grenzen, Übergang 0 bis 3, Kurve aus vier Zahlen.
 * Die Lage im Bild zählt je Teil: 0 = kommt unten ins Bild, 1 = verlässt oben das Bild.
 *
 * @param mixed $k Keyframes.
 * @return array
 */
function scrollplaner_baustein_keyframes( $k ) {
	$out = array();
	if ( ! is_array( $k ) || ( $k && array_keys( $k ) !== range( 0, count( $k ) - 1 ) ) ) {
		return $out;
	}
	$zahl = function ( $a, $n, $std, $min, $max ) {
		$v = array_key_exists( $n, $a ) ? $a[ $n ] : null;
		return ( is_int( $v ) || is_float( $v ) ) && is_finite( $v ) ? max( $min, min( $max, $v ) ) : $std;
	};
	foreach ( array_slice( $k, 0, 20 ) as $a ) {
		// Nur Objekte mit Werten (eine Liste oder ein leeres Objekt ist kein Keyframe).
		if ( ! is_array( $a ) || ! $a || array_keys( $a ) === range( 0, count( $a ) - 1 ) ) {
			continue;
		}
		$e   = array_key_exists( 'e', $a ) ? $a['e'] : 0;
		$neu = array(
			't' => $zahl( $a, 't', 0, 0, 1 ),
			'o' => $zahl( $a, 'o', 1, 0, 1 ),
			'x' => $zahl( $a, 'x', 0, -3000, 3000 ),
			'y' => $zahl( $a, 'y', 0, -3000, 3000 ),
			's' => $zahl( $a, 's', 1, 0, 10 ),
			'r' => $zahl( $a, 'r', 0, -3600, 3600 ),
			'e' => is_int( $e ) && $e >= 0 && $e <= 3 ? $e : 0,
		);
		if ( array_key_exists( 'd', $a ) && ( is_int( $a['d'] ) || is_float( $a['d'] ) ) && is_finite( $a['d'] ) ) {
			$neu['d'] = max( 0, min( 1, $a['d'] ) );
		}
		if ( isset( $a['c'] ) && is_array( $a['c'] ) && array_keys( $a['c'] ) === array( 0, 1, 2, 3 ) ) {
			$c  = $a['c'];
			$ok = true;
			foreach ( $c as $w ) {
				$ok = $ok && ( is_int( $w ) || is_float( $w ) ) && is_finite( $w );
			}
			if ( $ok ) {
				$neu['c'] = array( max( 0, min( 1, $c[0] ) ), max( -2, min( 3, $c[1] ) ), max( 0, min( 1, $c[2] ) ), max( -2, min( 3, $c[3] ) ) );
			}
		}
		$out[] = $neu;
	}
	usort(
		$out,
		function ( $a, $b ) {
			return $a['t'] <=> $b['t'];
		}
	);
	return $out;
}

/**
 * Alle Keyframes eines Baums als Liste je Kennung (leer, wenn kein Teil Keyframes hat).
 *
 * @param array $k   Knoten.
 * @param array $out Bisherige Liste.
 * @return array
 */
function scrollplaner_baustein_keyframes_alle( $k, $out = array() ) {
	if ( ! empty( $k['k'] ) ) {
		$out[ $k['id'] ] = $k['k'];
	}
	foreach ( ( empty( $k['kinder'] ) ? array() : $k['kinder'] ) as $kind ) {
		$out = scrollplaner_baustein_keyframes_alle( $kind, $out );
	}
	return $out;
}

/**
 * Ganzen Bauplan prüfen. Liefert den bereinigten Bauplan oder einen Fehler mit Ursache und nächstem Schritt.
 *
 * @param mixed $roh Bauplan als Array oder JSON.
 */
function scrollplaner_baustein_pruefen( $roh ) {
	$regeln = scrollplaner_bausteine_regeln();
	if ( is_string( $roh ) ) {
		if ( strlen( $roh ) > $regeln['grenzen']['bytes'] ) {
			return scrollplaner_baustein_fehler( 'baustein_gross', __( 'Der Bauplan ist zu groß. Teile entfernen.', 'scrollplaner' ), 413 );
		}
		$roh = json_decode( $roh, true );
	}
	if ( ! is_array( $roh ) ) {
		return scrollplaner_baustein_fehler( 'baustein_format', __( 'Der Bauplan ist kein gültiges JSON-Objekt. Datei in der App neu speichern.', 'scrollplaner' ) );
	}
	if ( strlen( (string) wp_json_encode( $roh, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ) ) > $regeln['grenzen']['bytes'] ) {
		return scrollplaner_baustein_fehler( 'baustein_gross', __( 'Der Bauplan ist zu groß. Teile entfernen.', 'scrollplaner' ), 413 );
	}
	$name = isset( $roh['name'] ) ? $roh['name'] : '';
	if ( ! is_string( $name ) || ! preg_match( '/^[a-z][a-z0-9-]{1,39}$/D', $name ) || false !== strpos( $name, '--' ) || '-' === substr( $name, -1 ) ) {
		return scrollplaner_baustein_fehler( 'baustein_name', __( 'Der Name darf nur Kleinbuchstaben, Ziffern und einzelne Bindestriche enthalten, beginnt mit einem Buchstaben und hat 2 bis 40 Zeichen.', 'scrollplaner' ) );
	}
	$z    = 0;
	$ids  = array();
	$wurz = scrollplaner_baustein_knoten( isset( $roh['wurzel'] ) ? $roh['wurzel'] : null, 1, false, $z, $ids );
	if ( scrollplaner_baustein_ist_fehler( $wurz ) ) {
		return $wurz;
	}
	if ( 'gruppe' !== $wurz['typ'] ) {
		return scrollplaner_baustein_fehler( 'baustein_wurzel', __( 'Der oberste Teil eines Blocks muss eine Gruppe sein.', 'scrollplaner' ) );
	}
	$titel  = scrollplaner_baustein_text( isset( $roh['titel'] ) ? $roh['titel'] : '', $regeln['grenzen']['titel'] );
	$symbol = isset( $roh['symbol'] ) && is_string( $roh['symbol'] ) && in_array( $roh['symbol'], $regeln['symbole'], true ) ? $roh['symbol'] : 'block-default';
	$anim   = isset( $roh['anim'] ) && is_string( $roh['anim'] ) && in_array( $roh['anim'], $regeln['animationen'], true ) ? $roh['anim'] : 'keine';
	return array(
		'v'            => 1,
		'name'         => $name,
		'titel'        => '' !== $titel ? $titel : $name,
		'beschreibung' => scrollplaner_baustein_text( isset( $roh['beschreibung'] ) ? $roh['beschreibung'] : '', $regeln['grenzen']['beschreibung'] ),
		'symbol'       => $symbol,
		'anim'         => $anim,
		'wurzel'       => $wurz,
	);
}

// CSS aus geprüften Werten.

/**
 * Stilwerte mit Standardwerten ergänzt.
 *
 * @param array $stil Stilwerte.
 */
function scrollplaner_baustein_voll( $stil ) {
	$regeln = scrollplaner_bausteine_regeln();
	$out    = array();
	foreach ( $regeln['stil'] as $k => $r ) {
		$out[ $k ] = array_key_exists( $k, $stil ) ? $stil[ $k ] : $r['std'];
	}
	return $out;
}
/**
 * Deklarationen für Anordnung der Kinder (Stapel, Reihe, Raster).
 *
 * @param array $s Stilwerte.
 */
function scrollplaner_baustein_css_container( $s ) {
	$d = array();
	$l = 'linie-mitte' === $s['deko'] ? 'stapel' : $s['layout'];
	// Frei: Kinder liegen an festen Stellen; auf dem Handy untereinander, außer „Wie Desktop“.
	if ( 'frei' === $l ) {
		return 'stapel' === $s['mobil'] ? array( 'display:flex', 'flex-direction:column', 'gap:' . $s['abstand'] . 'px' ) : array( 'position:relative', 'min-height:' . $s['hoehe'] . 'px' );
	}
	if ( 'stapel' === $l ) {
		array_push( $d, 'display:flex', 'flex-direction:column' );
	} elseif ( 'reihe' === $l ) {
		array_push( $d, 'display:flex', 'flex-direction:row', 'flex-wrap:wrap' );
	} else {
		array_push( $d, 'display:grid', 'grid-template-columns:repeat(' . $s['spalten'] . ',minmax(0,1fr))' );
	}
	$d[]   = 'gap:' . $s['abstand'] . 'px';
	$align = array(
		'start' => 'flex-start',
		'mitte' => 'center',
		'ende'  => 'flex-end',
	);
	if ( isset( $align[ $s['ausrichten'] ] ) ) {
		$d[] = 'align-items:' . $align[ $s['ausrichten'] ];
	}
	return $d;
}
/**
 * Deklarationen für Fläche, Abstand, Rahmen, Schatten, Schrift.
 *
 * @param array $s Stilwerte.
 */
function scrollplaner_baustein_css_box( $s ) {
	$d = array();
	if ( $s['innen'] > 0 ) {
		$d[] = 'padding:' . $s['innen'] . 'px';
	}
	if ( $s['breite'] > 0 ) {
		array_push( $d, 'max-width:' . $s['breite'] . 'px', 'margin-inline:auto' );
	}
	if ( '' !== $s['hg'] ) {
		$d[] = 'background:' . $s['hg'];
	}
	if ( '' !== $s['farbe'] ) {
		$d[] = 'color:' . $s['farbe'];
	}
	if ( $s['rundung'] > 0 ) {
		$d[] = 'border-radius:' . $s['rundung'] . 'px';
	}
	if ( $s['rahmen'] > 0 ) {
		$d[] = 'border:' . $s['rahmen'] . 'px solid ' . ( '' !== $s['rahmenFarbe'] ? $s['rahmenFarbe'] : 'currentColor' );
	}
	$schatten = array(
		'leicht' => '0 1px 3px rgba(0,0,0,.12)',
		'mittel' => '0 6px 20px rgba(0,0,0,.14)',
		'stark'  => '0 18px 40px rgba(0,0,0,.24)',
	);
	if ( isset( $schatten[ $s['schatten'] ] ) ) {
		$d[] = 'box-shadow:' . $schatten[ $s['schatten'] ];
	}
	if ( '' !== $s['schrift'] ) {
		$d[] = 'font-size:var(--wp--preset--font-size--' . $s['schrift'] . ')';
	}
	$ta = array(
		'links'  => 'left',
		'mitte'  => 'center',
		'rechts' => 'right',
	);
	if ( isset( $ta[ $s['textAusrichtung'] ] ) ) {
		$d[] = 'text-align:' . $ta[ $s['textAusrichtung'] ];
	}
	return $d;
}
/**
 * Freie Anordnung: Lage der Kinder in Promille der Breite (x, w) und in px (y, h).
 *
 * @param array  $k    Gruppe.
 * @param array  $s    Stilwerte der Gruppe.
 * @param string $sel  Selektor der Gruppe.
 * @param string $root Selektor des Blocks.
 * @param string $n    Name des Bauplans.
 * @param array  $out  Ausgabe (Referenz).
 */
function scrollplaner_baustein_css_frei( $k, $s, $sel, $root, $n, &$out ) {
	$r = array();
	foreach ( ( empty( $k['kinder'] ) ? array() : $k['kinder'] ) as $c ) {
		$c2 = scrollplaner_baustein_voll( $c['stil'] );
		$cs = $root . ' .plb-' . $n . '__' . $c['id'] . ( 'wiederholung' === $c['typ'] ? '-liste' : '' );
		$d  = array( 'position:absolute', 'left:' . ( $c2['x'] / 10 ) . '%', 'top:' . $c2['y'] . 'px', 'margin:0' );
		if ( $c2['w'] > 0 ) {
			$d[] = 'width:' . ( $c2['w'] / 10 ) . '%';
		}
		if ( $c2['h'] > 0 ) {
			$d[] = 'height:' . $c2['h'] . 'px';
		}
		$r[] = $cs . '{' . implode( ';', $d ) . '}';
		if ( 'bild' === $c['typ'] && $c2['h'] > 0 ) {
			$r[] = $cs . ' img{height:100%;object-fit:cover}';
		}
	}
	if ( 'stapel' === $s['mobil'] ) {
		$out[] = '@media (min-width:601px){' . $sel . '{display:block;position:relative;min-height:' . $s['hoehe'] . 'px}' . implode( '', $r ) . '}';
	} else {
		$out = array_merge( $out, $r );
	}
}
/**
 * Hängt eine CSS-Regel an, wenn es Deklarationen gibt.
 *
 * @param array  $out Ausgabe (Referenz).
 * @param string $sel Selektor.
 * @param string $d   Deklaration.
 */
function scrollplaner_baustein_regel( &$out, $sel, $d ) {
	if ( $d ) {
		$out[] = $sel . '{' . implode( ';', $d ) . '}';
	}
}
/**
 * CSS eines Knotens und seiner Kinder.
 *
 * @param array  $k          Knoten.
 * @param string $root       Selektor des Blocks.
 * @param string $n          Name des Bauplans.
 * @param bool   $ist_wurzel Oberster Knoten.
 * @param array  $out        Ausgabe (Referenz).
 */
function scrollplaner_baustein_css_knoten( $k, $root, $n, $ist_wurzel, &$out ) {
	$s   = scrollplaner_baustein_voll( $k['stil'] );
	$sel = $ist_wurzel ? $root : $root . ' .plb-' . $n . '__' . $k['id'];
	if ( 'gruppe' === $k['typ'] ) {
		scrollplaner_baustein_regel( $out, $sel, array_merge( scrollplaner_baustein_css_container( $s ), scrollplaner_baustein_css_box( $s ) ) );
		$out[] = $sel . '>*{margin-block:0}';
		if ( 'frei' === $s['layout'] ) {
			scrollplaner_baustein_css_frei( $k, $s, $sel, $root, $n, $out );
		}
		if ( 'reihe' === $s['layout'] ) {
			$out[] = $sel . '>*{flex:1 1 0;min-width:0}';
		}
		if ( 'stapel' === $s['mobil'] && 'stapel' !== $s['layout'] ) {
			$out[] = '@media (max-width:600px){' . $sel . '{display:flex;flex-direction:column}}';
		}
	} elseif ( 'wiederholung' === $k['typ'] ) {
		if ( 'frei' === $s['layout'] ) {
			$s['layout'] = 'stapel';
		}
		$liste_sel   = $sel . '-liste';
		$eintrag_sel = $sel;
		$dl          = scrollplaner_baustein_css_container( $s );
		if ( 'keine' !== $s['deko'] ) {
			$dl[] = '--plb-g:' . $s['dekoGroesse'] . 'px';
			$dl[] = '--plb-f:' . ( '' !== $s['dekoFarbe'] ? $s['dekoFarbe'] : 'currentColor' );
		}
		scrollplaner_baustein_regel( $out, $liste_sel, $dl );
		$out[] = $liste_sel . '>*{margin-block:0}';
		if ( 'reihe' === $s['layout'] && 'linie-mitte' !== $s['deko'] ) {
			$out[] = $liste_sel . '>*{flex:1 1 0;min-width:0}';
		}
		if ( 'stapel' === $s['mobil'] && 'stapel' !== $s['layout'] && 'linie-mitte' !== $s['deko'] ) {
			$out[] = '@media (max-width:600px){' . $liste_sel . '{display:flex;flex-direction:column}}';
		}
		scrollplaner_baustein_regel( $out, $eintrag_sel, array_merge( array( 'display:flex', 'flex-direction:column', 'gap:' . min( $s['abstand'], 16 ) . 'px' ), scrollplaner_baustein_css_box( $s ) ) );
		$out[] = $eintrag_sel . '>*{margin-block:0}';
		$punkt = 'content:"";position:absolute;top:.4em;width:var(--plb-g);height:var(--plb-g);border-radius:50%;background:var(--plb-f,currentColor)';
		if ( 'linie' === $s['deko'] ) {
			$out[] = $liste_sel . '{position:relative;padding-left:calc(var(--plb-g)*2)}';
			$out[] = $liste_sel . '::before{content:"";position:absolute;left:calc(var(--plb-g) - 1px);top:0;bottom:0;width:2px;background:var(--plb-f,currentColor);transform-origin:top;transform:scaleY(var(--plb-p,1))}';
			$out[] = $eintrag_sel . '{position:relative}';
			$out[] = $eintrag_sel . '::before{' . $punkt . ';left:calc(var(--plb-g)*-1.5)}';
		} elseif ( 'linie-mitte' === $s['deko'] ) {
			$out[] = $liste_sel . '{position:relative}';
			$out[] = $liste_sel . '::before{content:"";position:absolute;left:calc(50% - 1px);top:0;bottom:0;width:2px;background:var(--plb-f,currentColor);transform-origin:top;transform:scaleY(var(--plb-p,1))}';
			$out[] = $eintrag_sel . '{position:relative;width:calc(50% - var(--plb-g)*1.5)}';
			$out[] = $eintrag_sel . ':nth-child(odd){align-self:flex-start}';
			$out[] = $eintrag_sel . ':nth-child(even){align-self:flex-end}';
			$out[] = $eintrag_sel . '::before{' . $punkt . '}';
			$out[] = $eintrag_sel . ':nth-child(odd)::before{right:calc(var(--plb-g)*-2)}';
			$out[] = $eintrag_sel . ':nth-child(even)::before{left:calc(var(--plb-g)*-2)}';
			$out[] = '@media (max-width:600px){' . $liste_sel . '{padding-left:calc(var(--plb-g)*2)}' . $liste_sel . '::before{left:calc(var(--plb-g) - 1px)}'
				. $eintrag_sel . ',' . $eintrag_sel . ':nth-child(n){width:auto;align-self:stretch}' . $eintrag_sel . ':nth-child(n)::before{left:calc(var(--plb-g)*-1.5);right:auto}}';
		} elseif ( 'punkt' === $s['deko'] ) {
			$out[] = $eintrag_sel . '{position:relative;padding-left:calc(var(--plb-g)*2)}';
			$out[] = $eintrag_sel . '::before{' . $punkt . ';left:0}';
		} elseif ( 'nummer' === $s['deko'] ) {
			$out[] = $liste_sel . '{counter-reset:plb}';
			$out[] = $eintrag_sel . '{position:relative;counter-increment:plb;padding-left:calc(var(--plb-g)*3)}';
			$out[] = $eintrag_sel . '::before{content:counter(plb);position:absolute;left:0;top:0;width:calc(var(--plb-g)*2);height:calc(var(--plb-g)*2);border-radius:50%;background:var(--plb-f,currentColor);color:#fff;display:grid;place-items:center;font-size:var(--plb-g);font-weight:600;line-height:1}';
		}
	} elseif ( 'svg' === $k['typ'] ) {
		scrollplaner_baustein_regel( $out, $sel, scrollplaner_baustein_css_box( $s ) );
		$out[] = $sel . ' svg{display:block;width:100%;height:auto}';
		$out[] = $sel . ' [pathLength]{stroke-dasharray:1 1;stroke-dashoffset:calc(1 - var(--pd,1))}';
		// ZUS-100: echte Länge (--pl, setzt die Laufzeit) statt pathLength, sonst hakt der Strich in Safari.
		$out[] = $sel . ' .zgp{stroke-dasharray:var(--pl,1) var(--pl,1);stroke-dashoffset:calc(var(--pl,1) - var(--pl,1) * var(--pd,1))}';
		$out[] = $sel . ' .zgm{stroke-dasharray:calc(var(--pl,1) * var(--pd,1) * .5) calc(var(--pl,1) * 2);stroke-dashoffset:0}';
	} elseif ( 'button' === $k['typ'] ) {
		// Ausrichtung am Button-Container, Fläche/Farbe/Ecken am eigentlichen Button.
		$ta = array(
			'links'  => 'flex-start',
			'mitte'  => 'center',
			'rechts' => 'flex-end',
		);
		if ( isset( $ta[ $s['textAusrichtung'] ] ) ) {
			$out[] = $sel . '{justify-content:' . $ta[ $s['textAusrichtung'] ] . '}';
		}
		$s['textAusrichtung'] = '';
		$s['breite']          = 0;
		scrollplaner_baustein_regel( $out, $sel . ' .wp-block-button__link', scrollplaner_baustein_css_box( $s ) );
	} else {
		scrollplaner_baustein_regel( $out, $sel, scrollplaner_baustein_css_box( $s ) );
		if ( 'bild' === $k['typ'] && $s['rundung'] > 0 ) {
			$out[] = $sel . ' img{border-radius:inherit}';
		}
	}
	if ( ! empty( $k['kinder'] ) ) {
		foreach ( $k['kinder'] as $kind ) {
			scrollplaner_baustein_css_knoten( $kind, $root, $n, false, $out );
		}
	}
}
/**
 * CSS eines geprüften Bauplans.
 *
 * @param array $b Geprüfter Bauplan.
 */
function scrollplaner_baustein_css( $b ) {
	$out = array();
	scrollplaner_baustein_css_knoten( $b['wurzel'], '.plb-' . $b['name'], $b['name'], true, $out );
	return implode( "\n", $out );
}

// Speicher.

/**
 * Alle gültigen Baupläne (beim Laden erneut geprüft).
 */
function scrollplaner_bausteine_alle() {
	$roh = function_exists( 'get_option' ) ? get_option( SCROLLPLANER_BAUSTEINE_OPTION, array() ) : array();
	$out = array();
	if ( is_array( $roh ) ) {
		foreach ( $roh as $b ) {
			$x = scrollplaner_baustein_pruefen( $b );
			if ( ! scrollplaner_baustein_ist_fehler( $x ) ) {
				$out[ $x['name'] ] = $x;
			}
		}
	}
	ksort( $out );
	return $out;
}

// Blöcke anmelden.

/**
 * Alle Wiederholungen eines Baums (für Listen- und Eintrags-Blöcke).
 *
 * @param array $k   Knoten.
 * @param array $out Ausgabe (Referenz).
 */
function scrollplaner_baustein_wiederholungen( $k, &$out ) {
	if ( 'wiederholung' === $k['typ'] ) {
		$out[] = $k;
	}
	if ( ! empty( $k['kinder'] ) ) {
		foreach ( $k['kinder'] as $kind ) {
			scrollplaner_baustein_wiederholungen( $kind, $out );
		}
	}
}

/**
 * Wrapper eines eigenen Blocks mit den Standard-Einstellungen von WordPress.
 *
 * @param string $klasse  CSS-Klassen.
 * @param string $content Gespeichertes Markup der Inhalte.
 * @param array  $extra   Zusätzliche Attribute.
 */
function scrollplaner_baustein_html( $klasse, $content, $extra = array() ) {
	$attr = array_merge( array( 'class' => $klasse ), $extra );
	return '<div ' . scrollplaner_slider_wrapper( $attr ) . '>' . scrollplaner_slider_innen( $content ) . '</div>';
}

/**
 * Bauplan für den Block-Editor: SVG-Teile nur in bereinigter Form.
 *
 * @param array $b Bauplan oder Knoten.
 * @return array
 */
function scrollplaner_baustein_svg_editor( $b ) {
	if ( isset( $b['wurzel'] ) ) {
		$b['wurzel'] = scrollplaner_baustein_svg_editor( $b['wurzel'] );
		return $b;
	}
	if ( isset( $b['typ'] ) && 'svg' === $b['typ'] ) {
		$b['svg'] = scrollplaner_baustein_svg_sicher( $b['svg'] );
	}
	if ( ! empty( $b['kinder'] ) ) {
		$b['kinder'] = array_map( 'scrollplaner_baustein_svg_editor', $b['kinder'] );
	}
	return $b;
}

/**
 * Blöcke aus allen gespeicherten Bauplänen anmelden.
 */
function scrollplaner_bausteine_register() {
	$v = SCROLLPLANER_VERSION;
	wp_register_style( 'scrollplaner-bausteine', plugins_url( 'bausteine.css', __FILE__ ), array(), $v );
	wp_register_script(
		'scrollplaner-bausteine-laufzeit',
		plugins_url( 'laufzeit.js', __FILE__ ),
		array(),
		$v,
		array(
			'in_footer' => true,
			'strategy'  => 'defer',
		)
	);
	wp_register_script( 'scrollplaner-bausteine-editor', plugins_url( 'editor.js', __FILE__ ), array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-i18n' ), $v, true );
	wp_set_script_translations( 'scrollplaner-bausteine-editor', 'scrollplaner' );
	$alle        = scrollplaner_bausteine_alle();
	$fuer_editor = array_map( 'scrollplaner_baustein_svg_editor', array_values( $alle ) );
	wp_add_inline_script( 'scrollplaner-bausteine-editor', 'window.scrollplanerBausteine=' . wp_json_encode( $fuer_editor, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ) . ';', 'before' );
	$rahmen = array(
		'radius' => true,
		'color'  => true,
		'width'  => true,
		'style'  => true,
	);
	foreach ( $alle as $n => $b ) {
		$km     = scrollplaner_baustein_keyframes_alle( $b['wurzel'] );
		$wurzel = 'scrollplaner-baustein/' . $n;
		$anim   = $b['anim'];
		register_block_type(
			$wurzel,
			array(
				'api_version'           => 3,
				'title'                 => $b['titel'],
				'description'           => $b['beschreibung'],
				'category'              => 'design',
				'icon'                  => $b['symbol'],
				'supports'              => array(
					'align'                => array( 'wide', 'full' ),
					'anchor'               => true,
					'html'                 => false,
					'color'                => array(
						'background' => true,
						'text'       => true,
						'link'       => true,
						'gradients'  => true,
					),
					'spacing'              => array(
						'padding' => true,
						'margin'  => true,
					),
					'typography'           => array(
						'fontSize'   => true,
						'lineHeight' => true,
					),
					'__experimentalBorder' => $rahmen,
				),
				'editor_script_handles' => array( 'scrollplaner-bausteine-editor' ),
				'style_handles'         => array( 'scrollplaner-bausteine' ),
				'render_callback'       => function ( $attributes, $content ) use ( $n, $anim, $km ) {
					$extra = array();
					if ( $km ) {
						// ZUS-49: Keyframes je Teil, die Laufzeit des Plugins animiert die Teile beim Scrollen.
						$content = '<script type="application/json" class="plb-k" data-plb="' . esc_attr( $n ) . '">' . wp_json_encode( $km, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ) . '</script>' . $content;
						wp_enqueue_script( 'scrollplaner-laufzeit' );
					}
					if ( 'keine' !== $anim ) {
						$extra['data-plb-anim'] = $anim;
						wp_enqueue_script( 'scrollplaner-bausteine-laufzeit' );
					}
					// align, Farben, Abstände usw. setzt get_block_wrapper_attributes aus den Standard-Einstellungen.
					return scrollplaner_baustein_html( 'plb plb-' . $n, $content, $extra );
				},
			)
		);
		$wdh = array();
		scrollplaner_baustein_wiederholungen( $b['wurzel'], $wdh );
		foreach ( $wdh as $w ) {
			$id    = $w['id'];
			$liste = $wurzel . '--' . $id . '-liste';
			register_block_type(
				$liste,
				array(
					'api_version'     => 3,
					'title'           => sprintf( /* translators: %s: Name des Blocks. */ __( '%s: Liste', 'scrollplaner' ), $b['titel'] ),
					'category'        => 'design',
					'ancestor'        => array( $wurzel ),
					'supports'        => array(
						'html'     => false,
						'inserter' => false,
						'reusable' => false,
					),
					'render_callback' => function ( $attributes, $content ) use ( $n, $id ) {
						return scrollplaner_baustein_html( 'plb-liste plb-' . $n . '__' . $id . '-liste', $content );
					},
				)
			);
			register_block_type(
				$wurzel . '--' . $id,
				array(
					'api_version'     => 3,
					'title'           => $b['titel'] . ': ' . $w['titel'],
					'category'        => 'design',
					'icon'            => $b['symbol'],
					'parent'          => array( $liste ),
					'supports'        => array(
						'html'                 => false,
						'reusable'             => false,
						'anchor'               => true,
						'color'                => array(
							'background' => true,
							'text'       => true,
							'link'       => true,
						),
						'spacing'              => array( 'padding' => true ),
						'__experimentalBorder' => $rahmen,
						'shadow'               => true,
					),
					'render_callback' => function ( $attributes, $content ) use ( $n, $id ) {
						return scrollplaner_baustein_html( 'plb-eintrag plb-' . $n . '__' . $id, $content );
					},
				)
			);
		}
		// ZUS-53: SVG-Teile als eigene, dynamische Blöcke; das SVG kommt immer aus dem Bauplan (nicht aus dem Inhalt der Seite).
		$svgs = array();
		scrollplaner_baustein_svgs( $b['wurzel'], $svgs );
		foreach ( $svgs as $sv ) {
			$id   = $sv['id'];
			$bild = scrollplaner_baustein_svg_sicher( $sv['svg'] );
			register_block_type(
				$wurzel . '--' . $id,
				array(
					'api_version'     => 3,
					'title'           => $b['titel'] . ': SVG',
					'category'        => 'design',
					'icon'            => $b['symbol'],
					'ancestor'        => array( $wurzel ),
					'supports'        => array(
						'html'     => false,
						'inserter' => false,
						'reusable' => false,
					),
					'render_callback' => function () use ( $n, $id, $bild ) {
						return '<div class="plb-svg plb-' . esc_attr( $n ) . '__' . esc_attr( $id ) . '">' . $bild . '</div>';
					},
				)
			);
		}
	}
}

/**
 * Alle SVG-Teile eines Baums.
 *
 * @param array $k   Knoten.
 * @param array $out Ausgabe (Referenz).
 */
function scrollplaner_baustein_svgs( $k, &$out ) {
	if ( 'svg' === $k['typ'] ) {
		$out[] = $k;
	}
	foreach ( ( empty( $k['kinder'] ) ? array() : $k['kinder'] ) as $kind ) {
		scrollplaner_baustein_svgs( $kind, $out );
	}
}

/**
 * SVG nur mit erlaubten Elementen und Attributen (keine Skripte, Ereignisse, Stil-Elemente oder externen Verweise).
 *
 * @param string $svg SVG aus dem Bauplan.
 * @return string
 */
function scrollplaner_baustein_svg_sicher( $svg ) {
	$praes   = array_fill_keys( array( 'fill', 'fill-opacity', 'fill-rule', 'clip-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-opacity', 'opacity', 'transform', 'pathlength', 'id', 'class', 'clip-path', 'mask' ), true );
	$form    = array(
		'path'     => array( 'd' => true ),
		'circle'   => array_fill_keys( array( 'cx', 'cy', 'r' ), true ),
		'ellipse'  => array_fill_keys( array( 'cx', 'cy', 'rx', 'ry' ), true ),
		'line'     => array_fill_keys( array( 'x1', 'y1', 'x2', 'y2' ), true ),
		'polyline' => array( 'points' => true ),
		'polygon'  => array( 'points' => true ),
		'rect'     => array_fill_keys( array( 'x', 'y', 'width', 'height', 'rx', 'ry' ), true ),
		'g'        => array(),
		'defs'     => array(),
		'clippath' => array( 'clippathunits' => true ),
		'mask'     => array_fill_keys( array( 'maskunits', 'x', 'y', 'width', 'height' ), true ),
		'title'    => array(),
		'desc'     => array(),
	);
	$erlaubt = array(
		'svg'            => array_merge( $praes, array_fill_keys( array( 'xmlns', 'viewbox', 'width', 'height', 'preserveaspectratio', 'aria-hidden', 'focusable', 'role' ), true ) ),
		'lineargradient' => array_fill_keys( array( 'id', 'x1', 'y1', 'x2', 'y2', 'gradientunits', 'gradienttransform' ), true ),
		'radialgradient' => array_fill_keys( array( 'id', 'cx', 'cy', 'r', 'fx', 'fy', 'gradientunits', 'gradienttransform' ), true ),
		'stop'           => array_fill_keys( array( 'offset', 'stop-color', 'stop-opacity' ), true ),
	);
	foreach ( $form as $tag => $attr ) {
		$erlaubt[ $tag ] = array_merge( $praes, $attr );
	}
	return wp_kses( $svg, $erlaubt );
}
add_action( 'init', 'scrollplaner_bausteine_register', 20 );

/**
 * CSS aller Baupläne auf der Website und im Block-Editor (Editor-Iframe).
 */
function scrollplaner_bausteine_css_laden() {
	$alle = scrollplaner_bausteine_alle();
	if ( ! $alle ) {
		return;
	}
	wp_enqueue_style( 'scrollplaner-bausteine' );
	wp_add_inline_style( 'scrollplaner-bausteine', implode( "\n", array_map( 'scrollplaner_baustein_css', $alle ) ) );
}
add_action( 'enqueue_block_assets', 'scrollplaner_bausteine_css_laden' );

// REST-API für die App.

/**
 * REST-Routen: Baupläne lesen (edit_posts), speichern und löschen (manage_options), Theme-Werte lesen.
 */
function scrollplaner_bausteine_rest() {
	$lesen = function () {
		return current_user_can( 'edit_posts' );
	};
	$admin = function () {
		return current_user_can( 'manage_options' ) ? true : new WP_Error( 'baustein_rechte', __( 'Nur Administratoren dürfen Blöcke anlegen, ändern oder löschen. Mit einem Administrator-Konto verbinden.', 'scrollplaner' ), array( 'status' => 403 ) );
	};
	register_rest_route(
		'scrollplaner/v1',
		'/bausteine',
		array(
			array(
				'methods'             => 'GET',
				'callback'            => 'scrollplaner_bausteine_liste',
				'permission_callback' => $lesen,
			),
			array(
				'methods'             => 'POST',
				'callback'            => 'scrollplaner_bausteine_speichern',
				'permission_callback' => $admin,
			),
		)
	);
	register_rest_route(
		'scrollplaner/v1',
		'/bausteine/(?P<name>[a-z][a-z0-9-]{1,39})',
		array(
			'methods'             => 'DELETE',
			'callback'            => 'scrollplaner_bausteine_loeschen',
			'permission_callback' => $admin,
			'args'                => array(
				'name' => array(
					'sanitize_callback' => 'sanitize_key',
				),
			),
		)
	);
	register_rest_route(
		'scrollplaner/v1',
		'/theme',
		array(
			'methods'             => 'GET',
			'callback'            => 'scrollplaner_bausteine_theme',
			'permission_callback' => $lesen,
		)
	);
}
add_action( 'rest_api_init', 'scrollplaner_bausteine_rest' );

/**
 * REST: alle Baupläne.
 */
function scrollplaner_bausteine_liste() {
	return rest_ensure_response( array_values( scrollplaner_bausteine_alle() ) );
}

/**
 * REST: Bauplan prüfen und speichern (nur Administratoren).
 *
 * @param WP_REST_Request $req Anfrage.
 */
function scrollplaner_bausteine_speichern( $req ) {
	$regeln = scrollplaner_bausteine_regeln();
	if ( strlen( (string) $req->get_body() ) > $regeln['grenzen']['bytes'] ) {
		return new WP_Error( 'baustein_gross', __( 'Der Bauplan ist zu groß. Teile entfernen.', 'scrollplaner' ), array( 'status' => 413 ) );
	}
	$b = scrollplaner_baustein_pruefen( $req->get_json_params() );
	if ( is_wp_error( $b ) ) {
		return $b;
	}
	$roh = get_option( SCROLLPLANER_BAUSTEINE_OPTION, array() );
	$roh = is_array( $roh ) ? $roh : array();
	if ( ! isset( $roh[ $b['name'] ] ) && count( $roh ) >= 50 ) {
		return new WP_Error( 'baustein_anzahl', __( 'Es gibt schon 50 eigene Blöcke. Erst einen löschen.', 'scrollplaner' ), array( 'status' => 400 ) );
	}
	$roh[ $b['name'] ] = $b;
	update_option( SCROLLPLANER_BAUSTEINE_OPTION, $roh, true );
	return rest_ensure_response( $b );
}

/**
 * REST: Bauplan löschen (nur Administratoren). Seiten behalten ihre Inhalte.
 *
 * @param WP_REST_Request $req Anfrage.
 */
function scrollplaner_bausteine_loeschen( $req ) {
	$roh  = get_option( SCROLLPLANER_BAUSTEINE_OPTION, array() );
	$name = (string) $req['name'];
	if ( ! is_array( $roh ) || ! isset( $roh[ $name ] ) ) {
		return new WP_Error( 'baustein_fehlt', __( 'Diesen Block gibt es auf der Website nicht (mehr). Liste neu laden.', 'scrollplaner' ), array( 'status' => 404 ) );
	}
	unset( $roh[ $name ] );
	update_option( SCROLLPLANER_BAUSTEINE_OPTION, $roh, true );
	return rest_ensure_response( array( 'geloescht' => $name ) );
}

/**
 * Farben und Schriftgrößen des Themes für die App (nur geprüfte Werte).
 */
function scrollplaner_bausteine_theme() {
	$farben    = array();
	$schriften = array();
	$pal       = function_exists( 'wp_get_global_settings' ) ? wp_get_global_settings( array( 'color', 'palette' ) ) : array();
	$fs        = function_exists( 'wp_get_global_settings' ) ? wp_get_global_settings( array( 'typography', 'fontSizes' ) ) : array();
	foreach ( array( 'theme', 'custom', 'default' ) as $q ) {
		foreach ( ( isset( $pal[ $q ] ) && is_array( $pal[ $q ] ) ? $pal[ $q ] : array() ) as $f ) {
			$slug = isset( $f['slug'] ) ? (string) $f['slug'] : '';
			$col  = scrollplaner_baustein_farbe( isset( $f['color'] ) ? $f['color'] : '' );
			if ( preg_match( '/^[a-z0-9-]{1,60}$/D', $slug ) && '' !== $col && ! isset( $farben[ $slug ] ) ) {
				$farben[ $slug ] = array(
					'slug'  => $slug,
					'name'  => scrollplaner_baustein_text( isset( $f['name'] ) ? $f['name'] : $slug, 40 ),
					'farbe' => $col,
				);
			}
		}
		foreach ( ( isset( $fs[ $q ] ) && is_array( $fs[ $q ] ) ? $fs[ $q ] : array() ) as $f ) {
			$slug = isset( $f['slug'] ) ? (string) $f['slug'] : '';
			if ( preg_match( '/^[a-z0-9-]{1,40}$/D', $slug ) && ! isset( $schriften[ $slug ] ) ) {
				$schriften[ $slug ] = array(
					'slug' => $slug,
					'name' => scrollplaner_baustein_text( isset( $f['name'] ) ? $f['name'] : $slug, 40 ),
				);
			}
		}
	}
	return rest_ensure_response(
		array(
			'farben'    => array_values( $farben ),
			'schriften' => array_values( $schriften ),
		)
	);
}
