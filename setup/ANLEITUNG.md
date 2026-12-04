# Neues Projekt mit dieser Vorlage starten (ca. 15 Minuten)

Diese Vorlage ist das Claude-Setup aus dem Projekt Planer-Lager, ohne dessen Inhalte. Sie sorgt dafür, dass Claude in der Cloud (claude.ai/code) ein Projekt selbstständig Punkt für Punkt baut, testet und dokumentiert, und dabei sparsam mit dem Token-Budget umgeht.

## 1. Repo anlegen
Auf GitHub ein neues Repo anlegen (oder dieses verwenden) und den Inhalt dieser Vorlage hineinkopieren, inklusive der versteckten Ordner `.claude/` und `.gitignore`.
Braucht das Projekt mehrere Repos (z. B. Server + App): Die Vorlage kommt in das Haupt-Repo. Die anderen bekommen nur eine kurze eigene `CLAUDE.md` („Projektweite Regeln liegen im Repo <Haupt-Repo>. Hier nur: …“).

## 2. Spec bereitlegen (empfohlen)
Leg deine Anforderungen (Lastenheft, Ideenliste, PDF, Word …) ins Repo, z. B. als `docs/ANFORDERUNGEN.pdf`. Gibt es keine, reicht eine gute Beschreibung deines Ziels in der ersten Nachricht. Claude schreibt dann die Spec.

## 3. Cloud-Umgebung anlegen
claude.ai/code → Umgebung wählen → **Add cloud environment**:
- **Name:** Projektname
- **Network access:** `Trusted` (npm, GitHub, Ubuntu-Pakete sind drin)
- **Environment variables:** Inhalt von `setup/umgebung/umgebungsvariablen.env` einfügen
- **Setup script:** Inhalt von `setup/umgebung/setup-script.sh` einfügen

Das ist optional für die allererste Session: Claude passt beide Dateien beim Einrichten an und erklärt dir danach, was du eintragen sollst.

## 4. Session starten
claude.ai/code → deine Umgebung → Repo(s) auswählen → Modell **Opus** (die Subagents laufen automatisch auf Sonnet).
Als erste Nachricht den Text aus `setup/prompts/0-PROJEKT-SETUP.md` schicken. Vorher die drei Stellen in [eckigen Klammern] ausfüllen.
Claude füllt dann die Vorlage aus (Spec in Häppchen, PROGRESS.md, Architektur, Skills) und beginnt mit der Arbeit.

## 5. Während es läuft
- Fortschritt siehst du jederzeit auf GitHub in `PROGRESS.md` und `BERICHT.md`, auch vom Handy aus.
- Hält die Session an, schick den Text aus `setup/prompts/2-WEITER.md`. Mehr ist nicht nötig, weil der ganze Stand im Repo liegt.
- Wird dein Budget knapp, schick `setup/prompts/3-ENDSPURT.md`. So bleibt alles grün und sauber übergeben.
- Lies ab und zu `ENTSCHEIDUNGEN.md`: Dort steht jede Annahme, die Claude statt einer Rückfrage getroffen hat. Was dir nicht passt, schreibst du als neuen Eintrag dazu und sagst Claude „weiter“.
- Neue Wünsche später: als Zeile mit eigener ID in `docs/spec/ZUSATZ.md` und als Punkte in `PROGRESS.md` (oder Claude darum bitten).

## 6. Was in der Vorlage steckt (und wofür)
| Teil | Wofür |
|---|---|
| `CLAUDE.md` | Feste Regeln, die Claude in jeder Session liest |
| `PROGRESS.md` | Arbeitsliste und Gedächtnis zwischen Sessions |
| `ENTSCHEIDUNGEN.md` | Alle Annahmen, damit Claude nicht anhalten muss, um zu fragen |
| `BERICHT.md` | Ehrlicher Stand nach jeder Phase |
| `docs/spec/` + `INDEX.md` | Spec in kleinen Häppchen: Claude liest je Aufgabe nur 1–3 kleine Dateien |
| `docs/ARCHITEKTUR.md`, `docs/UI-STIL.md` | Das Wie: Technik und Aussehen |
| `scripts/spec-abdeckung.js` | Zeigt, welche Anforderungen noch keinen Test haben |
| Skill `umsetzen` | Die Arbeitsschleife: nächster Punkt → Test → bauen → prüfen → committen |
| Skills `spec`, `oberflaeche`, `e2e-tests` | Spec gezielt lesen, Oberflächen im Stil bauen, Browser-Tests |
| Skills `caveman*`, `investigate-first`, `surgical-patch`, `verify-and-stop` | Knapper Chat (spart Tokens), saubere Fehlersuche, kleine Fixes, reine Prüfung |
| Subagents `tester`, `spec-pruefer`, `ui-pruefer`, `nutzer-tester` | Routinearbeit auf dem günstigeren Modell, schont das Budget |

## 7. Gut zu wissen
- In einer Session mit mehreren Repos lädt die Cloud `CLAUDE.md`, `.claude/skills/` und `.claude/agents/` aller Repos. **Hooks und `.claude/settings.json` lädt sie nicht**, Plugins werden nicht installiert. Darum liegt alles als Skill-Dateien im Repo, und Installationen macht das Setup-Script.
- Der GitHub-Zugang der Cloud lässt keine Tag-Pushes zu. Releases legt deshalb ein GitHub-Workflow an, den Claude startet.
- Echte Hardware, Mac-/Windows-Builds oder Bezahldienste kann Claude in der Cloud nicht testen. Das steht dann ehrlich im BERICHT.
- Secrets (Passwörter, Token) setzt nur du, z. B. unter GitHub › Settings › Secrets. Nie in Dateien im Repo schreiben.
