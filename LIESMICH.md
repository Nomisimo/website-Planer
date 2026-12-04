# Scrollplaner – Desktop-App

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

| System  | Befehl              | Ergebnis im Ordner `dist/`              |
|---------|---------------------|-----------------------------------------|
| macOS   | `npm run dist:mac`  | `Scrollplaner-0.2.0.dmg` und `.zip`     |
| Windows | `npm run dist:win`  | Installer (`Setup.exe`) und Portable-Version |
| Linux   | `npm run dist:linux`| `Scrollplaner-0.2.0.AppImage`           |

Jede Plattform auf ihrem eigenen System bauen (Mac-App auf dem Mac, Windows-App unter Windows).
Die App ist nicht signiert: Auf dem Mac beim ersten Start **Rechtsklick → Öffnen**. Meldet macOS
„beschädigt“, einmal im Terminal `xattr -cr /Applications/Scrollplaner.app` ausführen.

## WordPress verbinden

1. In WordPress: **Benutzer → Profil → Anwendungspasswörter**, Name „Scrollplaner“, hinzufügen.
2. In der App: **WordPress** → Adresse, Benutzername und das Anwendungspasswort eintragen.
3. Seite **Laden** (enthält schon eine Szene) oder **Verknüpfen** (Seite ohne Szene), dann **Nach WordPress senden**.
   Oder **Als neuen Entwurf anlegen**.

Beim Senden passiert:
- Bilder und Videos werden in die **Mediathek** hochgeladen (SVG wird dabei zu PNG).
- Auf der Seite wird **nur die Szene ersetzt**, andere Blöcke bleiben unverändert.
- Texte, Bilder, Videos und Buttons sind normale Gutenberg-Blöcke: im Alltag einfach in WordPress bearbeiten.
  Beim nächsten **Laden** kommen diese Änderungen in die App zurück.

Voraussetzungen: WordPress ab 5.6, HTTPS (Anwendungspasswörter brauchen HTTPS), ein Konto mit
**Administrator**-Rolle (der HTML-Block mit dem Animations-Script braucht das Recht „unfiltered_html“).
Das Passwort wird mit der Schlüsselbund-Verschlüsselung des Systems gespeichert.

## Bedienung in Kürze

- **Verschieben/Größe:** ziehen, Griffe an den Ecken. Raster 8 px, **Alt** = frei. **Umschalt** bei Bildern/Videos = Seitenverhältnis.
- **Drehen:** runder Griff über dem Element, **Umschalt** = 15°-Schritte.
- **Text:** Doppelklick. **Pfeiltasten** schieben (mit Umschalt 10 px).
- **Desktop/Mobil:** Mobil wird automatisch geraten; verschiebst du ein Element dort, gilt es als „von Hand“.
- **Timeline:** Klick setzt den Abspielkopf, **K** oder „Keyframe setzen“, Rauten ziehen, Doppelklick in eine Spur.
- **Video:** Modus „Scroll steuert die Videozeit“ – in den Keyframes gibt es das Feld „Videozeit s“.
  Für flüssiges Spulen das Video mit vielen Schlüsselbildern speichern: `ffmpeg -i in.mp4 -g 5 -an out.mp4`.
- **Speichern:** Strg/Cmd+S als `.scrollplaner`-Datei (Doppelklick öffnet sie in der App).
- **Export:** Gutenberg-Code als Datei (Strg/Cmd+E) oder als fertiger Website-Ordner mit Medien (Strg/Cmd+Umschalt+E).

## Aufbau

```
main.js        Hauptprozess: Fenster, Menü, Dateien, WordPress-Zugang
preload.js     sichere Brücke (window.planer) zwischen Editor und Hauptprozess
wp.js          WordPress-REST-API: Seiten, Medien-Upload, Szene in Seite ersetzen
renderer/      der Editor (eine HTML-Datei, läuft auch im Browser)
test/          Tests gegen einen nachgebauten WordPress-Server (npm test)
```
