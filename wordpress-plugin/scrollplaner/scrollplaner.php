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
 * CSS aus dem Block-Attribut absichern: keine Tags, kein Ausbruch aus <style>, keine externen Quellen (NFA-03).
 */
function scrollplaner_css( $css ) {
	$css = (string) $css;
	$css = str_replace( array( '<', '>' ), '', $css );
	$css = preg_replace( '/@import[^;]*;?/i', '', $css );
	$css = preg_replace( '/url\s*\([^)]*\)/i', 'none', $css );
	$css = preg_replace( '/expression\s*\(/i', '', $css );
	return $css;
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
	$css  = scrollplaner_css( isset( $attributes['css'] ) ? $attributes['css'] : '' );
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
