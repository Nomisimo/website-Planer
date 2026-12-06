// Deutsche Übersetzungen der Gutenberg-Pakete (von translate.wordpress.org, GPL).
// Muss vor allen anderen Paketen geladen werden, damit auch Texte beim Laden übersetzt sind.
import { setLocaleData } from '@wordpress/i18n';
import daten from './sprache/de_DE.json';
setLocaleData( daten, 'default' );
