/* Laufzeit für eigene Blöcke (FA-86): Einträge beim Scrollen einblenden, Zeitstrahl-Linie wächst mit.
   ES5, ohne Bibliotheken, ohne externe Dienste. Bei „Bewegung reduzieren“ passiert nichts (alles sofort sichtbar). */
( function () {
	'use strict';
	var ruhig = window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var bloecke = document.querySelectorAll( '.plb[data-plb-anim]' );
	if ( ruhig || ! bloecke.length || ! ( 'IntersectionObserver' in window ) ) {
		return;
	}
	var linien = [];
	var io = new IntersectionObserver( function ( eintraege ) {
		for ( var i = 0; i < eintraege.length; i++ ) {
			if ( eintraege[ i ].isIntersecting ) {
				eintraege[ i ].target.className += ' plb-da';
				io.unobserve( eintraege[ i ].target );
			}
		}
	}, { rootMargin: '0px 0px -10% 0px', threshold: 0.15 } );
	for ( var b = 0; b < bloecke.length; b++ ) {
		var blk = bloecke[ b ], ziele = blk.querySelectorAll( '.plb-eintrag' );
		if ( ! ziele.length ) {
			ziele = blk.children;
		}
		for ( var z = 0; z < ziele.length; z++ ) {
			ziele[ z ].className += ' plb-ziel';
			io.observe( ziele[ z ] );
		}
		blk.className += ' plb-js';
		if ( blk.getAttribute( 'data-plb-anim' ) === 'linie' ) {
			var l = blk.querySelectorAll( '.plb-liste' );
			for ( var j = 0; j < l.length; j++ ) {
				linien.push( l[ j ] );
			}
		}
	}
	if ( ! linien.length ) {
		return;
	}
	var wartet = false;
	function messen() {
		wartet = false;
		var h = window.innerHeight || document.documentElement.clientHeight;
		for ( var i = 0; i < linien.length; i++ ) {
			var r = linien[ i ].getBoundingClientRect();
			var p = r.height > 0 ? ( h * 0.7 - r.top ) / r.height : 1;
			p = p < 0 ? 0 : ( p > 1 ? 1 : p );
			linien[ i ].style.setProperty( '--plb-p', p.toFixed( 3 ) );
		}
	}
	function anfordern() {
		if ( ! wartet ) {
			wartet = true;
			window.requestAnimationFrame( messen );
		}
	}
	window.addEventListener( 'scroll', anfordern, { passive: true } );
	window.addEventListener( 'resize', anfordern );
	messen();
}() );
