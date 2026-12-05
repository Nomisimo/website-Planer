# 9. Slider-Block (Plugin 1.1)

Eigener Gutenberg-Block „Scrollplaner-Slider“ im Plugin, komplett im Block-Editor einstellbar (ohne App).
Konzept: Claude-Doc „Scrollplaner: Slider-Block und Block-Builder“ (05.12.2026), von Momo freigegeben.

- **FA-70** [P1] ✅ Block `scrollplaner/slider` mit Unterblock `scrollplaner/folie`. Jede Folie nimmt beliebige Blöcke auf. Folien hinzufügen, löschen, umsortieren wie bei normalen Blöcken. Neuer Slider startet mit 3 Folien.
- **FA-71** [P1] ✅ Manuelle Bedienung: Pfeile (zurück/weiter), Navigation als Punkte, Striche, Zahlen („2 / 5“) oder Fortschrittsbalken (oder keine), Tastatur (Pfeiltasten links/rechts, Pos1, Ende), Wischen auf Touch, Ziehen mit der Maus (abschaltbar).
- **FA-72** [P1] ✅ Autoplay mit Intervall (2 bis 20 s). Pausiert bei Maus darüber, bei Fokus im Slider, wenn der Slider nicht sichtbar ist oder der Tab im Hintergrund ist. Sichtbarer Pause-Knopf (WCAG 2.2.2).
- **FA-73** [P1] ✅ Endlos (Loop): nach der letzten Folie wieder die erste und umgekehrt. Aus: Pfeile am Ende gesperrt (`disabled`), Autoplay hält an der letzten Folie.
- **FA-74** [P1] ✅ Übergänge Schieben, Blenden, Zoom, Stapeln; Dauer (100 bis 2000 ms) und Kurve (weich, linear, schnell-langsam).
- **FA-75** [P1] ✅ Modus „Beim Scrollen“: Der Slider bleibt beim Scrollen stehen (sticky), das Scrollen der Seite schaltet die Folien weiter (Schieben: stufenlos). Scroll-Länge je Folie einstellbar (0,5 bis 2 Bildschirmhöhen). Pfeile und Navigation scrollen die Seite an die passende Stelle.
- **FA-76** [P1] ✅ Ansicht: Folien pro Ansicht getrennt für Desktop, Tablet (bis 1024 px) und Mobil (bis 600 px), Abstand, Anschnitt der Nachbarfolien, Höhe automatisch, fest (px) oder als Seitenverhältnis. Mehrere Folien pro Ansicht nur beim Übergang Schieben.
- **FA-77** [P1] ✅ Design: Pfeile (Kreis, Quadrat, nur Symbol; Größe; Position innen, außen, unten; Farbe, Hintergrund), Navigation (Größe, Farbe, aktive Farbe, Position unten oder innen), Folien (Rundung, Schatten, Rahmen, Innenabstand, Hintergrund; Folie zusätzlich eigene Hintergrundfarbe und senkrechte Ausrichtung). Farben aus der Theme-Palette. Vier Vorlagen als Startpunkt (Schlicht, Karten, Vollbild, Galerie). Standardfarben kommen aus den Theme-Variablen (`--wp--preset--color--*`). Auf dem Handy (bis 600 px) stehen Pfeile, Pause und Navigation immer in einer Reihe unter den Folien, nie über dem Inhalt.
- **FA-78** [P1] ✅ Ohne JavaScript bleibt der Slider benutzbar (waagerecht scrollbar mit Einrasten, Bedienelemente ausgeblendet). Bei „Bewegung reduzieren“: kein Autoplay, keine Übergangsanimation, Modus „Beim Scrollen“ wird ein normaler Slider. Barrierefreiheit: Bereich mit `aria-roledescription="Karussell"` und Beschriftung, Folien als „Folie 2 von 5“, verdeckte Folien nicht per Tab erreichbar, Knöpfe mit `aria-label`, aktive Navigation mit `aria-current`.
- **FA-79** [P1] ✅ Slider und Folien sind im Block-Editor gültig (Block-Validierung), auch wenn sich Einstellungen oder das Plugin später ändern (Ausgabe erzeugt der Server, gespeichert werden nur die Inhalte). Ohne Plugin bleiben die Inhalte der Folien als normale Blöcke erhalten.
- **NFA-20** [P1] ✅ Sicherheit: Alle Slider- und Folien-Attribute werden auf der Website (PHP) und in der Vorschau im Block-Editor (JS) gleich gefiltert: Auswahlwerte nur aus fester Liste, Zahlen begrenzt, Farben nur `#hex`, `rgb()/rgba()` mit Zahlen oder `var(--wp--preset--color--<slug>)`. Kein Attribut kann HTML, Script, `url()` oder fremdes CSS einschleusen. Autoren brauchen kein `unfiltered_html`.

## Entscheidungen (Slider)
- **S-01** Keine fremde Slider-Bibliothek (Swiper, Splide): Projektregel „keine externen Bibliotheken in der Laufzeit“, Größe, eigene Stilsprache. Eigene Laufzeit `slider/laufzeit.js`, ES5, ohne Abhängigkeiten.
- **S-02** Grundlage Schieben ist natives CSS-Scroll-Snap (Wischen fühlt sich nativ an, geht ohne JS). Loop beim Schieben springt von der letzten zur ersten Folie zurück (kein Klonen von Folien, sonst doppelte IDs und Formulare).
- **S-03** Dynamischer Block: `save()` speichert nur die Folien-Inhalte, das Gerüst (Bühne, Pfeile, Navigation, CSS-Variablen) baut `render_callback`. So bleiben Blöcke gültig, wenn sich das Design im Plugin ändert.
- **S-04** Vorschaubilder als Navigation und ein Slider-Element in App-Szenen kommen später (nicht in 1.1).
- **S-05** Vorschau im Block-Editor zeigt die Folien nebeneinander (zum Bearbeiten). Übergänge, Autoplay und Scroll-Modus sieht man in der Seitenvorschau.
