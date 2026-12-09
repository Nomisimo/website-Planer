# Website Planer

Desktop-App, um Webseiten-Abschnitte frei zu gestalten (Text, Bilder, Videos, Farbflächen, Buttons, SVG, WordPress-Blöcke)
und mit einer Keyframe-Timeline beim Scrollen zu animieren. Das Ergebnis sind **native Gutenberg-Blöcke**:
Inhalte pflegst du im WordPress-Editor, Layout und Animation kommen aus der App. Teil der Planer-App-Familie.

**Stand: Beta 11** (App 0.0.1-beta-11, WordPress-Plugin 1.6.6). Was sich geändert hat: [CHANGELOG.md](CHANGELOG.md).

<p align="center"><img src="docs/bilder/deutschlandkarte.gif" alt="Die Deutschlandkarte aus dem Beispiel: Beim Scrollen fliegen die Bundesländer ein, danach erscheinen nacheinander fünf Standorte mit Text." width="800"></p>

## Inhalt

- [Installieren](#installieren)
- [Beispiel Schritt für Schritt: die Deutschlandkarte](#beispiel-schritt-für-schritt-die-deutschlandkarte)
- [Alle Funktionen](#alle-funktionen)
  - [Startbildschirm](#startbildschirm) · [Der Editor im Überblick](#der-editor-im-überblick) · [Elemente einfügen und bearbeiten](#elemente-einfügen-und-bearbeiten)
  - [Keyframes und Timeline](#keyframes-und-timeline) · [Szene anheften, Scrolldauer und 100vh](#szene-anheften-scrolldauer-und-100vh)
  - [Desktop, Tablet und Mobil](#desktop-tablet-und-mobil) · [Gruppen und Animationsgruppen](#gruppen-und-animationsgruppen) · [SVG importieren](#svg-importieren)
  - [WordPress-Seiten bearbeiten (Fluss)](#wordpress-seiten-bearbeiten-fluss) · [Vorschau](#vorschau) · [Speichern](#speichern)
  - [WordPress verbinden und senden](#wordpress-verbinden-und-senden) · [Blöcke bauen](#blöcke-bauen) · [Slider](#slider) · [Export ohne WordPress](#export-ohne-wordpress)
  - [Hell und dunkel](#hell-und-dunkel) · [Tastenkürzel](#tastenkürzel)
- [Für Entwickler](#für-entwickler)

Die Bildschirmfotos zeigen sich im hellen oder dunklen Erscheinungsbild, je nachdem, wie du GitHub eingestellt hast.

## Installieren

1. Unter [Releases](https://github.com/Nomisimo/website-Planer/releases/latest) die neueste Version laden:
   `Website-Planer-…-Intel.dmg` für den Mac und `scrollplaner-wordpress-plugin.zip` für WordPress.
2. App in den Programme-Ordner ziehen. Sie ist nicht signiert: beim ersten Start **Rechtsklick → Öffnen**.
   Meldet macOS „beschädigt“, einmal im Terminal `xattr -cr "/Applications/Website Planer.app"` ausführen.
3. In WordPress unter **Plugins → Installieren → Plugin hochladen** die ZIP-Datei installieren und aktivieren.
   Nach einem App-Update immer auch das Plugin aktualisieren und die Seiten neu senden.

Windows- und Linux-Builds, selbst bauen und Einrichtung von WordPress im Detail: [LIESMICH.md](LIESMICH.md).
Liegt eine neuere Version vor, zeigt die App oben einen Hinweis mit **Herunterladen**.

## Beispiel Schritt für Schritt: die Deutschlandkarte

Eine angeheftete Szene: Der Bildschirm bleibt stehen, beim Scrollen setzt sich die Karte aus den 16 Bundesländern zusammen,
danach stellen sich fünf Standorte nacheinander vor. Am Ende stehen alle Marker und „Fünf Standorte, ein Team.“

Zum Mitmachen liegt alles im Ordner [`docs/beispiele/`](docs/beispiele/):
- [`deutschland-bundeslaender.svg`](docs/beispiele/deutschland-bundeslaender.svg): die Karte (Grenzen aus Natural Earth, gemeinfrei) mit fünf Markern.
- [`deutschlandkarte.scrollplaner`](docs/beispiele/deutschlandkarte.scrollplaner): das fertige Projekt. Laden und mit **Datei → Öffnen** öffnen, um nachzusehen, wie es gebaut ist.

### 1. Neue Szene anlegen und anheften

**Datei → Neue Szene** (Cmd/Strg+N). Klick auf eine freie Stelle der Fläche zeigt rechts die Einstellungen der **Seite**:
- **Hintergrund** `#f4f1ea` (ein warmes Weiß).
- **Szene anheften** einschalten. Die Szene bleibt dann auf der Website stehen, und der Scroll spielt die Timeline ab.
- **Scrolldauer (px)** `5800`: So lange bleibt die Szene stehen. Danach geht die Seite normal weiter.

### 2. Karte als SVG importieren

In der Werkzeugleiste **SVG** wählen und `deutschland-bundeslaender.svg` öffnen. Die App zerlegt die Grafik:
Jedes Bundesland und jeder Marker wird ein eigenes Element, alle zusammen bilden die Gruppe „deutschland-bundeslaender“.
Die Gruppe ziehst du als Ganzes nach rechts. In der Timeline hat jedes Teil seine eigene Zeile.

<img src="docs/bilder/svg-import.gif" alt="SVG wählen: Die Deutschlandkarte erscheint auf der Fläche, in 21 Teile zerlegt und als Gruppe ausgewählt." width="800">

### 3. Ein Bundesland einfliegen lassen

So funktioniert jede Animation in der App: Abspielkopf setzen, **K** drücken, Werte ändern.

<img src="docs/bilder/keyframes-setzen.gif" alt="Abspielkopf auf 0 setzen, K drücken, Abspielkopf weiter, wieder K, Element ziehen, dann den Abspielkopf hin und her ziehen." width="800">

Für Bayern in der Timeline auf die Zeile „Bayern“ klicken und dann:
1. Abspielkopf auf **1200 px** (Feld **Scroll** unten links), **K**. Rechts unter **Scroll-Animation** im Keyframe:
   Deckkraft `0`, Größe `55 %`, Drehung `-32°`, X `+169`, Y `+324`. Bayern liegt jetzt unsichtbar, kleiner und gedreht unten rechts.
   **Übergang zum nächsten**: „Auslaufen“, dann bremst es weich ab.
2. Abspielkopf auf **1850 px**, **K**. Diesen Keyframe lässt du auf der Grundlage: Deckkraft 100, alles andere 0.
3. Den Abspielkopf ziehen: Bayern fliegt herein und rastet ein.

Steht der Abspielkopf genau auf einem Keyframe des gewählten Elements, ist dieser Keyframe gleich ausgewählt.
Ziehen, Pfeiltasten und die Felder rechts ändern dann diesen Keyframe. Ohne gewählten Keyframe verschiebst du das ganze Element, die Animation wandert mit.

### 4. Die anderen 15 Bundesländer

Genauso, jedes aus seiner Richtung (Schleswig-Holstein von oben links, Bayern von unten rechts). Jedes startet **70 px später**
als das vorige: Schleswig-Holstein bei 150 px, Hamburg bei 220 px, Mecklenburg-Vorpommern bei 290 px und so weiter.
Jedes braucht 650 px bis zum Ziel. So entsteht der Zeitversatz, der die Karte Stück für Stück zusammensetzt.

Tipp: Mehrere Rauten mit Umschalt+Klick wählen und gemeinsam verschieben. **Vorlage anwenden …** in der Leiste über der Timeline setzt fertige Bewegungen wie „Von links hereingleiten“.

### 5. Marker: erscheinen, stehen, verschwinden

Ein Marker hat vier Keyframes. Am Beispiel Hamburg:

| Scroll | Deckkraft | Y | Wirkung |
|---|---|---|---|
| 2000 px | 0 | −50 | unsichtbar und etwas höher |
| 2160 px | 100 | 0 | fällt an seinen Platz |
| 2440 px | 100 | 0 | bleibt stehen |
| 2560 px | 0 | 0 | blendet aus, Platz für den nächsten |

Am Ende (5150 bis 5330 px) kommen alle fünf Marker mit zwei weiteren Keyframes zurück. Berlin, Köln, Frankfurt und München
folgen im Abstand von rund 600 px.

### 6. Texte zu den Markern

**Überschrift** und **Text** einfügen, links neben die Karte ziehen, Farbe und Schrift rechts einstellen.
Sie bekommen dieselben Keyframes wie ihr Marker, nur 60 px später und mit X `−40`: Der Text gleitet von links herein.
Titel „Unsere Standorte in Deutschland“ bleibt die ganze Zeit stehen, die Einleitung blendet bei 1650 bis 1850 px aus.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/bilder/keyframe-dunkel.png"><img src="docs/bilder/keyframe.png" alt="Marker Hamburg ausgewählt, rechts die Keyframes 2000, 2160, 2440, 2560, 5150 und 5330 px mit ihren Werten und der Auswahl „+ Eigenschaft“." width="100%"></picture>

### 7. Tablet und Mobil prüfen

Oben **Tablet** und **Mobil** anklicken. Die App rechnet beide Ansichten aus dem Desktop. Was dort nicht passt, ziehst du
einfach zurecht: Ab dann gilt deine eigene Lage für diese Ansicht. Siehe [Desktop, Tablet und Mobil](#desktop-tablet-und-mobil).

### 8. Vorschau

Das Auge oben rechts (Cmd/Strg+P) zeigt die Szene, wie sie auf der Website läuft. Darin scrollen, Breite ändern, Desktop, Tablet und Mobil umschalten.
Das Ergebnis siehst du ganz oben in diesem README.

### 9. Auf die Website bringen

**Cmd/Strg+S** und **Auf Website speichern**. Ist noch keine Website verbunden, führt die App dich durch die Verbindung
(siehe [WordPress verbinden und senden](#wordpress-verbinden-und-senden)). „Als neue Seite anlegen“ erstellt einen Entwurf,
**Veröffentlichen** schaltet ihn sichtbar. Bilder landen in der Mediathek, Texte sind normale Gutenberg-Blöcke und lassen sich in WordPress weiter bearbeiten.

## Alle Funktionen

### Startbildschirm

Haus-Knopf oben links, Menü **WordPress → Startbildschirm: alle Seiten** oder Umschalt+Cmd/Strg+H.
Zeigt alle Seiten deiner verbundenen Websites mit Vorschaubild, Status und letzter Änderung. Sortieren nach
**Zuletzt bearbeitet** oder **Aufbau** (Unterseiten eingerückt). Klick öffnet die Seite. Darunter das offene Projekt mit seinen Szenen,
oben **Neues Projekt**, **Projekt öffnen …** und **Verbindung verwalten …**.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/bilder/startbildschirm-dunkel.png"><img src="docs/bilder/startbildschirm.png" alt="Startbildschirm mit vier Seiten einer Website als Karten mit Vorschaubild, Datum und Status." width="100%"></picture>

Veröffentlichte Seiten bekommen ihr Vorschaubild von der Website, Entwürfe aus der Vorschau der App.

### Der Editor im Überblick

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/bilder/editor-dunkel.png"><img src="docs/bilder/editor.png" alt="Der Editor: oben Werkzeugleiste und Ansichten, in der Mitte die Fläche mit der Karte, rechts die Eigenschaften, unten die Timeline." width="100%"></picture>

- **Oben, erste Zeile:** Startbildschirm (Haus), Projektname, Version (Klick: „Was ist neu?“), **Frei | Fluss**, Szenen-Auswahl und **+** für eine neue Szene,
  **Desktop | Tablet | Mobil**, **Vorschau** (Auge) und **Speichern** (blau).
- **Oben, zweite Zeile:** Werkzeuge zum Einfügen, Zoom, **Einpassen**, Rückgängig/Wiederholen, Hell/Dunkel, **Tour** (Fragezeichen).
- **Mitte:** die Fläche. Der rote Rahmen zeigt einen Bildschirm (100vh) an der aktuellen Scroll-Stelle.
- **Rechts:** Eigenschaften des gewählten Elements. Ist nichts gewählt, die Einstellungen der Seite.
- **Unten:** Timeline mit Abspielkopf, Ebenen links und Keyframes als Rauten.

Die **Tour** (Fragezeichen oben rechts oder **Hilfe → Tour durch die App**) erklärt alle Bereiche Schritt für Schritt in der App.

### Elemente einfügen und bearbeiten

Werkzeuge: **Überschrift**, **Text**, **Fläche**, **Bild**, **SVG**, **Video**, **Button** und **Block** (jeder WordPress-Block, zum Beispiel Liste, Zitat, Tabelle oder Spalten, frei platziert und animierbar).

- **Verschieben und Größe:** ziehen, Griffe an den Ecken. Raster 8 px, **Alt** = frei, **Umschalt** bei Bildern = Seitenverhältnis.
- **Drehen:** runder Griff über dem Element, **Umschalt** = 15°-Schritte.
- **Text:** Doppelklick. **Pfeiltasten** schieben (mit Umschalt 10 px). **/** im Text fügt Blöcke ein.
- **Bild:** legt einen leeren Bildrahmen an, Bild hineinziehen oder hineinklicken. Fokuspunkt, Zoom und Überlagerungsfarbe rechts.
- **Video:** „Scroll steuert die Videozeit“ spult das Video mit dem Scroll. Für flüssiges Spulen mit vielen Schlüsselbildern speichern: `ffmpeg -i in.mp4 -g 5 -an out.mp4`.
- **Breite und Höhe** in px, vw, vh oder %. Größe im Feld ändert sich um die Mitte.
- **Ausrichten und Verteilen** wie in Illustrator, an der Auswahl oder am Bildschirm.
- **Lineal** (Umschalt+Cmd/Strg+R): Hilfslinien aus dem Lineal ziehen, Elemente rasten daran, an anderen Elementen und an der Mitte ein.
- **Ebenen:** Liste links in der Timeline, unten liegt vorn. Zeilen ziehen ändert Reihenfolge und Gruppe, Doppelklick benennt um.
- **Rechtsklick** auf Element oder Zeile öffnet das Menü mit Duplizieren, Gruppieren, Animationsgruppe, Block hier einfügen und mehr.

### Keyframes und Timeline

Ein Keyframe hält fest, wie ein Element an einer Scroll-Stelle aussieht. Dazwischen rechnet die App.

1. Element wählen, Abspielkopf an die Stelle setzen (Klick ins Lineal der Timeline oder Feld **Scroll**).
2. **K** oder **Keyframe setzen**. Der neue Keyframe ist ausgewählt.
3. Element ziehen, vergrößern, drehen oder rechts Werte eintragen: Deckkraft, X, Y, Größe, Drehung.
4. **+ Eigenschaft** holt weitere Werte dazu: Flächen- und Textfarbe, Ecken, Zeichenabstand, Unschärfe, Helligkeit, Sättigung,
   Bildzoom und **Pfad zeichnen** (SVG-Linien zeichnen sich beim Scrollen). Das Kreuz daneben nimmt sie wieder weg.

Weiteres:
- **Rauten ziehen** verschiebt Keyframes, Umschalt+Klick oder ein Rahmen wählt mehrere, Werte gelten dann für alle.
- **Einrasten:** Abspielkopf und Rauten rasten an Keyframes anderer Elemente und an den 100vh-Marken ein (Alt: frei).
- **Übergang zum nächsten:** Linear, Weich, Auslaufen, Halten. Rechtsklick auf eine Raute öffnet Presets (Halten, Weich, Überschwingen …) und eine eigene Kurve.
- **Kurven-Spur:** das kleine Kurven-Symbol in der Zeile klappt die Kurven unter dem Element auf, dort ziehst du sie direkt.
- **Vorlage anwenden …** setzt fertige Bewegungen (Einblenden von unten, Von links hereingleiten, Heranzoomen, Parallax, Drehen und wachsen …).
- **Alt+←/→** springt zwischen Keyframes, **Alt+↑/↓** scrollt (mit Umschalt weiter). **Play** spielt die Szene ab.
- **Fertig abspielen** und **Nur einmal abspielen** (rechts unter Seite): Ein angefangener Abschnitt läuft von selbst bis zum nächsten Keyframe, beim Hochscrollen läuft nichts zurück.

Auf der Website laufen die Animationen über CSS: Wo der Browser es kann, übernimmt er die Scroll-Animation selbst, auch auf dem iPhone.

### Szene anheften, Scrolldauer und 100vh

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/bilder/anheften-dunkel.png"><img src="docs/bilder/anheften.png" alt="Rechts die Einstellungen der Seite mit Szene anheften und Scrolldauer 5800 px, oben das Lineal." width="100%"></picture>

- **Szene anheften** (rechts unter Seite, nichts ausgewählt): Die Szene bleibt stehen, der Scroll spielt die Timeline ab. **Scrolldauer (px)** legt fest, wie lange.
  Ohne Anheften scrollt die Szene ganz normal durch und die Elemente bewegen sich dabei.
- **Einzelne Elemente anheften:** Im Keyframe „Im Bildschirm angeheftet“ bleibt ein Element bis zum nächsten Keyframe im Bild stehen.
- **100vh = 800 px:** Das Feld unten in der Timeline legt fest, wie hoch ein Bildschirm im Editor ist. Der rote Rahmen, das Feld Höhe
  und das linke Lineal (als Band) zeigen den Wert. In der Timeline markieren Striche jede 100vh.
- **Höhe in vh schiebt nach:** Stellst du eine Fläche auf 100vh, rutschen die Elemente darunter mit nach unten. Auf der Website passt sich der Abstand der echten Fensterhöhe an.
- Braucht Text auf der Website mehr Platz als im Editor, rücken die Elemente darunter nach.

### Desktop, Tablet und Mobil

<img src="docs/bilder/ansichten.gif" alt="Klick auf Tablet und Mobil: Die Karte und die Texte ordnen sich für die schmaleren Bildschirme neu an." width="800">

- **Tablet** (600 bis 959 px Breite) und **Mobil** (unter 600 px) rechnet die App automatisch aus dem Desktop.
- Verschiebst du dort ein Element, gilt deine eigene Lage. Das Häkchen **Automatisch platzieren** (rechts, Tablet) oder **Alles neu raten lassen** (rechts unter Seite, Mobil) setzt zurück.
- **Eigene Handy-Keyframes:** In der Mobil-Ansicht beim Element das Häkchen **Keyframes vom Desktop übernehmen** wegnehmen, dann setzt du dort eigene.
  Häkchen wieder setzen, und die App rechnet wie vorher. Geht auch für Gruppen. (Bei angehefteten Szenen gelten die Desktop-Keyframes.)
- Bewegungen dauern auf dem Handy genauso viele Pixel Scrollen wie am Computer.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/bilder/mobil-keyframes-dunkel.png"><img src="docs/bilder/mobil-keyframes.png" alt="Mobil-Ansicht, Überschrift gewählt, rechts das Häkchen Keyframes vom Desktop übernehmen ist aus." width="100%"></picture>

<details><summary>Tablet und Mobil als Bild</summary>

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/bilder/tablet-dunkel.png"><img src="docs/bilder/tablet.png" alt="Tablet-Ansicht der Deutschlandkarte." width="100%"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/bilder/mobil-dunkel.png"><img src="docs/bilder/mobil.png" alt="Mobil-Ansicht der Deutschlandkarte." width="100%"></picture>
</details>

### Gruppen und Animationsgruppen

- **Gruppe:** mehrere Elemente wählen (Umschalt+Klick oder Rahmen ziehen), rechts **Gruppe erstellen** (Cmd/Strg+G). Klick wählt die Gruppe,
  Cmd/Strg-Klick ein Element darin. Gruppen können eigene Keyframes haben, die Mitglieder behalten ihre. Gruppen in Gruppen gehen auch.
  In der Timeline sind Gruppen einklappbare Ordner.
- **Animationsgruppe:** Zeilen in der Timeline mit Cmd/Strg-Klick wählen, Rechtsklick **Animationsgruppe anlegen**. Die Gruppe spielt zusammen fertig ab
  (ein Element raus, das nächste rein). A1, A2 … links in der Timeline zeigen, wer dazugehört.

### SVG importieren

**SVG** in der Werkzeugleiste. Flächen und Texte im SVG werden echte Elemente (in WordPress normale Blöcke), alles andere Bildteile.
Farben änderst du rechts unter **Farben des SVG**. Linien zeichnen sich beim Scrollen mit dem Keyframe-Wert **Pfad zeichnen**, **Richtung umkehren** am Element.
Das SVG wird beim Einlesen gesäubert: keine Skripte, keine fremden Adressen. Beispiel: [Schritt 2 der Deutschlandkarte](#2-karte-als-svg-importieren).

### WordPress-Seiten bearbeiten (Fluss)

Lädst du eine Seite aus WordPress, holt die App alle Blöcke: Szenen und alles dazwischen. Blöcke außerhalb einer Szene stehen als
Abschnitt **Normale Blöcke** in der Szenen-Auswahl.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/bilder/fluss-dunkel.png"><img src="docs/bilder/fluss.png" alt="Seite Über uns im Modus Fluss: Überschrift gewählt, rechts die Einstellungen des Blocks im Stil der App." width="100%"></picture>

- Die Seite sieht im Editor aus wie auf deiner Website, mit den Schriften, Farben und Abständen deines Themes. Was du nicht änderst, bleibt beim Speichern Zeichen für Zeichen gleich.
- Einfügen geht über die Werkzeugleiste der App, die Einstellungen des gewählten Blocks stehen rechts. Alle Core-Blöcke und Blöcke von Plugins gehen.
- **Scroll-Animation hinzufügen:** auch normale Blöcke bekommen Keyframes, relativ zu ihrer Lage auf der Seite (0 % = kommt unten ins Bild, 100 % = verlässt oben das Bild).
- **Frei | Fluss** oben wandelt einen Abschnitt in eine freie Szene und zurück. Animationen bleiben erhalten.
- Rechts unter **Abschnitte** legst du neue Abschnitte an und sortierst sie.

### Vorschau

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/bilder/vorschau-dunkel.png"><img src="docs/bilder/vorschau.png" alt="Vorschau-Fenster mit der Deutschlandkarte, oben Desktop, Tablet, Mobil, Breite und Diese Szene oder Alle Szenen der Seite." width="100%"></picture>

Auge oben rechts oder Cmd/Strg+P. Scrollen zum Testen, **Desktop | Tablet | Mobil**, **Breite** für jede Bildschirmbreite,
**Diese Szene** oder **Alle Szenen der Seite**. Die Vorschau nutzt denselben Code wie die Website.

### Speichern

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/bilder/speichern-dunkel.png"><img src="docs/bilder/speichern.png" alt="Speichern-Dialog mit sieben Möglichkeiten, die erste Auf Website speichern ist hervorgehoben." width="100%"></picture>

**Cmd/Strg+S** oder der blaue Knopf fragt, wohin: auf die Website, veröffentlichen, lokal als Projekt (`.scrollplaner`, Doppelklick öffnet die Datei in der App),
Speichern unter, Gutenberg-Code als Datei, als Website-Ordner, Code anzeigen. Zahl drücken oder Enter. Direkt lokal speichern: **Cmd/Strg+Alt+S**.
Projekte sind portabel: Bilder und Videos liegen in einem Medienordner neben der Projektdatei.

### WordPress verbinden und senden

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/bilder/wordpress-dunkel.png"><img src="docs/bilder/wordpress.png" alt="WordPress-Dialog: verbunden, die Szene ist mit der Seite Deutschlandkarte verknüpft, Knöpfe Nach WordPress senden und Als neue Seite anlegen, Status und Seitenliste." width="100%"></picture>

1. Menü **WordPress → Verbindung und Senden …** (Umschalt+Cmd/Strg+W) oder im Startbildschirm **Verbindung verwalten …**.
2. Website-Adresse eintragen, **Im Browser verbinden**, in WordPress anmelden und **Ja, ich genehmige diese Verbindung**.
   Die App bekommt ein eigenes Anwendungspasswort, dein Anmeldepasswort sieht sie nie. Klappt der Rücksprung nicht, unten von Hand eintragen.
3. Seite **Laden** (enthält schon eine Szene) oder **Verknüpfen**, dann **Nach WordPress senden**. Oder **Als neue Seite anlegen**.
4. **Status:** Entwurf, Veröffentlichen oder Planen (mit Datum), dann **Status setzen**.

Beim Senden kommen Bilder und Videos in die Mediathek (SVG als PNG), auf der Seite wird **nur die Szene ersetzt**.
Texte, Bilder, Videos und Buttons sind normale Gutenberg-Blöcke. Was du in WordPress an Text, Farbe, Hintergrund, Schriftstärke,
Ausrichtung oder Ecken änderst, kommt beim nächsten **Laden** in die App zurück. Mehrere Websites, gleichzeitiges Bearbeiten
und Voraussetzungen: [LIESMICH.md](LIESMICH.md#wordpress-verbinden).

Mit dem **Plugin** reicht ein Redakteurs-Konto. Die Szene ist dann ein eigener Block „Website-Planer-Szene“ mit Live-Vorschau
und Schritt-Regler im Block-Editor. Das Plugin lädt nichts von fremden Servern.

### Blöcke bauen (wie Szenen)

Menü **WordPress → Blöcke bauen …** (Umschalt+Cmd/Strg+B) öffnet das Fenster **Blöcke**. Es ist derselbe Editor wie für
Szenen, mit allen Funktionen (frei platzieren, Keyframes, Anheften, Video per Scroll, Gruppen, Tablet und Handy, Effekte),
und läuft parallel zum Seiten-Fenster.

1. **Neuer Block** (Startbildschirm des Fensters) und bauen wie eine Szene. Oben steht „Block: Name“.
2. **Speichern** (Cmd/Strg+S) → **Auf Website speichern**: Der Block landet in WordPress und steht im Block-Editor unter
   **Vorlagen**. Ändern und erneut senden ändert ihn auf allen Seiten.
3. Überschriften, Texte, Bilder und Buttons lassen sich in WordPress **je Einsatz** anders füllen (Vorlagen-Überschreibung,
   ab WordPress 6.6). Layout und Animation bleiben gleich.
4. **Im Scroll-Editor wiederverwenden:** WordPress → **Blöcke** → **Als Szene einfügen** holt eine Kopie als neue Szene
   hinter die aktuelle. **Bearbeiten** öffnet den Block selbst.

### Feld-Vorlagen bauen

Menü **WordPress → Feld-Vorlagen bauen …** öffnet das ältere Fenster für Blöcke mit Eingabefeldern (Bauplan).

<img src="docs/bilder/bloecke-bauen.png" alt="Fenster Blöcke bauen mit der Vorlage Zeitstrahl: links der Aufbau, in der Mitte die Vorschau mit Timeline, rechts die Gestaltung." width="100%">

1. **Vorlage** wählen (Zeitstrahl, Karten-Raster, Fragen und Antworten, Freie Fläche, Zahlen und Fakten) und **Neu aus Vorlage**, oder **Aus SVG …**.
2. Links Titel, Name und **Aufbau**: Teile hinzufügen, verschieben, wiederholen. Rechts die Gestaltung (Anordnung, Abstände, Farben, auf dem Handy).
3. In der Mitte Teile anklicken und ziehen. Unten eine Keyframe-Timeline je Teil: Auf der Website läuft jedes Teil nach seiner Lage im Bild.
4. **An WordPress senden**: Der Block steht danach im Block-Editor zur Verfügung, mit allen Farben und Schriften des Themes.

### Slider

Das Plugin bringt den Block **Website-Planer-Slider** mit: Folien manuell, mit Autoplay oder beim Scrollen, Pfeile, Navigation,
Übergänge und Design in der Seitenleiste des Block-Editors. In der App erscheint er wie jeder andere Block.

<img src="docs/bilder/slider-website.png" alt="Zwei Slider auf einer Website: oben ein Vollbild-Slider mit Pfeilen, darunter ein Karten-Slider mit drei Karten." width="100%">

### Export ohne WordPress

- **Gutenberg-Code als Datei** (Cmd/Strg+E) oder **Code anzeigen und kopieren**: zum Einfügen im Code-Editor von WordPress, ohne Plugin.
- **Als Website-Ordner** (Umschalt+Cmd/Strg+E): eigenständige HTML-Seite mit allen Medien.
- **Datei → Code einfügen (Import)** liest Gutenberg-Code oder eine Projektdatei wieder ein.

Kein Export lädt etwas von fremden Servern (keine Schriften, keine Bibliotheken).

### Hell und dunkel

Symbol neben Rückgängig/Wiederholen oder Menü **Ansicht → Erscheinungsbild** (wie System, Hell, Dunkel). Alle Bildschirmfotos
in diesem README gibt es in beiden Varianten.

### Tastenkürzel

Auf Windows und Linux Strg statt Cmd, Alt statt Option.

| Kürzel | Funktion |
|---|---|
| Cmd+S | Speichern-Auswahl (Website, veröffentlichen, lokal …) |
| Cmd+Alt+S | Projekt direkt lokal speichern |
| Umschalt+Cmd+S | Speichern unter |
| Cmd+N / Cmd+O | Neue Szene / Projekt öffnen |
| Umschalt+Cmd+H | Startbildschirm |
| Umschalt+Cmd+W | WordPress: Verbindung und Senden |
| Umschalt+Cmd+B | Blöcke bauen |
| Cmd+P | Vorschau |
| Cmd+E / Umschalt+Cmd+E | Gutenberg-Code exportieren / Website-Ordner |
| Cmd+I | Code einfügen (Import) |
| Umschalt+Cmd+R | Lineal ein/aus |
| Cmd+Z / Umschalt+Cmd+Z | Rückgängig / Wiederholen |
| Cmd+G | Gruppe erstellen |
| K | Keyframe setzen |
| Alt+← / Alt+→ | zum vorigen / nächsten Keyframe |
| Alt+↑ / Alt+↓ | scrollen (mit Umschalt weiter) |
| Pfeiltasten | Element schieben (Umschalt: 10 px) |
| Alt beim Ziehen | ohne Raster und Einrasten |
| Strg + Mausrad | Zoom (Fläche und Timeline) |

## Für Entwickler

### Schnellstart
```
npm install
npm start
```

### Tests
```
npm test                                   # Unit- und Editor-Tests (Playwright-Chromium)
xvfb-run -a npm run test:e2e               # echte App gegen Mock-WordPress
npm run test:safari                        # Export-Seiten in WebKit mit iPhone-Profil (WebKit nötig, sonst übersprungen)
bash scripts/wp-lokal.sh /tmp/wp.env       # echtes WordPress lokal (Ubuntu-Pakete)
set -a; . /tmp/wp.env; set +a; xvfb-run -a node --test test/e2e/echtes-wp.test.js
npm run spec:abdeckung                     # welche Spec-IDs haben noch keinen Test?
```
Die CI führt alles aus, auch den Test gegen echtes WordPress (Job `wordpress`).

### Bilder und Videos dieses README neu aufnehmen
```
xvfb-run -a npm run readme:bilder                    # alle
xvfb-run -a node tools/readme/aufnahmen.js wordpress  # nur eine Aufnahme
```
Startet die echte App gegen das nachgebaute WordPress und schreibt nach `docs/bilder/` (PNG hell und `-dunkel`, GIF über ffmpeg).
Das Slider-Bild stammt von einem echten WordPress und werden nicht neu aufgenommen.

### Aufbau
```
renderer/index.html     Editor (eine Datei)
renderer/bloecke.html   Fenster „Blöcke bauen“, renderer/bauplan.js Baupläne
renderer/svgimport.js   SVG lesen und zerlegen (Kopie im Editor über npm run svg:einbetten)
renderer/vendor/        Gutenberg-Block-Editor für die Desktop-App (vorgebaut, siehe tools/gutenberg)
tools/gutenberg/        Baut renderer/vendor/gutenberg.js aus den offiziellen WordPress-Paketen
tools/readme/           Aufnahmen für dieses README
main.js, preload.js     Electron-Hauptprozess und sichere Brücke
wp.js                   WordPress-REST-Anbindung
verbinden.js            Direkt verbinden über die WordPress-Freigabe für Apps
projekt.js              Portable Projekte (Medienordner neben der Projektdatei)
wordpress-plugin/       WordPress-Plugin „Website Planer“ (Szene, Slider, eigene Blöcke, Einstellungsseite)
scripts/                Plugin-Laufzeit und -ZIP, lokales WordPress zum Testen, Spec-Abdeckung
test/                   Unit-Tests (npm test), Mock-WordPress, Ende-zu-Ende-Tests (test/e2e)
docs/beispiele/         Beispielprojekt Deutschlandkarte mit SVG
docs/bilder/            Bilder und Videos dieses README
CLAUDE.md               Projektregeln für Claude
PROGRESS.md             Arbeitsliste in Phasen
ENTSCHEIDUNGEN.md       Wünsche, Annahmen, Festlegungen
BERICHT.md              Ehrlicher Stand je Phase
docs/ARCHITEKTUR.md     Technik: Datenmodell, Export-Format, Electron, WordPress
docs/UI-STIL.md         Aussehen des Editors
docs/spec/              Anforderungen in Häppchen (INDEX.md, ZUSATZ.md)
.claude/                Skills und Subagents für die autonome Arbeit
setup/                  Anleitung, Prompts, Cloud-Umgebung
```

### Weiterentwickeln mit Claude
In einer neuen Session auf claude.ai/code mit diesem Repo: Text aus [`setup/prompts/2-WEITER.md`](setup/prompts/2-WEITER.md) schicken.
Claude arbeitet dann den nächsten offenen Punkt aus `PROGRESS.md` ab. Hintergrund: [`setup/ANLEITUNG.md`](setup/ANLEITUNG.md).

## Lizenzen
Die Skills `caveman`, `caveman-commit`, `caveman-review`, `investigate-first`, `surgical-patch` und `verify-and-stop` stammen unverändert aus https://github.com/JuliusBrussee/caveman (Apache-2.0). Lizenz und Herkunft: `.claude/skills/caveman/LIZENZ/`.

Der Block-Editor in `renderer/vendor/gutenberg.js` ist aus den offiziellen Gutenberg-Paketen von WordPress gebaut (GPL-2.0-or-later, React unter MIT). Herkunft und Versionen: `renderer/vendor/LIZENZ.md`, `tools/gutenberg/package.json`.

Die Karte in `docs/beispiele/deutschland-bundeslaender.svg` beruht auf Natural Earth (gemeinfrei, naturalearthdata.com).
