<?php
/**
 * Beim Löschen des Plugins: Website Planer speichert keine Optionen und keine Tabellen, es bleibt nichts zurück.
 * Seiten mit Website-Planer-Szenen behalten ihre Inhalte als normale Blöcke (Texte, Bilder, Buttons); nur Layout und Animation entfallen.
 *
 * @package WebsitePlaner
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}
