=== Scrollplaner ===
Requires at least: 6.3
Tested up to: 6.4
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPL-2.0-or-later

Block „Scrollplaner-Szene“ für scroll-animierte Abschnitte aus der Scrollplaner-App.

== Beschreibung ==
Mit dem Plugin sendet die Scrollplaner-App Szenen als eigenen Block statt als HTML-Block.
* Live-Vorschau des Layouts im Block-Editor.
* Texte, Bilder, Videos und Buttons bleiben normale Blöcke und lassen sich direkt bearbeiten.
* Kein Recht „unfiltered_html“ nötig: Stil, Daten und Laufzeit liefert das Plugin, streng gefiltert.
* Keine externen Dienste, keine Schriften von außen, keine gespeicherten Daten.
* Seite „Einstellungen → Scrollplaner“ mit Status und Anleitung zum Verbinden der App.

== Installation ==
1. In WordPress unter Plugins → Installieren → „Plugin hochladen“ die Datei `scrollplaner-wordpress-plugin.zip` wählen.
2. „Jetzt installieren“, dann „Aktivieren“.
3. Unter Einstellungen → Scrollplaner prüfen, ob HTTPS und Anwendungspasswörter grün sind.
4. In der App „WordPress“ öffnen, Adresse eintragen, „Im Browser verbinden“ und in WordPress genehmigen.

== Sicherheit ==
* CSS einer Szene wirkt nur auf die eigene Szene; @-Regeln, url(), expression() und Ähnliches fallen weg (auf der Website und in der Vorschau im Block-Editor).
* Szenen-Daten werden als JSON mit maskierten Zeichen ausgegeben, Szenen-IDs auf Buchstaben und Ziffern begrenzt.
* Die Einstellungsseite sieht nur, wer das Recht manage_options hat. Sie zeigt nur an und speichert nichts.
* Die App verbindet sich über die eingebaute WordPress-Freigabe für Anwendungen; der Zugang lässt sich im Profil jederzeit widerrufen.

== Löschen ==
Das Plugin hinterlässt keine Daten. Seiten mit Szenen behalten Texte, Bilder und Buttons als normale Blöcke.

== Changelog ==
= 1.0.0 =
* Einstellungsseite, strenger CSS-Filter, Installation als ZIP.
= 0.3.0 =
* Erste Version mit Block und Live-Vorschau.
