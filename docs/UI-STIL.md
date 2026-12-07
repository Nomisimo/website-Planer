# UI-Stil Website Planer

Gilt für die Editor-Oberfläche. Die Optik der exportierten Szenen gestaltet der Nutzer selbst.
Bis Momo die Planer-Familien-Optik vorgibt (UI-10), gilt diese Datei.

## Vorbild
Layout-Programm (InDesign) mit Video-Schnitt-Timeline darunter: ruhig, präzise, Werkzeugcharakter. Kein Marketing-Look.

## Grundlayout
- Oben Werkzeugleiste (umbrechend): Logo + Projektname · Hinzufügen (Überschrift, Text, Fläche, Bild, Video, Button) · Desktop/Mobil · Rückgängig/Wiederholen · rechts Vorschau und „Speichern“ mit Diskette (Hauptaktion, blau, öffnet den Speichern-Dialog mit Website, Veröffentlichen, lokal und Export). Verbindung und alle Seiten über das Haus und das Menü WordPress, Import über das Menü Datei.
- Mitte links die Arbeitsfläche auf warmgrauem Montagetisch, rechts der Eigenschaften-Bereich (296 px), unten die Timeline (236 px, volle Breite).
- Unter 860 px: alles untereinander (Leiste, Fläche 62vh, Timeline, Eigenschaften), Seite scrollt senkrecht.
- Dialoge: dunkler Schleier, Karte max. 900 px, Kopf mit Titel und „Schließen“. Vorschau als großer Dialog.

## Farben
```js
FARBEN = {
  HINTERGRUND: "light-dark(#ffffff, #18191c)",  MONTAGETISCH: "light-dark(#e3e1dc, #0d0e10)",
  TEXT: "light-dark(#15171c, #eceae6)",          GEDAEMPFT: "light-dark(#5f626a, #9c9ea5)",
  LINIE: "light-dark(#dcdad5, #2c2e33)",         FLAECHE: "light-dark(#f3f2ef, #222327)",
  AUSWAHL: "#2f5bff",  /* Kobalt: Auswahl, Hauptknopf, Abspielkopf */
  KEYFRAME: "#ff5b2e", /* Zinnoberrot: Keyframes, Bildschirm-Rahmen, Text-Bearbeitung */
  FEHLER: "#d3311b"
}
```

## Schrift und Symbole
- Instrument Sans (Google Fonts, Rückfall `system-ui`), 14 px Oberfläche, Felder 15 px, Hinweise 13 px (nie kleiner). Zahlen `tabular-nums`.
- Symbole: eigene Inline-SVG-Strichsymbole 16 px, Strich 1,8, runde Enden. Keine Emojis, keine Icon-Bibliothek.

## Bausteine
- Knopf: 36 px hoch, Radius 8, Fläche `FLAECHE`, Rand `LINIE`; Hauptknopf blau mit weißer Schrift; Löschen rot beschriftet.
- Umschalter (Segment): Gruppe in `FLAECHE`, aktiver Teil weiß mit leichtem Schatten, `aria-pressed`.
- Feld: Beschriftung 13 px gedämpft darüber, Feld 15 px, Radius 7. Zahlen- und Farbfelder in 2er/3er-Rastern.
- Abschnitt im Eigenschaften-Bereich: 14/16 px Innenabstand, Trennlinie, Überschrift 13 px gedämpft.
- Auswahl auf der Fläche: 2 px blauer Rahmen, weiße Griffe mit blauem Rand, runder blauer Drehgriff mit Stiel.
- Timeline: Zeilen 30 px, Namensspalte 180 px (klebt links), Rauten 13 px orange (ausgewählt 16 px blau), Spanne als blasser Balken.
- Meldungen: Zeile unter der Fläche bzw. im Dialog (`.msg`), Fehler rot (`.msg.bad`).

## Regeln
- Deutsch, Du-Form, Satzschreibweise. Fehlertext = Ursache + nächster Schritt („Anmeldung abgelehnt. Benutzername oder Anwendungspasswort prüfen.“).
- Farbe nie allein als Information (immer auch Symbol oder Text).
- Kontrast mind. WCAG AA, sichtbarer Tastatur-Fokus (2 px blau), `aria-label` an Symbolknöpfen.
- Leerzustand immer mit Satz + Hinweis („Noch keine Elemente. Oben eine Überschrift, einen Text oder ein Bild hinzufügen.“).
- Hell und Dunkel über `light-dark()`; beide prüfen.
- Kein `alert`/`confirm`/`prompt` im Editor. In der App Rückfragen über `NB.ask()`.
- Ab 860 px Breite muss alles ohne waagerechtes Scrollen der Seite gehen; die Timeline scrollt in sich.
