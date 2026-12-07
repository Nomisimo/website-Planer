# 2. Desktop und Mobil

Zwei Breiten. Das Programm rät die Mobil-Anordnung, der Nutzer korrigiert bei Bedarf.

- **FA-20** [P1] ✅ Umschalter „Desktop“ (1280 px) / „Mobil“ (390 px) in der Werkzeugleiste. Position, Größe und Schriftgröße gelten je Ansicht. Farben, Texte, Drehung und Animation gelten für beide.
- **FA-21** [P1] ✅ Mobil-Layout wird automatisch geraten:
  1. Flächen, die andere Elemente vollständig enthalten, gelten als Hintergründe.
  2. Die übrigen Elemente werden nach Höhe in Reihen gruppiert (vertikale Überlappung). In einer Reihe gilt zuerst die linke Spalte, dann die rechte, jeweils von oben nach unten.
  3. Alles wird in eine Spalte gestapelt: Rand 20 px, Breite 350 px. Bilder und Videos volle Breite (höchstens 1,25 × Breite hoch), Buttons behalten ihre Breite (zentriert, wenn auf Desktop mittig), kleine Flächen auf 60 %.
  4. Abstände: halber Original-Abstand, zwischen Reihen 24–80 px, beim Wechsel des Hintergrunds mindestens 96 px.
- **FA-22** [P1] ✅ Wird ein Element in der Mobil-Ansicht verschoben oder in der Größe geändert, gilt es als „von Hand platziert“ (Häkchen „Automatisch platzieren“ geht aus). „Alles neu raten lassen“ setzt alle zurück.
- **FA-23** [P1] ✅ Schriftgröße mobil: bis 18 px unverändert, darüber `18 + (fs − 18) × 0,55`, gerundet. Beispiel: 74 → 49, 52 → 37.
- **FA-24** [P1] ✅ Hintergrund-Flächen umschließen mobil ihre Kinder mit 40 px Luft oben und unten. Volle Breite, wenn sie auf Desktop die volle Breite hatten.
- **FA-25** [P1] ✅ Auf der Website gilt unter 960 px Breite (Desktop höchstens auf 75 % verkleinert, D-100) die Mobil-Ansicht (auf 390 skaliert, höchstens 140 %, dann mittig), darüber die Desktop-Ansicht (bis 1280 skaliert, breiter zentriert). Flächen über die volle Breite laufen von Rand zu Rand.
