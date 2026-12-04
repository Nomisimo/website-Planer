# BERICHT – Scrollplaner

Ehrlicher Stand nach jeder Phase (neuester Eintrag oben). Je Eintrag:
- **Fertig:** was gebaut und getestet ist (Phase, Punkte).
- **Offen:** was fehlt (Phase/Punkt) und warum.
- **Nicht geprüft:** was Claude in der Cloud nicht testen konnte (z. B. echte Hardware, Mac-/Windows-Builds, Zahlungsanbieter).
- **Spec-Abdeckung:** Ausgabe von `npm run spec:abdeckung`.

## 04.12.2026 – Phase 0 (Gerüst)
- **Fertig:** Editor-Testgerüst (`test/hilfe.js`, `test/editor.test.js`, Testzugang `window.__sp`), App-Tests in `test/e2e/*.test.js` mit IDs (NFA-01, FA-37, FA-50, FA-54, WP-04), Mock-WP liefert hochgeladene Medien aus, GitHub-Actions-CI (Unit, E2E unter xvfb, Spec-Abdeckung als Ausgabe) grün. Electron-Binary wird im Setup-Script notfalls nachgeladen.
- **Offen:** Phase 1–5, X laut PROGRESS.md.
- **Nicht geprüft:** wie oben (echtes WordPress, Mac/Windows, Handys).
- **Spec-Abdeckung:** `16/67 IDs haben mindestens einen Test` (inkl. FA-01 bis FA-04 aus Phase 1).

## 04.12.2026 – Prototyp-Phase und Einrichtung aus der Vorlage
- **Fertig:**
  - Editor `renderer/index.html` mit allen ✅-Punkten der Spec (Arbeitsfläche, Drehen, Video, Desktop/Mobil mit Raten, Timeline, Vorschau, Export/Import). Auch als Browser-Version (claude.ai-Artifact „Scrollplaner“) veröffentlicht.
  - Electron-App (Menü, Projektdateien, Website-Export, WordPress-Anbindung). Linux-AppImage gebaut, die gepackte App startet.
  - `npm test`: 6/6 grün (WP-01, 02, 03, 05, 06, 07 gegen Mock-WordPress).
  - `test/e2e.js` (ohne IDs) grün unter xvfb: Drehen per Maus (89°), Testvideo eingefügt (6 s), Videozeit beim Scrollen 0/30/50/70/100 % → 0 / 5,16 / 5,95 / 5,95 / 5,95 s, verbunden mit Mock-WP, gesendet (2 PNG + 1 MP4 hochgeladen, Rest der Seite erhalten, keine `data:`/`file:`-Adressen), in WP geänderter Titel zurückgeholt, Projekt gespeichert.
  - Projekt-Vorlage ausgefüllt: Spec (67 IDs in 8 Häppchen), PROGRESS, ENTSCHEIDUNGEN, Architektur, UI-Stil, Skills, Subagents, Setup-Script.
- **Offen:** Tests mit IDs für den Editor und die App (Phase 0–3), CI, Block-Validierung in echtem WordPress (FA-41), aria-labels (UI-04), Ausbau Phase 4/5, Builds für Mac/Windows (FA-55).
- **Nicht geprüft:** echtes WordPress (nur Mock), macOS- und Windows-Builds, Verhalten auf echten Handys (Scroll-Video-Leistung), Schlüsselbund-Verschlüsselung auf Mac/Windows.
- **Spec-Abdeckung:** `Spec-Abdeckung: 6/67 IDs haben mindestens einen Test`.
