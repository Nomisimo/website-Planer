# BERICHT – Scrollplaner

Ehrlicher Stand nach jeder Phase (neuester Eintrag oben). Je Eintrag:
- **Fertig:** was gebaut und getestet ist (Phase, Punkte).
- **Offen:** was fehlt (Phase/Punkt) und warum.
- **Nicht geprüft:** was Claude in der Cloud nicht testen konnte (z. B. echte Hardware, Mac-/Windows-Builds, Zahlungsanbieter).
- **Spec-Abdeckung:** Ausgabe von `npm run spec:abdeckung`.

## 04.12.2026 – Phase 4 (Ausbau Bedienung)
- **Fertig:** Mehrfachauswahl per Umschalt+Klick und Rahmen, gemeinsam verschieben/duplizieren/löschen (FA-60); magnetische Hilfslinien an Kanten und Mitten (FA-61); Größe ändern an gedrehten Elementen im gedrehten System (FA-62); portable Projekte mit `<name>-medien/` (FA-63, `projekt.js`); Beiträge zusätzlich zu Seiten (WP-09). Spec-Abnahme ohne Fehler, Lücken mit Tests geschlossen; Nutzertest „profi“ ohne Fehler.
- **Offen:** Wünsche aus dem Nutzertest, die über die Spec hinausgehen (Gruppe drehen/skalieren, Ausrichten-Knöpfe), D-40.
- **Nicht geprüft:** Medienordner auf Windows-Pfaden (nur Linux getestet).
- **Spec-Abdeckung:** `62/67 IDs haben mindestens einen Test`.

## 04.12.2026 – Phase 3 (App und WordPress)
- **Fertig:** App-Tests FA-50 bis FA-54, WP-04, WP-08, NFA-01 (`test/e2e/datei.test.js`, `wordpress.test.js`, `app.test.js`), Oberfläche UI-01 bis UI-04 und NFA-06 (`test/editor-oberflaeche.test.js`, `editor-video.test.js`). Behoben: bei genau 860 px war die Oberfläche schon gestapelt; Symbolknöpfe ohne `aria-label`; Projektname-Feld ohne sichtbaren Fokus; abgeschnittene Knöpfe im Eigenschaften-Bereich; zu schwaches Rot im Dunkelmodus; ohne Schlüsselbund lag das WordPress-Passwort nur base64-kodiert auf der Platte (jetzt nur im Speicher, mit Hinweis, D-34).
- **Offen:** nichts aus Phase 3. Kosmetik aus der UI-Prüfung in D-33.
- **Nicht geprüft:** Bildrate auf einem Mittelklasse-Handy (NFA-06, gemessen nur Chromium headless: 60 fps); Schlüsselbund auf macOS/Windows (unter Linux/xvfb gibt es keinen); macOS `open-file`.
- **Spec-Abdeckung:** `57/67 IDs haben mindestens einen Test`. `npm test` 49/49, E2E 12/12.

## 04.12.2026 – Phase 2 (Timeline, Video, Export/Import)
- **Fertig:** Tests mit IDs für FA-30 bis FA-37, FA-40 bis FA-47, NFA-02 bis NFA-04 (Browser-Tests, Block-Validierung, App-Test Website-Ordner). Behoben: Rauten und Abspielkopf ließen sich in der Timeline nicht ziehen, Doppelklick in die Spur setzte keinen Keyframe (Timeline wurde beim Drücken neu aufgebaut); Video „Mit Steuerleiste“ war ein ungültiger Gutenberg-Block (`preload="metadata"`); Feld „Videozeit s“ erschien auch ohne Scroll-Steuerung; Website-Ordner kopierte dasselbe Video mehrfach. Spec-Abnahme: 20 OK, 4 Lücken, drei davon mit Tests geschlossen.
- **Offen:** FA-41 nur mit dem Validator aus `@wordpress/blocks` geprüft (gleicher Code wie im Block-Editor), nicht in echtem WordPress: wordpress.org und Playground sind in der Cloud gesperrt (D-30).
- **Nicht geprüft:** Export einmal in echtem WordPress einfügen und im Block-Editor öffnen (Momo). Editor lädt Instrument Sans von Google Fonts (nur Oberfläche, D-32).
- **Spec-Abdeckung:** `48/67 IDs haben mindestens einen Test`. `npm test` 44/44, E2E 5/5.

## 04.12.2026 – Phase 1 (Editor absichern)
- **Fertig:** Tests mit IDs für FA-01 bis FA-12 und FA-20 bis FA-25 (`test/editor-*.test.js`, Maus/Tastatur über die echte Oberfläche in Chromium). Behoben: Doppelklick auf Text ging ins Leere (Pointer-Capture, FA-05), Drehungsfeld ohne Grenzen (FA-04), neue Elemente lagen genau übereinander, unklare Texte in leerer Szene (Nutzertest). Spec-Abnahme: 13 OK, 5 Testlücken, davon FA-03/FA-06 ergänzt, FA-21-Details als D-27 festgehalten.
- **Offen:** JPEG-Qualität 85 % (FA-10) nur im Code geprüft. Nutzertest-Funde für später: Mobil-Text kann über den Rahmen ragen, Knopfreihe im Seitenbereich bei schmalem Fenster eng (→ UI-02 in Phase 3).
- **Nicht geprüft:** wie oben.
- **Spec-Abdeckung:** `30/67 IDs haben mindestens einen Test`.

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
