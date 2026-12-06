// Einstieg für das Gutenberg-Bundle der App. Stellt window.PlGutenberg bereit.
// Baut nur auf den offiziellen GPL-Paketen von WordPress auf, keine eigenen Nachbauten.
import './sprache.js';
import { createRoot, createElement as h, useState, useEffect } from '@wordpress/element';
import { parse, serialize, getBlockTypes, createBlock } from '@wordpress/blocks';
import { registerCoreBlocks } from '@wordpress/block-library';
import '@wordpress/format-library';
import {
	BlockEditorProvider, BlockList, BlockTools, WritingFlow, ObserveTyping,
	BlockInspector,
} from '@wordpress/block-editor';
import { SlotFillProvider, Popover } from '@wordpress/components';
import { ShortcutProvider } from '@wordpress/keyboard-shortcuts';
import apiFetch from '@wordpress/api-fetch';
import { useRegistry } from '@wordpress/data';
import { createPortal } from 'react-dom';

// Ohne WordPress-Verbindung beantwortet die App Anfragen der Blöcke selbst mit leeren Daten,
// damit nichts ins Netz geht. Mit Verbindung leitet setzeApi() an die App weiter.
let api = null;
const leer = ( o ) => {
	const pfad = String( o.path || o.url || '' );
	if ( /\/wp\/v2\/block-renderer\//.test( pfad ) ) return { rendered: '' };
	if ( /\/wp\/v2\/(types|taxonomies)(\?|$)/.test( pfad ) ) return {};
	if ( /\/wp\/v2\/(settings|users\/me|templates\/lookup)/.test( pfad ) ) return {};
	return [];
};
apiFetch.setFetchHandler( ( o ) => ( api ? api( o ) : Promise.resolve( leer( o ) ) ).catch( () => leer( o ) ) );

let registriert = false;
function vorbereiten() {
	if ( registriert ) return;
	registriert = true;
	registerCoreBlocks();
}

// Gibt der App den Daten-Speicher des Block-Editors (Auswahl, Umbenennen, Einfügen; ZUS-45, ZUS-46).
function Fang( { cb } ) { const r = useRegistry(); useEffect( () => { cb( r ); }, [ r ] ); return null; }

function Editor( { start, settings, onChange, inspektorEl, onRegistry } ) {
	const [ blocks, setBlocks ] = useState( start );
	const aendern = ( b ) => { setBlocks( b ); onChange( b ); };
	return h( ShortcutProvider, null,
		h( SlotFillProvider, null,
			h( BlockEditorProvider, { value: blocks, onInput: aendern, onChange: aendern, settings },
				h( Fang, { cb: onRegistry } ),
				h( 'div', { className: 'plg-flaeche editor-styles-wrapper is-root-container-wrap' },
					h( BlockTools, null,
						h( WritingFlow, null,
							h( ObserveTyping, null, h( BlockList ) ) ) ) ),
				inspektorEl ? h( Portal, { ziel: inspektorEl }, h( BlockInspector ) ) : null,
				h( Popover.Slot ) ) ) );
}

function Portal( { ziel, children } ) { return createPortal( children, ziel ); }

// Öffnet den Block-Editor in el. html = gespeichertes Block-Markup.
// Rückgabe: { html(), destroy() }.
function oeffnen( el, opt ) {
	vorbereiten();
	opt = opt || {};
	let aktuell = parse( opt.html || '' );
	const settings = Object.assign( {
		hasFixedToolbar: false,
		bodyPlaceholder: 'Tippe / für einen Block',
		mediaUpload: opt.mediaUpload,
		allowedBlockTypes: true,
	}, opt.settings || {} );
	const root = createRoot( el );
	let registry = null;
	root.render( h( Editor, {
		start: aktuell, settings, inspektorEl: opt.inspektor || null, onRegistry: ( r ) => { registry = r; if ( opt.onRegistry ) opt.onRegistry( r ); },
		onChange: ( b ) => { aktuell = b; if ( opt.onChange ) opt.onChange( serialize( b ) ); },
	} ) );
	return {
		html: () => serialize( aktuell ),
		bloecke: () => aktuell,
		daten: () => registry,
		destroy: () => root.unmount(),
	};
}

function blockTypen() { vorbereiten(); return getBlockTypes().map( ( t ) => ( { name: t.name, title: t.title, category: t.category } ) ); }
function normalisieren( html ) { vorbereiten(); return serialize( parse( html || '' ) ); }
function pruefen( html ) {
	vorbereiten();
	const fehler = [];
	( function gehe( bl ) { bl.forEach( ( b ) => { if ( b.isValid === false ) fehler.push( b.name ); gehe( b.innerBlocks || [] ); } ); } )( parse( html || '' ) );
	return fehler;
}

// Wie in WordPress: wp.* für die Editor-Skripte der eigenen Plugin-Blöcke (Slider, Bausteine).
import * as wpBlocks from '@wordpress/blocks';
import * as wpElement from '@wordpress/element';
import * as wpBlockEditor from '@wordpress/block-editor';
import * as wpComponents from '@wordpress/components';
import * as wpI18n from '@wordpress/i18n';
import * as wpData from '@wordpress/data';
import * as wpCompose from '@wordpress/compose';
import * as wpHooks from '@wordpress/hooks';
window.wp = Object.assign( window.wp || {}, { blocks: wpBlocks, element: wpElement, blockEditor: wpBlockEditor, components: wpComponents, i18n: wpI18n, data: wpData, compose: wpCompose, hooks: wpHooks, apiFetch } );
window.PlGutenberg = { erzeuge: ( n, a, i ) => { vorbereiten(); const mk = ( [ n2, a2, i2 ] ) => createBlock( n2, a2 || {}, ( i2 || [] ).map( mk ) ); return serialize( [ mk( [ n, a, i ] ) ] ); }, setzeApi: ( f ) => { api = typeof f === 'function' ? f : null; }, oeffnen, blockTypen, normalisieren, pruefen, parse: ( s ) => { vorbereiten(); return parse( s ); }, serialize };
