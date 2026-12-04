# 5. WordPress-Anbindung (Desktop-App)

Über die WordPress-REST-API, angemeldet mit einem Anwendungspasswort.

- **WP-01** [P1] ✅ Verbinden mit Website-Adresse, Benutzername und Anwendungspasswort (Leerzeichen egal). Falsche Daten → „Anmeldung abgelehnt. Benutzername oder Anwendungspasswort prüfen.“ Adresse ohne http(s) → „Bitte die vollständige Adresse mit https:// angeben.“
- **WP-02** [P1] ✅ Funktioniert auch ohne „schöne“ Permalinks: Rückfall von `/wp-json/wp/v2/…` auf `/?rest_route=/wp/v2/…`.
- **WP-03** [P1] ✅ Seitenliste (bis 500, alle Status: veröffentlicht, Entwurf, privat, ausstehend, geplant), neueste zuerst, mit Hinweis „enthält Scrollplaner-Szene“ / „ohne Szene“.
- **WP-04** [P1] ✅ „Laden“ holt die Szene einer Seite in die App (Nachfrage bei ungesicherten Änderungen). Seite ohne Szene: „Verknüpfen“ → „Seite verknüpft. Beim Senden wird die Szene unten an die Seite angefügt.“
- **WP-05** [P1] ✅ „Nach WordPress senden“ ersetzt auf der verknüpften Seite **nur** die Szene (gleiche Szenen-ID). Alle anderen Blöcke der Seite bleiben unverändert. Ohne Szene wird sie unten angefügt.
- **WP-06** [P1] ✅ „Als neuen Entwurf anlegen“ erstellt eine neue Seite mit Status Entwurf und dem Szenennamen als Titel.
- **WP-07** [P1] ✅ Vor dem Senden werden lokale Bilder/Videos (`data:`/`file:`) in die Mediathek hochgeladen und durch deren URL ersetzt. Dateiname aus Alternativtext, z. B. „Große Vase“ → `grosse-vase.png`. SVG wird vorher zu PNG umgewandelt (WordPress lehnt SVG ab).
- **WP-08** [P1] ✅ Das Passwort wird verschlüsselt mit dem Schlüsselbund des Systems gespeichert. „Trennen“ löscht es, Adresse und Benutzer bleiben vorausgefüllt.
- **WP-09** [P2] 🔲 Beiträge (Posts) zusätzlich zu Seiten auswählbar.
