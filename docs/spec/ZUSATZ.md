# Zusatz-Anforderungen (Momo)

Ergänzt die Spec um Wünsche, die später dazukommen. Eigene ID-Liste, wird von `npm run spec:abdeckung` zusätzlich zu INDEX.md gelesen.
Format: Abschnitt je Phase, darunter je Anforderung eine Zeile mit ID (eigenes Präfix, z. B. `ZUS-` plus Nummer) und prüfbarem Satz.

<!-- Noch keine Zusatz-Anforderungen. Beispiel:
## Phase 5 – Mobilansicht
- ZUS-01 Alle Seiten sind ab 360 px Breite ohne waagerechtes Scrollen bedienbar.
-->

## Phase 6 – Vollständiges Plugin, direkte Verbindung, Sicherheit (Momo, 04.12.2026)
- ZUS-01 Das WordPress-Plugin ist vollständig: installierbares ZIP (Plugins → Installieren → Plugin hochladen), Seite unter Einstellungen → Scrollplaner mit Status (Version, Anwendungspasswörter verfügbar, HTTPS) und Anleitung, hinterlässt beim Löschen keine Daten.
- ZUS-02 Die App verbindet sich direkt mit der Website: Adresse eingeben, „Im Browser verbinden“, in WordPress „Genehmigen“ → verbunden, ohne Passwort abzutippen (WordPress-Freigabe für Anwendungen). Die App sieht das Anmeldepasswort nie. Von Hand mit Anwendungspasswort geht weiter.
- ZUS-03 Die Rückmeldung aus dem Browser wird nur angenommen, wenn sie zur gerade gestarteten Anfrage gehört (Einmal-Code, höchstens 10 Minuten alt) und von der angefragten Website stammt. Ohne HTTPS nur für localhost.
- ZUS-04 Plugin sicher gegen Autoren ohne Admin-Rechte: Block-Attribute können kein Script, keine externen Quellen und kein CSS außerhalb der eigenen Szene einschleusen (Website und Block-Editor). Einstellungsseite nur mit Recht manage_options.
- ZUS-05 Sicherheit ist getestet: Unit-Tests mit Angriffsmustern und ein Ende-zu-Ende-Test gegen echtes WordPress mit einem Mitarbeiter-Konto (contributor).
- ZUS-06 Dark Mode in der App: Umschalter „Erscheinungsbild“ (wie System, Hell, Dunkel) in der Werkzeugleiste und im Menü Ansicht. Die Wahl bleibt nach dem Neustart erhalten; in der App folgen auch Menüs und Dialoge.

## Phase 7 – Normale Block-Einstellungen, Status, mehrere Websites, gleichzeitiges Bearbeiten (Momo, 05.12.2026)
- ZUS-07 Texte, Überschriften, Buttons, Flächen und Bilder sind ganz normale Gutenberg-Blöcke, deren Standard-Einstellungen wirken: Textfarbe, Hintergrund, Schriftstärke und Ausrichtung (Text), Farben und Ecken (Button), Hintergrund und Ecken (Fläche), Ecken (Bild). Die App schreibt diese Werte genau so, wie Gutenberg sie speichert, und liest in WordPress geänderte Werte beim Laden zurück. Position, Größe, Schriftgröße und Animation bleiben beim Scrollplaner.
- ZUS-08 Status aus der App: beim Senden wählen zwischen Entwurf, Veröffentlichen und Planen (Datum und Uhrzeit). Die Liste der Seiten zeigt den Status (Entwurf, Veröffentlicht, Geplant mit Datum, Privat, Ausstehend).
- ZUS-09 Mehrere Websites: verbundene Websites bleiben gespeichert; im WordPress-Dialog wählst du die Website oder fügst eine weitere hinzu. Entfernen einer Website löscht nur ihre Zugangsdaten in der App. Die zuletzt genutzte Website ist vorausgewählt.
- ZUS-10 Gleichzeitiges Bearbeiten: Wurde die Seite seit dem Laden in WordPress geändert, warnt die App vor dem Senden (wer, wann) und bietet „Trotzdem senden“, „Zuerst neu laden“ und „Abbrechen“. Mit Plugin zeigt die App außerdem, wenn gerade jemand die Seite im Block-Editor offen hat, und WordPress zeigt anderen die übliche Sperre, solange die App die Seite bearbeitet.

## Umbenennung (Momo, 05.12.2026)
- ZUS-11 Die App heißt „Website Planer“: Fenster, Menüs, Builds, Plugin-Anzeige, Block-Titel und Doku. Technische Namen (Dateiendung .scrollplaner, Link-Schema, Plugin-Ordner, Block-Namen) bleiben, damit gespeicherte Projekte, Verbindungen und Seiten weiter funktionieren.

## Phase 8 – Szene anheften, ganze Seite in der App (Momo, 05.12.2026)
- ZUS-12 Szene anheften: Schalter „Szene anheften“. Die Szene bleibt bildschirmhoch stehen, während weitergescrollt wird; der Scroll spielt in dieser Zeit die Timeline ab (Bewegung, Deckkraft, Größe, Drehung, Video-Frames per Scroll). Die Scrolldauer ist frei einstellbar, danach geht der normale Scroll weiter. Gilt auf Desktop und Mobil, in WordPress mit und ohne Plugin; die Blöcke bleiben normale Gutenberg-Blöcke.
- ZUS-13 Ganze Seite in der App: Alle Blöcke einer WordPress-Seite erscheinen in der App, auch die außerhalb einer Szene, als normale Blöcke ohne Animation (Abschnitte „Blöcke“ neben den Szenen, in der Reihenfolge der Seite). Überschrift, Absatz, Bild, Video und Button sind in der App bearbeitbar und lassen sich neu anlegen; andere Blöcke (z. B. Spalten, Galerie, Plugin-Blöcke) werden angezeigt und Zeichen für Zeichen unverändert zurückgesendet. Senden schreibt die ganze Seite. Fremde Inhalte werden nur abgeschottet angezeigt (kein Script, keine externen Anfragen außer Bildern/Videos der eigenen Website).
- ZUS-14 Timeline-Bedienung: Beim Schieben der Timeline bleibt der Bildschirm-Rahmen im Blick (die Fläche scrollt mit). Klick auf einen Keyframe setzt den Abspielkopf dorthin. Bei einem animierten Element ändern Verschieben, Größen-Griffe und Drehgriff die Werte des Keyframes am Abspielkopf (x/y, Größe, Drehung); gibt es dort keinen, wird er beim Ziehen angelegt. Auswahlrahmen und Griffe sitzen am sichtbaren, animierten Element. Elemente ohne Animation verschiebt Ziehen wie bisher.
- ZUS-15 Tour durch die App: Geführte Tour (Knopf mit Fragezeichen oben und Menü Hilfe › Tour durch die App) zeigt nacheinander Elemente, Fläche, Eigenschaften, Timeline, Keyframes, Vorlagen, Abspielen, Desktop/Mobil, Szenen, Vorschau, WordPress (nur App), Export. Jeder Schritt hebt den Bereich hervor und erklärt ihn in zwei, drei Sätzen; Weiter, Zurück, Tour beenden, Pfeiltasten und Esc. Beim ersten Start markiert ein Punkt den Tour-Knopf, die Tour startet nicht von selbst.
- ZUS-16 Update-Hinweis wie in der Planer-Familie: Die App fragt beim Start die GitHub-Releases ab und zeigt bei einer neueren Version „Version X ist verfügbar (du hast Y). Lade sie herunter und installiere sie über die alte.“ mit „Herunterladen“ (öffnet die Release-Seite) und „Schließen“. Offline oder bei Fehlern kein Hinweis. Oben neben dem Projektnamen steht die Versionsnummer; Klick zeigt „Was ist neu in Version X?“ aus CHANGELOG.md.
- ZUS-17 Gruppen: Mehrere Elemente auswählen, rechts „Gruppe erstellen“ (Strg+G). Ein Klick wählt die ganze Gruppe, Strg-/Cmd-Klick ein einzelnes Element darin. Gruppe umbenennen, auflösen (Strg+Umschalt+G), duplizieren (neue Gruppe). Verschieben einer Gruppe abseits von 0 % setzt bei allen Mitgliedern den Keyframe am Abspielkopf. In WordPress bleiben es einzelne Blöcke; die Gruppe steht nur in den Szenendaten und kommt beim Laden zurück.
- ZUS-18 Zoom: Fläche 20–200 % per Regler oder Strg + Mausrad, „Einpassen“ setzt zurück. Timeline 100–800 % per Regler oder Strg + Mausrad, mit feinerer Teilung, der Abspielkopf bleibt im Blick. Vorschau in frei wählbarer Breite (320–2560 px); breiter als das Fenster wird verkleinert dargestellt, unter 768 px gilt das Mobil-Layout.
