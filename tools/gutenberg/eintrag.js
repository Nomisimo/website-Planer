// Einstieg für das Gutenberg-Bundle der App. Stellt window.PlGutenberg bereit.
// Baut nur auf den offiziellen GPL-Paketen von WordPress auf, keine eigenen Nachbauten.
import './sprache.js';
import { createRoot, createElement as h, useState, useEffect } from '@wordpress/element';
import { parse, serialize, getBlockTypes, createBlock } from '@wordpress/blocks';
import { registerCoreBlocks } from '@wordpress/block-library';
import '@wordpress/format-library';
import {
	BlockEditorProvider, BlockList, BlockTools, WritingFlow, ObserveTyping,
	BlockInspector, BlockToolbar, __unstableIframe as Iframe, __unstableEditorStyles as EditorStyles,
} from '@wordpress/block-editor';
import { addFilter } from '@wordpress/hooks';
import { cloneElement, Children, isValidElement } from '@wordpress/element';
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

// Neuere WordPress-Versionen speichern manche Blöcke etwas anders als die Pakete der App (älteste unterstützte Version).
// Damit Seiten aus WordPress im Editor nicht als „ungültig“ erscheinen, lesen zusätzliche Deprecations dieses neuere Markup.
// Gespeichert wird weiter im Format der App; unveränderte Abschnitte schreibt oeffnen() ohnehin Zeichen für Zeichen zurück.
// Bild (WordPress 7.1): bei gesetzter Breite ohne Höhe steht height:auto im Stil des img.
function mitHoeheAuto( el ) {
	if ( ! isValidElement( el ) ) return el;
	const p = el.props || {};
	if ( el.type === 'img' && p.style && p.style.width && ! p.style.height ) return cloneElement( el, { style: { ...p.style, height: 'auto' } } );
	if ( p.children === undefined ) return el;
	return cloneElement( el, {}, ...Children.toArray( p.children ).map( mitHoeheAuto ) );
}
const NEUERES_WP = {
	'core/image': ( t ) => ( { attributes: t.attributes, supports: t.supports, save: ( props ) => mitHoeheAuto( t.save( props ) ) } ),
};
let registriert = false;
function vorbereiten() {
	if ( registriert ) return;
	registriert = true;
	addFilter( 'blocks.registerBlockType', 'scrollplaner/neueres-wordpress', ( t, name ) =>
		NEUERES_WP[ name ] && t.save ? { ...t, deprecated: [ ...( t.deprecated || [] ), NEUERES_WP[ name ]( t ) ] } : t );
	registerCoreBlocks();
}

// Gibt der App den Daten-Speicher des Block-Editors (Auswahl, Umbenennen, Einfügen; ZUS-45, ZUS-46).
function Fang( { cb } ) { const r = useRegistry(); useEffect( () => { cb( r ); }, [ r ] ); return null; }

// Seite wie auf der Website (rahmen): Blöcke in einem iframe mit den Stilen der Website, Höhe folgt dem Inhalt.
// Wie der Block-Editor in WordPress: Medienabfragen und vw beziehen sich auf die Breite der Fläche, nicht auf das App-Fenster.
function Rahmen( { stile, layout, onRahmen } ) {
	const [ hoehe, setHoehe ] = useState( 300 );
	const [ body, setBody ] = useState( null );
	useEffect( () => {
		if ( ! body ) return;
		const win = body.ownerDocument.defaultView;
		const messen = () => {
			const r = body.querySelector( '.is-root-container' );
			if ( ! r ) return;
			const cs = win.getComputedStyle( body );
			const h2 = Math.ceil( r.offsetTop + r.offsetHeight + parseFloat( win.getComputedStyle( r ).marginBottom || 0 ) + parseFloat( cs.paddingBottom || 0 ) );
			setHoehe( ( alt ) => ( Math.abs( alt - h2 ) > 1 ? Math.max( 120, h2 ) : alt ) );
		};
		const ro = new win.ResizeObserver( messen );
		let beob = null;
		const mo = new win.MutationObserver( () => { const r = body.querySelector( '.is-root-container' ); if ( r && r !== beob ) { beob = r; ro.observe( r ); } messen(); } );
		mo.observe( body, { childList: true, subtree: true } );
		ro.observe( body );
		messen();
		if ( onRahmen ) onRahmen( body );
		return () => { ro.disconnect(); mo.disconnect(); };
	}, [ body ] );
	return h( BlockTools, { className: 'plg-rahmen' },
		h( Iframe, { contentRef: setBody, style: { height: hoehe + 'px', width: '100%', display: 'block' }, title: 'Seite' },
			h( EditorStyles, { styles: stile } ),
			h( BlockList, { className: 'wp-block-post-content has-global-padding is-layout-constrained', layout: { ...( layout || {} ), type: 'constrained' } } ) ) );
}

function Editor( { start, settings, onChange, inspektorEl, leisteEl, onRegistry, rahmen, onRahmen } ) {
	const [ blocks, setBlocks ] = useState( start );
	const aendern = ( b ) => { setBlocks( b ); onChange( b ); };
	return h( ShortcutProvider, null,
		h( SlotFillProvider, null,
			h( BlockEditorProvider, { value: blocks, onInput: aendern, onChange: aendern, settings },
				h( Fang, { cb: onRegistry } ),
				rahmen ? h( 'div', { className: 'plg-flaeche plg-mit-rahmen' }, h( Rahmen, { stile: rahmen.stile, layout: rahmen.features && rahmen.features.layout, onRahmen } ) ) :
				h( 'div', { className: 'plg-flaeche editor-styles-wrapper is-root-container-wrap' },
					h( BlockTools, null,
						h( WritingFlow, null,
							h( ObserveTyping, null, h( BlockList ) ) ) ) ),
				inspektorEl ? h( Portal, { ziel: inspektorEl }, h( BlockInspector ) ) : null,
				// feste Werkzeugleiste des gewählten Blocks an einer Stelle der App (statt schwebend über dem Block)
				leisteEl ? h( Portal, { ziel: leisteEl }, h( BlockToolbar, { hideDragHandle: true } ) ) : null,
				h( Popover.Slot ) ) ) );
}

function Portal( { ziel, children } ) { return createPortal( children, ziel ); }

// Alle Blöcke im Markup in Dokument-Reihenfolge (wie parse(): erst der Block, dann seine inneren), je mit Name und Originaltext
function alleBloecke( html ) {
	const re = /<!--\s+(\/)?wp:([a-z][a-z0-9_-]*\/)?([a-z][a-z0-9_-]*)(\s+(\{[\s\S]*?\}))?\s+(\/)?-->/g, out = [], stapel = [];
	let m;
	while ( ( m = re.exec( html ) ) ) {
		const name = ( m[ 2 ] || 'core/' ) + m[ 3 ];
		if ( m[ 6 ] ) { out.push( { name, raw: m[ 0 ] } ); continue; }
		if ( ! m[ 1 ] ) { const e = { name, start: m.index }; out.push( e ); stapel.push( e ); continue; }
		const e = stapel.pop();
		if ( ! e || e.name !== name ) return null;
		e.raw = html.slice( e.start, re.lastIndex );
	}
	return stapel.length ? null : out;
}
// Vergleich zweier Blöcke nach Name, Gültigkeit, Attributen und inneren Blöcken
const sj = ( v ) => JSON.stringify( v, ( k, x ) => ( x && typeof x === 'object' && ! Array.isArray( x ) && ! ( x.toJSON ) ? Object.keys( x ).sort().reduce( ( o, kk ) => { o[ kk ] = x[ kk ]; return o; }, {} ) : x ) );
function gleich( a, b ) {
	if ( ! a || ! b || a.name !== b.name || a.isValid !== b.isValid || sj( a.attributes ) !== sj( b.attributes ) ) return false;
	const ia = a.innerBlocks || [], ib = b.innerBlocks || [];
	return ia.length === ib.length && ia.every( ( x, i ) => gleich( x, ib[ i ] ) );
}

// Öffnet den Block-Editor in el. html = gespeichertes Block-Markup.
// Unveränderte oberste Blöcke gibt html() Zeichen für Zeichen so zurück, wie sie kamen (Seiten aus WordPress bleiben unberührt);
// nur geänderte schreibt serialize() neu.
// opt.rahmen = { stile: [ { css } ], features, css }: Seite im iframe mit den Stilen der Website (siehe Rahmen); css = Stile der App im iframe.
// opt.leiste = Element für die feste Werkzeugleiste des gewählten Blocks (dann keine schwebende Leiste).
// Rückgabe: { html(), destroy() }.
function oeffnen( el, opt ) {
	vorbereiten();
	opt = opt || {};
	const quelle = String( opt.html || '' );
	let aktuell = parse( quelle );
	const orig = new Map(), liste = alleBloecke( quelle ), flach = [];
	( function geh( bl ) { bl.forEach( ( b ) => { flach.push( b ); geh( b.innerBlocks || [] ); } ); } )( aktuell );
	if ( liste && liste.length === flach.length && flach.every( ( b, i ) => b.name === liste[ i ].name && liste[ i ].raw ) ) flach.forEach( ( b, i ) => orig.set( b.clientId, { raw: liste[ i ].raw, b } ) );
	// Unverändert: Originaltext. Geändert: serialize(), darin unveränderte innere Blöcke wieder im Originaltext.
	const ser = ( b ) => {
		const o = orig.get( b.clientId );
		if ( o && gleich( o.b, b ) ) return o.raw;
		let t = serialize( [ b ] ), ab = 0;
		// eigene Attribute gleich (nur Innenleben geändert): Kommentar des Blocks wie im Original, sonst ordnet serialize() die Attribute um
		if ( o && o.b.name === b.name && sj( o.b.attributes ) === sj( b.attributes ) ) {
			const k1 = /^<!--[\s\S]*?-->/.exec( t ), k2 = /^<!--[\s\S]*?-->/.exec( o.raw );
			if ( k1 && k2 && ! /\/-->$/.test( k1[ 0 ] ) && ! /\/-->$/.test( k2[ 0 ] ) ) t = k2[ 0 ] + t.slice( k1[ 0 ].length );
		}
		for ( const c of b.innerBlocks || [] ) {
			const alt = serialize( [ c ] ), i = t.indexOf( alt, ab );
			if ( i < 0 ) continue;
			const neu = ser( c );
			t = t.slice( 0, i ) + neu + t.slice( i + alt.length );
			ab = i + neu.length;
		}
		return t;
	};
	const text = ( bl ) => bl.map( ser ).join( '\n\n' );
	const r = opt.rahmen || null;
	const settings = Object.assign( {
		hasFixedToolbar: false,
		bodyPlaceholder: 'Tippe / für einen Block',
		mediaUpload: opt.mediaUpload,
		allowedBlockTypes: true,
	}, r ? {
		__experimentalFeatures: r.features || undefined,
		__unstableResolvedAssets: { styles: '<link rel="stylesheet" href="vendor/gutenberg-inhalt.css">' + ( r.css ? '<style>' + String( r.css ).replace( /<\/style/gi, '' ) + '</style>' : '' ) },
		supportsLayout: true, alignWide: true,
	} : {}, opt.leiste ? { hasFixedToolbar: true } : {}, opt.settings || {} );
	const root = createRoot( el );
	let registry = null;
	root.render( h( Editor, {
		start: aktuell, settings, inspektorEl: opt.inspektor || null, leisteEl: opt.leiste || null, onRegistry: ( rg ) => { registry = rg; if ( opt.onRegistry ) opt.onRegistry( rg ); },
		rahmen: r, onRahmen: opt.onRahmen,
		onChange: ( b ) => { aktuell = b; if ( opt.onChange ) opt.onChange( text( b ) ); },
	} ) );
	return {
		html: () => text( aktuell ),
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
