// Build-Konfiguration (FA-55): Ziele je System, Workflow auf dem jeweiligen System, alle Laufzeit-Dateien im Paket
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
const pkg = require('../package.json');
const wf = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build.yml'), 'utf8');

test('FA-55 Ziele: macOS dmg+zip, Windows Installer+portable, Linux AppImage', () => {
  assert.deepStrictEqual(pkg.build.mac.target, ['dmg', 'zip']);
  assert.deepStrictEqual(pkg.build.win.target, ['nsis', 'portable']);
  assert.deepStrictEqual(pkg.build.linux.target, ['AppImage']);
  assert.strictEqual(pkg.build.publish, null, 'nichts automatisch veröffentlichen');
});

test('FA-55 Build-Workflow baut auf macOS, Windows und Linux und lädt die Dateien als Artefakte hoch', () => {
  for (const [os, ziel] of [['macos-latest', 'mac'], ['windows-latest', 'win'], ['ubuntu-latest', 'linux']]) {
    assert.match(wf, new RegExp(`os: ${os}\\s+ziel: ${ziel}`), os);
  }
  assert.match(wf, /electron-builder --\$\{\{ matrix\.ziel \}\} --publish never/);
  assert.match(wf, /upload-artifact@v4/);
  assert.match(wf, /if-no-files-found: error/);
  for (const m of ['*.dmg', '*.zip', '*.exe', '*.AppImage']) assert.ok(wf.includes('dist/' + m), m);
  assert.match(wf, /npm run test:e2e|test\/e2e\/build\.test\.js/, 'gebaute App wird gestartet');
});

test('FA-55 Jede lokal eingebundene Datei des Hauptprozesses steht in build.files', () => {
  const offen = ['main.js'], gesehen = new Set();
  while (offen.length) {
    const f = offen.pop(); if (gesehen.has(f)) continue; gesehen.add(f);
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of src.matchAll(/require\(['"](\.\/[^'"]+)['"]\)/g)) offen.push(path.normalize(m[1].replace(/(\.js)?$/, '.js')));
    for (const m of src.matchAll(/['"]([\w-]+\.js)['"]/g)) if (fs.existsSync(path.join(ROOT, m[1])) && m[1] !== f) offen.push(m[1]);
  }
  for (const f of gesehen) assert.ok(pkg.build.files.includes(f), f + ' fehlt in build.files');
  assert.ok(pkg.build.files.includes('renderer/**/*'));
  assert.deepStrictEqual(pkg.build.fileAssociations.map((a) => a.ext), ['scrollplaner']);
});
