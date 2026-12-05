<?php
/**
 * Block „Website-Planer-Slider“ (FA-70 bis FA-79, NFA-20).
 *
 * Dynamischer Block: Gespeichert werden nur die Inhalte der Folien. Bühne, Pfeile, Navigation und CSS-Variablen
 * erzeugt dieser Server-Code aus den Attributen. Jedes Attribut läuft vorher durch scrollplaner_slider_werte():
 * Auswahlwerte nur aus regeln.json, Zahlen begrenzt, Farben nur #hex, rgb()/rgba() mit Zahlen oder Theme-Variable.
 * Dieselben Regeln nutzt die Vorschau im Block-Editor (slider/editor.js), beide lesen regeln.json.
 *
 * @package WebsitePlaner
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Regeln für Slider und Folie aus regeln.json (einmal gelesen).
 */
function scrollplaner_slider_regeln() {
	static $r = null;
	if ( null === $r ) {
		$r = wp_json_file_decode( __DIR__ . '/regeln.json', array( 'associative' => true ) );
	}
	return $r;
}

/**
 * Farbe prüfen: #hex, rgb()/rgba() nur mit Zahlen, var(--wp--preset--color--slug). Sonst leer.
 *
 * @param mixed $v Eingabewert.
 */
function scrollplaner_slider_farbe( $v ) {
	if ( ! is_string( $v ) || strlen( $v ) > 80 ) {
		return '';
	}
	$v = trim( $v );
	$n = '\s*\d{1,3}(?:\.\d+)?%?\s*';
	if ( preg_match( '/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $v )
		|| preg_match( '/^rgba?\(' . $n . ',' . $n . ',' . $n . '(?:,\s*(?:0|1|0?\.\d+)\s*)?\)$/i', $v )
		|| preg_match( '/^var\(--wp--preset--color--[a-z0-9-]{1,60}\)$/', $v ) ) {
		return $v;
	}
	return '';
}

/**
 * Ein Wert nach seiner Regel. Ungültiges wird zum Standardwert.
 *
 * @param array $regel Regel aus regeln.json.
 * @param mixed $v     Eingabewert.
 */
function scrollplaner_slider_wert( $regel, $v ) {
	switch ( $regel['typ'] ) {
		case 'wahl':
			return is_string( $v ) && in_array( $v, $regel['werte'], true ) ? $v : $regel['std'];
		case 'bool':
			return is_bool( $v ) ? $v : $regel['std'];
		case 'zahl':
			if ( ! ( is_int( $v ) || is_float( $v ) ) || ! is_finite( $v ) ) {
				return $regel['std'];
			}
			$v = max( $regel['min'], min( $regel['max'], $v ) );
			return ! empty( $regel['ganz'] ) ? (int) round( $v ) : round( $v, 2 );
		case 'farbe':
			$f = scrollplaner_slider_farbe( $v );
			return '' === $f ? $regel['std'] : $f;
		case 'text':
			if ( ! is_string( $v ) ) {
				return $regel['std'];
			}
			$v = trim( preg_replace( '/[\x00-\x1f\x7f<>"`]/u', '', $v ) );
			return function_exists( 'mb_substr' ) ? mb_substr( $v, 0, $regel['max'] ) : substr( $v, 0, $regel['max'] );
	}
	return $regel['std'];
}

/**
 * Alle Attribute eines Blocks („slider“ oder „folie“) normalisieren. Unbekannte Schlüssel fallen weg.
 *
 * @param array  $attributes Block-Attribute.
 * @param string $art        „slider“ oder „folie“.
 */
function scrollplaner_slider_werte( $attributes, $art = 'slider' ) {
	$regeln = scrollplaner_slider_regeln();
	$a      = is_array( $attributes ) ? $attributes : array();
	$out    = array();
	foreach ( $regeln[ $art ] as $k => $regel ) {
		$out[ $k ] = scrollplaner_slider_wert( $regel, array_key_exists( $k, $a ) ? $a[ $k ] : null );
	}
	return $out;
}

/**
 * CSS-Variablen aus normalisierten Werten (nur Zahlen mit Einheit, Farben aus der Prüfung, feste Kurven).
 *
 * @param array $w Geprüfte Werte.
 */
function scrollplaner_slider_variablen( $w ) {
	$kurven  = array(
		'weich'   => 'cubic-bezier(.4,0,.2,1)',
		'linear'  => 'linear',
		'schnell' => 'cubic-bezier(.2,.8,.2,1)',
	);
	$schiebt = 'schieben' === $w['uebergang'];
	$v       = array(
		'--spl-pv-d'   => $schiebt ? $w['proD'] : 1,
		'--spl-pv-t'   => $schiebt ? $w['proT'] : 1,
		'--spl-pv-m'   => $schiebt ? $w['proM'] : 1,
		'--spl-gap'    => $w['abstand'] . 'px',
		'--spl-peek'   => ( $schiebt ? $w['anschnitt'] : 0 ) . 'px',
		'--spl-dauer'  => $w['dauer'] . 'ms',
		'--spl-kurve'  => $kurven[ $w['kurve'] ],
		'--spl-pfeil'  => $w['pfeilGroesse'] . 'px',
		'--spl-nav'    => $w['navGroesse'] . 'px',
		'--spl-rund'   => $w['rundung'] . 'px',
		'--spl-rahmen' => $w['rahmen'] . 'px',
		'--spl-innen'  => $w['innen'] . 'px',
	);
	if ( 'fest' === $w['hoehe'] ) {
		$v['--spl-h'] = $w['hoehePx'] . 'px';
	}
	if ( 'verhaeltnis' === $w['hoehe'] ) {
		$v['--spl-ratio'] = $w['verhaeltnis'];
	}
	foreach ( array(
		'pfeilFarbe'  => '--spl-pfeil-farbe',
		'pfeilHg'     => '--spl-pfeil-hg',
		'navFarbe'    => '--spl-nav-farbe',
		'navAktiv'    => '--spl-nav-aktiv',
		'rahmenFarbe' => '--spl-rahmen-farbe',
		'folieHg'     => '--spl-folie-hg',
	) as $k => $name ) {
		if ( '' !== $w[ $k ] ) {
			$v[ $name ] = $w[ $k ];
		}
	}
	$s = '';
	foreach ( $v as $k => $x ) {
		$s .= $k . ':' . $x . ';';
	}
	return $s;
}

/**
 * Klassen für Varianten (alle aus festen Listen).
 *
 * @param array $w Geprüfte Werte.
 */
function scrollplaner_slider_klassen( $w ) {
	return 'spl spl-u-' . $w['uebergang'] . ' spl-m-' . $w['modus'] . ' spl-h-' . $w['hoehe']
		. ' spl-p-' . ( $w['pfeile'] ? $w['pfeilPos'] : 'aus' ) . ' spl-ps-' . $w['pfeilStil']
		. ' spl-n-' . $w['nav'] . ' spl-np-' . $w['navPos'] . ' spl-s-' . $w['schatten'];
}

/**
 * SVG-Symbol mit einem Pfad.
 *
 * @param string $d Deklaration.
 */
function scrollplaner_slider_svg( $d ) {
	return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' . $d . '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

/**
 * Markup der beiden Pfeil-Knöpfe.
 */
function scrollplaner_slider_pfeile() {
	return '<button type="button" class="spl-pfeil spl-zurueck" aria-label="' . esc_attr__( 'Vorherige Folie', 'scrollplaner' ) . '">' . scrollplaner_slider_svg( 'M15 5l-7 7 7 7' ) . '</button>'
		. '<button type="button" class="spl-pfeil spl-weiter" aria-label="' . esc_attr__( 'Nächste Folie', 'scrollplaner' ) . '">' . scrollplaner_slider_svg( 'M9 5l7 7-7 7' ) . '</button>';
}

/**
 * Gespeichertes Markup ist ein normaler Block-Wrapper (useBlockProps.save) mit den Inhalten.
 * Der Server baut den Wrapper neu (mit denselben Standard-Einstellungen aus get_block_wrapper_attributes) und nimmt nur das Innere.
 *
 * @param string $content Gespeichertes Markup der Inhalte.
 */
function scrollplaner_slider_innen( $content ) {
	$c = (string) $content;
	$a = strpos( $c, '>' );
	$e = strrpos( $c, '</div>' );
	if ( 0 !== strpos( ltrim( $c ), '<div' ) || false === $a || false === $e || $e < $a ) {
		return $c;
	}
	return substr( $c, $a + 1, $e - $a - 1 );
}

/**
 * Wrapper-Attribute: Standard-Einstellungen von WordPress (Farben, Abstände, Rahmen, Schrift, Anker) plus eigene.
 *
 * @param array $extra Zusätzliche Attribute.
 */
function scrollplaner_slider_wrapper( $extra ) {
	if ( function_exists( 'get_block_wrapper_attributes' ) ) {
		return get_block_wrapper_attributes( $extra );
	}
	$out = '';
	foreach ( $extra as $k => $x ) {
		$out .= ' ' . $k . '="' . esc_attr( $x ) . '"';
	}
	return trim( $out );
}

/**
 * Ausgabe des Sliders auf der Website.
 *
 * @param array         $attributes Block-Attribute.
 * @param string        $content    Gespeichertes Markup der Inhalte.
 * @param WP_Block|null $block      Block-Instanz.
 */
function scrollplaner_slider_render( $attributes, $content, $block = null ) {
	$w       = scrollplaner_slider_werte( $attributes );
	$content = scrollplaner_slider_innen( $content );
	$n       = ( $block && isset( $block->inner_blocks ) ) ? count( $block->inner_blocks ) : substr_count( $content, 'aria-roledescription="Folie"' );
	if ( $n < 1 ) {
		return '';
	}
	$cfg     = array(
		'modus'        => $w['modus'],
		'autoplay'     => $w['autoplay'],
		'intervall'    => $w['intervall'],
		'loop'         => $w['loop'],
		'ziehen'       => $w['ziehen'],
		'scrollLaenge' => $w['scrollLaenge'],
		'uebergang'    => $w['uebergang'],
		'dauer'        => $w['dauer'],
		'kurve'        => $w['kurve'],
		'nav'          => $w['nav'],
		// Texte der Laufzeit (übersetzbar, als Daten statt im Skript).
		't'            => array(
			/* translators: 1: Nummer der Folie, 2: Anzahl der Folien. */
			'folie' => __( 'Folie %1$s von %2$s', 'scrollplaner' ),
			/* translators: 1: Nummer der Folie, 2: Anzahl der Folien. */
			'von'   => __( '%1$s von %2$s', 'scrollplaner' ),
			'start' => __( 'Autoplay starten', 'scrollplaner' ),
			'stop'  => __( 'Autoplay anhalten', 'scrollplaner' ),
		),
	);
	$align   = isset( $attributes['align'] ) && in_array( $attributes['align'], array( 'wide', 'full' ), true ) ? ' align' . $attributes['align'] : '';
	$extra   = array(
		'class'                => scrollplaner_slider_klassen( $w ) . $align,
		'style'                => scrollplaner_slider_variablen( $w ),
		'role'                 => 'region',
		'aria-roledescription' => __( 'Karussell', 'scrollplaner' ),
		'aria-label'           => '' !== $w['label'] ? $w['label'] : __( 'Slider', 'scrollplaner' ),
		'data-spl'             => wp_json_encode( $cfg ),
	);
	$wrapper = scrollplaner_slider_wrapper( $extra );

	$pfeile = $w['pfeile'] ? scrollplaner_slider_pfeile() : '';
	$nav    = '';
	if ( 'punkte' === $w['nav'] || 'striche' === $w['nav'] ) {
		$nav = '<div class="spl-nav">';
		for ( $i = 0; $i < $n; $i++ ) {
			$nav .= '<button type="button" class="spl-punkt" data-i="' . $i . '" aria-label="' . esc_attr( sprintf( /* translators: 1: Nummer der Folie, 2: Anzahl der Folien. */ __( 'Folie %1$s von %2$s', 'scrollplaner' ), $i + 1, $n ) ) . '"' . ( 0 === $i ? ' aria-current="true"' : '' ) . '></button>';
		}
		$nav .= '</div>';
	} elseif ( 'zahlen' === $w['nav'] ) {
		$nav = '<div class="spl-nav spl-zahl" aria-hidden="true"><span class="spl-akt">1</span> / ' . $n . '</div>';
	} elseif ( 'balken' === $w['nav'] ) {
		$nav = '<div class="spl-nav spl-balken" aria-hidden="true"><span></span></div>';
	}
	$pause  = $w['autoplay'] ? '<button type="button" class="spl-pause" aria-label="' . esc_attr__( 'Autoplay anhalten', 'scrollplaner' ) . '">'
		. scrollplaner_slider_svg( 'M9 6v12M15 6v12' ) . '</button>' : '';
	$innen  = 'innen' === $w['pfeilPos'] ? $pfeile : '';
	$aussen = 'aussen' === $w['pfeilPos'] ? $pfeile : '';
	$unten  = 'unten' === $w['pfeilPos'] ? $pfeile : '';
	$leiste = $pause . $nav . $unten;

	wp_enqueue_script( 'scrollplaner-slider-laufzeit' );
	return '<div ' . $wrapper . '><div class="spl-buehne">'
		. '<div class="spl-rahmen">' . $aussen
		. '<div class="spl-bahn" tabindex="0" role="group" aria-label="' . esc_attr__( 'Folien', 'scrollplaner' ) . '">' . $content . '</div>'
		. $innen . ( 'innen' === $w['navPos'] ? '<div class="spl-leiste spl-leiste-innen">' . $leiste . '</div>' : '' ) . '</div>'
		. ( 'innen' !== $w['navPos'] && '' !== $leiste ? '<div class="spl-leiste">' . $leiste . '</div>' : '' )
		. '<div class="spl-ansage" aria-live="polite" aria-atomic="true"></div>'
		. '</div></div>';
}

/**
 * Ausgabe einer Folie: Standard-Einstellungen der Folie (Farbe, Innenabstand, Rahmen, Schatten) bleiben erhalten.
 *
 * @param array  $attributes Block-Attribute.
 * @param string $content    Gespeichertes Markup der Inhalte.
 */
function scrollplaner_folie_render( $attributes, $content ) {
	$w = scrollplaner_slider_werte( $attributes, 'folie' );
	return '<div ' . scrollplaner_slider_wrapper(
		array(
			'class'                => 'spl-folie spl-a-' . $w['ausrichtung'],
			'role'                 => 'group',
			'aria-roledescription' => 'Folie',
		)
	) . '><div class="spl-folie-inhalt">' . scrollplaner_slider_innen( $content ) . '</div></div>';
}

/**
 * Slider- und Folien-Block registrieren.
 */
function scrollplaner_slider_register() {
	$v = SCROLLPLANER_VERSION;
	wp_register_style( 'scrollplaner-slider', plugins_url( 'slider.css', __FILE__ ), array(), $v );
	wp_register_script(
		'scrollplaner-slider-laufzeit',
		plugins_url( 'laufzeit.js', __FILE__ ),
		array(),
		$v,
		array(
			'in_footer' => true,
			'strategy'  => 'defer',
		)
	);
	wp_register_script( 'scrollplaner-slider-editor', plugins_url( 'editor.js', __FILE__ ), array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-data', 'wp-i18n' ), $v, true );
	wp_set_script_translations( 'scrollplaner-slider-editor', 'scrollplaner' );
	wp_add_inline_script( 'scrollplaner-slider-editor', 'window.scrollplanerSliderRegeln=' . wp_json_encode( scrollplaner_slider_regeln() ) . ';', 'before' );
	register_block_type( __DIR__ . '/block.json', array( 'render_callback' => 'scrollplaner_slider_render' ) );
	register_block_type( __DIR__ . '/folie/block.json', array( 'render_callback' => 'scrollplaner_folie_render' ) );
}
add_action( 'init', 'scrollplaner_slider_register' );
