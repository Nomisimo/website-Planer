# Regeln für den Plugin-Code (Releases)

Verbindlich für alles unter `wordpress-plugin/scrollplaner/` (Vorgabe von Momo, 05.12.2026).

## Sicherheit
- Eingaben sofort bereinigen: REST-Parameter mit `validate_callback` und `sanitize_callback` (`absint`, `sanitize_text_field`, …), `wp_unslash()` bei `$_POST`/`$_GET`.
- Ausgaben erst bei der Ausgabe maskieren: `esc_html()`, `esc_attr()`, `esc_url()`, `wp_kses_post()`. Kein `echo` ohne Maskierung.
- Formulare, AJAX und Admin-Aktionen: Nonce (`wp_verify_nonce()` / `check_admin_referer()`) **und** `current_user_can()`. REST: `permission_callback` mit Rechteprüfung, Cookie-Anfragen prüft WordPress per `wp_rest`-Nonce.
- Datenbank nur über WordPress-APIs, sonst `$wpdb->prepare()`.
- Jede PHP-Datei beginnt mit `if ( ! defined( 'ABSPATH' ) ) { exit; }` (uninstall.php: `WP_UNINSTALL_PLUGIN`).

## WordPress.org
- Präfix `scrollplaner_` für Funktionen, Konstanten (`SCROLLPLANER_`), Hooks, Optionen, Handles.
- Core-Bibliotheken nur über ihre Handles (`wp-element`, `wp-i18n`, …), keine eigenen Kopien.
- Keine externen Aufrufe (Fonts, CDNs, Daten), alles liegt im Plugin.
- HTTP nur mit `wp_remote_get()`/`wp_remote_post()`, Dateien mit `wp_json_file_decode()` bzw. `WP_Filesystem`.

## Qualität
- WordPress Coding Standards: `phpcs --standard=wordpress-plugin/phpcs.xml.dist` muss fehlerfrei sein (läuft in der CI, Job „wordpress“).
- Alle sichtbaren Texte übersetzbar mit Text-Domain `scrollplaner` (PHP `__()`/`esc_html__()`, JS `wp.i18n.__`, Laufzeit-Texte als Daten vom Server). `wp_set_script_translations()` für Editor-Skripte.
- readme.txt auf Englisch, „Tested up to“ = aktuelle WordPress-Version.
- uninstall.php entfernt alle Optionen, Transients und Tabellen des Plugins.
- Admin-Seiten: Standard-Klassen, Skripte nur auf den Seiten laden, die sie brauchen (`$hook_suffix`).
- Vor jedem Release: Plugin Check (wordpress.org/plugins/plugin-check) auf dem Testserver ohne Fehler, alle Kategorien.
