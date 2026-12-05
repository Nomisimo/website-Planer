// Prüft Gutenberg-Markup mit derselben Block-Validierung wie der WordPress-Block-Editor.
// Aufruf: node tools/blockpruefung/pruefe.cjs <datei>   → JSON [{name, valid, migrated, issues}]
'use strict';
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
for (const k of ['window', 'document', 'navigator', 'Node', 'HTMLElement', 'Element', 'DOMParser', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'CustomEvent', 'Event', 'location', 'localStorage']) {
  try { if (!(k in globalThis)) globalThis[k] = dom.window[k]; } catch (_) {}
}
globalThis.window.matchMedia = globalThis.window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
globalThis.matchMedia = globalThis.window.matchMedia;
// Hinweise der Bibliotheken (React, Übersetzungen) nicht in die Ausgabe
const stumm = () => {}; console.warn = stumm; console.info = stumm; const log = console.log; console.error = stumm;
const blocks = require('@wordpress/blocks');
require('@wordpress/block-library').registerCoreBlocks();
// optional: Block des Scrollplaner-Plugins registrieren (node pruefe.cjs <datei> --plugin <ordner>)
const pi = process.argv.indexOf('--plugin');
if (pi > 0) {
  const dir = process.argv[pi + 1], fs = require('fs'), path = require('path');
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'block.json'), 'utf8'));
  const orig = blocks.registerBlockType;
  globalThis.window.wp = { blocks: { ...blocks, registerBlockType: (name, s) => orig(name, { ...meta, ...s }) }, element: require('@wordpress/element'), blockEditor: require('@wordpress/block-editor'), i18n: require('@wordpress/i18n') };
  new Function('window', fs.readFileSync(path.join(dir, 'editor.js'), 'utf8'))(globalThis.window);
}
const src = require('fs').readFileSync(process.argv[2], 'utf8');
const flach = (bs, out = []) => { for (const b of bs) { out.push(b); flach(b.innerBlocks, out); } return out; };
const erg = flach(blocks.parse(src)).filter((b) => b.name).map((b) => ({
  name: b.name, valid: b.isValid !== false,
  migrated: !!b.__unstableBlockSource || (b.validationIssues || []).length > 0,
  issues: (b.validationIssues || []).map((i) => String(i.args && i.args[0]).slice(0, 120)),
  style: b.attributes && b.attributes.style, // nach einer Migration (z. B. textAlign → style.typography.textAlign)
}));
log(JSON.stringify(erg));
