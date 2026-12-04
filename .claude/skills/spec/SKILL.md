---
name: spec
description: Findet die Stelle der Spec zu einer Anforderungs-ID (z. B. R-xx, FA-xx, NFA-xx, T-xx, UI-xx) oder einem Thema und liest nur diesen Abschnitt. Verwenden, bevor eine Anforderung gebaut, getestet oder geprüft wird.
---

# Spec gezielt lesen

1. `rg -n "<ID>\b" docs/spec/INDEX.md docs/spec/ZUSATZ.md` → Datei finden. Bei Themen: `rg -il "<Begriff>" docs/spec/`.
2. Nur diese Datei lesen. Datenmodell- oder Zustandskapitel nur, wenn der Punkt Felder oder Statuswechsel braucht.
3. Abnahmetest dazu? TODO: Datei mit den Abnahmetests (z. B. `docs/spec/10-abnahme.md`) nach dem Thema durchsuchen.
4. Abweichungen und Annahmen stehen in `ENTSCHEIDUNGEN.md`. Sie gehen der Spec vor.

Regeln:
- Meldungstexte, Regex, Grenzwerte, Rechenbeispiele **wörtlich** übernehmen.
- Prioritäten (`[P1]`, `[P2]` …) bestimmen nur die Reihenfolge, gebaut wird in der Phase aus PROGRESS.md.
