// Native Kontextmenüs (ZUS-58): In der App öffnet Rechtsklick das Menü des Systems (Electron Menu.popup),
// nicht das eigene HTML-Menü. Der gewählte Eintrag führt die Aktion im Editor aus.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { startApp } = require('./app');

test('ZUS-58 App: Rechtsklick auf ein Element öffnet das native Menü, „Duplizieren“ wirkt, kein HTML-Menü', async () => {
  const A = await startApp();
  try {
    const { app, w } = A;
    // Menu.popup abfangen: Einträge merken, „Duplizieren“ anklicken, Menü schließen
    await app.evaluate(({ Menu }) => {
      Menu.prototype.popup = function (o) {
        globalThis.__ctx = this.items.map((i) => (i.type === 'separator' ? '-' : i.label + (i.submenu ? ' >' : '')));
        const d = this.items.find((i) => i.label === 'Duplizieren'); if (d) d.click();
        if (o && o.callback) o.callback();
      };
    });
    const vorher = await w.evaluate(() => window.__sp.doc.els.length);
    const id = await w.evaluate(() => window.__sp.doc.els[0].id);
    await w.locator(`.el[data-id="${id}"]`).click({ button: 'right', force: true });
    await w.waitForFunction((n) => window.__sp.doc.els.length === n + 1, vorher);
    const l = await app.evaluate(() => globalThis.__ctx);
    assert.ok(l.includes('Duplizieren') && l.includes('Löschen'), l.join('|'));
    assert.ok(l.includes('Hier einfügen >'), 'Einfügen als Untermenü');
    assert.strictEqual(await w.locator('#ctx').count(), 0, 'kein eigenes HTML-Menü');
  } finally { await A.close(); }
});
