/* Website-Planer-Scroll-Animation im Block-Editor (ZUS-45). Ohne Build-Schritt: nutzt die wp.*-Globals.
   Dynamischer Block (save = null): zeigt nur einen schmalen Hinweis, die Keyframes bearbeitest du im Website Planer. */
( function ( window ) {
	var wp = window.wp, h = wp.element.createElement, __ = wp.i18n.__, sprintf = wp.i18n.sprintf;
	wp.blocks.registerBlockType( 'scrollplaner/animation', {
		edit: function ( props ) {
			var k = props.attributes.k || [];
			return h( 'div', wp.blockEditor.useBlockProps( { className: 'scrollplaner-animation-hinweis', style: { fontSize: '13px', padding: '4px 8px', border: '1px dashed #9aa0a8', borderRadius: '4px', color: '#5c6270' } } ),
				/* translators: %d: number of keyframes */
				sprintf( __( 'Scroll-Animation für den nächsten Block (%d Keyframes). Bearbeiten im Website Planer.', 'scrollplaner' ), k.length ) );
		},
		save: function () { return null; },
	} );
}( window ) );
