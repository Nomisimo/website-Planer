# PROGRESS – Scrollplaner

Legende: `[ ]` offen · `[x]` fertig (Tests grün, committet) · `[~]` blockiert (Grund in ENTSCHEIDUNGEN.md)
Reihenfolge = Abhängigkeiten zuerst. Immer den **ersten offenen** Punkt nehmen.
Hinter `[x]` kurz notieren: Datum, Testdatei(en). Max. 1 Zeile.

**Ausgangslage:** Der Prototyp (Editor, Electron-App, WordPress-Anbindung) ist gebaut und von Hand bzw. per `test/e2e.js` geprüft
(siehe BERICHT.md). Viele Spec-IDs sind deshalb schon umgesetzt (✅ in der Spec), haben aber noch **keinen Test mit ID**.
Phase 1–3 holen diese Tests nach; Fehler, die dabei auffallen, werden behoben. Erst danach kommt neuer Funktionsumfang (Phase 4+).

## Phase 0 – Gerüst
- [x] Projekt-Grundgerüst: Electron-App, `npm test` (node --test) grün · 04.12.2026, test/wp.test.js
- [x] `scripts/spec-abdeckung.js` mit Präfixen FA, WP, NFA, UI, ZUS · 04.12.2026
- [x] WordPress-Unit-Tests mit IDs (WP-01, 02, 03, 05, 06, 07) · 04.12.2026, test/wp.test.js
- [x] Editor-Testgerüst (`test/hilfe.js`, Testzugang `window.__sp`), Rauchtest NFA-05 · 04.12.2026, test/editor.test.js
- [x] App-Testgerüst `test/e2e/app.js` + `*.test.js` mit IDs (NFA-01, FA-37, FA-50, FA-54, WP-04), `npm run test:e2e` · 04.12.2026, test/e2e/
- [x] GitHub-Actions CI (`.github/workflows/ci.yml`): Unit, Spec-Abdeckung (nur Ausgabe), E2E unter xvfb · 04.12.2026

## Phase 1 – Editor absichern (Tests nachholen)
- [x] Elemente, Verschieben, Raster, Pfeiltasten, Größe, Mindestgröße (IDs: FA-01, FA-02, FA-03) · 04.12.2026, test/editor-flaeche.test.js
- [x] Drehen per Griff und Feld, 15°-Schritte (FA-04) · 04.12.2026, test/editor-flaeche.test.js; Feld begrenzt jetzt auf −180…180
- [x] Text direkt bearbeiten, Eigenschaften-Felder wirken auf Fläche und Export (FA-05, FA-06, FA-12) · 04.12.2026, test/editor-eigenschaften.test.js; Fix: Doppelklick ging wegen Pointer-Capture ins Leere
- [x] Ebenen, Duplizieren, Löschen, Rückgängig/Wiederholen 60 Schritte, Zwischenspeicher (FA-07, FA-08, FA-09) · 04.12.2026, test/editor-verlauf.test.js
- [x] Bilder verkleinern > 1600 px, Beispiel/Leere Szene (FA-10, FA-11) · 04.12.2026, test/editor-bilder.test.js
- [x] Desktop/Mobil, Mobil raten inkl. Rechenbeispiele, von Hand platzieren, Hintergründe, Umschaltbreite (FA-20 bis FA-25) · 04.12.2026, test/editor-mobil.test.js

## Phase 2 – Timeline, Video, Export/Import absichern
- [x] Timeline, Keyframes setzen/ziehen/löschen, Werte und Übergänge, Interpolation (FA-30, FA-31, FA-32) · 04.12.2026, test/editor-timeline.test.js; Fix: Spur-Ziehen, Rauten-Ziehen und Doppelklick in die Spur gingen ins Leere
- [x] Vorlagen inkl. Ausblenden bei sichtbaren Elementen, Abspielen, Mobil-Zeitverschiebung (FA-33, FA-34, FA-35) · 04.12.2026, test/editor-vorlagen.test.js
- [x] Video-Modi und Videozeit, Vorschau mit echtem Scrollen (FA-36, FA-37) · 04.12.2026, test/editor-video.test.js (WebM), test/e2e/app.test.js (MP4); Fix: Feld „Videozeit s“ nur bei Scroll-Steuerung
- [x] Export-Aufbau, Laufzeit ES5/mehrere Szenen, Kopieren-Knopf (FA-40, FA-42, FA-46) · 04.12.2026, test/editor-export.test.js
- [x] Import Gutenberg-Code (geänderter Text, gelöschtes und neues Element) und Projektdatei, reiner Text (FA-43, FA-44, FA-47, NFA-02) · 04.12.2026, test/editor-import.test.js
- [x] Block-Validierung (FA-41) · 04.12.2026, test/blockvalidierung.test.js mit der Validierung aus `@wordpress/blocks` + Core-Blöcken (tools/blockpruefung). Fix: Video „Mit Steuerleiste“ war ungültig (`preload="metadata"`). Playground/wordpress.org in der Cloud gesperrt → Gegenprobe in echtem WP durch Momo offen (BERICHT)
- [x] Eigenständiges HTML / Website-Ordner mit `media/` (FA-45), keine externen Quellen im Export (NFA-03), reduced motion (NFA-04) · 04.12.2026, test/editor-standalone.test.js, test/e2e/app.test.js; Fix: gleiche Mediendatei nur einmal kopieren

## Phase 3 – App und WordPress absichern
- [x] Speichern/Öffnen/Speichern unter, Titel-Punkt, Schließen-Nachfrage, Menü, Datei-Doppelklick, Video als Dateipfad (FA-50 bis FA-54) · 04.12.2026, test/e2e/datei.test.js, test/e2e/app.test.js
- [x] WordPress in der App: Laden/Verknüpfen, Passwort verschlüsselt, Trennen (WP-04, WP-08), Electron-Sicherheit (NFA-01) · 04.12.2026, test/e2e/wordpress.test.js
- [x] Oberfläche: Deutsch, Breiten 860/700/400 px, Hell/Dunkel, Screenshots an `ui-pruefer` (UI-01, UI-02, UI-03) · 04.12.2026, test/editor-oberflaeche.test.js; Fix: bei genau 860 px war schon gestapelt
- [x] `aria-label` für Symbolknöpfe, Fokus überall sichtbar (UI-04) · 04.12.2026, test/editor-oberflaeche.test.js; aria-label an Rückgängig/Wiederholen/Abspielen, Projektname-Feld mit Fokusrahmen
- [x] Hinweis/Messung Scroll-Video-Leistung (NFA-06) · 04.12.2026, test/editor-video.test.js: Vorschau 60 fps (Chromium headless); Handy-Messung bleibt für Momo (BERICHT)

## Phase 4 – Ausbau Bedienung
- [x] Mehrfachauswahl (FA-60) · 04.12.2026, test/editor-ausbau.test.js
- [x] Ausrichtungshilfen (FA-61) · 04.12.2026, test/editor-ausbau.test.js
- [x] Größe ändern an gedrehten Elementen (FA-62) · 04.12.2026, test/editor-ausbau.test.js
- [x] Portable Projekte mit Medienordner (FA-63) · 04.12.2026, projekt.js, test/projekt.test.js, test/e2e/datei.test.js
- [x] Beiträge zusätzlich zu Seiten (WP-09) · 04.12.2026, test/wp.test.js, test/e2e/wordpress.test.js

## Phase 5 – Ausbau WordPress und Familie
- [~] Planer-Familien-Optik (UI-10): Vorgabe von Momo fehlt (Farben, Schrift, Logo-Stil der Planer-Familie). Bis dahin gilt docs/UI-STIL.md (D-41)
- [x] WordPress-Plugin mit eigenem Block und Live-Vorschau im Editor (FA-64) · 04.12.2026, wordpress-plugin/scrollplaner, test/plugin.test.js, test/e2e/plugin.test.js; Live-Vorschau im echten Block-Editor ungeprüft (kein WordPress in der Cloud)
- [x] Mehrere Szenen pro Projekt (FA-65) · 04.12.2026, renderer/index.html, projekt.js, test/editor-szenen.test.js, test/projekt.test.js, test/blockvalidierung.test.js, test/e2e/datei.test.js

## Phase 6 – Vollständiges Plugin, direkte Verbindung, Sicherheit (Momo, ZUSATZ.md)
- [x] Plugin 1.0.0 als ZIP, Einstellungsseite, uninstall.php (ZUS-01) · 04.12.2026, test/e2e/echtes-wp.test.js (Upload über „Plugin hochladen“ in echtem WordPress)
- [x] App verbindet sich direkt über die WordPress-Freigabe (ZUS-02, ZUS-03) · 04.12.2026, verbinden.js, test/verbinden.test.js, test/e2e/echtes-wp.test.js
- [x] Strenger CSS-Filter, Schutz gegen Autoren ohne Admin-Rechte (ZUS-04) · 04.12.2026, test/plugin.test.js
- [x] Sicherheit gegen echtes WordPress getestet, Mitarbeiter-Konto (ZUS-05) · 04.12.2026, scripts/wp-lokal.sh, CI-Job `wordpress`
- [x] Dark Mode: Erscheinungsbild wie System / Hell / Dunkel, Werkzeugleiste und Menü Ansicht (ZUS-06) · 04.12.2026, test/editor-darkmode.test.js, test/e2e/app.test.js
- [~] Test auf Momos Testserver (aktuelle WordPress-Version): Netz aus dieser Sitzung gesperrt (D-45)

## Phase 7 – Normale Block-Einstellungen, Status, mehrere Websites, gleichzeitiges Bearbeiten (Momo, ZUSATZ.md)
- [x] ZUS-07 Native Block-Einstellungen (Farbe, Hintergrund, Stärke, Ausrichtung, Ecken) · 05.12.2026, test/blockvalidierung.test.js, test/editor-stile.test.js, test/e2e/echtes-wp.test.js (WordPress 6.4)
- [x] ZUS-08 Status setzen: Entwurf, Veröffentlichen, Planen · 05.12.2026, test/wp.test.js, test/e2e/wordpress.test.js, test/e2e/echtes-wp.test.js
- [x] ZUS-09 Mehrere Websites · 05.12.2026, test/e2e/wordpress.test.js
- [x] ZUS-10 Warnung bei Änderungen seit dem Laden, Sperre über das Plugin · 05.12.2026, test/wp.test.js, test/plugin.test.js, test/e2e/wordpress.test.js, test/e2e/echtes-wp.test.js

- [x] ZUS-11 Umbenennung in „Website Planer“ · 05.12.2026, test/build.test.js

## Phase 8 – Szene anheften, ganze Seite in der App (Momo, ZUSATZ.md)
- [x] ZUS-12 Szene anheften · 05.12.2026, test/editor-anheften.test.js, test/blockvalidierung.test.js, test/e2e/echtes-wp.test.js (WordPress 6.4, Theme)
- [x] ZUS-13 Ganze Seite in der App, normale Blöcke ohne Szene · 05.12.2026, test/editor-seite.test.js, test/blockvalidierung.test.js, test/e2e/wordpress.test.js, test/e2e/echtes-wp.test.js
- [x] ZUS-14 Timeline-Bedienung: Rahmen folgt, Ziehen ändert den Keyframe · 05.12.2026, test/editor-keyframe-ziehen.test.js
- [x] ZUS-15 Tour durch die App · 05.12.2026, test/editor-tour.test.js
- [x] ZUS-16 Update-Hinweis und „Was ist neu?“ · 05.12.2026, test/update.test.js, test/e2e/app.test.js
- [x] ZUS-17 Gruppen · 05.12.2026, test/editor-gruppen.test.js
- [x] ZUS-18 Zoom für Fläche, Timeline, Vorschau · 05.12.2026, test/editor-zoom.test.js
- [x] ZUS-19 Keyframes einrasten, mehrere wählen · 05.12.2026, test/editor-keyframes-mehrere.test.js
- [x] ZUS-20 Element im Bildschirm anheften (Keyframe A bis B) · 05.12.2026, test/editor-element-anheften.test.js; SVG-Import wird als Gruppe angelegt (test/svgimport.test.js)
- [x] ZUS-21 Keyframes zeigen und setzen die direkte Lage · 05.12.2026, test/editor-keyframe-direkt.test.js
- [x] ZUS-22 Timeline in px ab Szenenanfang · 05.12.2026, test/editor-timeline-px.test.js
- [x] ZUS-23 Am Rand festhalten (links, rechts, mitwachsen) · 05.12.2026, test/editor-timeline-px.test.js
- [x] ZUS-24 Neue Seite ohne Inhalte der geladenen Seite · 05.12.2026, test/editor-neue-seite.test.js
- [x] ZUS-25 Fertig abspielen · 05.12.2026, test/editor-abspielen.test.js
- [x] ZUS-26 Nur einmal abspielen · 05.12.2026, test/editor-abspielen.test.js
- [x] ZUS-27 Gruppen mit eigener Animation · 05.12.2026, test/editor-gruppen-animation.test.js, test/editor-gruppen.test.js
- [x] ZUS-28 Schritte im Block-Editor · 05.12.2026, test/plugin-schritte.test.js
- [x] ZUS-29 Tempo beim Fertigabspielen, Einstellungen je Szene · 05.12.2026, test/editor-abspielen.test.js
- [x] ZUS-30 bis ZUS-34 Bedienung (Mehrfachauswahl Timeline, Rahmen, Zoom 1 %, nicht markierbar, Vorschau ganze Seite, ziehbare Bereiche) · 05.12.2026, test/editor-bedienung2.test.js
- [x] ZUS-35 Rechtsklick-Menü und „/“-Befehl · 05.12.2026, test/editor-einfuegen.test.js
- [x] ZUS-36 Gruppen in der Timeline einklappbar · 05.12.2026, test/editor-timeline-gruppen.test.js
- [x] ZUS-37 Alle Core-Blöcke mit eingebautem Gutenberg-Editor (nur Desktop-App), eigene Blöcke darin · 05.12.2026, test/editor-alle-bloecke.test.js, test/e2e/wordpress.test.js, test/e2e/echtes-wp.test.js (WordPress 7.1, 66 Blöcke gültig)
- [x] Release 0.0.1-beta-1: Version, Release-Schritt im Build-Workflow (Pre-Release mit allen Builds und Plugin-ZIP) · 05.12.2026

## Phase X – Abschluss
- [x] Build-Workflow GitHub Actions: macOS dmg/zip, Windows nsis/portable, Linux AppImage als Artefakte (FA-55) · 04.12.2026, .github/workflows/build.yml, test/build.test.js, test/e2e/build.test.js (gebaute Linux-App gestartet); macOS/Windows nur in CI gebaut, nicht von Hand gestartet
- [x] Alle Suiten grün, Endabnahme (`spec-pruefer` über die neuen IDs, Befunde behoben, D-48) · 04.12.2026
- [x] README und LIESMICH.md vollständig, BERICHT.md final · 04.12.2026; Browser-Version (Artifact): Momo gefragt
- [~] Signierte Builds und Auto-Update (NFA-10): braucht Zertifikate (Apple Developer ID, Windows-Codesignatur) von Momo
- [x] ZUS-38 Klick trifft das sichtbare Element · 06.12.2026, test/editor-sichtbar.test.js
- [x] ZUS-39 Standard-Übergang linear · 06.12.2026, test/editor-kurven.test.js
- [x] ZUS-40 Videos laufen ohne Videozeit-Keyframes mit dem Scroll · 06.12.2026, test/editor-video.test.js
- [x] ZUS-43 Kurven-Editor mit Presets und Griffen · 06.12.2026, test/editor-kurven.test.js
- [x] ZUS-44 Abspielkopf ohne Neuaufbau der Fläche · 06.12.2026, test/editor-sichtbar.test.js
- [x] ZUS-41 Lineal (Umschalt+Cmd/Strg+R) und Hilfslinien mit Einrasten · 06.12.2026, test/editor-lineal.test.js
- [x] ZUS-42 Leerer Bildrahmen, Bild hineinziehen oder hineinklicken · 06.12.2026, test/editor-bildrahmen.test.js
- [x] ZUS-45 Eigene Keyframes je Block im Block-Editor (Plugin-Block scrollplaner/animation) · 06.12.2026, test/editor-block-animation.test.js
- [x] ZUS-46 Ebenen-Manager im Block-Editor (alle Blöcke, umbenennen, einklappen) · 06.12.2026, test/editor-block-animation.test.js
- [x] ZUS-47 Blöcke bauen als freie Fläche (ziehen, Griffe, Anordnung Frei, Plugin 1.6.0) · 06.12.2026, test/bloecke-frei.test.js, test/bausteine.test.js
- [x] ZUS-48 Kurven-Spur unter der Keyframe-Spur mit Griffen und Presets per Rechtsklick · 06.12.2026, test/editor-kurvenspur.test.js
- [x] ZUS-49 Keyframe-Timeline je Teil in Blöcke bauen, Laufzeit im Plugin · 06.12.2026, test/bloecke-keyframes.test.js, test/bausteine.test.js
- [x] ZUS-50 SVG-Pfad zeichnen per Keyframe (Editor, Export, Laufzeit, Laden) · 06.12.2026, test/editor-pfad-zeichnen.test.js
- [x] ZUS-51 Video per Scroll ohne Sprung-Stau · 06.12.2026, test/editor-video.test.js
- [x] ZUS-52 Startbildschirm mit Seiten und Szenen, Auswahl nach Seite, Vorschau merkt sich alle Szenen · 06.12.2026, test/editor-start.test.js, test/e2e/start.test.js
- [x] ZUS-53 SVG-Teile mit „Pfad zeichnen“ in „Blöcke bauen“ und im Plugin · 06.12.2026, test/bloecke-svg.test.js, test/bausteine.test.js
- [x] ZUS-54 WordPress-Blöcke als freie Elemente in Szenen · 06.12.2026, test/editor-block-element.test.js, test/blockvalidierung.test.js
- [x] ZUS-55 Schalter Frei/Fluss je Abschnitt mit Umwandlung · 06.12.2026, test/editor-modus.test.js
- [x] ZUS-56 Ruhige obere Leiste · 06.12.2026, test/editor-leiste.test.js
- [x] ZUS-57 Animationsgruppen · 06.12.2026, test/editor-animgruppe.test.js
- [x] ZUS-58 Native Kontextmenüs · 06.12.2026, test/e2e/kontextmenue.test.js
- [x] ZUS-59 bis ZUS-78 Feedback Beta 8 (Keyframes nur mit K, Einheiten, Ausrichten, Ebenen, verschachtelte Gruppen, Bilder, SVG-Farben, Pfad zeichnen für Flächen, Block-Editor offline) · 06.12.2026, test/editor-beta9.test.js
- [x] ZUS-86 Seite aus WordPress im Block-Editor wie auf der Website · 07.12.2026, test/editor-seite-wie-website.test.js, test/wp-stile.test.js, test/e2e/echtes-wp-seite.test.js (Testserver, Twenty Twenty-Five)
- [x] ZUS-87 Unveränderte Blöcke beim Speichern Zeichen für Zeichen gleich, Bild aus WordPress 7.1 gültig · 07.12.2026, test/editor-seite-wie-website.test.js, test/e2e/echtes-wp-seite.test.js
- [x] ZUS-88 Block-Editor im Dark Mode dunkel und lesbar · 07.12.2026, test/editor-seite-wie-website.test.js
- [x] ZUS-89 Ein Editor im App-Stil (keine Gutenberg-Oberfläche auf der Fläche, Einfügen über die App) · 07.12.2026, test/editor-seite-wie-website.test.js
- [x] ZUS-100 Pfad zeichnen mit echter Länge (Safari) und durch den Plugin-CSS-Filter · 07.12.2026, test/pfad-laenge.test.js, test/bloecke-svg.test.js
- [x] ZUS-101 Fensterhöhe per lvh/svh, Adressleiste ohne Springen · 07.12.2026, test/fensterhoehe.test.js
- [x] ZUS-102 Safari-Job in der CI (WebKit, iPhone-Profil, Vergleich mit Chromium, Bilder) · 07.12.2026, test/safari/safari.test.js
- [x] ZUS-103 Browser-Animation per ViewTimeline mit Rückfall auf die eigene Laufzeit · 07.12.2026, test/browser-animation.test.js, test/safari/safari.test.js
- [x] ZUS-104 Nachrücken, wenn Text auf der Website mehr Platz braucht · 07.12.2026, test/nachruecken.test.js
- [x] ZUS-105 Tablet-Ansicht automatisch aus Desktop, eigene Lage nur nach Änderung von Hand · 07.12.2026, test/tablet.test.js, test/editor-mobil.test.js
- [x] ZUS-106 Keyframe-Panel graut unveränderte Werte aus (Element und Gruppe) · 08.12.2026, test/editor-keyframe-grau.test.js
- [x] ZUS-107 Andocken an ID/Klasse der Website, live gemessen, mit Übergabe · 08.12.2026, test/andocken.test.js
- [x] ZUS-109 Text aus Fläche oder Bild ausstanzen (SVG-Maske, Editor und Website) · 08.12.2026, test/editor-ausstanzen.test.js, test/safari/safari.test.js
- [x] ZUS-110 Verläufe (linear/radial, transparent) für Flächen, Text, Buttons und Bild-Overlay mit Vorschau, Schatten, Weichzeichner, animierbar · 08.12.2026, test/editor-verlauf-effekte.test.js
- [x] ZUS-131 bis ZUS-134 Blöcke wie Szenen bauen, als WordPress-Block, im Scroll-Editor einfügen, Inhalte je Einsatz, eigenes Fenster · 08.12.2026, test/bloecke-wie-szene.test.js, test/e2e/bloecke-fenster.test.js, echtes WordPress (test.dastutlan.de)
