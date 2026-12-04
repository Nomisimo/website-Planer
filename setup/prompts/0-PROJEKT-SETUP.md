<!-- Erste Nachricht an Claude in einer neuen Session.
     STAND: Für den Scrollplaner bereits ausgeführt am 04.12.2026 (Spec, PROGRESS, Architektur, Skills sind ausgefüllt).
     Für die laufende Arbeit NICHT erneut schicken, sondern setup/prompts/2-WEITER.md.
     Dieser ausgefüllte Text bleibt als Nachweis des Projektziels und für ein komplettes Neu-Einrichten. -->

Du richtest das Projekt "Scrollplaner" (Repo Nomisimo/website-Planer) aus dieser Vorlage ein und beginnst danach mit der Entwicklung. Ich (Momo) bin technisch nicht tief drin: Frag mich nur, wenn du ohne mich wirklich nicht weiterkommst, und erklär mir dann in einfachen Sätzen, was ich klicken soll.

Ziel des Projekts in meinen Worten:
Ein Website-Editor, der WordPress unterstützt: Ich schiebe Elemente wie in Illustrator oder InDesign hin und her, aber nicht so komplex – Texte, Farbblöcke, Bilder, Videos und Buttons, auch drehen mit der Maus.
Dazu eine Timeline für Scroll-Animationen mit Keyframes, auch Videos, die per Scroll an einen Zeitpunkt springen.
Es gibt zwei Breiten (PC und Mobil); das Programm rät, wie die Elemente für Mobil angeordnet werden, und ich kann nachkorrigieren.
Am Ende kommt HTML/CSS heraus, das in WordPress Gutenberg funktioniert. Am wichtigsten: Texte, Bilder usw. lassen sich danach im normalen WordPress-Editor bearbeiten, und es gibt Import/Export zwischen App und WordPress, damit das tägliche Anpassen in WordPress geht.
Das Ganze ist eine Electron-App und Teil meiner Planer-Familie. Möglichst kostenlos, keine kostenpflichtigen Plugins. Ausdrücklich nicht: ein komplexes Profi-Programm.

Die Spec (Anforderungen) liegt hier: docs/spec/ (bereits aus dem Ziel und dem Prototyp erstellt, 67 IDs; siehe docs/spec/INDEX.md).

Schritt A – Vorlage ausfüllen
1. Ersetze überall `{{PROJEKT}}`, `{{AUFTRAGGEBER}}`, `{{GITHUB_USER}}`, `{{HAUPT_REPO}}`, `{{SPEC_TITEL}}`, `{{ID_BEISPIEL}}` (`rg -n "\{\{" .`).
2. Zerlege die Spec in kleine Markdown-Dateien unter `docs/spec/` (ein Kapitel/Abschnitt je Datei, wenige tausend Zeichen). Gibt es keine Spec: schreib sie aus meinem Ziel, mit prüfbaren Anforderungen. Jede Anforderung bekommt eine ID mit Präfix (z. B. FA-01). Lösche `docs/spec/01-beispiel.md`. Fülle `docs/spec/INDEX.md` (Datei, Abschnitt, IDs, Zeichen).
3. Trage die verwendeten ID-Präfixe in `scripts/spec-abdeckung.js` (ID_PRAEFIXE) ein. `npm run spec:abdeckung` muss alle IDs zählen.
4. Fülle `CLAUDE.md`, `docs/ARCHITEKTUR.md` und `docs/UI-STIL.md`: Wähle einen einfachen, verbreiteten Stack, der zum Ziel passt, und begründe ihn in ENTSCHEIDUNGEN.md. Entferne alle TODO-Zeilen (`rg -n "TODO" .` darf am Ende nur noch Absicht zeigen).
5. Schreibe `PROGRESS.md`: Phasen und kleine Punkte, jede Spec-ID kommt in mindestens einem Punkt vor. Reihenfolge: Gerüst → Daten → Logik → Oberfläche → Betrieb.
6. Passe Skills (`.claude/skills/umsetzen`, `spec`, `oberflaeche`, `e2e-tests`) und Subagents (`.claude/agents/*`) an die TODO-Stellen an. Personas für `nutzer-tester` passend zum Ziel.
7. Passe `setup/umgebung/setup-script.sh` und `umgebungsvariablen.env` an das an, was das Projekt braucht.
8. Committe (`chore: Projekt aus Vorlage eingerichtet`) und pushe.

Schritt B – Werkzeuge in der VM
1. Prüfe, ob alles da ist, was ARCHITEKTUR.md braucht. Fehlt etwas, führe `bash setup/umgebung/setup-script.sh` aus.
2. Lief das Setup-Script hier von Hand, dann sag mir am Ende in 3 einfachen Sätzen, wie ich es einmalig in den Umgebungs-Einstellungen von claude.ai/code eintrage. Bis dahin führst du es bei Bedarf in jeder neuen Session selbst aus.

Schritt C – Entwicklung starten
Schreib mir nach Schritt A und B eine kurze Statusmeldung (was eingerichtet ist, was ich noch tun kann, welche Annahmen du getroffen hast). Lies dann `setup/prompts/1-KICKOFF.md` und befolge ihn. Ab hier arbeitest du autonom nach dem Skill `umsetzen`, ohne mich zu fragen. Annahmen trägst du in ENTSCHEIDUNGEN.md ein.
