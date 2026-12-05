<?php
/**
 * Beim Löschen des Plugins: einzige gespeicherte Daten sind die Baupläne eigener Blöcke (Option scrollplaner_bausteine).
 * Seiten mit Website-Planer-Szenen behalten ihre Inhalte als normale Blöcke (Texte, Bilder, Buttons); nur Layout und Animation entfallen.
 *
 * @package WebsitePlaner
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

delete_option( 'scrollplaner_bausteine' );
