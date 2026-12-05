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
// optional: Block des Website-Planer-Plugins registrieren (node pruefe.cjs <datei> --plugin <ordner>)
const pi = process.argv.indexOf('--plugin');
if (pi > 0) {
  const dir = process.argv[pi + 1], fs = require('fs'), path = require('path');
  // alle block.json im Plugin (Szene, Slider, Folie …) und alle editor.js laden
  const metas = {}, editoren = [];
  (function such(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) such(p);
      else if (e.name === 'block.json') { const m = JSON.parse(fs.readFileSync(p, 'utf8')); metas[m.name] = m; }
      else if (e.name === 'editor.js') editoren.push(p);
    }
  })(dir);
  const orig = blocks.registerBlockType;
  globalThis.window.wp = { blocks: { ...blocks, registerBlockType: (name, s) => orig(name, { ...(metas[name] || {}), ...s }) }, element: require('@wordpress/element'), blockEditor: require('@wordpress/block-editor'), i18n: require('@wordpress/i18n'), components: {}, data: require('@wordpress/data') };
  // optional: Baupläne eigener Blöcke (--bausteine <json-datei>, Array geprüfter Baupläne wie vom Server)
  const bi = process.argv.indexOf('--bausteine');
  globalThis.window.scrollplanerBausteine = bi > 0 ? JSON.parse(fs.readFileSync(process.argv[bi + 1], 'utf8')) : [];
  const regeln = path.join(dir, 'slider', 'regeln.json');
  if (fs.existsSync(regeln)) globalThis.window.scrollplanerSliderRegeln = JSON.parse(fs.readFileSync(regeln, 'utf8'));
  // Elternblöcke zuerst (Folie braucht den Slider als parent)
  for (const f of editoren.sort((a, b) => a.length - b.length)) new Function('window', fs.readFileSync(f, 'utf8'))(globalThis.window);
}
// --erzeugen <blockname>: Block mit seiner Vorlage (InnerBlocks-template) anlegen und gespeichertes Markup ausgeben
const ei = process.argv.indexOf('--erzeugen');
if (ei > 0) {
  const name = process.argv[ei + 1], typ = blocks.getBlockType(name);
  if (!typ) { log(JSON.stringify({ fehler: 'unbekannt: ' + name })); process.exit(0); }
  const tpl = globalThis.window.scrollplanerBausteinVorlagen && globalThis.window.scrollplanerBausteinVorlagen[name];
  const b = blocks.createBlock(name, {}, blocks.createBlocksFromInnerBlocksTemplate(tpl || []));
  log(blocks.serialize([b]));
  process.exit(0);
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
