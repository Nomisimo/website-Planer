---
name: e2e-tests
description: E2E-Tests und Screenshots für {{PROJEKT}} in der Cloud-VM (Playwright mit vorinstalliertem Browser). Verwenden für Abnahmetests, UI-Prüfung und Fehlersuche in der Oberfläche.
---

# E2E in der Cloud-VM

## Voraussetzungen
- Chromium und Playwright sind in der Cloud-VM vorinstalliert: `require('playwright')` geht, `chromium.launch()` braucht keine Optionen. **Nie `playwright install` ausführen.**
- TODO: Was vorher laufen muss (z. B. Testserver/Datenbank: `npm run dev -- --port 0`, schreibt URL nach `e2e/.server-url`).
- Fehlt etwas: installieren, in ENTSCHEIDUNGEN.md vermerken, dass `setup/umgebung/setup-script.sh` angepasst werden muss.

## Ablauf
1. Anwendung bzw. Testserver starten (TODO: Befehl).
2. Test starten: `npx playwright test e2e/<ID>.spec.js --reporter=line --trace off 2>&1 | tail -n 30`
3. Im Test auf Text/Elemente warten (`await expect(page.getByText("Gespeichert")).toBeVisible()`), keine festen `sleep`.

## Screenshots
- `await page.screenshot({ path: "e2e/artefakte/<ID>-<schritt>.png" })`. Nur an Schlüsselstellen (≤ 3 je Test).
- Bewerten lässt sie der Subagent `ui-pruefer` (spart Kontext im Hauptlauf).

## Regeln
- Jeder Test räumt seine Daten auf oder nutzt eigene Testdaten.
- Testname beginnt mit der Spec-ID.
- Flaky? Ursache suchen (Reihenfolge, fehlendes await), nicht Timeout erhöhen.
