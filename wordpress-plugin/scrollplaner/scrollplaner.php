<?php
/**
 * Plugin Name:       Website Planer
 * Description:       Blöcke „Website-Planer-Szene“ (scroll-animierte Abschnitte aus der Website-Planer-App, Live-Vorschau im Block-Editor) und „Website-Planer-Slider“. Braucht kein Recht unfiltered_html.
 * Version:           1.6.7
 * Requires at least: 6.3
 * Requires PHP:      7.4
 * Author:            Planer-Familie
 * License:           GPL-2.0-or-later
 * Text Domain:       scrollplaner
 *
 * @package WebsitePlaner
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'SCROLLPLANER_VERSION', '1.6.7' );

require_once __DIR__ . '/sperre.php';

/**
 * CSS aus dem Block-Attribut absichern (NFA-03, Sicherheit). Das Attribut kann jeder Autor setzen, deshalb streng:
 * - nur einfache Regeln, deren Selektoren alle mit „.pl-s<ID>“ dieser Szene beginnen (wirkt nicht auf den Rest der Seite),
 * - keine @-Regeln (@import, @font-face, …), keine Kommentare, keine Escapes, kein „<“ oder „>“,
 * - in Werten nur die Funktionen calc, var, min, max, clamp, rgb(a), hsl(a), linear-gradient, radial-gradient, blur, drop-shadow
 *   (kein url(), expression(), image-set() …).
 * Dieselbe Regel steht in editor.js (Vorschau im Block-Editor). Was nicht passt, fällt weg.
 *
 * @param string $css CSS aus dem Block-Attribut.
 * @param string $id  Szenen-ID.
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
		// Block bis zur passenden schließenden Klammer überspringen bzw. lesen.
		$tiefe = 0;
		$j     = $auf;
		for ( ; $j < $len; $j++ ) {
			if ( '{' === $css[ $j ] ) {
				++$tiefe;
			} elseif ( '}' === $css[ $j ] ) {
				--$tiefe;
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
	// zuletzt und unveränderbar: Szene bleibt ein abgeschlossener Bereich, nichts ragt heraus.
	$out[] = '.pl-s' . $id . '{position:relative!important;overflow:clip!important;contain:paint!important;isolation:isolate!important}';
	return implode( "\n", $out );
}

/**
 * Prüft, ob alle Selektoren mit der Szenen-Klasse beginnen.
 *
 * @param string $sel Selektor.
 * @param string $id  Szenen-ID.
 */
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

/**
 * Prüft eine CSS-Deklaration (Eigenschaft und Wert).
 *
 * @param string $d Deklaration.
 */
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
	if ( 'z-index' === $prop && ! preg_match( '/^-?\d{1,4}$/D', $kern ) ) {
		return false;
	}
	preg_match_all( '/([a-z-]*)\s*\(/i', $wert, $f );
	foreach ( $f[1] as $name ) {
		if ( ! in_array( strtolower( $name ), array( 'calc', 'var', 'min', 'max', 'clamp', 'rgb', 'rgba', 'hsl', 'hsla', 'linear-gradient', 'radial-gradient', 'blur', 'drop-shadow' ), true ) ) {
			return false;
		}
	}
	return true;
}

/**
 * Szenen-ID auf Buchstaben und Ziffern begrenzen (wird Teil von Klassennamen).
 *
 * @param string $id Szenen-ID.
 */
function scrollplaner_id( $id ) {
	return substr( preg_replace( '/[^a-z0-9]/i', '', (string) $id ), 0, 12 );
}

/**
 * Ausgabe auf der Website: gespeichertes Markup der Inhalte, dazu Stil, Daten und Laufzeit.
 * Stil und Daten erzeugt der Server aus den Attributen, deshalb braucht der Redakteur kein unfiltered_html.
 *
 * @param array  $attributes Block-Attribute.
 * @param string $content    Gespeichertes Markup der Inhalte.
 */
function scrollplaner_render( $attributes, $content ) {
	$id   = scrollplaner_id( isset( $attributes['sceneId'] ) ? $attributes['sceneId'] : '' );
	$css  = scrollplaner_css( isset( $attributes['css'] ) ? $attributes['css'] : '', $id );
	$data = isset( $attributes['data'] ) && is_array( $attributes['data'] ) ? $attributes['data'] : array();
	if ( '' === $id || empty( $data ) ) {
		return $content;
	}
	// Animationsschlüssel sind Element-IDs (werden Teil eines CSS-Selektors in der Laufzeit).
	if ( isset( $data['a'] ) && is_array( $data['a'] ) ) {
		foreach ( array_keys( $data['a'] ) as $k ) {
			if ( ! preg_match( '/^[a-z0-9]{1,12}$/iD', (string) $k ) ) {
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

/**
 * Skripte und Block „Website-Planer-Szene“ registrieren.
 */
function scrollplaner_register() {
	$v = SCROLLPLANER_VERSION;
	wp_register_script( 'scrollplaner-editor', plugins_url( 'editor.js', __FILE__ ), array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-i18n' ), $v, true );
	wp_set_script_translations( 'scrollplaner-editor', 'scrollplaner' );
	wp_register_script(
		'scrollplaner-laufzeit',
		plugins_url( 'laufzeit.js', __FILE__ ),
		array(),
		$v,
		array(
			'in_footer' => true,
			'strategy'  => 'defer',
		)
	);
	register_block_type( __DIR__ . '/block.json', array( 'render_callback' => 'scrollplaner_render' ) );
}
add_action( 'init', 'scrollplaner_register' );

require_once __DIR__ . '/slider/slider.php';
require_once __DIR__ . '/bausteine/bausteine.php';
require_once __DIR__ . '/animation/animation.php';

/**
 * Einstellungen → Website Planer (ZUS-01): nur Anzeige von Status und Anleitung, kein Formular.
 */
function scrollplaner_menue() {
	add_options_page( __( 'Website Planer', 'scrollplaner' ), __( 'Website Planer', 'scrollplaner' ), 'manage_options', 'scrollplaner', 'scrollplaner_seite' );
}
add_action( 'admin_menu', 'scrollplaner_menue' );

/**
 * Link „Einstellungen“ in der Plugin-Liste.
 *
 * @return string[]
 *
 * @param mixed $links Wert.
 */
function scrollplaner_links( $links ) {
	if ( current_user_can( 'manage_options' ) ) {
		array_unshift( $links, '<a href="' . esc_url( admin_url( 'options-general.php?page=scrollplaner' ) ) . '">' . esc_html__( 'Einstellungen', 'scrollplaner' ) . '</a>' );
	}
	return $links;
}
add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), 'scrollplaner_links' );

/**
 * Status für die Einstellungsseite.
 *
 * @return array
 */
function scrollplaner_status() {
	$https = function_exists( 'wp_is_using_https' ) ? wp_is_using_https() : is_ssl();
	$lokal = function_exists( 'wp_get_environment_type' ) && 'local' === wp_get_environment_type();
	return array(
		'version'   => SCROLLPLANER_VERSION,
		'wordpress' => get_bloginfo( 'version' ),
		'apppw'     => function_exists( 'wp_is_application_passwords_available' ) && wp_is_application_passwords_available(),
		'https'     => (bool) $https,
		'lokal'     => $lokal,
		'adresse'   => home_url( '/' ),
	);
}

/**
 * Gibt einen Statuswert grün (ok) oder rot aus, maskiert.
 *
 * @param mixed $ok        Wert.
 * @param mixed $text_ja   Wert.
 * @param mixed $text_nein Wert.
 */
function scrollplaner_status_zeile( $ok, $text_ja, $text_nein ) {
	printf(
		'<span style="color:%1$s">%2$s</span>',
		esc_attr( $ok ? '#1a7f37' : '#b32d2e' ),
		esc_html( $ok ? $text_ja : $text_nein )
	);
}

/**
 * Tabellenzeile mit Überschrift und maskiertem Text.
 *
 * @param mixed $kopf Wert.
 * @param mixed $text Wert.
 */
function scrollplaner_tabellenzeile( $kopf, $text ) {
	printf( '<tr><th>%1$s</th><td>%2$s</td></tr>', esc_html( $kopf ), esc_html( $text ) );
}

/**
 * Einstellungsseite (nur Anzeige).
 */
function scrollplaner_seite() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'Du hast keine Berechtigung für diese Seite.', 'scrollplaner' ), 403 );
	}
	$s = scrollplaner_status();
	?>
	<div class="wrap" id="scrollplaner-seite">
		<h1><?php esc_html_e( 'Website Planer', 'scrollplaner' ); ?></h1>
		<p><?php esc_html_e( 'Mit dem Plugin sendet die Website-Planer-App Szenen als eigenen Block „Website-Planer-Szene“. Texte, Bilder, Videos und Buttons darin bearbeitest du direkt im Block-Editor, Layout und Animation in der App.', 'scrollplaner' ); ?></p>
		<h2><?php esc_html_e( 'Blöcke', 'scrollplaner' ); ?></h2>
		<table class="widefat striped" style="max-width:720px"><tbody>
			<?php
			scrollplaner_tabellenzeile( __( 'Website-Planer-Szene', 'scrollplaner' ), __( 'Scroll-animierter Abschnitt aus der App. Inhalte im Block-Editor, Layout und Animation in der App.', 'scrollplaner' ) );
			scrollplaner_tabellenzeile( __( 'Website-Planer-Slider', 'scrollplaner' ), __( 'Slider mit Folien, komplett im Block-Editor einstellbar: manuell, mit Autoplay oder beim Scrollen. Farben, Abstände, Rahmen und Schrift wie bei jedem Block aus dem Theme.', 'scrollplaner' ) );
			?>
		</tbody></table>
		<h2><?php esc_html_e( 'Eigene Blöcke', 'scrollplaner' ); ?></h2>
		<?php $eigene = scrollplaner_bausteine_alle(); ?>
		<?php if ( $eigene ) : ?>
			<table class="widefat striped" style="max-width:720px"><tbody>
				<?php foreach ( $eigene as $b ) : ?>
					<tr><th><?php echo esc_html( $b['titel'] ); ?></th><td><code><?php echo esc_html( $b['name'] ); ?></code> <?php echo esc_html( $b['beschreibung'] ); ?></td></tr>
				<?php endforeach; ?>
			</tbody></table>
		<?php else : ?>
			<p><?php esc_html_e( 'Noch keine. Eigene Blöcke legst du in der App unter WordPress → Blöcke bauen an. Sie erscheinen danach hier und im Block-Editor unter „Design“.', 'scrollplaner' ); ?></p>
		<?php endif; ?>
		<h2><?php esc_html_e( 'Status', 'scrollplaner' ); ?></h2>
		<table class="widefat striped" style="max-width:720px"><tbody>
			<?php
			scrollplaner_tabellenzeile( __( 'Plugin-Version', 'scrollplaner' ), $s['version'] );
			scrollplaner_tabellenzeile( __( 'WordPress', 'scrollplaner' ), $s['wordpress'] );
			?>
			<tr><th><?php esc_html_e( 'Website-Adresse für die App', 'scrollplaner' ); ?></th><td><code><?php echo esc_html( $s['adresse'] ); ?></code></td></tr>
			<tr><th><?php esc_html_e( 'HTTPS', 'scrollplaner' ); ?></th><td>
				<?php scrollplaner_status_zeile( $s['https'] || $s['lokal'], $s['https'] ? __( 'aktiv', 'scrollplaner' ) : __( 'lokale Testumgebung', 'scrollplaner' ), __( 'aus. Die App verbindet sich nur über HTTPS. Bitte beim Hoster ein Zertifikat aktivieren.', 'scrollplaner' ) ); ?>
			</td></tr>
			<tr><th><?php esc_html_e( 'Anwendungspasswörter', 'scrollplaner' ); ?></th><td>
				<?php scrollplaner_status_zeile( $s['apppw'], __( 'verfügbar', 'scrollplaner' ), __( 'nicht verfügbar. Sie brauchen HTTPS und dürfen nicht von einem anderen Plugin abgeschaltet sein.', 'scrollplaner' ) ); ?>
			</td></tr>
		</tbody></table>
		<h2><?php esc_html_e( 'App verbinden', 'scrollplaner' ); ?></h2>
		<ol>
			<li><?php esc_html_e( 'In der Website-Planer-App oben auf „WordPress“ klicken und die Website-Adresse eintragen.', 'scrollplaner' ); ?></li>
			<li><?php esc_html_e( '„Im Browser verbinden“ wählen. WordPress öffnet sich, du meldest dich an und klickst „Ja, ich genehmige diese Verbindung“.', 'scrollplaner' ); ?></li>
			<li><?php esc_html_e( 'Die App ist verbunden. Sie bekommt ein eigenes Anwendungspasswort, dein Anmeldepasswort sieht sie nie.', 'scrollplaner' ); ?></li>
		</ol>
		<p>
			<?php esc_html_e( 'Verbundene Apps siehst und widerrufst du jederzeit unter', 'scrollplaner' ); ?>
			<a href="<?php echo esc_url( admin_url( 'profile.php#application-passwords-section' ) ); ?>"><?php esc_html_e( 'Profil → Anwendungspasswörter', 'scrollplaner' ); ?></a>.
		</p>
		<h2><?php esc_html_e( 'Sicherheit', 'scrollplaner' ); ?></h2>
		<p><?php esc_html_e( 'Das Plugin speichert nur die Baupläne eigener Blöcke (Option scrollplaner_bausteine, ändern dürfen nur Administratoren) und lädt nichts von fremden Servern. Stil und Animation einer Szene werden beim Anzeigen streng gefiltert: Sie wirken nur auf die eigene Szene, Scripte und externe Quellen fallen weg. Slider-Einstellungen sind nur Werte aus festen Listen, Zahlen und geprüfte Farben; das HTML baut der Server. Baupläne eigener Blöcke sind reine Daten: der Server prüft sie beim Speichern und Laden und erzeugt das CSS selbst. Autoren brauchen deshalb kein Recht für ungefiltertes HTML.', 'scrollplaner' ); ?></p>
	</div>
	<?php
}
