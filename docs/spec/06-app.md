# 6. Desktop-App (Electron)

- **FA-50** [P1] ✅ Projekt speichern (Strg/Cmd+S), „Speichern unter …“, „Öffnen …“ als `.scrollplaner`-Datei (JSON `{app:'scrollplaner', v:1, doc}`). Öffnen nimmt auch Gutenberg-Code-Dateien (.html/.txt).
- **FA-51** [P1] ✅ Ungesicherte Änderungen: „•“ vorne im Fenstertitel. Beim Schließen Nachfrage „Änderungen an der Szene speichern?“ mit „Speichern“, „Nicht speichern“, „Abbrechen“.
- **FA-52** [P1] ✅ Deutsches Menü: Datei, Bearbeiten, WordPress, Ansicht, Fenster, Hilfe, mit üblichen Tastenkürzeln (u. a. Strg/Cmd+N, O, S, E, P).
- **FA-53** [P2] ✅ Doppelklick auf eine `.scrollplaner`-Datei öffnet sie in der App, auch wenn sie schon läuft.
- **FA-54** [P1] ✅ Videos werden als Dateipfad (`file://`) verwendet, nicht in das Projekt kopiert.
- **FA-55** [P1] 🔲 Installierbare Builds für macOS (dmg/zip), Windows (Installer + portable) und Linux (AppImage), gebaut per GitHub Actions auf dem jeweiligen System.
