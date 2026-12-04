/* Scrollplaner-Block im Block-Editor: Live-Vorschau des Layouts, Inhalte als normale Core-Blöcke (FA-64).
   Ohne Build-Schritt: nutzt die wp.*-Globals von WordPress. */
( function ( wp ) {
	var el = wp.element.createElement, useRef = wp.element.useRef, useEffect = wp.element.useEffect;
	var be = wp.blockEditor, InnerBlocks = be.InnerBlocks;
	var __ = wp.i18n && wp.i18n.__ ? wp.i18n.__ : function ( s ) { return s; };

	// Maßstab und Ansicht wie die Laufzeit auf der Website setzen (--u, --ox, .pl-m, Höhe)
	function layout( node, data ) {
		if ( ! node || ! data || ! data.d ) return;
		var w = node.clientWidth, mode = w < ( data.bp || 768 ) ? 'm' : 'd', L = data[ mode ] || data.d;
		var u = ( mode === 'd' ? Math.min( w, L.w ) : w ) / L.w;
		node.classList.toggle( 'pl-m', mode === 'm' );
		node.style.setProperty( '--u', u + 'px' );
		node.style.setProperty( '--ox', Math.max( 0, ( w - L.w * u ) / 2 ) + 'px' );
		node.style.height = L.h * u + 'px';
	}

	function Edit( props ) {
		var a = props.attributes, ref = useRef();
		var blockProps = be.useBlockProps( { ref: ref, className: 'pl-scene pl-s' + a.sceneId } );
		useEffect( function () {
			var n = ref.current; if ( ! n ) return;
			var go = function () { layout( n, a.data ); };
			go();
			var ro = new ( n.ownerDocument.defaultView.ResizeObserver )( go ); ro.observe( n );
			return function () { ro.disconnect(); };
		}, [ a.data ] );
		return el( wp.element.Fragment, null,
			el( be.InspectorControls, null,
				el( 'div', { style: { padding: '0 16px 16px' } },
					el( 'p', null, __( 'Texte, Bilder, Videos und Buttons bearbeitest du direkt hier. Position, Farben und Animation stellst du in Scrollplaner ein und sendest die Szene erneut.', 'scrollplaner' ) ) ) ),
			el( 'div', blockProps,
				el( 'style', null, String( a.css || '' ).replace( /</g, '' ) ),
				el( InnerBlocks, null ) ) );
	}

	function Save( props ) {
		var a = props.attributes;
		return el( 'div', be.useBlockProps.save( { className: 'pl-scene pl-s' + a.sceneId } ), el( InnerBlocks.Content ) );
	}

	wp.blocks.registerBlockType( 'scrollplaner/szene', { edit: Edit, save: Save } );
} )( window.wp );
