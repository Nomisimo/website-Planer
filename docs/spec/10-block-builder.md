# 10. Block-Builder (Plugin 1.3, App-Fenster „Blöcke bauen“)

Eigene Gutenberg-Blöcke (z. B. Zeitstrahl) in der App bauen und an WordPress senden. Dort sind sie normale Blöcke im Einfügen-Dialog.
Konzept: Claude-Doc „Scrollplaner: Slider-Block und Block-Builder“, von Momo freigegeben (Builder in der App, 05.12.2026).

- **FA-80** [P1] ✅ Bauplan-Format: Name (a–z, 0–9, Bindestrich), Titel, Beschreibung, Symbol, Baum aus Knoten (Gruppe, Überschrift, Text, Bild, Button, Wiederholung), Stil je Knoten aus fester Liste, Animation. Ein Bauplan ist Daten, nie Code.
- **FA-81** [P1] ✅ Plugin speichert Baupläne (Option `scrollplaner_bausteine`, beim Speichern und beim Laden geprüft; uninstall.php löscht sie) und meldet daraus beim Start Blöcke `scrollplaner-baustein/<name>` an. Anlegen, Ändern, Löschen über `scrollplaner/v1/bausteine` nur mit `manage_options`; Lesen mit `edit_posts`.
- **FA-82** [P1] ✅ In Gutenberg besteht ein eigener Block aus normalen Kern-Blöcken (Gruppe, Überschrift, Absatz, Bild, Buttons) in fester Struktur. Redakteure bearbeiten nur Inhalte. Eine Wiederholung wird ein Listen-Block, in den beliebig viele Einträge kommen (z. B. Zeitstrahl-Einträge). Der eigene Block und seine Einträge haben die normalen WordPress-Einstellungen (Farbe, Abstand, Rahmen, Schrift).
- **FA-83** [P1] ✅ Design ändert sich zentral: Wird ein Bauplan neu gesendet, sehen alle Stellen, an denen der Block benutzt wird, das neue Design. Gespeichert sind nur Inhalte; Blöcke bleiben gültig. Wird ein Bauplan gelöscht, bleiben die Inhalte als normale Blöcke erhalten.
- **FA-84** [P1] ✅ Stil je Knoten: Anordnung (Stapel, Reihe, Raster mit Spalten), Mobil-Anordnung, Abstand, Innenabstand, Ausrichtung, Breite, Hintergrund, Textfarbe, Rundung, Rahmen, Schatten, Schriftgröße, Textausrichtung. Farben und Schriftgrößen aus dem Theme der verbundenen Website (`var(--wp--preset--…)`), eigene Werte möglich.
- **FA-85** [P1] ✅ Deko für Zeitstrahl und Listen: Linie links oder mittig (Einträge abwechselnd links/rechts, mobil links), Punkt oder Nummer je Eintrag, Farbe und Größe einstellbar.
- **FA-86** [P1] ✅ Animation beim Scrollen: keine, Einblenden, Von unten, Linie wächst mit (Zeitstrahl). Bei „Bewegung reduzieren“ keine Animation, Inhalte sofort sichtbar.
- **FA-87** [P1] ✅ Vorlagen zum Start: Zeitstrahl, Karten-Raster, FAQ, Zahlen. Danach frei änderbar.
- **FA-88** [P1] ✅ App-Fenster „Blöcke bauen“ (Menü „WordPress → Blöcke bauen …“, eigene Datei `renderer/bloecke.html`, läuft auch im Browser): Baum links (hinzufügen, verschieben, löschen), Vorschau Desktop/Mobil mit Beispielinhalten in der Mitte, Einstellungen rechts. Bauplan als Datei speichern und öffnen. In der App: Baupläne der verbundenen Website laden, senden, löschen; Theme-Farben und Schriftgrößen der Website in den Auswahllisten.
- **FA-89** [P1] ✅ Fehlertexte nennen Ursache und nächsten Schritt (z. B. „Plugin 1.3 fehlt“, „Nur Administratoren dürfen Blöcke anlegen“).
- **NFA-21** [P1] ✅ Sicherheit: Das Plugin prüft jeden Bauplan beim Speichern und beim Anzeigen (Größe, Tiefe ≤ 6, ≤ 80 Knoten, nur bekannte Typen und Stilwerte, Farben/Größen geprüft). CSS erzeugt nur der Server aus geprüften Werten, immer unter `.plb-<name>`; kein freies CSS, kein HTML, kein Script, kein `url()`. App-Vorschau und PHP erzeugen dasselbe CSS (Test).

## Entscheidungen (Block-Builder)
- **B-01** Builder als eigene Datei `renderer/bloecke.html` statt im Szenen-Editor: kollidiert nicht mit dem Editor, bleibt eine Datei ohne Build und läuft auch im Browser.
- **B-02** Kein freies CSS in Version 1 (nur Stilwerte aus der Liste). Feinschliff pro Stelle über die normalen WordPress-Einstellungen. Freies CSS mit Filter wie bei Szenen kann später kommen.
- **B-03** Deko (Linie, Punkt, Nummer) als CSS-Pseudo-Elemente, damit der Block nur aus Kern-Blöcken besteht.
- **B-04** SVG-Import siehe `11-svg-import.md` (FA-92).
- **B-05** Theme-Werte liefert das Plugin über `scrollplaner/v1/theme` (Palette, Schriftgrößen aus `wp_get_global_settings()`), weil `/wp/v2/global-styles` Rechte für das Theme braucht.
