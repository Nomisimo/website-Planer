<?php
/**
 * Plugin Name:       Website Planer
 * Description:       Blöcke „Website-Planer-Szene“ (scroll-animierte Abschnitte aus der Website-Planer-App, Live-Vorschau im Block-Editor) und „Website-Planer-Slider“. Braucht kein Recht unfiltered_html.
 * Version:           1.2.0
 * Requires at least: 6.3
 * Requires PHP:      7.4
 * Author:            Planer-Familie
 * License:           GPL-2.0-or-later
 * Text Domain:       scrollplaner
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'SCROLLPLANER_VERSION', '1.2.0' );

require_once __DIR__ . '/sperre.php';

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
	// zuletzt und unveränderbar: Szene bleibt ein abgeschlossener Bereich, nichts ragt heraus
	$out[] = '.pl-s' . $id . '{position:relative!important;overflow:clip!important;contain:paint!important;isolation:isolate!important}';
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
	if ( in_array( $prop, array( 'behavior', '-moz-binding', 'binding', 'contain', 'isolation' ), true ) || preg_match( '/[@{}]|javascript|expression/i', $wert ) ) {
		return false;
	}
	// Szene darf die Seite nicht überdecken (z. B. position:fixed; inset:0; z-index:2147483647). sticky bleibt in der Szene (contain:paint, overflow:clip).
	$kern = strtolower( trim( preg_replace( '/!\s*important\s*$/i', '', $wert ) ) );
	if ( 'position' === $prop && ! in_array( $kern, array( 'relative', 'absolute', 'static', 'sticky' ), true ) ) {
		return false;
	}
	if ( 0 === strpos( $prop, 'overflow' ) && ! in_array( $kern, array( 'clip', 'hidden' ), true ) ) {
		return false;
	}
	if ( 'z-index' === $prop && ! preg_match( '/^-?\d{1,4}$/', $kern ) ) {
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
	// Animationsschlüssel sind Element-IDs (werden Teil eines CSS-Selektors in der Laufzeit)
	if ( isset( $data['a'] ) && is_array( $data['a'] ) ) {
		foreach ( array_keys( $data['a'] ) as $k ) {
			if ( ! preg_match( '/^[a-z0-9]{1,12}$/i', (string) $k ) ) {
				unset( $data['a'][ $k ] );
			}
		}
	}
	$json = wp_json_encode( $data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT );
	if ( ! is_string( $json ) || strlen( $json ) > 2000000 ) {
		return $content;
	}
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
	$v = SCROLLPLANER_VERSION;
	wp_register_script( 'scrollplaner-editor', plugins_url( 'editor.js', __FILE__ ), array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-i18n' ), $v, true );
	wp_register_script( 'scrollplaner-laufzeit', plugins_url( 'laufzeit.js', __FILE__ ), array(), $v, array( 'in_footer' => true, 'strategy' => 'defer' ) );
	register_block_type( __DIR__ . '/block.json', array( 'render_callback' => 'scrollplaner_render' ) );
}
add_action( 'init', 'scrollplaner_register' );

require_once __DIR__ . '/slider/slider.php';

/**
 * Einstellungen → Website Planer (ZUS-01): nur Anzeige von Status und Anleitung.
 * Das Plugin speichert nichts (keine Optionen, keine Tabellen), deshalb gibt es kein Formular und nichts aufzuräumen.
 */
function scrollplaner_menue() {
	add_options_page( 'Website Planer', 'Website Planer', 'manage_options', 'scrollplaner', 'scrollplaner_seite' );
}
add_action( 'admin_menu', 'scrollplaner_menue' );

function scrollplaner_links( $links ) {
	if ( current_user_can( 'manage_options' ) ) {
		array_unshift( $links, '<a href="' . esc_url( admin_url( 'options-general.php?page=scrollplaner' ) ) . '">Einstellungen</a>' );
	}
	return $links;
}
add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), 'scrollplaner_links' );

function scrollplaner_status() {
	$https = function_exists( 'wp_is_using_https' ) ? wp_is_using_https() : is_ssl();
	$lokal = function_exists( 'wp_get_environment_type' ) && 'local' === wp_get_environment_type();
	return array(
		'version'    => SCROLLPLANER_VERSION,
		'wordpress'  => get_bloginfo( 'version' ),
		'apppw'      => function_exists( 'wp_is_application_passwords_available' ) && wp_is_application_passwords_available(),
		'https'      => (bool) $https,
		'lokal'      => $lokal,
		'adresse'    => home_url( '/' ),
	);
}

function scrollplaner_seite() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'Du hast keine Berechtigung für diese Seite.', 'scrollplaner' ), 403 );
	}
	$s  = scrollplaner_status();
	$ja = function ( $ok, $text_ja, $text_nein ) {
		return '<span style="color:' . ( $ok ? '#1a7f37' : '#b32d2e' ) . '">' . esc_html( $ok ? $text_ja : $text_nein ) . '</span>';
	};
	echo '<div class="wrap" id="scrollplaner-seite"><h1>Website Planer</h1>';
	echo '<p>Mit dem Plugin sendet die Website-Planer-App Szenen als eigenen Block „Website-Planer-Szene“. Texte, Bilder, Videos und Buttons darin bearbeitest du direkt im Block-Editor, Layout und Animation in der App.</p>';
	echo '<h2>Blöcke</h2><table class="widefat striped" style="max-width:720px"><tbody>';
	echo '<tr><th>Website-Planer-Szene</th><td>Scroll-animierter Abschnitt aus der App. Inhalte im Block-Editor, Layout und Animation in der App.</td></tr>';
	echo '<tr><th>Website-Planer-Slider</th><td>Slider mit Folien, komplett im Block-Editor einstellbar: manuell, mit Autoplay oder beim Scrollen. Farben, Abstände, Rahmen und Schrift wie bei jedem Block aus dem Theme.</td></tr>';
	echo '</tbody></table>';
	echo '<h2>Status</h2><table class="widefat striped" style="max-width:720px"><tbody>';
	echo '<tr><th>Plugin-Version</th><td>' . esc_html( $s['version'] ) . '</td></tr>';
	echo '<tr><th>WordPress</th><td>' . esc_html( $s['wordpress'] ) . '</td></tr>';
	echo '<tr><th>Website-Adresse für die App</th><td><code>' . esc_html( $s['adresse'] ) . '</code></td></tr>';
	echo '<tr><th>HTTPS</th><td>' . $ja( $s['https'] || $s['lokal'], $s['https'] ? 'aktiv' : 'lokale Testumgebung', 'aus. Die App verbindet sich nur über HTTPS. Bitte beim Hoster ein Zertifikat aktivieren.' ) . '</td></tr>';
	echo '<tr><th>Anwendungspasswörter</th><td>' . $ja( $s['apppw'], 'verfügbar', 'nicht verfügbar. Sie brauchen HTTPS und dürfen nicht von einem anderen Plugin abgeschaltet sein.' ) . '</td></tr>';
	echo '</tbody></table>';
	echo '<h2>App verbinden</h2><ol>';
	echo '<li>In der Website-Planer-App oben auf „WordPress“ klicken und die Website-Adresse eintragen.</li>';
	echo '<li>„Im Browser verbinden“ wählen. WordPress öffnet sich, du meldest dich an und klickst „Ja, ich genehmige diese Verbindung“.</li>';
	echo '<li>Die App ist verbunden. Sie bekommt ein eigenes Anwendungspasswort, dein Anmeldepasswort sieht sie nie.</li>';
	echo '</ol><p>Verbundene Apps siehst und widerrufst du jederzeit unter <a href="' . esc_url( admin_url( 'profile.php#application-passwords-section' ) ) . '">Profil → Anwendungspasswörter</a>.</p>';
	echo '<h2>Sicherheit</h2><p>Das Plugin speichert keine Daten und lädt nichts von fremden Servern. Stil und Animation einer Szene werden beim Anzeigen streng gefiltert: Sie wirken nur auf die eigene Szene, Scripte und externe Quellen fallen weg. Slider-Einstellungen sind nur Werte aus festen Listen, Zahlen und geprüfte Farben; das HTML baut der Server. Autoren brauchen deshalb kein Recht für ungefiltertes HTML.</p>';
	echo '</div>';
}
