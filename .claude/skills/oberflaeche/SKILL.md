---
name: oberflaeche
description: Baut oder ändert Oberflächen in Scrollplaner im festgelegten Stil (docs/UI-STIL.md). Verwenden bei jeder neuen Seite, jedem Dialog, jeder Liste oder jedem Formular.
---

# Oberfläche im Projektstil

1. Lies `docs/UI-STIL.md` (einmal je Session reicht).
2. Nutze vorhandene Bausteine im `<style>` von `renderer/index.html` (`button`, `.pri`, `.seg`, `.f`, `.r2/.r3`, `.sec`, `.chips`, `.msg`, `.modal/.mbox`) und die Helfer `F()`/`S()` für Felder. Fehlt einer: dort ergänzen.
3. Jede Seite: Titel, kurzer Untertitel (was tut man hier), Hauptaktion gut sichtbar, Inhalt in klaren Abschnitten.
4. Leerzustand mit Satz + Knopf.
5. Listen: Suche/Filter oben, begrenzt oder seitenweise.
6. Formulare: Pflichtfelder markiert (`*`), Fehler direkt am Feld, Doppelklick-Schutz, Sicherheitsabfrage bei Löschen.
7. Texte: Deutsch, Du-Form, Fehlertext = Ursache + nächster Schritt.
8. App-only-Funktionen (WordPress, Dateien) mit Klasse `app-only` bzw. hinter `NB` – die Browser-Version darf keine toten Knöpfe zeigen.
9. Tastatur: alles bedienbar, sichtbarer Fokus, `aria-label` an Symbolknöpfen.
10. Kein `alert`/`confirm`/`prompt` (Browser-Version). Hell und Dunkel prüfen. Ab 860 px kein waagerechtes Scrollen der Seite. Zahlen mit „ %“.
