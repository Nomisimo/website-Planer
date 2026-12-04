<?php
/**
 * Plugin Name:       Scrollplaner
 * Description:       Block „Scrollplaner-Szene“: scroll-animierte Abschnitte aus der Scrollplaner-App mit Live-Vorschau im Block-Editor. Braucht kein Recht unfiltered_html.
 * Version:           0.3.0
 * Requires at least: 6.3
 * Requires PHP:      7.4
 * Author:            Planer-Familie
 * License:           GPL-2.0-or-later
 * Text Domain:       scrollplaner
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * CSS aus dem Block-Attribut absichern (NFA-03, Sicherheit). Das Attribut kann jeder Autor setzen, deshalb streng:
 * - nur einfache Regeln, deren Selektoren alle mit „.pl-s<ID>“ dieser Szene beginnen (wirkt nicht auf den Rest der Seite),
 * - keine @-Regeln (@import, @font-face, …), keine Kommentare, keine Escapes, kein „<“ oder „>“,
 * - in Werten nur die Funktionen calc, var, min, max, clamp, rgb(a), hsl(a) (kein url(), expression(), image-set() …).
 * Dieselbe Regel steht in editor.js (Vorschau im Block-Editor). Was nicht passt, fällt weg.
 */
function scrollplaner_css( $css, $id = '' ) {
	$id  = scrollplaner_id( $id );
	$css = (string) $css;
	if ( '' === $id || strlen( $css ) > 200000 ) {
		return '';
	}
	$css = str_replace( array( '<', '>', '\\' ), '', $css );
	$css = preg_replace( '#/\*.*?(\*/|$)#s', '', $css );
	$out = array();
	$len = strlen( $css );
	$i   = 0;
	while ( $i < $len ) {
		$auf = strpos( $css, '{', $i );
		if ( false === $auf ) {
			break;
		}
		$sel = trim( substr( $css, $i, $auf - $i ) );
		// Block bis zur passenden schließenden Klammer überspringen bzw. lesen
		$tiefe = 0;
		$j     = $auf;
		for ( ; $j < $len; $j++ ) {
			if ( '{' === $css[ $j ] ) {
				$tiefe++;
			} elseif ( '}' === $css[ $j ] ) {
				$tiefe--;
				if ( 0 === $tiefe ) {
					break;
				}
			}
		}
		$body = substr( $css, $auf + 1, $j - $auf - 1 );
		$i    = $j + 1;
		if ( false !== strpos( $body, '{' ) || ! scrollplaner_selektor_ok( $sel, $id ) ) {
			continue; // @-Regeln, verschachtelte Blöcke, fremde Selektoren
		}
		$decl = array();
		foreach ( explode( ';', $body ) as $d ) {
			if ( scrollplaner_deklaration_ok( $d ) ) {
				$decl[] = trim( $d );
			}
		}
		if ( $decl ) {
			$out[] = $sel . '{' . implode( ';', $decl ) . '}';
		}
	}
	return implode( "\n", $out );
}

function scrollplaner_selektor_ok( $sel, $id ) {
	if ( '' === $sel || ! preg_match( '/^[\w\s.,:()*-]+$/', $sel ) ) {
		return false;
	}
	foreach ( explode( ',', $sel ) as $teil ) {
		if ( ! preg_match( '/^\.pl-s' . $id . '(?![\w-])/', trim( $teil ) ) ) {
			return false;
		}
	}
	return true;
}

function scrollplaner_deklaration_ok( $d ) {
	if ( ! preg_match( '/^\s*(--[\w-]+|-?[a-z][a-z-]*)\s*:\s*(\S.*)$/is', $d, $m ) ) {
		return false;
	}
	$prop = strtolower( $m[1] );
	$wert = $m[2];
	if ( in_array( $prop, array( 'behavior', '-moz-binding', 'binding' ), true ) || preg_match( '/[@{}]|javascript|expression/i', $wert ) ) {
		return false;
	}
	preg_match_all( '/([a-z-]*)\s*\(/i', $wert, $f );
	foreach ( $f[1] as $name ) {
		if ( ! in_array( strtolower( $name ), array( 'calc', 'var', 'min', 'max', 'clamp', 'rgb', 'rgba', 'hsl', 'hsla' ), true ) ) {
			return false;
		}
	}
	return true;
}

/**
 * Szenen-ID auf Buchstaben und Ziffern begrenzen (wird Teil von Klassennamen).
 */
function scrollplaner_id( $id ) {
	return substr( preg_replace( '/[^a-z0-9]/i', '', (string) $id ), 0, 12 );
}

/**
 * Ausgabe auf der Website: gespeichertes Markup der Inhalte, dazu Stil, Daten und Laufzeit.
 * Stil und Daten erzeugt der Server aus den Attributen, deshalb braucht der Redakteur kein unfiltered_html.
 */
function scrollplaner_render( $attributes, $content ) {
	$id   = scrollplaner_id( isset( $attributes['sceneId'] ) ? $attributes['sceneId'] : '' );
	$css  = scrollplaner_css( isset( $attributes['css'] ) ? $attributes['css'] : '', $id );
	$data = isset( $attributes['data'] ) && is_array( $attributes['data'] ) ? $attributes['data'] : array();
	if ( '' === $id || empty( $data ) ) {
		return $content;
	}
	$json  = wp_json_encode( $data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT );
	$extra = '<style id="pl-style-' . $id . '">' . $css . '</style>'
		. '<script type="application/json" class="pl-data">' . $json . '</script>';
	wp_enqueue_script( 'scrollplaner-laufzeit' );
	$pos = strrpos( $content, '</div>' );
	if ( false === $pos ) {
		return $content . $extra;
	}
	return substr( $content, 0, $pos ) . $extra . substr( $content, $pos );
}

function scrollplaner_register() {
	$v = '0.3.0';
	wp_register_script( 'scrollplaner-editor', plugins_url( 'editor.js', __FILE__ ), array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-i18n' ), $v, true );
	wp_register_script( 'scrollplaner-laufzeit', plugins_url( 'laufzeit.js', __FILE__ ), array(), $v, array( 'in_footer' => true, 'strategy' => 'defer' ) );
	register_block_type( __DIR__ . '/block.json', array( 'render_callback' => 'scrollplaner_render' ) );
}
add_action( 'init', 'scrollplaner_register' );
