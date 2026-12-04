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
