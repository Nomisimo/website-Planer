/* Eigene Blöcke aus Bauplänen im Block-Editor (FA-82, FA-83).
   Jeder Bauplan wird zu einem Block „scrollplaner-baustein/<name>“, der normale Kern-Blöcke in fester Struktur enthält
   (Gruppe, Überschrift, Absatz, Bild, Buttons). Texte, Bilder und alle Standard-Einstellungen bearbeitet man wie gewohnt.
   Für jede Wiederholung gibt es einen Listen-Block und einen Eintrags-Block; Einträge lassen sich hinzufügen und verschieben.
   Gespeichert wird nur ein normaler Wrapper mit den Inhalten; die Gestaltung kommt vom Server (CSS aus dem Bauplan),
   deshalb bleiben Blöcke gültig, wenn der Bauplan sich ändert. Baupläne prüft der Server, hier werden sie nur gelesen. */
( function () {
	var wp = window.wp, liste = window.scrollplanerBausteine;
	if ( ! wp || ! wp.blocks || ! Array.isArray( liste ) ) {
		return;
	}
	var el = wp.element.createElement, be = wp.blockEditor, __ = wp.i18n.__, sprintf = wp.i18n.sprintf;
	var RAHMEN = { radius: true, color: true, width: true, style: true };

	function speichern() {
		return el( 'div', be.useBlockProps.save(), el( be.InnerBlocks.Content ) );
	}

	// Vorlage (InnerBlocks-template) aus einem Knoten
	function vorlage( k, n, wurzelName ) {
		var kl = 'plb-' + n + '__' + k.id;
		switch ( k.typ ) {
			case 'gruppe':
				return [ 'core/group', { className: kl }, kinderVorlage( k, n, wurzelName ) ];
			case 'ueberschrift':
				return [ 'core/heading', { level: k.ebene || 3, placeholder: k.platzhalter || __( 'Überschrift', 'scrollplaner' ), className: kl } ];
			case 'text':
				return [ 'core/paragraph', { placeholder: k.platzhalter || __( 'Text', 'scrollplaner' ), className: kl } ];
			case 'bild':
				return [ 'core/image', { className: kl } ];
			case 'svg':
				return [ wurzelName + '--' + k.id, {} ];
			case 'button':
				return [ 'core/buttons', { className: kl }, [ [ 'core/button', { placeholder: k.platzhalter || __( 'Button', 'scrollplaner' ) } ] ] ];
			case 'wiederholung':
				var eintraege = [];
				for ( var i = 0; i < ( k.anzahl || 3 ); i++ ) {
					eintraege.push( [ wurzelName + '--' + k.id, {}, kinderVorlage( k, n, wurzelName ) ] );
				}
				return [ wurzelName + '--' + k.id + '-liste', {}, eintraege ];
		}
		return [ 'core/paragraph', {} ];
	}
	function kinderVorlage( k, n, wurzelName ) {
		return ( k.kinder || [] ).map( function ( c ) { return vorlage( c, n, wurzelName ); } );
	}

	function hinweis( text ) {
		var c = wp.components;
		if ( ! be.InspectorControls || ! c || ! c.PanelBody ) {
			return null;
		}
		return el( be.InspectorControls, {}, el( c.PanelBody, { title: __( 'Gestaltung', 'scrollplaner' ) }, el( 'p', {}, text ) ) );
	}

	function anmelden( b ) {
		var n = b.name, wurzelName = 'scrollplaner-baustein/' + n;
		var tpl = kinderVorlage( b.wurzel, n, wurzelName );
		// Vorlagen lesbar für Prüfwerkzeuge (tools/blockpruefung).
		window.scrollplanerBausteinVorlagen = window.scrollplanerBausteinVorlagen || {};
		window.scrollplanerBausteinVorlagen[ wurzelName ] = tpl;
		wp.blocks.registerBlockType( wurzelName, {
			apiVersion: 3,
			title: b.titel,
			description: b.beschreibung,
			category: 'design',
			icon: b.symbol,
			supports: {
				align: [ 'wide', 'full' ], anchor: true, html: false,
				color: { background: true, text: true, link: true, gradients: true },
				spacing: { padding: true, margin: true },
				typography: { fontSize: true, lineHeight: true },
				__experimentalBorder: RAHMEN
			},
			edit: function () {
				var props = be.useInnerBlocksProps( be.useBlockProps( { className: 'plb plb-' + n } ), { template: tpl, templateLock: 'all' } );
				return el( wp.element.Fragment, {},
					hinweis( sprintf( /* translators: %s: Name des Bauplans. */ __( 'Aufbau, Abstände und Formen dieses Blocks kommen aus dem Bauplan „%s“ (Website Planer, Blöcke bauen). Texte, Bilder, Farben und Abstände der einzelnen Teile änderst du hier wie bei jedem Block.', 'scrollplaner' ), b.titel ) ),
					el( 'div', props ) );
			},
			save: speichern
		} );
		var wdh = [];
		( function such( k ) {
			if ( k.typ === 'wiederholung' ) { wdh.push( k ); }
			( k.kinder || [] ).forEach( such );
		} )( b.wurzel );
		// ZUS-53: SVG-Teile (dynamisch, das SVG kommt bereinigt vom Server)
		var svgs = [];
		( function such( k ) {
			if ( k.typ === 'svg' ) { svgs.push( k ); }
			( k.kinder || [] ).forEach( such );
		} )( b.wurzel );
		svgs.forEach( function ( k ) {
			wp.blocks.registerBlockType( wurzelName + '--' + k.id, {
				apiVersion: 3,
				title: b.titel + ': SVG',
				category: 'design',
				icon: b.symbol,
				ancestor: [ wurzelName ],
				supports: { html: false, inserter: false, reusable: false },
				edit: function () {
					return el( 'div', be.useBlockProps( { className: 'plb-svg plb-' + n + '__' + k.id, dangerouslySetInnerHTML: { __html: k.svg } } ) );
				},
				save: function () { return null; }
			} );
		} );
		wdh.forEach( function ( w ) {
			var eintrag = wurzelName + '--' + w.id, listeName = eintrag + '-liste';
			var eTpl = kinderVorlage( w, n, wurzelName ), lTpl = [];
			for ( var i = 0; i < ( w.anzahl || 3 ); i++ ) { lTpl.push( [ eintrag, {}, eTpl ] ); }
			wp.blocks.registerBlockType( listeName, {
				apiVersion: 3,
				title: sprintf( /* translators: %s: Name des Blocks. */ __( '%s: Liste', 'scrollplaner' ), b.titel ),
				category: 'design',
				icon: b.symbol,
				ancestor: [ wurzelName ],
				supports: { html: false, inserter: false, reusable: false },
				edit: function () {
					var props = be.useInnerBlocksProps( be.useBlockProps( { className: 'plb-liste plb-' + n + '__' + w.id + '-liste' } ), {
						allowedBlocks: [ eintrag ], template: lTpl, templateLock: false,
						renderAppender: be.InnerBlocks.ButtonBlockAppender
					} );
					return el( 'div', props );
				},
				save: speichern
			} );
			wp.blocks.registerBlockType( eintrag, {
				apiVersion: 3,
				title: b.titel + ': ' + w.titel,
				category: 'design',
				icon: b.symbol,
				parent: [ listeName ],
				supports: {
					html: false, reusable: false, anchor: true,
					color: { background: true, text: true, link: true },
					spacing: { padding: true },
					__experimentalBorder: RAHMEN,
					shadow: true
				},
				edit: function () {
					var props = be.useInnerBlocksProps( be.useBlockProps( { className: 'plb-eintrag plb-' + n + '__' + w.id } ), { template: eTpl, templateLock: 'all' } );
					return el( 'div', props );
				},
				save: speichern
			} );
		} );
	}

	liste.forEach( function ( b ) {
		try {
			anmelden( b );
		} catch ( e ) {
			if ( window.console ) { window.console.warn( 'scrollplaner-baustein ' + b.name, e ); }
		}
	} );
}() );
