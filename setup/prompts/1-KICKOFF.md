Projekt Scrollplaner: Electron-App und Browser-Editor, die frei gestaltete, scroll-animierte Abschnitte als native Gutenberg-Blöcke nach WordPress bringt. Ziel: alle Anforderungen aus docs/spec/ (Reihenfolge laut PROGRESS.md).

So gehst du vor:
1. Lies CLAUDE.md. Lies docs/ARCHITEKTUR.md und docs/UI-STIL.md je einmal. Lies die Spec NIE komplett, nur gezielt über docs/spec/INDEX.md (Skill `spec`).
2. Aktiviere den Skill `caveman` für deine Chat-Antworten (Deutsch). Code, Kommentare, Commits und Doku schreibst du normal.
3. Prüfe die Umgebung (node_modules/electron, xvfb-run, ffmpeg; Playwright global). Fehlt etwas: `bash setup/umgebung/setup-script.sh`, sonst einzeln installieren und in ENTSCHEIDUNGEN.md eintragen (Setup-Script muss angepasst werden).
4. Arbeite auf dem Session-Branch und öffne am Ende jeder Phase einen PR gegen `main` (Momo merged). Committe und pushe nach jedem erledigten Punkt.
5. Starte jetzt den Skill `umsetzen` mit Phase 0 aus PROGRESS.md und arbeite die Phasen der Reihe nach ab, ohne mich zu fragen. Bei Unklarheiten: Spec-Standard nehmen, in ENTSCHEIDUNGEN.md eintragen, weitermachen.
6. Nutze die Subagents `tester`, `spec-pruefer`, `ui-pruefer` und `nutzer-tester` (laufen auf Sonnet) für Testläufe, Abnahmen und Screenshots, damit dein Kontext und mein Token-Budget geschont werden.
7. Arbeite sparsam: keine unnötigen Dateilesungen, kurze Testausgaben, Routine an Subagents. Halte PROGRESS.md und BERICHT.md immer so aktuell, dass eine neue Session sofort weitermachen kann.

Fertig bist du erst, wenn alle Punkte in PROGRESS.md erledigt sind, `npm run spec:abdeckung` 0 fehlende IDs meldet, alle Tests und die CI grün sind und BERICHT.md ehrlich sagt, was nicht geprüft wurde.
