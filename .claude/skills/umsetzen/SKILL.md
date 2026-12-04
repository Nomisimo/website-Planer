---
name: umsetzen
description: Autonome Arbeitsschleife für Scrollplaner. Nimmt den nächsten offenen Punkt aus PROGRESS.md, baut ihn testgetrieben, prüft, committet, macht weiter. Verwenden bei "weiter", "mach weiter", "umsetzen", "nächster Punkt" oder zu Beginn jeder Session.
---

# Arbeitsschleife

Ziel: alle Punkte in `PROGRESS.md` auf `[x]`. Nicht anhalten, um zu fragen.

## Start jeder Session (einmal)
1. `git status` und `git log --oneline -5` in allen Repos der Session. Unsauberen Stand zuerst aufräumen.
2. PROGRESS.md lesen → ersten `[ ]`-Punkt wählen. ENTSCHEIDUNGEN.md nur überfliegen (Abschnitt „Während der Umsetzung“).
3. Umgebung bereit? `ls node_modules/electron/dist` (sonst `npm ci`, lädt Electron), `which ffmpeg xvfb-run` (sonst `bash setup/umgebung/setup-script.sh`). Playwright/Chromium sind global vorinstalliert: `NODE_PATH=$(npm root -g)`.

## Je Punkt
1. **Spec holen**: Skill `spec` → nur die Dateien zu den IDs des Punkts lesen.
2. **Plan in 3–6 Zeilen** (im Kopf oder TaskCreate): welche Schichten/Dateien, was ist Akzeptanz?
3. **Tests zuerst**: Testname beginnt mit der ID. Grenzfälle, Beispiele und Meldungstexte aus der Spec wörtlich übernehmen.
4. **Bauen**: kleinste vollständige Lösung. Editor-Logik in `renderer/index.html` (mit `rg -n` die Funktion finden, siehe docs/ARCHITEKTUR.md 4.2), WordPress in `wp.js`, Dateien/Menü/IPC in `main.js` + `preload.js`. Muss auch ohne Electron laufen (`NB`-Prüfung). Export-Format nur mit Blick auf Block-Validierung ändern.
5. **Prüfen**: betroffene Tests → dann volle Suite (`npm test 2>&1 | tail -n 40`). Rot? Ursache finden, nicht Test aufweichen.
6. **UI-Punkt?** Kurzer E2E-Test oder Screenshot (Skill `e2e-tests`). Nicht jeden Punkt – spätestens am Phasenende.
7. **Abhaken**: PROGRESS.md `[x]` + eine Zeile (Datum, Repos, Testdatei). Annahme getroffen? → ENTSCHEIDUNGEN.md.
8. **Commit** je Repo: `feat(<ID>): <was>` bzw. `fix(<ID>): …`. Pushen.
   **CI prüfen nach jedem Push**: `gh run list -R Nomisimo/<Repo> -L 3`. Lauf rot oder länger als 30 min unterwegs → `gh run view <id> --log-failed | tail -60`, Ursache beheben, **bevor** es weitergeht.
9. Nächster Punkt.

## Phasenende
1. Subagent `tester`: alle Suiten + E2E der Phase. Fehler beheben.
2. Subagent `spec-pruefer` mit den IDs der Phase. Befunde beheben oder begründet in ENTSCHEIDUNGEN.md.
3. Bei UI-Phasen: Subagent `ui-pruefer`; ab der ersten benutzbaren Version zusätzlich `nutzer-tester` (max. 3 Personas).
4. BERICHT.md-Eintrag schreiben. `npm run spec:abdeckung` kurz ausgeben.
5. `/compact`, dann weiter mit der nächsten Phase.

## Wenn etwas blockiert
- Netz/Hardware/Download/Zugang geht nicht: Punkt `[~]`, Grund in ENTSCHEIDUNGEN.md, nächsten Punkt nehmen. Später erneut versuchen.
- Gleicher Fehler 3× ohne Fortschritt: Skill `investigate-first`, dann neu ansetzen. Nicht im Kreis drehen.
- Spec widersprüchlich: strengere/sicherere Lesart nehmen, eintragen.
- Nie Secrets, Passwörter, Token oder `.env` ausgeben. Neue Secrets setzt nur {{AUFTRAGGEBER}}.

## Fertig-Kriterium
Alle Punkte `[x]` (oder `[~]` mit Grund), `spec:abdeckung` 0 fehlend, alle Tests grün, CI grün, BERICHT.md ehrlich, Endabnahme `spec-pruefer` ohne offene Befunde.
