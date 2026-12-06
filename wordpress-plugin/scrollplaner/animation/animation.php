<?php
/**
 * Block „Website-Planer-Scroll-Animation“ (ZUS-45).
 *
 * Dynamischer Block ohne eigenes Markup: Er steht direkt vor einem normalen Block und trägt dessen Keyframes.
 * Auf der Website gibt der Server die geprüften Keyframes als JSON aus; die Laufzeit animiert das nächste Element.
 *
 * @package WebsitePlaner
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Keyframes prüfen: höchstens 50, nur Zahlen in festen Grenzen, Übergang 0 bis 3, Kurve aus vier Zahlen.
 *
 * @param mixed $k Keyframes aus den Block-Attributen.
 * @return array
 */
function scrollplaner_animation_keyframes( $k ) {
	$out = array();
	if ( ! is_array( $k ) ) {
		return $out;
	}
	$zahl = function ( $a, $n, $std, $min, $max ) {
		$v = isset( $a[ $n ] ) && is_numeric( $a[ $n ] ) ? (float) $a[ $n ] : $std;
		return max( $min, min( $max, $v ) );
	};
	foreach ( array_slice( $k, 0, 50 ) as $a ) {
		if ( ! is_array( $a ) ) {
			continue;
		}
		$e   = isset( $a['e'] ) ? (int) $a['e'] : 0;
		$neu = array(
			't' => $zahl( $a, 't', 0, 0, 1 ),
			'o' => $zahl( $a, 'o', 1, 0, 1 ),
			'x' => $zahl( $a, 'x', 0, -5000, 5000 ),
			'y' => $zahl( $a, 'y', 0, -5000, 5000 ),
			's' => $zahl( $a, 's', 1, 0, 20 ),
			'r' => $zahl( $a, 'r', 0, -3600, 3600 ),
			'e' => $e >= 0 && $e <= 3 ? $e : 0,
		);
		if ( isset( $a['c'] ) && is_array( $a['c'] ) && 4 === count( $a['c'] ) ) {
			$c        = array_values( $a['c'] );
			$neu['c'] = array(
				max( 0, min( 1, (float) $c[0] ) ),
				max( -2, min( 3, (float) $c[1] ) ),
				max( 0, min( 1, (float) $c[2] ) ),
				max( -2, min( 3, (float) $c[3] ) ),
			);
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
 * Ausgabe auf der Website: unsichtbare Markierung mit den Keyframes, die Laufzeit animiert den folgenden Block.
 *
 * @param array $attributes Block-Attribute.
 * @return string
 */
function scrollplaner_animation_render( $attributes ) {
	$k = scrollplaner_animation_keyframes( isset( $attributes['k'] ) ? $attributes['k'] : array() );
	if ( count( $k ) < 1 ) {
		return '';
	}
	wp_enqueue_script( 'scrollplaner-laufzeit' );
	return '<script type="application/json" class="pl-anim">' . wp_json_encode( array( 'k' => $k ), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ) . '</script>';
}

/**
 * Block registrieren.
 */
function scrollplaner_animation_register() {
	wp_register_script( 'scrollplaner-animation-editor', plugins_url( 'editor.js', __FILE__ ), array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-i18n' ), SCROLLPLANER_VERSION, true );
	wp_set_script_translations( 'scrollplaner-animation-editor', 'scrollplaner' );
	register_block_type( __DIR__ . '/block.json', array( 'render_callback' => 'scrollplaner_animation_render' ) );
}
add_action( 'init', 'scrollplaner_animation_register' );
