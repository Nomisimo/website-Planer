# BERICHT – Scrollplaner

Ehrlicher Stand nach jeder Phase (neuester Eintrag oben). Je Eintrag:
- **Fertig:** was gebaut und getestet ist (Phase, Punkte).
- **Offen:** was fehlt (Phase/Punkt) und warum.
- **Nicht geprüft:** was Claude in der Cloud nicht testen konnte (z. B. echte Hardware, Mac-/Windows-Builds, Zahlungsanbieter).
- **Spec-Abdeckung:** Ausgabe von `npm run spec:abdeckung`.

## 08.12.2026 – Keyframe auf einen Blick, Andocken an die Website
- **Fertig:**
  - ZUS-106 Im Keyframe-Panel sind Werte grau, die sich gegenüber dem vorigen Keyframe nicht ändern oder gar nicht im Keyframe stecken (Element und Gruppe).
  - ZUS-107 Andocken: Am Keyframe eine ID oder Klasse der Website eintragen; die Szene misst das Ziel live und landet genau darauf, optional mit Übergabe (Element aus, Ziel an). Getestet in Chromium auf Desktop- und Handy-Breite, für Elemente und Gruppen.
  - `npm test` grün (311 Tests, 8 übersprungen).
- **Offen:** Die Testszene Beta 9 nutzt noch ihr eigenes Skript; Umbau auf ZUS-107 nach Momos Okay.
- **Nicht geprüft:** echtes WordPress-Theme mit Sticky-Header und echtes iPhone. Der Flug folgt dem Ziel per Skript im Scroll-Takt; auf iOS kann er bei schnellem Wischen minimal nachziehen.
- **Spec-Abdeckung:** `Spec-Abdeckung: 187/189 IDs haben mindestens einen Test` (fehlend wie zuvor NFA-10, UI-10).
## 09.12.2026 – Blöcke wie Szenen bauen (ZUS-131 bis ZUS-134)
- **Gebaut:** Fenster „Blöcke“ (derselbe Editor, parallel zum Seiten-Fenster), Szene als WordPress-Block (wp_block), Inhalte je Einsatz (pattern-overrides), Block im Scroll-Editor als Szene einfügen.
- **Geprüft:** `npm test` 312 grün, E2E 32 grün (13 übersprungen wie vorher), Block-Validierung mit `tools/blockpruefung`. Echtes WordPress (test.dastutlan.de, Plugin 1.6.2): Block angelegt, zweimal auf einer Seite, Überschrift im zweiten Einsatz überschrieben, beide Formate (mit/ohne Plugin) richtig gerendert.
- **Nicht geprüft:** WordPress älter als 6.6 (dort keine Überschreibung je Einsatz, Block läuft trotzdem), Verknüpftes Einfügen eines Blocks in der App (nur Kopie; verknüpft geht in WordPress).

## 07.12.2026 – Zuverlässiger Output (Recherche, Schritte 1 bis 3)
- **Fertig:**
  - ZUS-100 Pfad zeichnen mit echter Länge statt pathLength; die Strich-Regel kommt jetzt durch den Plugin-Filter (vorher fiel sie im Plugin-Format ganz weg).
  - ZUS-101 Fensterhöhe per 100lvh/100svh, die iOS-Adressleiste löst keine Neuberechnung mehr aus.
  - ZUS-102 CI-Job `safari`: WebKit mit iPhone-Profil, Vergleich mit Chromium an fünf Scroll-Ständen.
  - ZUS-103 Reine Scroll-Keyframes laufen als Browser-Animation (ViewTimeline), Rückfall auf die eigene Laufzeit per Probe.
  - ZUS-104 Elemente rücken nach, wenn Text auf der Website mehr Platz braucht.
  - ZUS-105 Eigene Tablet-Ansicht: automatisch aus Desktop berechnet, von Hand änderbar (dann bleibt sie so).
  - `npm test` grün (278 Tests).
- **Offen:** Eine eigene dritte Tablet-Gestaltung (heute: Desktop ab 960 px, darunter Handy-Ansicht bis 140 %, D-100) wäre ein großes Editor-Thema und ist Momos Entscheidung.
- **Nicht geprüft:** echtes iPhone. WebKit unter Linux hat nicht den eigenen Scroll-Thread und die Adressleiste von iOS; die lvh/svh-Logik ist dort nur nachgestellt getestet.
- **Spec-Abdeckung:** `Spec-Abdeckung: 177/179 IDs haben mindestens einen Test` (fehlend wie zuvor NFA-10, UI-10).

## 05.12.2026 – Update-Hinweis, Gruppen, Zoom, Keyframes einrasten und mehrfach wählen
- **Fertig:** Update-Hinweis und „Was ist neu?“ wie in der Planer-Familie (ZUS-16), Gruppen (ZUS-17), Zoom für Fläche, Timeline und Vorschau-Breite (ZUS-18), Einrasten auf Keyframes und Umschalt-Mehrfachauswahl von Keyframes (ZUS-19). Version 0.0.1-beta-3.
- **Offen:** Update-Hinweis sieht keine Releases, solange das Repo privat ist (D-62). Keyframe-Werte absolut, Elemente im Bildschirm anheften, Timeline in px, Rand-Verankerung warten auf Momos Antworten.

## 05.12.2026 – Tour, erste Keyframes per Ziehen
- **Fertig:** Tour durch die App mit 14 Schritten (13 im Browser), Knopf oben und im Menü Hilfe (ZUS-15). Ziehen legt jetzt auch ohne vorhandene Keyframes die Animation an, wenn der Abspielkopf nicht auf 0 % steht (D-61).
- **Geprüft:** Unit-Tests inklusive Tour auf breitem und schmalem Fenster (Karte immer im Fenster, Tasten gehen nicht an den Editor).

## 05.12.2026 – Timeline-Bedienung
- **Fertig:** Bildschirm-Rahmen bleibt beim Schieben der Timeline im Blick. Klick auf einen Keyframe springt dorthin; bei animierten Elementen ändern Verschieben, Griffe und Drehgriff den Keyframe am Abspielkopf (oder legen ihn an). Auswahlrahmen sitzt am sichtbaren Element (ZUS-14).
- **Geprüft:** Unit 129/129 inklusive 4 neuer Tests.
- **Grenzen:** Größen-Griffe ändern bei animierten Elementen die Größe gleichmäßig (Keyframes kennen nur eine Größe), nicht Breite und Höhe einzeln.

## 05.12.2026 – Ganze Seite in der App, Beta-Release
- **Fertig:** Alle Blöcke der Seite sind in der App (ZUS-13): Abschnitte „Blöcke“ zwischen den Szenen, Überschrift/Absatz/Bild/Video/Button bearbeitbar, alles andere wird angezeigt und unverändert zurückgesendet; Senden schreibt die ganze Seite. Release 0.0.1-beta-1 als Pre-Release über den Build-Workflow.
- **Geprüft:** Unit 111/111, E2E gegen Mock-WordPress grün, echtes WordPress 6.4: gemischte Seite (Überschrift, Absatz, Szene, Spalten) geladen, Absatz in der App geändert, ganze Seite gesendet, Spalten unverändert, Block-Editor 0 ungültige Blöcke.
- **Grenzen:** Blöcke außer den fünf Grundarten werden nur angezeigt, nicht in der App bearbeitet (dafür Gutenberg). Die Anzeige fremder Blöcke nutzt kein Theme-CSS, sieht also schlichter aus als auf der Website. Builds unsigniert; Mac/Windows nur in CI gebaut, nicht von Hand gestartet.

## 05.12.2026 – Szene anheften
- **Fertig:** Schalter „Szene anheften“ (ZUS-12): Die Szene steht, der Scroll spielt die Timeline samt Video-Frames ab, nach der einstellbaren Scrolldauer geht der normale Scroll weiter. Umgesetzt mit CSS sticky in einer normalen Gruppe, deshalb flüssig auf dem Handy und in Gutenberg weiter normale Blöcke.
- **Geprüft:** Unit 106/106, E2E 20 grün, echtes WordPress 6.4 mit Standard-Theme 7/7 (Bühne steht beim Scrollen, Animation läuft mit, danach normaler Scroll, Blöcke gültig).
- **Grenzen:** Der Entwurfsbildschirm (1280 × 800) wird senkrecht zentriert; auf sehr flachen oder hohen Fenstern bleibt oben/unten Rand bzw. wird abgeschnitten. Themes, die einem Eltern-Element overflow:hidden geben, verhindern sticky (im Standard-Theme geprüft, nicht in fremden Themes).

## 05.12.2026 – Umbenennung in „Website Planer“
- **Fertig:** App, Fenster, Menüs, Builds, Plugin (Name, Einstellungsseite, Block-Titel) und Doku heißen „Website Planer“ (ZUS-11). Technische Namen bleiben, damit Projekte, Verbindungen und Seiten weiter funktionieren (D-55). Ältere Einträge unten nennen noch den alten Namen.

## 05.12.2026 – Phase 7 (normale Block-Einstellungen, Status, mehrere Websites, gleichzeitiges Bearbeiten)
- **Fertig:** Textfarbe, Hintergrund, Schriftstärke und Ausrichtung (Text), Farben und Ecken (Button), Hintergrund und Ecken (Fläche) und Ecken (Bild) sind jetzt ganz normale Gutenberg-Einstellungen. Was in WordPress geändert wird, kommt beim Laden in die App zurück (ZUS-07). Status aus der App: Entwurf, Veröffentlichen, Planen (ZUS-08). Mehrere Websites mit Auswahl, die verknüpfte Website ist vorausgewählt (ZUS-09). Warnung, wenn die Seite seit dem Laden geändert wurde; mit Plugin auch Hinweis und Sperre, wenn jemand die Seite gerade im Block-Editor offen hat (ZUS-10).
- **Grenzen (ehrlich):** Schriftgröße, Schriftart, Position und Animation bleiben beim Scrollplaner. Die Schriftstärke beim Button bleibt im Scrollplaner-CSS, weil WordPress 6.4 und neuere Versionen sie an verschiedenen Stellen speichern. Ecken sind jetzt feste px und wachsen nicht mehr mit der Breite. Farben aus der Theme-Palette kommen beim Laden nicht zurück (nur eigene Farben). Die Ausrichtung nutzt das Format, das WordPress 6.4 kennt; neuere Versionen wandeln es beim Öffnen still um.
- **Geprüft:** npm test 87/87, E2E 20/20 (6 übersprungen), echtes WordPress 6.4 lokal 6/6 (darunter: Farbe und Ausrichtung im Block-Editor geändert, in der App zurückgeladen; Status planen/veröffentlichen; Konflikt; Sperr-Route).
- **Nicht geprüft:** gegen Momos Testserver (aktuelles WordPress) aus dieser Sitzung gesperrt; folgt dort nach dem Merge.

## 04.12.2026 – Phase 5, 6 und Abschluss (Plugin, Szenen, Builds, direkte Verbindung, Sicherheit)
- **Fertig:** Mehrere Szenen pro Projekt mit Export „Alle Szenen untereinander“ (FA-65). Build-Workflow für macOS, Windows und Linux, alle drei grün, gebaute Linux-App im Workflow gestartet (FA-55). WordPress-Plugin 1.0.0 als ZIP mit Einstellungsseite (ZUS-01). Die App verbindet sich per Klick über die WordPress-Freigabe für Apps, mit Einmal-Code und Herkunftsprüfung (ZUS-02, ZUS-03). Strenger CSS-Filter im Plugin (Website und Block-Editor): nur die eigene Szene, keine @-Regeln, keine externen Quellen, kein Überdecken der Seite (ZUS-04). Sicherheit gegen echtes WordPress geprüft, auch mit einem Mitarbeiter-Konto ohne Admin-Rechte (ZUS-05).
- **Echtes WordPress:** WordPress 6.4.3 aus den Ubuntu-Paketen läuft lokal und in der CI (Job `wordpress`, `scripts/wp-lokal.sh`). Dabei gefunden und behoben: WordPress (wptexturize) zerstörte die Laufzeit im HTML-Block (`&&` → `&#038;&#038;`), die Animation lief auf echten Websites nicht. Eine zweite Sitzung hat den Test gegen Momos Testserver (aktuelles WordPress) gefahren: Blöcke gültig, Animation läuft, keine fremden Hosts. Ihre drei Sicherheitsbefunde (Seite überdecken, manipulierte Element-Schlüssel, http) sind behoben (D-48).
- **Abnahme:** `spec-pruefer` über FA-41, FA-55, FA-65, ZUS-01 bis ZUS-05: keine Fehler, Lücken geschlossen bzw. in D-48 begründet. npm test 79/79, E2E 16/16 (6 übersprungen ohne echtes WordPress bzw. ohne Build), echtes WordPress 5/5.
- **Offen:** UI-10 Planer-Familien-Optik (Vorgabe fehlt, D-41). NFA-10 signierte Builds und Auto-Update (braucht Zertifikate). Handy-Messung NFA-06.
- **Nicht geprüft:** Mac- und Windows-App nur gebaut, nicht gestartet. Der echte Rücksprung über `scrollplaner://` aus dem System-Browser (Protokoll-Anmeldung des Betriebssystems) ist nur simuliert; der Ablauf in WordPress selbst ist echt getestet. Filterung als Mitarbeiter auf Momos Server nicht prüfbar (der Proxy ersetzt die Anmeldung, alles kommt als Admin an; der Test überspringt dort mit Grund), lokal und in der CI geprüft. Auf Momos Server zweiter Lauf mit den Sicherheits-Fixes: 4 grün, 1 übersprungen, Testseiten stehen gelassen. Plugin auf WordPress 6.4 und dem aktuellen WordPress von Momos Server geprüft, nicht auf älteren Versionen.
- **Spec-Abdeckung:** `70/72 IDs haben mindestens einen Test` (fehlend: NFA-10, UI-10).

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
  - Editor `renderer/index.html` mit allen ✅-Punkten der Spec (Arbeitsfläche, Drehen, Video, Desktop/Mobil mit Raten, Timeline, Vorschau, Export/Import). (Die frühere Browser-Version ist seit D-74 entfallen.)
  - Electron-App (Menü, Projektdateien, Website-Export, WordPress-Anbindung). Linux-AppImage gebaut, die gepackte App startet.
  - `npm test`: 6/6 grün (WP-01, 02, 03, 05, 06, 07 gegen Mock-WordPress).
  - `test/e2e.js` (ohne IDs) grün unter xvfb: Drehen per Maus (89°), Testvideo eingefügt (6 s), Videozeit beim Scrollen 0/30/50/70/100 % → 0 / 5,16 / 5,95 / 5,95 / 5,95 s, verbunden mit Mock-WP, gesendet (2 PNG + 1 MP4 hochgeladen, Rest der Seite erhalten, keine `data:`/`file:`-Adressen), in WP geänderter Titel zurückgeholt, Projekt gespeichert.
  - Projekt-Vorlage ausgefüllt: Spec (67 IDs in 8 Häppchen), PROGRESS, ENTSCHEIDUNGEN, Architektur, UI-Stil, Skills, Subagents, Setup-Script.
- **Offen:** Tests mit IDs für den Editor und die App (Phase 0–3), CI, Block-Validierung in echtem WordPress (FA-41), aria-labels (UI-04), Ausbau Phase 4/5, Builds für Mac/Windows (FA-55).
- **Nicht geprüft:** echtes WordPress (nur Mock), macOS- und Windows-Builds, Verhalten auf echten Handys (Scroll-Video-Leistung), Schlüsselbund-Verschlüsselung auf Mac/Windows.
- **Spec-Abdeckung:** `Spec-Abdeckung: 6/67 IDs haben mindestens einen Test`.
