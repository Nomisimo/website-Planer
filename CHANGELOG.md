# Änderungen

## [0.0.1-beta-12]
- Plugin 1.7.0: Andocken, Text ausstanzen, Verläufe und Effekte, Text bleibt in der Fläche. Nach dem Update die Seiten neu senden.
- Andocken: Am Keyframe trägst du eine ID oder Klasse deiner Website ein (zum Beispiel das Logo). Auf der Website landet das Element an diesem Keyframe genau auf dem Ziel, auf jeder Bildschirmgröße, auf Wunsch mit Übergabe an das Ziel.
- Keyframe auf einen Blick: Werte, die sich in einem Keyframe nicht ändern, sind ausgegraut und bleiben bearbeitbar.
- Der Farbwähler öffnet immer mit dem Hex-Feld, dazu Farbfeld, Farbton und zuletzt benutzte Farben. Die Farbtafel des Systems gibt es weiter über „Systemfarben …“.
- Rechte Leiste: Sie springt beim Wechsel zwischen Elementen nicht mehr nach oben. Bereiche verschiebst du am Griff und klappst sie ein, die App merkt sich das.
- Eine Höhe in vh (zum Beispiel 100vh) verschiebt im Editor nichts mehr: Die Fläche wächst nach unten und kann als Hintergrund hinter den anderen Elementen liegen. Auf der Website gleicht der Abstand weiterhin die echte Fensterhöhe aus.
- Fläche scrollt nicht mehr endlos ins Leere: Hilfslinien aus dem Lineal reichen jetzt nur bis zum Rand der Ansicht. Vorher ragten sie weit hinaus, und unter der Szene kam nur noch leere Fläche.
- Text ausstanzen: Wähle bei einer Überschrift oder einem Text „Text ausstanzen aus“ und eine Fläche oder ein Bild dahinter. Die Buchstaben schneiden ein Loch hinein, durch das man sieht, was dahinter liegt, zum Beispiel ein Bild. Bewegt, dreht oder skaliert sich der Text beim Scrollen, wandert das Loch mit. Auf der Website mit dem Plugin nach dem nächsten Plugin-Update.
- Verläufe: Flächen, Text-Hintergründe, Buttons und das Farb-Overlay von Bildern können jetzt einen linearen oder radialen Verlauf haben, auch mit durchsichtigen Stellen. In der Vorschau ziehst du die Farbpunkte entlang der Linie, drehst den Winkel oder verschiebst die Mitte.
- Schatten, Weichzeichner und Milchglas (Dahinter weichzeichnen) für Elemente. Schatten-Stärke und Verlaufswinkel lassen sich im Keyframe animieren.
- Text bleibt in der Fläche: Liegt Text (oder ein anderes Element) auf einer Fläche, einem Bild oder Video, richtet er sich nach dieser Fläche. Ist die Fläche 100vh hoch und das Fenster kleiner, bleibt der Text drin. Rechts unter Position wählst du den Anker: Oben, Mitte, Unten oder Mitwachsen, waagerecht Mitte, Links, Rechts oder Mitwachsen. Die Fläche verschieben nimmt ihre Elemente mit (Strg oder Cmd: nur die Fläche). Plugin-Laufzeit aktualisiert, Seiten nach dem Update neu senden.
- Blöcke baust du jetzt genau wie Szenen: im neuen Fenster „Blöcke“ (Menü WordPress → Blöcke bauen …, Umschalt+Cmd/Strg+B) mit allen Funktionen des Scroll-Editors. Speichern legt den Block in WordPress an, dort steht er im Block-Editor unter Vorlagen.
- Texte, Bilder und Buttons eines Blocks kannst du in WordPress je Seite anders füllen, Layout und Animation bleiben gleich.
- Blöcke im Scroll-Editor wiederverwenden: WordPress → Blöcke → „Als Szene einfügen“.
- Seiten- und Blöcke-Fenster laufen parallel. Das bisherige Fenster mit Feld-Vorlagen heißt jetzt „Feld-Vorlagen bauen …“.

## [0.0.1-beta-11]
- Startbildschirm zeigt jetzt alle Seiten deiner verbundenen Websites mit Vorschaubild, Status und wann sie zuletzt bearbeitet wurden. Sortieren nach „Zuletzt bearbeitet“ oder „Aufbau“, Klick öffnet die Seite. Im Menü WordPress ganz oben.
- Cmd+S fragt jetzt, wohin: auf die Website, veröffentlichen, lokal als Projekt, Speichern unter oder als Export. Zahl drücken oder Enter. Direkt lokal speichern geht mit Cmd+Alt+S.
- Entwürfe bekommen im Startbildschirm ein Vorschaubild aus der Vorschau der App, veröffentlichte Seiten eins von der Website.
- Die Szenen-Auswahl oben ist jetzt eine aufgeräumte Liste: nach Seite gruppiert, mit Art und Anzahl der Elemente, Haken an der aktuellen Szene.
- Oben rechts gibt es statt WordPress, Import und Export jetzt nur noch den blauen Knopf „Speichern“ mit Diskette. Import findest du im Menü Datei, Verbindung und Seiten über das Haus.
- Höhe in vh schiebt alles darunter mit: Stellst du eine Fläche auf 100vh, rutschen die Elemente darunter nach unten statt zu überlappen. Auf der Website passt sich der Abstand der echten Fensterhöhe an. Plugin 1.6.6, Seiten nach dem Update neu senden.
- 100vh sichtbar: Das Feld unten in der Timeline heißt jetzt „100vh = 800 px“ und steht auch in der Mobil-Ansicht. Der Bildschirm-Rahmen und das Feld Höhe nennen den Wert, das linke Lineal zeigt den Bildschirm als Band.
- Lineal steht fest am oberen und linken Rand der Ansicht, die Skala läuft beim Scrollen mit.
- WordPress-Seiten sehen im Editor jetzt aus wie auf deiner Website: mit den Schriften, Farben und Abständen deines Themes. Was du nicht änderst, bleibt beim Speichern Zeichen für Zeichen gleich.
- Keine WordPress-Oberfläche mehr auf der Fläche: Einfügen geht über die Werkzeugleiste der App, Einstellungen des gewählten Blocks stehen rechts im Stil der App. Im Dark Mode ist alles dunkel und gut lesbar.
- Neue Tablet-Ansicht: Sie wird automatisch aus dem Desktop berechnet. Erst wenn du dort selbst etwas verschiebst, gilt deine eigene Lage. „Automatisch platzieren“ setzt sie zurück.
- Animationen laufen auf der Website flüssiger: Wo der Browser es kann, übernimmt er die Scroll-Animation selbst, auch auf dem iPhone.
- iPhone: Die Seite springt nicht mehr, wenn die Adressleiste beim Scrollen auftaucht oder verschwindet.
- Pfad zeichnen klappt jetzt auch in Safari und auf dem iPhone zuverlässig.
- Braucht Text auf der Website mehr Platz als im Editor, rücken die Elemente darunter nach, statt überdeckt zu werden.

## [0.0.1-beta-10]
- Handy: Szenen sind nur noch so lang wie ihr Inhalt und ihre letzte Bewegung, kein leerer Platz mehr unten. Bewegungen dauern auf dem Handy genauso viele Pixel Scrollen wie am Computer. Seiten neu senden, damit es auf der Website ankommt.
- Tablets: unter 960 px Breite gilt die Handy-Ansicht, sie wächst höchstens auf 140 % und steht mittig. Keine winzige Schrift mehr auf dem iPad hochkant, keine riesige auf großen Handys quer. Plugin 1.6.3.
- Eigene Handy-Keyframes: In der Mobil-Ansicht beim Element das Häkchen „Keyframes vom Desktop übernehmen“ wegnehmen, dann setzt du dort eigene. Häkchen wieder setzen, und die App rechnet wie vorher. Geht auch für Gruppen-Animationen.
- Keyframes können jetzt mehr: Flächen- und Textfarbe, Ecken, Zeichenabstand, Unschärfe, Helligkeit und Sättigung. Im Keyframe auf „+ Eigenschaft“ klicken und auswählen, das Kreuz daneben nimmt sie wieder weg. Bildzoom und Pfad zeichnen findest du jetzt auch dort. Plugin 1.6.4.
- Steht der Abspielkopf genau auf einem Keyframe des gewählten Elements, ist der Keyframe gleich mit ausgewählt.

## [0.0.1-beta-9]
- Keyframes entstehen nur noch mit K. Ohne gewählten Keyframe verschiebst du das Element, die Animation wandert mit.
- Breite und Höhe auch in vw, vh und %, Größe im rechten Feld ändert sich um die Mitte.
- Ausrichten und Verteilen wie in Illustrator, an der Auswahl oder an der Scroll-Ansicht.
- Lineal klebt ohne Ruckeln und verdeckt die Scroll-Marke nicht mehr. Hilfslinien rasten an Elementen und an der Mitte der Ansicht ein, der Cursor bleibt nicht mehr hängen.
- Timeline: Feld für den Abspielkopf, Marken alle 100vh mit Einrasten, Fensterhöhe einstellbar. Alt+←/→ springt zwischen Keyframes, Alt+↑/↓ scrollt (Umschalt: weiter).
- Ebenen: Liste in Stapelfolge (unten liegt vorn), Zeilen ziehen ändert Reihenfolge und Gruppe, Feld „Ebene“.
- Gruppen: Gruppen in Gruppen, gemeinsame Griffe zum Skalieren und Drehen, Name statt „Gruppe:“, einzelne Elemente in der Timeline wählbar, „Fertig abspielen“ geht auch für Gruppen.
- Bilder: Fokuspunkt und Zoom, Überlagerungsfarbe, Transparenz bleibt beim Import erhalten.
- SVG: Farben änderbar (auch in „Blöcke bauen“), „Pfad zeichnen“ geht jetzt auch für gefüllte Linien.
- Deckkraft als fester Wert ohne Keyframe, Ecken neu 0 px.
- Block-Editor: Navigation und andere Blöcke mit Website-Daten laden über die Verbindung; offline erklärt ein Hinweis, warum sie leer bleiben.
- Plugin 1.6.2 (Masken für SVG-Teile). Seiten nach dem Update neu senden.

## [0.0.1-beta-8]
- Animationsgruppen: Elemente wählen, Rechtsklick „Animationsgruppe anlegen“. Die Gruppe spielt zusammen fertig ab (ein Element raus, das nächste rein). Links in der Timeline zeigt A1, A2 … wer dazugehört.
- Rechtsklick-Menüs sind jetzt die nativen Menüs von macOS und Windows.
- Mac: Umschalt+Cmd+R schaltet das Lineal wieder ein und aus (Menü Ansicht › Lineal ein/aus).
- Ruhige obere Leiste: zwei feste Zeilen, Knöpfe bleiben an ihrem Platz. Bei wenig Platz verschwinden nur die Beschriftungen.
- Block-Editor in WordPress: Der Schritt-Regler zeigt die Szene wieder an jedem Keyframe (Plugin 1.6.1).
- Handy: Seitliche Bewegungen bleiben im Bild, wenn sie es auf Desktop tun (Video in /szene-2/ ragte rechts heraus).
- Handy: animierte Szenen (zum Beispiel Video per Scroll) behalten die Scroll-Strecke von Desktop. Vorher war die Szene auf dem Handy so kurz, dass das Video in wenigen Pixeln durchsprang. Seite nach dem Update neu senden.

## [0.0.1-beta-7]
- Startbildschirm (Haus-Knopf, Umschalt+Cmd/Strg+H): Seiten mit ihren Szenen, zuletzt geöffnete Projekte. Szenen-Auswahl nach Seite gruppiert, Vorschau merkt sich „Alle Szenen der Seite“.
- Videos per Scroll laufen ruhiger: kein Stau mehr beim schnellen Scrollen (Seite nach dem Update neu senden).
- SVG-Linien zeichnen sich beim Scrollen: im Keyframe „Pfad zeichnen %“ setzen, „Richtung umkehren“ am Element.
- „Blöcke bauen“: Keyframe-Timeline für jedes Teil (Deckkraft, Lage, Größe, Drehung, Übergänge, Vorlagen). Auf der Website läuft jedes Teil nach seiner Lage im Bild.
- Szenen: WordPress-Blöcke als freie Elemente (Werkzeug „Block“): Liste, Zitat, Tabelle, Spalten und alle anderen Blöcke frei platzieren und per Scroll animieren. Fluss-Abschnitte bleiben schlankes natives Gutenberg.
- Schalter „Frei | Fluss“ je Abschnitt: wandelt eine Szene in normale Blöcke um und zurück, Animationen bleiben erhalten.
- „Blöcke bauen“: SVG-Teile (Datei wählen oder ersetzen), Linien zeichnen sich mit dem Keyframe-Wert „Pfad zeichnen“.
- Timeline: Kurven-Spur unter einem Element aufklappen, Kurven direkt ziehen, Rechtsklick auf einen Anker wendet Presets an.
- „Blöcke bauen“ als freie Fläche: Teile im View anklicken und ziehen, Griffe ändern die Größe, Einrasten, Pfeiltasten, Cmd/Strg+Z. Gruppen mit Anordnung „Frei“, auf dem Handy untereinander. „Leer“ und die neue Vorlage „Freie Fläche“ starten frei.
- Plugin 1.6.0 (freie Anordnung und Keyframes in eigenen Blöcken, Pfad zeichnen, ruhigere Videos): nach dem Update auch das Plugin-ZIP installieren.

## [0.0.1-beta-6]
- Normale Blöcke im echten Block-Editor von WordPress (alle Core-Blöcke, auch eigene Blöcke).
- Klick auf der Fläche trifft immer ein sichtbares Element; unsichtbare bleiben über die Timeline wählbar.
- Neue Keyframes laufen linear. Rechtsklick auf einen Keyframe öffnet den Kurven-Editor mit Presets (Halten, Weich, Überschwingen …) und eigener Kurve.
- Videos laufen mit dem Scroll, auch ohne Videozeit-Keyframes, im Editor und in der Vorschau.
- Lineal mit Umschalt+Cmd/Strg+R, Hilfslinien aus dem Lineal ziehen, Elemente rasten daran ein.
- „Bild“ legt einen leeren Bildrahmen an: Bild hineinziehen oder hineinklicken.
- Abspielen und Abspielkopf laufen flüssiger.
- Normale Blöcke bekommen eigene Scroll-Animationen: Block wählen, „Scroll-Animation hinzufügen“, Keyframes in der Timeline (relativ zur Lage des Blocks).
- Block-Editor: Ebenen links in der Timeline mit allen Blöcken (verschachtelt, einklappbar), Doppelklick benennt um.
- Plugin 1.5.0 (eigene Kurven, Videos, Block-Animation in der Laufzeit): nach dem Update auch das Plugin-ZIP installieren.

## [0.0.1-beta-5]
- Plugin 1.4.0 gehört dazu: nach dem Update auch das Plugin-ZIP auf der Website installieren.
- Timeline: Gruppen sind einklappbare Ordner, Mitglieder stehen eingerückt darunter und behalten eigene Keyframes.
- Browser-Version (Artifact) entfällt, nur noch Desktop-App (D-74).
- Fertig abspielen und Nur einmal abspielen gelten für die ganze Szene; die Animation passt sich dem Scroll-Tempo an, ohne Scrollen läuft sie in der eingestellten Dauer (Szene oder Keyframe).
- Timeline: mehrere Elemente mit Umschalt/Strg wählen und gemeinsam einstellen, Keyframes per Rahmen wählen, Zoom bis 1 %.
- Rechtsklick-Menü „Block hier einfügen“ und „/“-Befehl in Texten.
- Vorschau für diese Szene oder die ganze Seite.
- Timeline-Höhe und rechte Leiste mit der Maus ziehbar.
- Programmtext lässt sich nicht mehr versehentlich markieren, Strg/Cmd+A wählt alle Elemente.
- Plugin: Im Block-Editor lässt sich die Animation einer Szene Schritt für Schritt durchschalten, damit übereinanderliegende Texte bearbeitbar sind.

## [0.0.1-beta-4]
- Neue Seite aus der App: nimmt nur neue Abschnitte mit, nie die Inhalte einer geladenen Seite.
- Fertig abspielen: ein angefangener Animationsabschnitt läuft von selbst bis zum nächsten Keyframe.
- Nur einmal abspielen: beim Hochscrollen läuft nichts zurück.
- Gruppen haben eigene Keyframes; die Elemente darin können zusätzlich eigene Animationen haben.

## [0.0.1-beta-3]
- Update-Hinweis: Die App zeigt an, wenn auf GitHub eine neuere Version liegt. Klick auf die Versionsnummer zeigt „Was ist neu?“.
- Tour durch die App (Knopf mit Fragezeichen oben, Menü Hilfe).
- Timeline: Der Bildschirm-Rahmen bleibt beim Schieben im Bild, Klick auf einen Keyframe springt dorthin.
- Animieren durch Ziehen: Verschieben, Griffe und Drehgriff ändern den Keyframe am Abspielkopf oder legen ihn an.
- Gruppen: mehrere Elemente auswählen, rechts „Gruppe erstellen“ (Strg+G). SVG-Importe kommen als Gruppe.
- Zoom für Fläche und Timeline, Vorschau in frei wählbarer Breite.
- Keyframes rasten ein, Umschalt+Klick wählt mehrere.
- Keyframes zeigen die direkte Lage (X, Y, Breite, Höhe, Drehung) statt Verschiebung.
- Element im Bildschirm anheften: bleibt beim Scrollen stehen bis zum nächsten Keyframe.
- Timeline in px Scroll statt Prozent; Keyframes bleiben an ihrer Stelle, wenn die Szene höher wird.
- Elemente am linken oder rechten Rand festhalten oder mitwachsen lassen (breite Bildschirme).

## [0.0.1-beta-2]
- Mac-Build nur noch für Intel-Macs.

## [0.0.1-beta-1]
- Erste Beta: Szenen frei gestalten, beim Scrollen animieren, Szene anheften, normale Blöcke der ganzen Seite, Senden an WordPress.
