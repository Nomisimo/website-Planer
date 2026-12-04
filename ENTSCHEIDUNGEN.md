# ENTSCHEIDUNGEN

Jede Annahme, Abweichung von der Spec oder offene Frage. Format:
`D-xx | Datum | Thema | Entscheidung | Grund | betroffene IDs | von (Momo/Claude)`
Momo prüft diese Liste. Claude ändert getroffene Einträge von Momo nie, sondern ergänzt neue.

## Vom Auftraggeber festgelegt (Setup 04.12.2026, aus dem Chat mit Momo)
- D-01 | 04.12.2026 | Produkt | Website-Editor mit freiem Verschieben wie Illustrator/InDesign („nicht so komplex“): Texte, Farbblöcke, Bilder | Wunsch Momo | FA-01…12 | Momo
- D-02 | 04.12.2026 | Animation | Timeline für Scroll-Animationseffekte mit Keyframes | Wunsch Momo | FA-30…37 | Momo
- D-03 | 04.12.2026 | Responsive | Zwei Breiten (PC und Mobil); das Programm rät, wie verschoben werden soll | Wunsch Momo | FA-20…25 | Momo
- D-04 | 04.12.2026 | WordPress | Ergebnis ist HTML/CSS, das in Gutenberg funktioniert; Texte, Bilder usw. werden im **nativen** WordPress-Editor bearbeitet; Import und Export zwischen App und WordPress, tägliches Anpassen in WordPress | Wunsch Momo | FA-40…47, WP-* | Momo
- D-05 | 04.12.2026 | Plattform | Electron-App, Teil der „Planer Family“ | Wunsch Momo | FA-50…55, UI-10 | Momo
- D-06 | 04.12.2026 | Funktionen | Drehen mit der Maus für Bilder usw.; Videos mit Zeitstempel, gesteuert durch Scrollen | Wunsch Momo | FA-04, FA-36 | Momo
- D-07 | 04.12.2026 | Offline | Muss offline als Datei laufen | Wunsch Momo | NFA-05 | Momo
- D-08 | 04.12.2026 | Autonomie | Bei Unklarheit Spec-Standard nehmen, hier eintragen, weiterarbeiten | Vorlage | – | Momo
- D-09 | 04.12.2026 | Kosten | Möglichst kostenlos: keine kostenpflichtigen Plugins oder Bibliotheken nötig | abgeleitet aus Momos Frage „Ist die fertige Version kostenlos?“ | FA-42 | Momo

## Offene Punkte der Spec – Standard bis Momo entscheidet
- D-10 | 04.12.2026 | Planer-Familie | Gemeinsame Optik unbekannt → eigener Stil laut docs/UI-STIL.md | keine Vorgabe | UI-10 | Claude
- D-11 | 04.12.2026 | Build-Plattform | Momo nutzt vermutlich macOS → Mac-Build zuerst prüfen; alle drei Systeme per CI | Annahme | FA-55 | Claude

## Während der Umsetzung (Prototyp-Phase)
- D-12 | 04.12.2026 | Editor-Form | Editor als **eine HTML-Datei ohne Abhängigkeiten**, damit er auch als claude.ai-Artifact und offline läuft | D-07, Browser-Version | NFA-05 | Claude
- D-13 | 04.12.2026 | Export | Inhalte als Core-Blöcke nur mit `className`; Layout/Animation in `wp:html` (CSS + JSON + Laufzeit) | Block-Validierung, native Bearbeitung (D-04) | FA-40, FA-41 | Claude
- D-14 | 04.12.2026 | Laufzeit | Eigene kleine Laufzeit statt GSAP | kostenlos (D-09), DSGVO, keine Ladefragen | FA-42, NFA-03 | Claude
- D-15 | 04.12.2026 | Maße | Desktop 1280, Mobil 390, Umschalten unter 768 px, Fensterhöhe angenommen 800/760 | gängige Breiten | FA-20, FA-25 | Claude
- D-16 | 04.12.2026 | Zeitachse | Timeline = Scroll-Fortschritt der ganzen Szene (0 = Oberkante oben, 100 = Unterkante unten), nicht je Element | einfach verständlich, eine Achse für alles | FA-30 | Claude
- D-17 | 04.12.2026 | Mobil-Zeit | Mobil werden Keyframe-Zeiten automatisch verschoben und Bewegungen auf 60 % verkleinert, gespeichert wird nur Desktop | „Programm rät“ (D-03) auch für Animation | FA-35 | Claude
- D-18 | 04.12.2026 | Import | Texte nur als reiner Text (Formatierung aus WP geht verloren) | Sicherheit gegen eingeschleustes HTML | FA-47, NFA-02 | Claude
- D-19 | 04.12.2026 | WordPress-Zugang | REST-API mit Anwendungspasswort statt eigenem Plugin | in WP eingebaut, kein Plugin nötig | WP-01 | Claude
- D-20 | 04.12.2026 | Medien | SVG vor Upload zu PNG; Videos bleiben Dateipfade bis zum Upload | WP lehnt SVG ab; Projektdatei klein | WP-07, FA-54 | Claude
- D-21 | 04.12.2026 | Rechte | Kunde braucht Administrator (Script im `wp:html` erfordert `unfiltered_html`) | WordPress-Standard | FA-40, FA-64 | Claude
- D-22 | 04.12.2026 | Repo | Prototyp-Stand (Branch `claude/scrollplaner-app`) mit der Projekt-Vorlage (PR 1) zusammengeführt; ausführliche Technik in docs/ARCHITEKTUR.md | Vorlage verlangt kurze CLAUDE.md | – | Claude
- D-23 | 04.12.2026 | Tests | Editor stellt `window.__sp` bereit (Getter auf Zustand + vorhandene Funktionen, keine eigene Logik), damit Tests Modell und Export prüfen können, ohne die Datei aufzuteilen | D-12 bleibt (eine Datei) | NFA-05 | Claude
- D-24 | 04.12.2026 | Umgebung | `npm ci` hat in der Cloud-Session das Electron-Binary nicht geladen (`node_modules/electron/dist` fehlte); `node node_modules/electron/install.js` holt es nach. Setup-Script macht das jetzt als Rückfall | Umgebung | – | Claude
- D-25 | 04.12.2026 | Tests | Playwright wird über `test/hilfe.js` lokal oder global (`npm root -g`) gefunden; kein Paket im Repo. In der CI wird es global installiert | „nichts nachinstallieren“ lokal, CI braucht es | NFA-05 | Claude
- D-26 | 04.12.2026 | Drehung | Feld „Drehung °“ rechnet Werte außerhalb −180…180 um (200 → −160), wie der Drehgriff; 180 bleibt 180 | Spec nennt nur den Wertebereich | FA-04 | Claude
- D-27 | 04.12.2026 | Mobil raten | Genauere Regeln zu FA-21 (aus dem Prototyp, so beibehalten): Reihe = vertikale Überlappung von mehr als 16 px; Spalte = `round(x/160)`; Abstand innerhalb einer Spalte 0,6 × Original (12–40 px), sonst 24 px; Kopfabstand halber Abstand zur Oberkante (24–72 px, mit Hintergrund mind. 48 px); jede Fläche, die kein Hintergrund ist, wird auf 60 % verkleinert (höchstens 350 px breit) | Spec nennt nur Grundsätze; Werte haben sich im Beispiel bewährt | FA-21 | Claude
- D-28 | 04.12.2026 | Editor | Neue Elemente werden um 24 px versetzt, wenn an der Einfügestelle schon eins liegt; Hinweistext unter der Fläche passt sich an Beispiel/Leere Szene an; leere Szene erklärt Mobil-Höhe und Mobil-Anordnung in Worten | Nutzertest „neuling“ | FA-01, FA-11, FA-12 | Claude
- D-29 | 04.12.2026 | Export | „Nur className“ (FA-40) heißt: keine Gestaltungs-Attribute. `level` bei Überschriften und `layout:{type:'default'}` bei Gruppen gehören zum Core-Block und bleiben | Block-Validierung, H1/H3 | FA-40 | Claude
- D-30 | 04.12.2026 | Block-Validierung | FA-41 wird mit derselben Validierung geprüft, die der Block-Editor nutzt (`@wordpress/blocks` 17.3 + `@wordpress/block-library` 12.3 in jsdom, eigener Ordner `tools/blockpruefung`, nicht in der App). WordPress Playground braucht wordpress.org, das ist in der Cloud gesperrt. Ein Durchlauf in echtem WordPress bleibt für Momo | Proxy sperrt wordpress.org; Validator ist der echte Code | FA-41 | Claude
- D-31 | 04.12.2026 | Export | Video „Mit Steuerleiste“ ohne `preload="metadata"` (Standard von core/video, sonst ungültiger Block) | Block-Validierung | FA-36, FA-41 | Claude
- D-32 | 04.12.2026 | Schrift Editor | Die Editor-Oberfläche lädt Instrument Sans von Google Fonts (UI-STIL), Rückfall system-ui. Gilt nur für den Editor, nicht für den Export (NFA-03). Offline läuft der Editor mit Systemschrift. Ob die Schrift lokal eingebettet werden soll, klärt UI-10 (Familien-Optik) | UI-STIL schreibt es vor | NFA-03, UI-10 | Claude
- D-33 | 04.12.2026 | Oberfläche | Nach UI-Prüfung: Knöpfe in 2er/3er-Rastern brechen um statt abgeschnitten zu werden, Eigenschaften beginnen bei neuer Auswahl oben, Rot im Dunkelmodus heller (#ff7a66, AA), Logo mit Rand, Feld „Höhe (automatisch)“. Offen gelassen (Kosmetik): Etikett „Bildschirm bei …“ kann den Drehgriff überdecken; gestapelte Timeline zeigt nur ca. 5 Zeilen (scrollt in sich) | ui-pruefer | UI-02, UI-03 | Claude
- D-34 | 04.12.2026 | Passwort | Ohne Schlüsselbund (`safeStorage.isEncryptionAvailable()` falsch, z. B. Linux ohne Keyring) wird das Anwendungspasswort nicht gespeichert, nur im Speicher gehalten, bis die App schließt; Hinweis im WordPress-Dialog | Spec verlangt verschlüsselt, base64 ist keine Verschlüsselung | WP-08 | Claude
- D-35 | 04.12.2026 | Mehrfachauswahl | Umschalt+Klick nimmt dazu/heraus, Rahmen ab leerer Stelle wählt alle berührten Elemente, Esc hebt auf. Eigenschaften zeigen bei mehreren nur Duplizieren/Löschen; Drehen und Größe gelten nur für ein Element | einfach halten | FA-60 | Claude
- D-36 | 04.12.2026 | Hilfslinien | Nur beim Verschieben (nicht bei Größe), Fangbereich 6 Bildschirm-px, Ziele: Kanten und Mitten aller anderen Elemente und der Fläche (links/Mitte/rechts, oben/Mitte/unten); Hilfslinie hat Vorrang vor dem 8-px-Raster, Alt schaltet beides ab | übliches Verhalten in Layout-Programmen | FA-61 | Claude
- D-37 | 04.12.2026 | Gedrehte Größe | Bei gedrehten Elementen kein 8-px-Raster beim Größe ändern (Raster gilt im ungedrehten System nicht sinnvoll) | FA-62 | Claude
- D-38 | 04.12.2026 | Portable Projekte | Auch eingebettete Bilder (`data:`) werden beim Speichern als Datei in den Medienordner geschrieben (Projektdatei bleibt klein). Dateinamen aus Alternativtext bzw. Originalname, bereinigt. Fehlende Quelldateien bleiben als Adresse stehen. Relative Pfade, die aus dem Projektordner führen, werden nicht aufgelöst | FA-63, Sicherheit | FA-63 | Claude
- D-39 | 04.12.2026 | Beiträge | Umschalter „Seiten | Beiträge“ im WordPress-Dialog; „Als neuen Entwurf anlegen“ legt die gerade gewählte Art an; die Verknüpfung merkt sich die Art (`doc.wp.type`) | WP-09 | WP-09 | Claude
- D-40 | 04.12.2026 | Nach Abnahme Phase 4 | Medienordner überschreibt nie eine andere Datei, gleicher Inhalt wird wiederverwendet (kein Wachsen bei erneutem Speichern). Bewusst nicht gebaut (über die Spec hinaus): Gruppe drehen/skalieren, Ausrichten-Knöpfe; Rahmenauswahl rechnet mit der ungedrehten Box; Auswahlrahmen zeigt die Grundposition, nicht die animierte | Spec FA-60 nennt nur verschieben/löschen/duplizieren | FA-60, FA-63 | Claude
- D-41 | 04.12.2026 | UI-10 | Planer-Familien-Optik blockiert: Vorgabe (Farben, Schrift, Logo, Beispiel Netzwerkplaner) fehlt und liegt nicht im Repo. Punkt `[~]`, Momo gefragt. Bis dahin docs/UI-STIL.md | Spec: [ENTSCHEIDUNG] | UI-10 | Claude
- D-42 | 04.12.2026 | Plugin | Dynamischer Block `scrollplaner/szene` mit InnerBlocks: Inhalte bleiben Core-Blöcke, CSS/Daten als Attribute, Stil+Daten+Laufzeit gibt PHP aus (kein unfiltered_html). CSS wird serverseitig bereinigt (keine Tags, kein @import, kein url()). Editor-Skript ohne Build (wp.*-Globals), passend zu „kein Build-Schritt“. Die App nutzt das Plugin automatisch, wenn der Block-Typ registriert ist | FA-64, NFA-02, NFA-03 | FA-64 | Claude
- D-43 | 04.12.2026 | Mehrere Szenen | Projektdatei v2 `{app, v:2, cur, scenes:[…]}`; v1 `{doc}` wird weiter gelesen. Szenenwahl in der Werkzeugleiste (Liste erst ab 2 Szenen), Verschieben/Löschen in der Seitenleiste (Löschen zweistufig, letzte Szene bleibt). Rückgängig gilt je Szene, beim Wechsel beginnt der Verlauf neu. WordPress-Senden bleibt je Szene (eigene Verknüpfung); Export-Dialog hat „Alle Szenen untereinander“, Website-Export enthält bei mehreren Szenen immer alle | FA-65 | FA-65 | Claude
