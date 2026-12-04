---
name: e2e-tests
description: E2E-Tests und Screenshots für Scrollplaner in der Cloud-VM (Playwright mit vorinstalliertem Browser). Verwenden für Abnahmetests, UI-Prüfung und Fehlersuche in der Oberfläche.
---

# E2E in der Cloud-VM

## Voraussetzungen
- Chromium und Playwright sind in der Cloud-VM vorinstalliert: `require('playwright')` geht, `chromium.launch()` braucht keine Optionen. **Nie `playwright install` ausführen.**
- Editor im Browser: kein Server nötig, `page.goto("file://" + path.resolve("renderer/index.html"))`.
- Desktop-App: `npm ci` (Electron), `xvfb-run -a`, Playwright `_electron.launch({ executablePath: require("electron"), args: [root, "--no-sandbox"], env: {...process.env, XDG_CONFIG_HOME: <temp>} })`. WordPress = `test/mockwp.js` (`start()` → `{url, pages, media}`). Testvideo per ffmpeg (siehe `test/e2e.js`).
- Menü-Kürzel kommen unter xvfb nicht an: `app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].webContents.send("menu","save"))`. Native Dialoge per `app.evaluate(({dialog}) => { dialog.showSaveDialog = async () => ({canceled:false,filePath}) })` ersetzen.
- Fehlt etwas: installieren, in ENTSCHEIDUNGEN.md vermerken, dass `setup/umgebung/setup-script.sh` angepasst werden muss.

## Ablauf
1. Bei App-Tests: Mock-WordPress im Test starten, App über `_electron` starten (siehe oben).
2. Test starten: `NODE_PATH=$(npm root -g) xvfb-run -a node --test test/e2e/<ID>.test.js 2>&1 | tail -n 30` (node:test + Playwright-Bibliothek, kein Playwright-Test-Runner).
3. Im Test auf Elemente warten (`await page.waitForSelector(".el")`, `waitForFunction`), feste Wartezeiten nur für Video-Laden.

## Screenshots
- `await page.screenshot({ path: "e2e/artefakte/<ID>-<schritt>.png" })`. Nur an Schlüsselstellen (≤ 3 je Test).
- Bewerten lässt sie der Subagent `ui-pruefer` (spart Kontext im Hauptlauf).

## Regeln
- Jeder Test räumt seine Daten auf oder nutzt eigene Testdaten.
- Testname beginnt mit der Spec-ID.
- Flaky? Ursache suchen (Reihenfolge, fehlendes await), nicht Timeout erhöhen.
