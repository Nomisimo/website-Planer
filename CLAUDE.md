# Website Planer – Projektregeln

Desktop-App (Electron) für Momo: Webseiten-Abschnitte frei gestalten (Text, Bild, Video, Fläche, Button),
per Keyframe-Timeline beim Scrollen animieren und als **native Gutenberg-Blöcke** nach WordPress bringen, wo die Inhalte im Alltag gepflegt werden. Teil der Planer-App-Familie.
Ziel: **alle** Anforderungen aus `docs/spec/` gebaut, getestet, fehlerfrei.

## Repos (alle in dieser Session)
- `Nomisimo/website-Planer`: die ganze App (Editor, Electron, WordPress-Anbindung, Tests). **Hier liegen PROGRESS.md, ENTSCHEIDUNGEN.md, BERICHT.md, docs/.**

## Pflicht-Lektüre (nur bei Bedarf, nie alles auf einmal)
- `docs/spec/INDEX.md` → welche Spec-Datei welche IDs enthält. **Nur die nötige Datei lesen.**
- `docs/ARCHITEKTUR.md` → Datenmodell, Export-Format, Electron, WordPress, Tests. **Vor jeder Änderung an Export/Import lesen.**
- `docs/UI-STIL.md` → Designsprache des Editors.
- `docs/PLUGIN-REGELN.md` → **Pflicht vor jeder Änderung am WordPress-Plugin** (Sicherheit, WPCS, i18n, Plugin Check).
- `PROGRESS.md` → nächster offener Punkt. `ENTSCHEIDUNGEN.md` → getroffene Annahmen.

## Kernentscheidungen (fest)
- Stack: Node 22, Electron 45.6.1, electron-builder 26.18.0. Plain JS, **kein Framework, kein Build-Schritt, kein TypeScript**.
- Der Editor ist **eine Datei** `renderer/index.html` (nur Desktop-App; die Browser-Version entfällt, D-74). Electron-Funktionen nur hinter `NB` (= `window.planer`).
- Export: Core-Blöcke tragen `className` und nur die normalen Block-Einstellungen (Farbe, Hintergrund, Schriftstärke, Ausrichtung, Ecken; ZUS-07, D-51), exakt wie Gutenberg sie speichert. Layout, Schriftgröße, Animation stehen im `wp:html`-Block (CSS + JSON + Laufzeit). Jede Änderung mit `tools/blockpruefung` und echtem WordPress prüfen, sonst bricht die Block-Validierung.
- Laufzeit `plInterp`/`plRun` wird per `toString()` exportiert: ES5, in sich geschlossen, keine externen Bibliotheken.
- Inhalte aus WordPress/Dateien sind Text, nie HTML (`esc()`, `cleanDoc()`). Keine externen Dienste im Export (DSGVO).
- Tests: `node --test` (Unit, Mock-WordPress), Ende-zu-Ende mit Playwright (`_electron`, vorinstallierter Chromium, `xvfb-run`). Nichts nachinstallieren.
- UI-Sprache Deutsch, Du-Form, Satzschreibweise, keine Emojis, „35 %“. Fehlertext = Ursache + nächster Schritt.

## Arbeitsweise (autonom)
- Skill `umsetzen` = Arbeitsschleife. Folge ihr ohne Rückfrage, Punkt für Punkt aus PROGRESS.md.
- Unklar oder `[ENTSCHEIDUNG]`? Spec-Standard nehmen, in ENTSCHEIDUNGEN.md eintragen, weitermachen. **Nicht anhalten, um zu fragen.**
- Blockiert (z. B. Netz, Mac/Windows-Build, echtes WordPress)? Eintragen, Punkt als `[~]` markieren, nächsten Punkt nehmen.
- Fertig erst, wenn: alle Punkte `[x]`, `npm run spec:abdeckung` meldet 0 fehlende IDs, alle Tests grün, **GitHub-CI grün** (nach jedem Push `gh run list -R Nomisimo/website-planer -L 3` prüfen; rot → Log ansehen, beheben), README vollständig, BERICHT.md ehrlich aktualisiert.
- Jeder Test trägt die Spec-ID im Namen: `test("FA-21 Mobil-Layout stapelt Reihen …", …)`.
- Commit nach jedem erledigten Punkt. Nachricht: `feat(<ID>): …` / `fix(<ID>): …`. Push auf den Session-Branch.

## Token sparen (Wochenlimit!)
- Chat-Antworten: Skill `caveman` ist Standard. Code, Kommentare, Commits, Doku: normales Deutsch.
- `renderer/index.html` ist groß (~75 KB): mit `rg -n` suchen, gezielt Zeilenbereiche lesen, nie ganz.
- Testausgabe kurz: `npm test 2>&1 | tail -n 40`. Nur Fehler genauer ansehen.
- Routinearbeit an Subagents (Modell sonnet): `tester`, `ui-pruefer`, `spec-pruefer`, `nutzer-tester`. Kernlogik selbst schreiben.
- Keine neuen Pakete ohne Grund. Nach jeder Phase: PROGRESS.md aktuell, dann `/compact`.

## Befehle
- `npm install`: einmalig (lädt Electron, ~110 MB)
- `npm start`: App starten (in der Cloud nur mit `xvfb-run -a`)
- `npm test`: Unit-Tests `test/**/*.test.js` (WordPress gegen `test/mockwp.js`, kein Netz nötig)
- `xvfb-run -a npm run test:e2e`: echte App + Mock-WordPress (braucht ffmpeg für das Testvideo)
- `npm run test:safari`: Export-Seiten in WebKit (iPhone-Profil) gegen Chromium; WebKit gibt es nur in der CI (Job `safari`), lokal übersprungen. `SAFARI_ENGINE=chromium` prüft die Testlogik.
- `npm run spec:abdeckung`: vergleicht Test-IDs mit docs/spec/INDEX.md + ZUSATZ.md
- `npm run dist:mac | dist:win | dist:linux`: Builds, jeweils nur auf dem eigenen System (in CI)
