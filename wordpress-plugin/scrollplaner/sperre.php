<?php
/**
 * Gleichzeitiges Bearbeiten (ZUS-10): die App fragt, ob jemand die Seite gerade im Block-Editor offen hat,
 * und setzt dieselbe Bearbeitungssperre wie der Block-Editor, solange sie die Seite bearbeitet.
 * WordPress zeigt anderen dann den üblichen Hinweis „… bearbeitet gerade diesen Beitrag“.
 *
 * Nur für Nutzer, die genau diesen Inhalt bearbeiten dürfen (edit_post). Antwort enthält nur den
 * Anzeigenamen, den der Block-Editor diesen Nutzern ohnehin zeigt.
 *
 * @package WebsitePlaner
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * REST-Routen für die Bearbeitungssperre.
 */
function scrollplaner_sperre_routen() {
	$args = array(
		'id' => array(
			'validate_callback' => function ( $v ) {
				return is_numeric( $v ) && (int) $v > 0;
			},
			'sanitize_callback' => 'absint',
		),
	);
	$darf = function ( WP_REST_Request $r ) {
		$post = get_post( absint( $r['id'] ) );
		return $post && in_array( $post->post_type, array( 'page', 'post' ), true ) && current_user_can( 'edit_post', $post->ID );
	};
	register_rest_route(
		'scrollplaner/v1',
		'/sperre/(?P<id>\d+)',
		array(
			array(
				'methods'             => 'GET',
				'callback'            => 'scrollplaner_sperre_lesen',
				'permission_callback' => $darf,
				'args'                => $args,
			),
			array(
				'methods'             => 'POST',
				'callback'            => 'scrollplaner_sperre_setzen',
				'permission_callback' => $darf,
				'args'                => $args,
			),
			array(
				'methods'             => 'DELETE',
				'callback'            => 'scrollplaner_sperre_freigeben',
				'permission_callback' => $darf,
				'args'                => $args,
			),
		)
	);
}
add_action( 'rest_api_init', 'scrollplaner_sperre_routen' );

/**
 * Anzeigename eines Nutzers.
 *
 * @param int $user_id Nutzer-ID.
 */
function scrollplaner_sperre_name( $user_id ) {
	$u = get_userdata( (int) $user_id );
	return $u ? $u->display_name : '';
}

/**
 * Zustand der Sperre: { gesperrt, von, zuletzt: { von, am } }.
 *
 * @param WP_REST_Request $r Anfrage.
 */
function scrollplaner_sperre_lesen( WP_REST_Request $r ) {
	require_once ABSPATH . 'wp-admin/includes/post.php';
	$id   = absint( $r['id'] );
	$wer  = wp_check_post_lock( $id ); // andere Person mit frischer Sperre, sonst false.
	$last = (int) get_post_meta( $id, '_edit_last', true );
	return rest_ensure_response(
		array(
			'gesperrt' => (bool) $wer,
			'von'      => $wer ? scrollplaner_sperre_name( $wer ) : '',
			'zuletzt'  => array(
				'von' => $last ? scrollplaner_sperre_name( $last ) : '',
				'am'  => get_post_field( 'post_modified_gmt', $id ),
			),
		)
	);
}

/**
 * Sperre für die App setzen bzw. erneuern; hat gerade jemand anderes die Seite offen, nichts überschreiben.
 *
 * @param WP_REST_Request $r Anfrage.
 */
function scrollplaner_sperre_setzen( WP_REST_Request $r ) {
	require_once ABSPATH . 'wp-admin/includes/post.php';
	$id  = absint( $r['id'] );
	$wer = wp_check_post_lock( $id );
	if ( $wer ) {
		return rest_ensure_response(
			array(
				'gesetzt' => false,
				'von'     => scrollplaner_sperre_name( $wer ),
			)
		);
	}
	wp_set_post_lock( $id );
	return rest_ensure_response( array( 'gesetzt' => true ) );
}

/**
 * Eigene Sperre aufheben (fremde bleiben).
 *
 * @param WP_REST_Request $r Anfrage.
 */
function scrollplaner_sperre_freigeben( WP_REST_Request $r ) {
	$id   = absint( $r['id'] );
	$lock = explode( ':', (string) get_post_meta( $id, '_edit_lock', true ) );
	if ( isset( $lock[1] ) && get_current_user_id() === (int) $lock[1] ) {
		delete_post_meta( $id, '_edit_lock' );
	}
	return rest_ensure_response( array( 'frei' => true ) );
}
