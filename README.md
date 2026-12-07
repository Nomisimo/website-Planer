# website-Planer: Website Planer

Desktop-App (Electron), um Webseiten-Abschnitte frei zu gestalten (Text, Bilder, Videos, Farbflächen, Buttons)
und mit einer Keyframe-Timeline beim Scrollen zu animieren. Das Ergebnis sind **native Gutenberg-Blöcke**:
Inhalte pflegt man im WordPress-Editor, Layout und Animation kommen aus der App. Teil der Planer-App-Familie.

- Freies Layout: verschieben, Größe ändern, drehen, Raster
- Desktop- und Mobil-Ansicht; das Mobil-Layout wird automatisch geraten
- Scroll-Timeline: Deckkraft, Verschiebung, Größe, Drehung und Videozeit
- Mehrere Szenen pro Projekt, Mehrfachauswahl, Hilfslinien, portable Projekte mit Medienordner
- Direkte WordPress-Anbindung: per Klick im Browser verbinden, Seiten und Beiträge laden, Szene senden (nur die Szene wird ersetzt), Medien in die Mediathek
- WordPress-Plugin mit eigenem Block und Live-Vorschau im Block-Editor, ohne Admin-Rechte nutzbar
- Builds für macOS, Windows und Linux per GitHub Actions

## Schnellstart
```
npm install
npm start
```
Bedienung, Builds, Plugin und WordPress-Einrichtung: [LIESMICH.md](LIESMICH.md)

## Tests
```
npm test                                   # Unit- und Editor-Tests (Playwright-Chromium)
xvfb-run -a npm run test:e2e               # echte App gegen Mock-WordPress
npm run test:safari                       # Export-Seiten in WebKit mit iPhone-Profil (WebKit nötig, sonst übersprungen)
bash scripts/wp-lokal.sh /tmp/wp.env       # echtes WordPress lokal (Ubuntu-Pakete)
set -a; . /tmp/wp.env; set +a; xvfb-run -a node --test test/e2e/echtes-wp.test.js
npm run spec:abdeckung                     # welche Spec-IDs haben noch keinen Test?
```
Die CI führt alles aus, auch den Test gegen echtes WordPress (Job `wordpress`).

## Aufbau
```
renderer/index.html     Editor (eine Datei)
renderer/vendor/        Gutenberg-Block-Editor für die Desktop-App (vorgebaut, siehe tools/gutenberg)
tools/gutenberg/        Baut renderer/vendor/gutenberg.js aus den offiziellen WordPress-Paketen
main.js, preload.js     Electron-Hauptprozess und sichere Brücke
wp.js                   WordPress-REST-Anbindung
verbinden.js            Direkt verbinden über die WordPress-Freigabe für Apps
projekt.js              Portable Projekte (Medienordner neben der Projektdatei)
wordpress-plugin/       WordPress-Plugin „Website Planer“ (Block, Einstellungsseite)
scripts/                Plugin-Laufzeit und -ZIP, lokales WordPress zum Testen, Spec-Abdeckung
test/                   Unit-Tests (npm test), Mock-WordPress, Ende-zu-Ende-Tests (test/e2e)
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

Der Block-Editor in `renderer/vendor/gutenberg.js` ist aus den offiziellen Gutenberg-Paketen von WordPress gebaut (GPL-2.0-or-later, React unter MIT). Herkunft und Versionen: `renderer/vendor/LIZENZ.md`, `tools/gutenberg/package.json`.
