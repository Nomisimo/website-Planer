// Portable Projekte: Medien neben die Projektdatei (FA-63)
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { pathToFileURL } = require('url');
const { portabel, aufloesen } = require('../projekt');

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const SVG = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"/>');

test('FA-63 Speichern kopiert Medien nach <name>-medien/ und verlinkt relativ, Öffnen macht daraus file://', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-port-'));
  const quelle = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sp-q-')), 'Mein Video.mp4');
  fs.writeFileSync(quelle, 'VIDEO');
  const doc = { id: 'x', name: 'T', els: [
    { id: 'a', type: 'vid', src: pathToFileURL(quelle).href },
    { id: 'b', type: 'vid', src: pathToFileURL(quelle).href },
    { id: 'c', type: 'img', src: PNG, alt: 'Gelbe Schale' },
    { id: 'd', type: 'img', src: SVG, alt: '' },
    { id: 'e', type: 'img', src: 'https://example.org/x.jpg' },
    { id: 'f', type: 'img', src: 'file:///gibt/es/nicht.png' },
  ] };
  const proj = path.join(dir, 'Atelier Nord.scrollplaner');
  const out = JSON.parse(portabel(JSON.stringify({ app: 'scrollplaner', v: 1, doc }), proj));
  const src = Object.fromEntries(out.doc.els.map((e) => [e.id, e.src]));
  assert.deepStrictEqual(src, {
    a: 'Atelier Nord-medien/Mein-Video.mp4', b: 'Atelier Nord-medien/Mein-Video.mp4',
    c: 'Atelier Nord-medien/Gelbe-Schale.png', d: 'Atelier Nord-medien/bild.svg',
    e: 'https://example.org/x.jpg', f: 'file:///gibt/es/nicht.png',
  });
  assert.deepStrictEqual(fs.readdirSync(path.join(dir, 'Atelier Nord-medien')).sort(), ['Gelbe-Schale.png', 'Mein-Video.mp4', 'bild.svg']);
  assert.strictEqual(fs.readFileSync(path.join(dir, 'Atelier Nord-medien', 'Mein-Video.mp4'), 'utf8'), 'VIDEO');
  assert.strictEqual(fs.readFileSync(path.join(dir, 'Atelier Nord-medien', 'bild.svg'), 'utf8'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  // ganzer Ordner verschoben: Öffnen findet die Medien am neuen Ort
  const neu = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-neu-'));
  fs.cpSync(dir, neu, { recursive: true });
  const proj2 = path.join(neu, 'Atelier Nord.scrollplaner');
  const auf = JSON.parse(aufloesen(JSON.stringify(out), proj2));
  const a = auf.doc.els[0].src;
  assert.strictEqual(a, pathToFileURL(path.join(neu, 'Atelier Nord-medien', 'Mein-Video.mp4')).href);
  assert.ok(fs.existsSync(new URL(a)));
  // erneut speichern am selben Ort: nichts doppelt
  portabel(JSON.stringify(auf), proj2);
  assert.strictEqual(fs.readdirSync(path.join(neu, 'Atelier Nord-medien')).length, 3);
  // relative Pfade, die aus dem Ordner führen, werden nicht aufgelöst
  const boese = JSON.parse(aufloesen(JSON.stringify({ doc: { els: [{ src: '../../etc/passwd' }] } }), proj2));
  assert.strictEqual(boese.doc.els[0].src, '../../etc/passwd');
});
