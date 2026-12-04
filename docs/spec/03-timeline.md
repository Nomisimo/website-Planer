# 3. Scroll-Timeline und Video

Die x-Achse der Timeline ist der Scroll-Fortschritt der Szene: 0 % = Oberkante oben im Fenster, 100 % = Unterkante unten.

- **FA-30** [P1] ✅ Timeline unter der Fläche: Lineal 0–100 %, je Element eine Spur, Abspielkopf per Klick oder Ziehen auf Lineal/Spur. Die Fläche zeigt den Zustand am Abspielkopf (abschaltbar: „Animation auf der Fläche zeigen“) und einen gestrichelten Rahmen „Bildschirm bei N % Scroll“.
- **FA-31** [P1] ✅ Keyframe setzen über „Keyframe setzen“, Taste K oder Doppelklick in eine Spur. Existiert an der Stelle schon einer (±0,6 %), wird er ausgewählt. Rauten lassen sich ziehen, „Keyframe löschen“ / Entf entfernt sie.
- **FA-32** [P1] ✅ Werte je Keyframe: Zeitpunkt %, Deckkraft %, Größe %, Verschieben X/Y (px), Drehung °, Übergang zum nächsten (Linear, Weich, Auslaufen). Zwischen Keyframes wird interpoliert, vor dem ersten/nach dem letzten gilt dessen Wert.
- **FA-33** [P1] ✅ Vorlagen: Einblenden von unten, Einblenden, Von links/rechts hereingleiten, Heranzoomen, Parallax, Drehen und wachsen. Einblende-Vorlagen starten, wenn das Element unten ins Bild kommt. Ist es schon beim Laden sichtbar, wird daraus ein Ausblenden beim Wegscrollen.
- **FA-34** [P2] ✅ Abspielen-Knopf: fährt den Abspielkopf in 7 s von der aktuellen Stelle bis 100 % und scrollt die Fläche mit.
- **FA-35** [P1] ✅ Mobil werden die Keyframe-Zeiten automatisch verschoben (um den Unterschied, wann das Element ins Bild kommt), Bewegungen X/Y auf 60 %. Gespeichert wird nur die Desktop-Zeit.
- **FA-36** [P1] ✅ Video mit drei Wiedergabe-Arten: „Scroll steuert die Videozeit“, „Läuft automatisch in Schleife“, „Mit Steuerleiste“. Bei Scroll-Steuerung ist die Videozeit (s) ein Keyframe-Wert; „Video über den Scroll-Weg abspielen“ verteilt 0 s bis Videolänge über den Weg des Elements durchs Bild.
- **FA-37** [P1] ✅ Vorschau: die exportierte Szene zum echten Durchscrollen, umschaltbar Desktop/Mobil, mit derselben Laufzeit wie auf der Website.
