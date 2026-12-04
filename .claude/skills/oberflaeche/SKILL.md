---
name: oberflaeche
description: Baut oder ändert Oberflächen in {{PROJEKT}} im festgelegten Stil (docs/UI-STIL.md). Verwenden bei jeder neuen Seite, jedem Dialog, jeder Liste oder jedem Formular.
---

# Oberfläche im Projektstil

1. Lies `docs/UI-STIL.md` (einmal je Session reicht).
2. Nutze vorhandene Bausteine (TODO: Ort, z. B. `src/ui/`). Fehlt einer: dort ergänzen, nicht auf der Seite nachbauen.
3. Jede Seite: Titel, kurzer Untertitel (was tut man hier), Hauptaktion gut sichtbar, Inhalt in klaren Abschnitten.
4. Leerzustand mit Satz + Knopf.
5. Listen: Suche/Filter oben, begrenzt oder seitenweise.
6. Formulare: Pflichtfelder markiert (`*`), Fehler direkt am Feld, Doppelklick-Schutz, Sicherheitsabfrage bei Löschen.
7. Texte: Deutsch, Du-Form, Fehlertext = Ursache + nächster Schritt.
8. Rechte: Einträge und Knöpfe nur zeigen, wenn die Rolle sie darf. Der Server prüft trotzdem.
9. Tastatur: alles bedienbar, sichtbarer Fokus, `aria-label` an Symbolknöpfen.
10. TODO: Projektspezifische Regeln (z. B. mobil zuerst, Ladezeit-Ziel, Bildgrößen).
