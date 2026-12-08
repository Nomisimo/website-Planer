# Website Planer – Desktop-App

Anleitung mit Bildern, Videos und dem Beispiel Deutschlandkarte: [README.md](README.md).

Scroll-Animationen frei gestalten (Text, Bilder, Videos, Farbflächen, Buttons) und als
Gutenberg-Blöcke direkt nach WordPress schicken. Teil der Planer-Familie.

## Starten (einmalig einrichten)

1. **Node.js** installieren (LTS-Version von https://nodejs.org).
2. Diesen Ordner entpacken, im Terminal hineinwechseln und ausführen:

   ```
   npm install
   npm start
   ```

## Als richtige App bauen

Am einfachsten: GitHub baut alle drei Versionen. Unter **Actions → Build** den neuesten Lauf öffnen und unten bei
„Artifacts“ herunterladen: `scrollplaner-mac` (dmg und zip), `scrollplaner-win` (Installer und Portable-Version),
`scrollplaner-linux` (AppImage) und `scrollplaner-wordpress-plugin` (Plugin-ZIP). Der Lauf startet bei jedem PR gegen main,
bei Tags `v…` und von Hand („Run workflow“).

Selbst bauen geht auch, jeweils auf dem eigenen System:

| System  | Befehl              | Ergebnis im Ordner `dist/`              |
|---------|---------------------|-----------------------------------------|
| macOS   | `npm run dist:mac`  | `Website-Planer-<Version>-Intel.dmg` und `.zip` (Intel-Macs) |
| Windows | `npm run dist:win`  | Installer und Portable-Version (nicht im Release) |
| Linux   | `npm run dist:linux`| `Website-Planer-<Version>.AppImage` (nicht im Release) |
| Plugin  | `npm run plugin:zip`| `scrollplaner-wordpress-plugin.zip`     |

Die App ist nicht signiert: Auf dem Mac beim ersten Start **Rechtsklick → Öffnen**. Meldet macOS
„beschädigt“, einmal im Terminal `xattr -cr /Applications/Website Planer.app` ausführen. Windows zeigt
„Der Computer wurde durch Windows geschützt“: **Weitere Informationen → Trotzdem ausführen**.

## WordPress-Plugin (empfohlen)

1. In WordPress **Plugins → Installieren → Plugin hochladen**, `scrollplaner-wordpress-plugin.zip` wählen, installieren, aktivieren.
2. Unter **Einstellungen → Website Planer** prüfen: HTTPS und Anwendungspasswörter sollten grün sein.

Mit Plugin sendet die App die Szene als eigenen Block „Website-Planer-Szene“ mit Live-Vorschau im Block-Editor.
Dann reicht ein Redakteurs-Konto, Administrator-Rechte braucht es nicht. Das Plugin speichert nichts und lädt nichts
von fremden Servern. Stil und Animation einer Szene werden streng gefiltert und wirken nur auf die eigene Szene.

## WordPress verbinden

1. In der App Menü **WordPress → Verbindung und Senden …** (Umschalt+Cmd/Strg+W) oder im Startbildschirm **Verbindung verwalten …**, die Website-Adresse eintragen (`https://…`).
2. **Im Browser verbinden**: WordPress öffnet sich, anmelden und **Ja, ich genehmige diese Verbindung** klicken.
   Der Browser springt zurück in die App, fertig. Die App bekommt ein eigenes Anwendungspasswort, dein Anmeldepasswort sieht sie nie.
   Widerrufen geht jederzeit in WordPress unter **Benutzer → Profil → Anwendungspasswörter**.
3. Seite **Laden** (enthält schon eine Szene) oder **Verknüpfen** (Seite ohne Szene), dann **Nach WordPress senden**.
   Oder **Als neuen Entwurf anlegen**.

**Mehrere Websites:** oben im WordPress-Fenster die Website wählen oder **Weitere Website verbinden …**. Jede Szene merkt sich,
zu welcher Website sie gehört; beim Öffnen ist diese Website gewählt. **Trennen** löscht das Passwort, **Website aus der Liste entfernen** auch den Eintrag.

**Status:** Bei einer verknüpften Seite unter **Status** wählen: Entwurf, Veröffentlichen oder Planen (Datum und Uhrzeit in deiner Zeit), dann **Status setzen**.
Die Liste zeigt bei jeder Seite den Status, geplante mit Datum.

**Gleichzeitig bearbeiten:** Hat jemand die Seite seit dem Laden in WordPress gespeichert, warnt die App vor dem Senden und bietet
**Trotzdem senden**, **Zuerst neu laden** oder **Abbrechen**. Mit dem Plugin zeigt die App außerdem, wenn gerade jemand die Seite im
Block-Editor offen hat, und hält selbst die übliche WordPress-Sperre, solange du ungesicherte Änderungen hast.

Klappt der Rücksprung nicht (z. B. Linux-AppImage ohne Desktop-Integration), geht es von Hand: In WordPress unter
**Benutzer → Profil → Anwendungspasswörter** eines anlegen und in der App unten bei „Oder von Hand“ eintragen.

Beim Senden passiert:
- Bilder und Videos werden in die **Mediathek** hochgeladen (SVG wird dabei zu PNG).
- Auf der Seite wird **nur die Szene ersetzt**, andere Blöcke bleiben unverändert.
- Texte, Bilder, Videos und Buttons sind normale Gutenberg-Blöcke: im Alltag einfach in WordPress bearbeiten.
  Auch die normalen Einstellungen in der Seitenleiste wirken: Textfarbe, Hintergrund, Schriftstärke und Ausrichtung,
  Button-Farben und -Ecken, Hintergrund und Ecken bei Flächen, Ecken bei Bildern.
  Beim nächsten **Laden** kommen diese Änderungen in die App zurück. Position, Größe, Schriftgröße und Animation
  bleiben im Website Planer (die Schrift wächst mit der Breite der Seite).

Voraussetzungen: WordPress ab 5.6 und HTTPS. Ohne Plugin braucht das Konto die **Administrator**-Rolle
(der HTML-Block mit dem Animations-Script braucht das Recht „unfiltered_html“). Das Passwort wird mit der
Schlüsselbund-Verschlüsselung des Systems gespeichert; ohne Schlüsselbund nur bis zum Beenden der App.

## Szene anheften

Rechts unter **Seite** (nichts ausgewählt) **Szene anheften** einschalten. Die Szene bleibt dann auf der Website stehen,
während weitergescrollt wird, und der Scroll spielt die Timeline ab: Bewegungen, Einblenden, Zoom, Drehen und Videos per Scroll.
**Scrolldauer (px)** legt fest, wie lange sie stehen bleibt; danach geht der normale Scroll weiter. Die Fläche zeigt dann genau
einen Bildschirm. Mehrere Szenen hintereinander können jeweils angeheftet sein oder nicht.

## Normale Blöcke (ganze Seite)

Lädst du eine Seite aus WordPress, holt die App **alle** Blöcke: Szenen und alles dazwischen. Blöcke außerhalb einer Szene
stehen als Abschnitt **Blöcke** in der Szenenliste, in der Reihenfolge der Seite, ohne Animation. Überschrift, Absatz, Bild,
Video und Button kannst du dort bearbeiten oder oben neu hinzufügen; Farbe, Hintergrund, Ausrichtung und Schriftstärke stehen
rechts. Andere Blöcke (Spalten, Galerie, Blöcke von Plugins) zeigt die App nur an und sendet sie unverändert zurück; die
bearbeitest du in Gutenberg. Rechts unter **Abschnitte** legst du einen neuen Abschnitt mit normalen Blöcken an.
**Senden** schreibt dann die ganze Seite.

## Bedienung in Kürze

- **Dunkel oder hell:** Symbol neben Rückgängig/Wiederholen oder Menü **Ansicht → Erscheinungsbild** (wie System, Hell, Dunkel).

- **Verschieben/Größe:** ziehen, Griffe an den Ecken. Raster 8 px, **Alt** = frei. **Umschalt** bei Bildern/Videos = Seitenverhältnis.
- **Drehen:** runder Griff über dem Element, **Umschalt** = 15°-Schritte.
- **Text:** Doppelklick. **Pfeiltasten** schieben (mit Umschalt 10 px).
- **Desktop/Mobil:** Mobil wird automatisch geraten; verschiebst du ein Element dort, gilt es als „von Hand“.
- **Gruppen:** Mehrere Elemente wählen (Umschalt+Klick oder Rahmen), rechts **Gruppe erstellen** (Strg+G). Klick wählt die Gruppe, Strg-/Cmd-Klick ein Element darin.
- **Zoom:** Regler neben Desktop/Mobil für die Fläche, Regler in der Timeline-Leiste; jeweils auch Strg + Mausrad. In der Vorschau stellt **Breite** jede Bildschirmbreite ein.
- **Keyframes:** Abspielkopf und Rauten rasten auf Keyframes anderer Elemente ein (Alt: frei). Umschalt+Klick wählt mehrere Rauten: Übergang und Werte gelten dann für alle, Ziehen verschiebt alle.
- **Updates:** Liegt auf GitHub eine neuere Version, zeigt die App einen Hinweis mit **Herunterladen**. Klick auf die Versionsnummer oben zeigt „Was ist neu?“.
- **Tour:** Knopf mit Fragezeichen oben oder Menü **Hilfe → Tour durch die App** erklärt alle Bereiche Schritt für Schritt.
- **Animieren durch Ziehen:** Abspielkopf auf eine Stelle setzen und das Element verschieben, vergrößern oder drehen: Dort entsteht ein Keyframe (beim ersten Mal zusätzlich einer bei 0 % als Ausgangslage). Auf 0 % verschiebt Ziehen die Grundposition. Klick auf eine Raute springt zum Keyframe.
- **Timeline:** Klick setzt den Abspielkopf, **K** oder „Keyframe setzen“, Rauten ziehen, Doppelklick in eine Spur.
- **Video:** Modus „Scroll steuert die Videozeit“ – in den Keyframes gibt es das Feld „Videozeit s“.
  Für flüssiges Spulen das Video mit vielen Schlüsselbildern speichern: `ffmpeg -i in.mp4 -g 5 -an out.mp4`.
- **Startbildschirm:** Haus-Knopf, Menü **WordPress → Startbildschirm: alle Seiten** oder Umschalt+Cmd/Strg+H. Zeigt alle Seiten der verbundenen Websites mit Vorschaubild, Status und letzter Änderung; Klick öffnet die Seite.
- **Speichern:** Strg/Cmd+S öffnet die Auswahl: auf die Website, veröffentlichen, lokal als `.scrollplaner`-Datei (Doppelklick öffnet sie in der App), Speichern unter oder Export. Direkt lokal: Strg/Cmd+Alt+S.
- **Export:** Gutenberg-Code als Datei (Strg/Cmd+E) oder als fertiger Website-Ordner mit Medien (Strg/Cmd+Umschalt+E).

## Aufbau

```
main.js        Hauptprozess: Fenster, Menü, Dateien, WordPress-Zugang
preload.js     sichere Brücke (window.planer) zwischen Editor und Hauptprozess
wp.js          WordPress-REST-API: Seiten, Medien-Upload, Szene in Seite ersetzen
renderer/      der Editor (eine HTML-Datei)
test/          Tests gegen einen nachgebauten WordPress-Server (npm test)
```
