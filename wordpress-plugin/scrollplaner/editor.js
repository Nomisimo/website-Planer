/* Website-Planer-Block im Block-Editor: Live-Vorschau des Layouts, Inhalte als normale Core-Blöcke (FA-64).
   Ohne Build-Schritt: nutzt die wp.*-Globals von WordPress. */
( function ( wp ) {
	var el = wp.element.createElement, useRef = wp.element.useRef, useEffect = wp.element.useEffect, useState = wp.element.useState;
	var comp = wp.components || {};
	var be = wp.blockEditor, InnerBlocks = be.InnerBlocks;
	var __ = wp.i18n && wp.i18n.__ ? wp.i18n.__ : function ( s ) { return s; };

	// Gleiche Regeln wie scrollplaner_css() in scrollplaner.php: nur Regeln dieser Szene, keine @-Regeln, nur sichere Funktionen.
	// Wichtig, weil hier jeder Autor das Attribut setzen kann und die Vorschau im Editor anderer Nutzer läuft.
	var FUNKTIONEN = [ 'calc', 'var', 'min', 'max', 'clamp', 'rgb', 'rgba', 'hsl', 'hsla', 'linear-gradient', 'radial-gradient', 'blur', 'drop-shadow' ];
	function sid( id ) { return String( id || '' ).replace( /[^a-z0-9]/gi, '' ).slice( 0, 12 ); }
	function selektorOk( sel, id ) {
		if ( ! sel || ! /^[\w\s.,:()*-]+$/.test( sel ) ) return false;
		var re = new RegExp( '^\\.pl-s' + id + '(?![\\w-])' );
		return sel.split( ',' ).every( function ( t ) { return re.test( t.trim() ); } );
	}
	function deklOk( d ) {
		var m = /^\s*(--[\w-]+|-?[a-z][a-z-]*)\s*:\s*(\S[\s\S]*)$/i.exec( d );
		if ( ! m ) return false;
		var prop = m[ 1 ].toLowerCase(), wert = m[ 2 ];
		if ( [ 'behavior', '-moz-binding', 'binding', 'contain', 'isolation' ].indexOf( prop ) >= 0 || /[@{}]|javascript|expression/i.test( wert ) ) return false;
		var kern = wert.replace( /!\s*important\s*$/i, '' ).trim().toLowerCase();
		if ( prop === 'position' && [ 'relative', 'absolute', 'static', 'sticky' ].indexOf( kern ) < 0 ) return false;
		if ( prop.indexOf( 'overflow' ) === 0 && [ 'clip', 'hidden' ].indexOf( kern ) < 0 ) return false;
		if ( prop === 'z-index' && ! /^-?\d{1,4}$/.test( kern ) ) return false;
		var f, re = /([a-z-]*)\s*\(/gi;
		while ( ( f = re.exec( wert ) ) ) { if ( FUNKTIONEN.indexOf( f[ 1 ].toLowerCase() ) < 0 ) return false; }
		return true;
	}
	function sauberCss( css, id ) {
		id = sid( id ); css = String( css || '' );
		if ( ! id || css.length > 200000 ) return '';
		css = css.replace( /[<>\\]/g, '' ).replace( /\/\*[\s\S]*?(\*\/|$)/g, '' );
		var out = [], i = 0, n = css.length;
		while ( i < n ) {
			var auf = css.indexOf( '{', i ); if ( auf < 0 ) break;
			var sel = css.slice( i, auf ).trim(), tiefe = 0, j = auf;
			for ( ; j < n; j++ ) { if ( css[ j ] === '{' ) tiefe++; else if ( css[ j ] === '}' ) { tiefe--; if ( ! tiefe ) break; } }
			var body = css.slice( auf + 1, j ); i = j + 1;
			if ( body.indexOf( '{' ) >= 0 || ! selektorOk( sel, id ) ) continue;
			var decl = body.split( ';' ).filter( deklOk ).map( function ( d ) { return d.trim(); } );
			if ( decl.length ) out.push( sel + '{' + decl.join( ';' ) + '}' );
		}
		out.push( '.pl-s' + id + '{position:relative!important;overflow:clip!important;contain:paint!important;isolation:isolate!important}' );
		return out.join( '\n' );
	}
	if ( typeof window !== 'undefined' ) window.scrollplanerCss = sauberCss;

	// Maßstab und Ansicht wie die Laufzeit auf der Website setzen (--u, --ox, .pl-m, Höhe)
	function layout( node, data ) {
		if ( ! node || ! data || ! data.d ) return;
		// Tablet: Desktop nur bis 75 % Maßstab, Handy-Ansicht höchstens 140 % und mittig (wie laufzeit.js).
		var w = node.clientWidth, mode = ( w < ( data.bp || 768 ) || w < data.d.w * 0.75 ) && data.m ? 'm' : 'd';
		// Tablet-Ansicht ab 600 px, wenn die Szene sie hat (höchstens 120 %).
		if ( mode === 'm' && data.t && w >= 600 ) mode = 't';
		var L = data[ mode ] || data.d;
		var u = mode === 'd' ? Math.min( w, L.w ) / L.w : Math.min( w / L.w, mode === 't' ? 1.2 : 1.4 );
		node.classList.toggle( 'pl-m', mode === 'm' );
		node.classList.toggle( 'pl-t', mode === 't' );
		node.style.setProperty( '--u', u + 'px' );
		node.style.setProperty( '--ox', Math.max( 0, ( w - L.w * u ) / 2 ) + 'px' );
		// Elemente mit Höhe in vh schieben alles darunter mit: Szene wächst um k × --vhd (wie laufzeit.js).
		node.style.height = L.k ? 'calc(' + L.h * u + 'px + var(--vhd)*' + L.k + ')' : L.h * u + 'px';
	}

	// Animation in Schritten ansehen (ZUS-28): Zustand an jedem Keyframe-Zeitpunkt, damit übereinanderliegende Elemente erreichbar sind.
	/* plInterp-Anfang (erzeugt aus renderer/index.html: node scripts/plugin-laufzeit.js) */
	function plInterp(ks,p){
	  if(!ks||!ks.length)return null;
	  if(ks[0].t>=p)return ks[0];
	  for(var i=0;ks.length-1>i;i++){var a=ks[i],b=ks[i+1];
	    if(b.t>=p){var f=b.t>a.t?(p-a.t)/(b.t-a.t):1,c=a.c;
	      /* ZUS-43: eigene Kurve (kubische Bézierkurve wie in CSS, x per Halbierung gelöst); 3 = Halten bis zum nächsten Keyframe */
	      if(c&&c.length==4){var l=0,h=1,m=f,j,bz=function(t,p1,p2){var r=1-t;return 3*r*r*t*p1+3*r*t*t*p2+t*t*t};for(j=0;24>j;j++){m=(l+h)/2;if(bz(m,c[0],c[2])>f)h=m;else l=m}f=f>=1?1:bz(m,c[1],c[3])}
	      else f=a.e==1?f*f*(3-2*f):a.e==2?1-(1-f)*(1-f):a.e==3?(f>=1?1:0):f;
	      var w={o:a.o+(b.o-a.o)*f,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,s:a.s+(b.s-a.s)*f,r:a.r+(b.r-a.r)*f},q,A,B,
	        /* Zusatzwerte (Videozeit, Pfad, Zoom; ZUS-80: Ecken, Unschärfe, Helligkeit, Sättigung, Zeichenabstand, Farben): fehlt einer Seite der Wert, gilt der andere */
	        K=['v','d','z','rd','bl','hl','sa','ls','fc','tc','sh','ga'],hx=function(s,n){return parseInt(s.substr(1+n*2,2),16)};
	      for(j=0;K.length>j;j++){q=K[j];A=a[q];B=b[q];
	        if(A!=null&&B!=null){if(typeof A=='string'){var o3=[],n3;for(n3=0;3>n3;n3++)o3.push(Math.max(0,Math.min(255,Math.round(hx(A,n3)+(hx(B,n3)-hx(A,n3))*f))));w[q]='rgb('+o3.join(',')+')'}else w[q]=A+(B-A)*f}
	        else if(A!=null)w[q]=A;else if(B!=null)w[q]=B}
	      return w}}
	  return ks[ks.length-1];
	}
	/* plInterp-Ende */
	/* plFx-Anfang (erzeugt aus renderer/index.html: node scripts/plugin-laufzeit.js) */
	function plFx(n,v,u,fb){
	  var t=n.querySelector('.wp-block-button__link,.bt')||n,m=n.querySelector('img,video,.wp-block-button__link,.bt'),f='',L,i,x;v=v||{};
	  if(v.bl!=null)f+='blur('+Math.max(0,v.bl)*u+'px) ';else if(fb>0)f+='blur('+fb*u+'px) ';if(v.hl!=null)f+='brightness('+Math.max(0,v.hl)+'%) ';if(v.sa!=null)f+='saturate('+Math.max(0,v.sa)+'%)';
	  L=[[n,'filter',f||null],[t,'background-color',v.fc],[t,'color',v.tc],[t,'letter-spacing',v.ls!=null?v.ls*u+'px':null],[n,'border-radius',v.rd!=null?Math.max(0,v.rd)*u+'px':null],
	    [n,'--psh',v.sh!=null?Math.max(0,v.sh)/100+'':null],[n,'--pga',v.ga!=null?v.ga+'deg':null]];
	  if(m)L.push([m,'border-radius',L[4][2]]);
	  for(i=0;L.length>i;i++){x=L[i];if(x[2]!=null){x[0].style.setProperty(x[1],x[2],'important');x[0]['_fx'+x[1]]=1}else if(x[0]['_fx'+x[1]]){x[0].style.removeProperty(x[1]);x[0]['_fx'+x[1]]=0}}
	}
	/* plFx-Ende */
	function schritte( data, mode ) {
		var t = [], a = data && data.a || {}, g = data && data.g || {}, k, i, ks;
		var nimm = function ( l ) { for ( i = 0; l && i < l.length; i++ ) { var v = Math.round( l[ i ].t * 1000 ) / 1000; if ( t.indexOf( v ) < 0 ) t.push( v ); } };
		for ( k in a ) { if ( a.hasOwnProperty( k ) ) { ks = a[ k ][ mode ] || a[ k ].d; nimm( ks ); } }
		for ( k in g ) { if ( g.hasOwnProperty( k ) ) { nimm( g[ k ][ mode ] || g[ k ].d ); } }
		return t.sort( function ( x, y ) { return x - y; } );
	}
	// Zustand je Element wie die Laufzeit (eigene Keyframes plus Gruppe um die Gruppenmitte), ohne Anheften
	function zustand( data, mode, p ) {
		var out = {}, a = data && data.a || {}, k;
		for ( k in a ) {
			if ( ! a.hasOwnProperty( k ) || ! /^[a-z0-9]+$/i.test( k ) ) continue;
			var e = a[ k ], v = plInterp( e[ mode ] || e.d, p ), G = e.g && data.g ? data.g[ e.g ] : null, gv = G ? plInterp( G[ mode ] || G.d, p ) : null;
			if ( ! v && ! gv ) continue;
			v = v || { o: 1, x: 0, y: 0, s: 1, r: 0 };
			if ( gv && e.c && G.c ) {
				var ce = e.c[ mode ] || e.c.d, cg = G.c[ mode ] || G.c.d, gx = ce[ 0 ] + v.x - cg[ 0 ], gy = ce[ 1 ] + v.y - cg[ 1 ], w = gv.r * Math.PI / 180, c = Math.cos( w ) * gv.s, sn = Math.sin( w ) * gv.s;
				v = { o: v.o * gv.o, x: cg[ 0 ] + gv.x + c * gx - sn * gy - ce[ 0 ], y: cg[ 1 ] + gv.y + sn * gx + c * gy - ce[ 1 ], s: v.s * gv.s, r: v.r + gv.r };
			}
			out[ k ] = { o: v.o, x: v.x, y: v.y, s: v.s, r: v.r };
			// ZUS-80: Farben, Ecken, Filter und Zeichenabstand aus den Keyframes
			for ( var q in v ) { if ( v.hasOwnProperty( q ) && ! out[ k ].hasOwnProperty( q ) && /^(rd|bl|hl|sa|ls|fc|tc|sh|ga)$/.test( q ) ) out[ k ][ q ] = v[ q ]; }
		}
		return out;
	}
	if ( typeof window !== 'undefined' ) { window.scrollplanerSchritte = schritte; window.scrollplanerZustand = zustand; window.scrollplanerZeigen = function ( n, d, p ) { zeigen( n, d, p ); }; }
	function zeigen( node, data, p ) {
		if ( ! node || ! data ) return;
		var mode = node.classList.contains( 'pl-m' ) ? 'm' : node.classList.contains( 'pl-t' ) ? 't' : 'd', u = parseFloat( node.style.getPropertyValue( '--u' ) ) || 1;
		var z = p === null ? {} : zustand( data, mode, p ), l = node.querySelectorAll( '.pl-el' ), i;
		for ( i = 0; i < l.length; i++ ) {
			var n = l[ i ], m = /(?:^|\s)pl-e(?!l(?:\s|$))([a-z0-9]+)(?:\s|$)/i.exec( n.className ), v = m && z[ m[ 1 ] ];
			var fa = m && data.a && data.a[ m[ 1 ] ];
			plFx( n, v || null, u, fa && fa.fb );
			if ( ! v ) { n.style.opacity = ''; n.style.transform = ''; n.style.pointerEvents = ''; continue; }
			n.style.opacity = String( v.o );
			n.style.transform = 'translate(' + ( v.x * u ) + 'px,' + ( v.y * u ) + 'px) scale(' + v.s + ') rotate(' + v.r + 'deg)';
			// Unsichtbare Elemente lassen Klicks durch, damit die sichtbaren darunter erreichbar sind
			n.style.pointerEvents = v.o < 0.05 ? 'none' : '';
		}
	}

	function Edit( props ) {
		var a = props.attributes, ref = useRef(), st = useState( -1 ), schritt = st[ 0 ], setSchritt = st[ 1 ];
		var blockProps = be.useBlockProps( { ref: ref, className: 'pl-scene pl-s' + sid( a.sceneId ) } );
		useEffect( function () {
			var n = ref.current; if ( ! n ) return;
			var go = function () {
				layout( n, a.data );
				var mode = n.classList.contains( 'pl-m' ) ? 'm' : n.classList.contains( 'pl-t' ) ? 't' : 'd', t = schritte( a.data, mode );
				zeigen( n, a.data, schritt >= 0 && t.length ? t[ Math.min( schritt, t.length - 1 ) ] : null );
			};
			go();
			var ro = new ( n.ownerDocument.defaultView.ResizeObserver )( go ); ro.observe( n );
			return function () { ro.disconnect(); };
		}, [ a.data, schritt ] );
		var alle = schritte( a.data, 'd' ), anz = alle.length;
		var text = schritt < 0 || ! anz ? __( 'Animation aus', 'scrollplaner' ) : wp.i18n.sprintf( /* translators: 1: step number, 2: number of steps */ __( 'Schritt %1$d von %2$d', 'scrollplaner' ), Math.min( schritt, anz - 1 ) + 1, anz );
		var leiste = anz && comp.ToolbarGroup ? el( be.BlockControls, null,
			el( comp.ToolbarGroup, { label: __( 'Animation in Schritten ansehen', 'scrollplaner' ) },
				el( comp.ToolbarButton, { icon: 'arrow-left-alt2', label: __( 'Vorheriger Schritt', 'scrollplaner' ), disabled: schritt < 0, onClick: function () { setSchritt( schritt - 1 ); } } ),
				el( comp.ToolbarButton, { onClick: function () { setSchritt( schritt < 0 ? 0 : -1 ); } }, text ),
				el( comp.ToolbarButton, { icon: 'arrow-right-alt2', label: __( 'Nächster Schritt', 'scrollplaner' ), disabled: schritt >= anz - 1, onClick: function () { setSchritt( schritt + 1 ); } } ) ) ) : null;
		return el( wp.element.Fragment, null, leiste,
			el( be.InspectorControls, null,
				el( 'div', { style: { padding: '0 16px 16px' } },
					el( 'p', null, __( 'Texte, Bilder, Videos und Buttons bearbeitest du direkt hier. Position, Farben und Animation stellst du im Website Planer ein und sendest die Szene erneut.', 'scrollplaner' ) ),
					anz ? el( 'p', null, __( 'Liegen Elemente übereinander, schalte oben in der Werkzeugleiste die Animation Schritt für Schritt durch. Jeder Schritt zeigt die Szene an einem Keyframe, so kommst du an jeden Text heran. Auf der Website ändert das nichts.', 'scrollplaner' ) ) : null ) ),
			el( 'div', blockProps,
				el( 'style', null, sauberCss( a.css, a.sceneId ) ),
				el( InnerBlocks, null ) ) );
	}

	function Save( props ) {
		var a = props.attributes;
		return el( 'div', be.useBlockProps.save( { className: 'pl-scene pl-s' + sid( a.sceneId ) } ), el( InnerBlocks.Content ) );
	}

	wp.blocks.registerBlockType( 'scrollplaner/szene', { edit: Edit, save: Save } );
} )( window.wp );
