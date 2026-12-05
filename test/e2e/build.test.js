// Gebaute App startet (FA-55). Läuft nur, wenn dist/linux-unpacked existiert (Build-Workflow, Linux).
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), os = require('os');
const { startApp, ROOT } = require('./app');

const exe = path.join(ROOT, 'dist', 'linux-unpacked', 'scrollplaner');
const skip = fs.existsSync(exe) ? false : 'kein Build in dist/linux-unpacked (npx electron-builder --linux)';

test('FA-55 Gebaute App startet, lädt den Editor und speichert Projekte', { skip }, async () => {
  const A = await startApp({ exe });
  try {
    assert.strictEqual(await A.app.evaluate(({ app }) => app.isPackaged), true);
    assert.strictEqual(await A.app.evaluate(({ app }) => app.getName()), 'Website Planer');
    assert.strictEqual(await A.w.evaluate(() => typeof window.planer.saveProject), 'function');
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sp-build-')), 'gebaut.scrollplaner');
    await A.app.evaluate(({ dialog }, p) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: p }); }, f);
    await A.w.evaluate(() => { const S = window.__sp; S.doc.name = 'Gebaut'; S.commit(); });
    await A.menu('saveAs'); await A.w.waitForFunction(() => !window.__sp.dirty);
    assert.strictEqual(JSON.parse(fs.readFileSync(f, 'utf8')).scenes[0].name, 'Gebaut');
    assert.deepStrictEqual(A.fehler, []);
  } finally { await A.close(); }
});
