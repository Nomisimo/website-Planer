=== Website Planer ===
Requires at least: 6.3
Tested up to: 6.4
Requires PHP: 7.4
Stable tag: 1.2.1
License: GPL-2.0-or-later

Blöcke „Website-Planer-Szene“ (scroll-animierte Abschnitte aus der Website-Planer-App) und „Website-Planer-Slider“.

== Beschreibung ==
Mit dem Plugin sendet die Website-Planer-App Szenen als eigenen Block statt als HTML-Block.
* Live-Vorschau des Layouts im Block-Editor.
* Texte, Bilder, Videos und Buttons bleiben normale Blöcke und lassen sich direkt bearbeiten.
* Kein Recht „unfiltered_html“ nötig: Stil, Daten und Laufzeit liefert das Plugin, streng gefiltert.
* Keine externen Dienste, keine Schriften von außen, keine gespeicherten Daten.
* Block „Website-Planer-Slider“: Folien mit beliebigen Blöcken, manuell, mit Autoplay oder beim Scrollen, Pfeile, Navigation, Wischen, Endlos, vier Übergänge, Vorlagen. Farben, Abstände, Rahmen und Schrift wie bei jedem Block aus dem Theme.
* Seite „Einstellungen → Website Planer“ mit Status und Anleitung zum Verbinden der App.

== Installation ==
1. In WordPress unter Plugins → Installieren → „Plugin hochladen“ die Datei `scrollplaner-wordpress-plugin.zip` wählen.
2. „Jetzt installieren“, dann „Aktivieren“.
3. Unter Einstellungen → Website Planer prüfen, ob HTTPS und Anwendungspasswörter grün sind.
4. In der App „WordPress“ öffnen, Adresse eintragen, „Im Browser verbinden“ und in WordPress genehmigen.

== Sicherheit ==
* CSS einer Szene wirkt nur auf die eigene Szene; @-Regeln, url(), expression() und Ähnliches fallen weg (auf der Website und in der Vorschau im Block-Editor).
* Szenen-Daten werden als JSON mit maskierten Zeichen ausgegeben, Szenen-IDs auf Buchstaben und Ziffern begrenzt.
* Slider-Einstellungen werden auf der Website und im Block-Editor gleich geprüft (feste Listen, begrenzte Zahlen, nur geprüfte Farben). Bühne, Pfeile und Navigation baut der Server.
* Die Einstellungsseite sieht nur, wer das Recht manage_options hat. Sie zeigt nur an und speichert nichts.
* Die App verbindet sich über die eingebaute WordPress-Freigabe für Anwendungen; der Zugang lässt sich im Profil jederzeit widerrufen.

== Löschen ==
Das Plugin hinterlässt keine Daten. Seiten mit Szenen oder Slidern behalten Texte, Bilder und Buttons als normale Blöcke.

== Changelog ==
= 1.2.1 =
* Slider auf dem Handy: Pfeile, Pause und Navigation stehen unter den Folien statt über dem Inhalt.
= 1.2.0 =
* Bearbeitungssperre für die App (gleichzeitiges Bearbeiten), Route scrollplaner/v1/sperre.
= 1.1.0 =
* Neuer Block „Website-Planer-Slider“ mit Unterblock „Folie“.
= 1.0.0 =
* Einstellungsseite, strenger CSS-Filter, Installation als ZIP.
= 0.3.0 =
* Erste Version mit Block und Live-Vorschau.
