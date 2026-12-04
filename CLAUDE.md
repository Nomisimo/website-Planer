# {{PROJEKT}} – Projektregeln

<!-- VORLAGE: Alles in {{…}} und jede Zeile mit TODO ersetzen. Kurz halten (unter ~60 Zeilen), Claude liest diese Datei in jeder Session. -->

TODO: In 1–2 Sätzen: Was wird gebaut, für wen, wozu?
Ziel: **alle** Anforderungen aus `docs/spec/` gebaut, getestet, fehlerfrei.

## Repos (alle in dieser Session)
- `{{HAUPT_REPO}}` – TODO: Inhalt. **Hier liegen PROGRESS.md, ENTSCHEIDUNGEN.md, BERICHT.md, docs/.**
- TODO: weitere Repos (oder Zeile löschen, wenn es nur eins gibt).

## Pflicht-Lektüre (nur bei Bedarf, nie alles auf einmal)
- `docs/spec/INDEX.md` → welche Spec-Datei welche IDs enthält. **Nur die nötige Datei lesen. Nie die Original-PDF.**
- `docs/ARCHITEKTUR.md` → Stack, Ordner, Schnittstellen, Tests, Betrieb.
- `docs/UI-STIL.md` → Designsprache der Oberfläche.
- `PROGRESS.md` → nächster offener Punkt. `ENTSCHEIDUNGEN.md` → getroffene Annahmen.

## Kernentscheidungen (fest)
<!-- Nur was Claude nie selbst ändern soll. Beispiele: -->
- TODO: Stack (z. B. „Node 22 + React 18 + esbuild, Plain JS + JSDoc, kein TypeScript“).
- TODO: Hosting/Betrieb (z. B. „statische Website auf …“, „ein zentraler Server mit PostgreSQL“).
- Tests: TODO (z. B. `node --test`; E2E mit Playwright, vorinstallierter Browser, nichts nachladen).
- TODO: Fachliche Festlegungen (z. B. Geld als Integer-Cent, Zeitzone Europe/Berlin, Anzeige TT.MM.JJJJ).
- UI-Sprache Deutsch, Du-Form, Fehlertext = Ursache + nächster Schritt.

## Arbeitsweise (autonom)
- Skill `umsetzen` = Arbeitsschleife. Folge ihr ohne Rückfrage, Punkt für Punkt aus PROGRESS.md.
- Unklar oder `[ENTSCHEIDUNG]`? Spec-Standard nehmen, in ENTSCHEIDUNGEN.md eintragen, weitermachen. **Nicht anhalten, um zu fragen.**
- Blockiert (z. B. Netz, Hardware, fehlender Zugang)? Eintragen, Punkt als `[~]` markieren, nächsten Punkt nehmen.
- Fertig erst, wenn: alle Punkte `[x]`, `npm run spec:abdeckung` meldet 0 fehlende IDs, alle Tests grün, **GitHub-CI grün** (nach jedem Push `gh run list -R {{GITHUB_USER}}/<Repo> -L 3` prüfen; rot → Log ansehen, beheben), README vollständig, BERICHT.md ehrlich aktualisiert.
- Jeder Test trägt die Spec-ID im Namen: `test("{{ID_BEISPIEL}} …", …)`.
- Commit nach jedem erledigten Punkt, je betroffenem Repo. Nachricht: `feat(<ID>): …` / `fix(<ID>): …`. Push auf den Session-Branch.

## Token sparen (Wochenlimit!)
- Chat-Antworten: Skill `caveman` ist Standard. Code, Kommentare, Commits, Doku: normales Deutsch.
- Datei nicht erneut lesen, die du gerade geschrieben hast. Mit `rg -n` suchen, gezielt Zeilenbereiche lesen.
- Testausgabe kurz: `npm test 2>&1 | tail -n 40`. Nur Fehler genauer ansehen.
- Routinearbeit an Subagents (Modell sonnet): `tester` (Suiten laufen lassen), `ui-pruefer` (Screenshots), `spec-pruefer` (unabhängige Abnahme je Phase), `nutzer-tester` (freies Ausprobieren als Persona). Kernlogik selbst schreiben.
- Keine neuen Pakete ohne Grund. Keine großen Downloads.
- Nach jeder Phase: PROGRESS.md aktuell, dann `/compact`.

## Befehle
- `npm test` – TODO: was läuft (Unit, API …) und was vorher laufen muss
- `npm run e2e` – TODO
- `npm run spec:abdeckung` – vergleicht Test-IDs mit docs/spec/INDEX.md + ZUSATZ.md
- `npm run dev` – TODO
