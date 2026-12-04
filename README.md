# Projekt-Vorlage: Claude-Setup-Kit

Neutrale Vorlage für ein neues Projekt, das Claude in der Cloud (claude.ai/code) weitgehend selbstständig baut.
Entstanden aus dem Setup des Projekts Planer-Lager, ohne dessen fachliche Inhalte. **Los geht's mit [`setup/ANLEITUNG.md`](setup/ANLEITUNG.md).**

## Aufbau
```
CLAUDE.md               Projektregeln (Vorlage)
PROGRESS.md             Arbeitsliste in Phasen (Vorlage)
ENTSCHEIDUNGEN.md       Annahmen und Festlegungen (Vorlage)
BERICHT.md              Ehrlicher Stand je Phase (leer)
docs/ARCHITEKTUR.md     Technik (Vorlage)
docs/UI-STIL.md         Aussehen (Vorlage)
docs/spec/              Spec in Häppchen: INDEX.md, ZUSATZ.md, 01-beispiel.md
scripts/spec-abdeckung.js   Welche Spec-IDs haben noch keinen Test?
.claude/skills/         umsetzen, spec, oberflaeche, e2e-tests, caveman, caveman-commit,
                        caveman-review, investigate-first, surgical-patch, verify-and-stop
.claude/agents/         tester, spec-pruefer, ui-pruefer, nutzer-tester
setup/                  ANLEITUNG.md, prompts/ (0–3), umgebung/ (Setup-Script, Variablen)
```

## Platzhalter
Beim Einrichten ersetzt Claude diese Stellen (Liste: `rg -n "\{\{|TODO" .`):

| Platzhalter | Bedeutung | Beispiel |
|---|---|---|
| `{{PROJEKT}}` | Name des Projekts | Website-Planer |
| `{{AUFTRAGGEBER}}` | Wer entscheidet | Momo |
| `{{GITHUB_USER}}` | GitHub-Konto/Organisation | Nomisimo |
| `{{HAUPT_REPO}}` | Repo mit PROGRESS/Spec | website-Planer |
| `{{SPEC_TITEL}}` | Name der Spec | Lastenheft v1.0 |
| `{{ID_BEISPIEL}}` | Beispiel-ID für Testnamen | FA-01 zeigt drei neueste Beiträge |
| `TODO` | Projektspezifische Angabe | – |

Die Datei-Kommentare `<!-- VORLAGE: … -->` erklären, was jeweils hineingehört, und können danach gelöscht werden.

## Lizenzen
Die Skills `caveman`, `caveman-commit`, `caveman-review`, `investigate-first`, `surgical-patch` und `verify-and-stop` stammen unverändert aus https://github.com/JuliusBrussee/caveman (Apache-2.0). Lizenz und Herkunft: `.claude/skills/caveman/LIZENZ/`.
