# 4. Export und Import

Kernidee: Inhalte bleiben **normale Gutenberg-Core-Blöcke** (im WordPress-Editor pflegbar), Layout und Animation stecken in einem HTML-Block.

- **FA-40** [P1] ✅ Export „WordPress (Gutenberg)“: eine Gruppe `alignfull` mit Klasse `pl-scene pl-s<ID>`, darin je Element ein Core-Block (heading, paragraph, image, video, group, buttons/button) **nur** mit `className: "pl-el pl-e<ID>"`, am Ende ein `wp:html`-Block mit `<style>`, `<script type="application/json" class="pl-data">` und der Laufzeit.
- **FA-41** [P1] 🔲 Die exportierten Blöcke lassen sich im WordPress-Block-Editor ohne Meldung „Block enthält unerwarteten oder ungültigen Inhalt“ öffnen und bearbeiten (in echtem WordPress geprüft, z. B. WordPress Playground).
- **FA-42** [P1] ✅ Die Laufzeit braucht keine externe Bibliothek, ist ES5-kompatibel und läuft mehrfach auf einer Seite (je Szene einmal). Drehung liegt in CSS `rotate`, Animation in `transform`/`opacity`.
- **FA-43** [P1] ✅ Import von Gutenberg-Code: Texte, Bilder, Videos, Alternativtexte, Button-Texte und Links kommen aus dem Markup (WordPress ist dafür maßgeblich), Layout und Animation aus `pl-data`. In WordPress gelöschte Elemente fallen weg, neue Überschriften/Absätze/Bilder/Videos in der Szene werden unten angefügt. Meldung z. B. „13 Elemente übernommen, 1 neue aus WordPress unten angefügt.“
- **FA-44** [P1] ✅ Import einer Projektdatei (JSON, mit oder ohne Hülle `{app, v, doc}`).
- **FA-45** [P2] ✅ Export „Eigenständiges HTML“; in der App „Als Website-Ordner exportieren“ mit Unterordner `media/` für lokale Medien.
- **FA-46** [P1] ✅ „Kopieren“-Knopf im Export. Geht die Zwischenablage nicht: Text markieren und Hinweis „Text ist markiert. Mit Strg+C (Mac: Cmd+C) kopieren.“
- **FA-47** [P2] ✅ Bekannte Grenze: Inline-Formatierung aus WordPress (fett, Links im Text) geht beim Reimport verloren, Texte sind reiner Text.
