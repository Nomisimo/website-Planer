# 7. Qualität, Sicherheit, Oberfläche

- **NFA-01** [P1] ✅ Electron sicher eingestellt: `contextIsolation`, `sandbox`, kein `nodeIntegration`. Externe Links öffnen im Browser, Navigation im Fenster ist gesperrt.
- **NFA-02** [P1] ✅ Importierte Inhalte (Datei, WordPress, Zwischenspeicher) werden nie als HTML eingefügt: Texte maskiert, Farben/Zahlen/IDs geprüft.
- **NFA-03** [P1] ✅ Der Export lädt keine externen Dienste oder Schriften (Datenschutz/DSGVO).
- **NFA-04** [P1] ✅ Bei „Bewegung reduzieren“ (`prefers-reduced-motion`) zeigt die Website die Szene ohne Animation.
- **NFA-05** [P1] entfällt (D-74, Browser-Version nicht mehr gewünscht). Früher: Derselbe Editor läuft auch als reine Browser-Version (ohne Electron, als claude.ai-Artifact): keine Downloads, nur `data:`/`blob:`-Medien, keine `alert`/`confirm`.
- **NFA-06** [P2] 🔲 Ruckelfreies Scroll-Video: Hinweis im Editor auf Videos mit vielen Schlüsselbildern (`ffmpeg -i in.mp4 -g 5 -an out.mp4`) ✅; Messung der Bildrate auf einem Mittelklasse-Handy 🔲.
- **UI-01** [P1] ✅ Oberfläche komplett Deutsch, Satzschreibweise, ohne Emojis. Zahlen mit Leerzeichen vor % („35 %“).
- **UI-02** [P1] ✅ Editor ab 860 px Breite dreigeteilt (Fläche, Eigenschaften, Timeline unten), darunter gestapelt, ohne waagerechtes Scrollen der Seite.
- **UI-03** [P1] ✅ Hell- und Dunkelmodus nach System-Einstellung.
- **UI-04** [P1] ✅ Alle Symbolknöpfe (Rückgängig, Wiederholen, Abspielen) haben ein `aria-label`, Fokus ist überall sichtbar.
