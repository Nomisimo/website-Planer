# PROGRESS – {{PROJEKT}}

Legende: `[ ]` offen · `[x]` fertig (Tests grün, committet) · `[~]` blockiert (Grund in ENTSCHEIDUNGEN.md)
Reihenfolge = Abhängigkeiten zuerst (Gerüst → Daten → Logik → Oberfläche → Betrieb). Immer den **ersten offenen** Punkt nehmen.
Hinter `[x]` kurz notieren: Datum, Repo(s), Testdatei(en). Max. 1 Zeile.

<!-- VORLAGE: Phasen und Punkte aus der eigenen Spec ableiten. Jeder Punkt nennt die Spec-IDs, die er erfüllt.
     Ein Punkt = in einer Arbeitssitzung baubar und testbar (lieber kleiner). Claude kann diese Liste mit
     setup/prompts/0-PROJEKT-SETUP.md selbst aus der Spec erzeugen. -->

## Phase 0 – Gerüst
- [ ] Projekt-Grundgerüst (TODO: Paketmanager, Build, Ordner laut ARCHITEKTUR.md), `npm test` grün mit 1 Dummy-Test
- [ ] `scripts/spec-abdeckung.js` an die ID-Präfixe der Spec anpassen + `npm run spec:abdeckung`
- [ ] E2E-Rauchtest: Anwendung startet, ein Screenshot
- [ ] GitHub-Actions CI (Tests bei jedem Push)

## Phase 1 – TODO: Name
- [ ] TODO: Punkt (IDs: …)
- [ ] TODO: Punkt (IDs: …)

## Phase 2 – TODO: Name
- [ ] TODO

## Phase X – Abschluss
- [ ] Alle Suiten grün (Subagent `tester`), Endabnahme (Subagent `spec-pruefer` über alle IDs)
- [ ] README vollständig (Installation, Bedienung, Betrieb), BERICHT.md final
- [ ] Release / Veröffentlichung (TODO: wie und wohin)
