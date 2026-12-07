// Animation in Schritten im Block-Editor (ZUS-28): editor.js des Plugins rechnet wie die Laufzeit
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

function laden() {
  const w = {}, wpStub = new Proxy({}, { get: () => new Proxy(function () {}, { get: () => function () {} }) });
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'wordpress-plugin', 'scrollplaner', 'editor.js'), 'utf8'), { window: Object.assign(w, { wp: wpStub }), Math, Object, String, RegExp, parseFloat });
  return w;
}
const K = (t, x, extra = {}) => ({ o: 1, x, y: 0, s: 1, r: 0, e: 0, t, ...extra });

test('ZUS-28 Schritte sind die Keyframe-Zeitpunkte aller Elemente und Gruppen, sortiert und ohne Doppelte', () => {
  const w = laden();
  const data = { a: { a1: { d: [K(0, 0), K(0.5, 10)], m: [K(0.1, 0)] }, b2: { d: [K(0.5, 0), K(1, 5)], m: [] } }, g: { gg: { d: [K(0.25, 0)], m: [K(0.3, 0)] } } };
  assert.deepStrictEqual(Array.from(w.scrollplanerSchritte(data, 'd')), [0, 0.25, 0.5, 1]);
  assert.deepStrictEqual(Array.from(w.scrollplanerSchritte(data, 'm')), [0.1, 0.3]);
  assert.deepStrictEqual(Array.from(w.scrollplanerSchritte({}, 'd')), []);
});

test('ZUS-28 Zustand an einem Schritt wie auf der Website: Deckkraft, Weg und Gruppe um ihre Mitte', () => {
  const w = laden();
  const data = {
    a: {
      t1: { d: [K(0, 0, { o: 1 }), K(0.5, 0, { o: 0 })] },          // Text 1 blendet aus
      t2: { d: [K(0.5, 0, { o: 0 }), K(1, 0, { o: 1 })] },          // Text 2 blendet ein
      k1: { d: [], g: 'gg', c: { d: [200, 250] } },                 // in Gruppe, ohne eigene Keyframes
    },
    g: { gg: { d: [K(0, 0), K(1, 0, { r: 180 })], c: { d: [400, 250] } } },
  };
  const z0 = w.scrollplanerZustand(data, 'd', 0), z1 = w.scrollplanerZustand(data, 'd', 1);
  assert.deepStrictEqual([z0.t1.o, z0.t2.o, z1.t1.o, z1.t2.o], [1, 0, 0, 1]);
  assert.ok(Math.abs(z1.k1.x - 400) < 1e-9 && Math.abs(z1.k1.y) < 1e-9 && z1.k1.r === 180, JSON.stringify(z1.k1));
  // fremde Schlüssel werden ignoriert
  assert.deepStrictEqual(Object.keys(w.scrollplanerZustand({ a: { 'x"y': { d: [K(0, 1)] } } }, 'd', 0)), []);
});

test('ZUS-28 plInterp in editor.js ist dieselbe wie in der Laufzeit (erzeugt)', () => {
  const { execFileSync } = require('child_process');
  assert.match(execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'plugin-laufzeit.js'), '--pruefen'], { encoding: 'utf8' }), /aktuell/);
});

test('ZUS-28 Schritt-Regler setzt die Stile an den Elementen mit Klasse „pl-el pl-eID“ (wie exportiert)', () => {
  const w = laden();
  const data = { a: { abc12: { d: [K(0, 0, { o: 0 }), K(1, 100, { o: 1 })] } } };
  const el = { className: 'wp-block-heading pl-el pl-eabc12 block-editor-block-list__block', style: {}, querySelector: () => null }; // ZUS-80: plFx sucht Unterknoten
  const knoten = { classList: { contains: () => false }, style: { getPropertyValue: () => '1' }, querySelectorAll: () => [el] };
  w.scrollplanerZeigen(knoten, data, 0.5);
  assert.strictEqual(el.style.opacity, '0.5');
  assert.match(el.style.transform, /^translate\(50px,0px\)/);
  w.scrollplanerZeigen(knoten, data, null);
  assert.strictEqual(el.style.opacity, '');
});
