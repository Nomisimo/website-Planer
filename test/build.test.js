// Build-Konfiguration (FA-55): Ziele je System, Workflow auf dem jeweiligen System, alle Laufzeit-Dateien im Paket
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
const pkg = require('../package.json');
const wf = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build.yml'), 'utf8');

test('FA-55 Ziele: macOS dmg+zip nur für Intel (x64, D-59), Windows Installer+portable, Linux AppImage', () => {
  assert.deepStrictEqual(pkg.build.mac.target, [{ target: 'dmg', arch: ['x64'] }, { target: 'zip', arch: ['x64'] }]);
  assert.match(pkg.build.mac.artifactName, /-Intel\./);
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

test('ZUS-11 Die App heißt überall „Website Planer“, technische Namen bleiben (Dateiendung, Link-Schema, Plugin-Ordner, Block-Namen)', () => {
  const root = path.join(__dirname, "..");
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.strictEqual(pkg.productName, 'Website Planer'); assert.strictEqual(pkg.build.productName, 'Website Planer');
  assert.deepStrictEqual([pkg.build.fileAssociations[0].ext, pkg.build.protocols[0].schemes[0], pkg.build.appId], ['scrollplaner', 'scrollplaner', 'de.planer.scrollplaner']);
  assert.ok(!/ /.test(pkg.build.linux.artifactName + pkg.build.mac.artifactName), 'Dateinamen ohne Leerzeichen');
  const html = fs.readFileSync(path.join(root, 'renderer', 'index.html'), 'utf8');
  assert.match(html, /<title>Website Planer<\/title>/);
  const main = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
  assert.match(main, /app\.setName\('Website Planer'\)/);
  assert.match(main, /setPath\('userData', path\.join\(app\.getPath\('appData'\), 'Scrollplaner'\)\)/, 'gespeicherte Verbindungen bleiben erhalten');
  const plugin = path.join(root, 'wordpress-plugin', 'scrollplaner');
  assert.match(fs.readFileSync(path.join(plugin, 'scrollplaner.php'), 'utf8'), /Plugin Name:\s+Website Planer\n/);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(plugin, 'block.json'), 'utf8')).name, 'scrollplaner/szene');
  // kein alter Name mehr in sichtbaren Texten von App und Plugin
  for (const f of ['renderer/index.html', 'main.js', 'verbinden.js', 'LIESMICH.md', 'README.md', 'wordpress-plugin/scrollplaner/scrollplaner.php', 'wordpress-plugin/scrollplaner/readme.txt', 'wordpress-plugin/scrollplaner/block.json', 'wordpress-plugin/scrollplaner/editor.js', 'wordpress-plugin/scrollplaner/slider/block.json', 'wordpress-plugin/scrollplaner/slider/folie/block.json', 'wordpress-plugin/scrollplaner/slider/editor.js'])
    assert.ok(!/Scrollplaner/.test(fs.readFileSync(path.join(root, f), 'utf8').split('\n').filter((z) => !/userData|D-55/.test(z)).join('\n')), f);
});
