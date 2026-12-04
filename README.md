# website-Planer: Scrollplaner

Desktop-App (Electron) und Browser-Editor, um Webseiten-Abschnitte frei zu gestalten (Text, Bilder, Videos, Farbflächen, Buttons)
und mit einer Keyframe-Timeline beim Scrollen zu animieren. Das Ergebnis sind **native Gutenberg-Blöcke**:
Inhalte pflegt man im WordPress-Editor, Layout und Animation kommen aus der App. Teil der Planer-App-Familie.

- Freies Layout: verschieben, Größe ändern, drehen, Raster
- Desktop- und Mobil-Ansicht; das Mobil-Layout wird automatisch geraten
- Scroll-Timeline: Deckkraft, Verschiebung, Größe, Drehung und Videozeit
- Direkte WordPress-Anbindung: Seiten laden, Szene senden (nur die Szene wird ersetzt), Medien in die Mediathek

## Schnellstart
```
npm install
npm start
```
Bedienung und WordPress-Einrichtung: [LIESMICH.md](LIESMICH.md)

## Aufbau
```
renderer/index.html     Editor (eine Datei, läuft auch im Browser)
main.js, preload.js     Electron-Hauptprozess und sichere Brücke
wp.js                   WordPress-REST-Anbindung
test/                   Unit-Tests (npm test), Mock-WordPress, Ende-zu-Ende-Test
CLAUDE.md               Projektregeln für Claude
PROGRESS.md             Arbeitsliste in Phasen
ENTSCHEIDUNGEN.md       Wünsche, Annahmen, Festlegungen
BERICHT.md              Ehrlicher Stand je Phase
docs/ARCHITEKTUR.md     Technik: Datenmodell, Export-Format, Electron, WordPress
docs/UI-STIL.md         Aussehen des Editors
docs/spec/              Anforderungen in Häppchen (INDEX.md, ZUSATZ.md)
scripts/spec-abdeckung.js   Welche Spec-IDs haben noch keinen Test?
.claude/                Skills und Subagents für die autonome Arbeit
setup/                  Anleitung, Prompts, Cloud-Umgebung
```

## Weiterentwickeln mit Claude
In einer neuen Session auf claude.ai/code mit diesem Repo: Text aus [`setup/prompts/2-WEITER.md`](setup/prompts/2-WEITER.md) schicken.
Claude arbeitet dann den nächsten offenen Punkt aus `PROGRESS.md` ab. Hintergrund: [`setup/ANLEITUNG.md`](setup/ANLEITUNG.md).

## Lizenzen
Die Skills `caveman`, `caveman-commit`, `caveman-review`, `investigate-first`, `surgical-patch` und `verify-and-stop` stammen unverändert aus https://github.com/JuliusBrussee/caveman (Apache-2.0). Lizenz und Herkunft: `.claude/skills/caveman/LIZENZ/`.
