# UI-Stil {{PROJEKT}}

<!-- VORLAGE: Designsprache, an die sich jede Seite hält. Claude liest sie bei jeder UI-Arbeit (Skill `oberflaeche`)
     und der Subagent `ui-pruefer` bewertet Screenshots dagegen. Konkrete Werte (Farben, Abstände) sind besser als Adjektive. -->

## Vorbild
TODO: Bestehende App/Website, an der sich das Aussehen orientiert (oder „frei“).

## Grundlayout
TODO: Kopfbereich, Navigation, Inhaltsbreite, Abschnitte, Fußbereich.

## Farben
```js
// TODO: Farbpalette (hell/dunkel), z. B.
FARBEN = { HINTERGRUND: "#…", TEXT: "#…", AKZENT: "#…", OK: "#…", WARNUNG: "#…", FEHLER: "#…" }
```

## Schrift und Symbole
TODO: Schriftart, Größen, Symbol-Set.

## Bausteine
TODO: Knöpfe, Formularfelder, Listen/Tabellen, Dialoge, Meldungen – je 1 Zeile, wie sie aussehen.

## Regeln
- Deutsch, Du-Form. Fehlertext = Ursache + nächster Schritt.
- Farbe nie allein als Information (immer auch Symbol oder Text).
- Kontrast mind. WCAG AA, sichtbarer Tastatur-Fokus, `aria-label` an Symbolknöpfen.
- Leerzustand immer mit Satz + Knopf („Noch keine Einträge. Lege den ersten an.“).
- TODO: Mobil/Responsive-Vorgaben.
