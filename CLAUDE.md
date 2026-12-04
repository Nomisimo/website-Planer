# CLAUDE.md – Scrollplaner

Desktop-App (Electron) und Browser-Editor zum Gestalten von **Scroll-Animationen**, die als
**native Gutenberg-Blöcke** in WordPress landen. Teil der „Planer“-App-Familie des Nutzers
(Geschwister z. B. „Netzwerkplaner“). Nutzer und UI sind **deutschsprachig**.

## Ziel des Produkts

- Freies Layout wie in InDesign/Illustrator, aber einfach: Überschrift, Text, Farbfläche, Bild, Video, Button.
  Verschieben, Größe ändern, Drehen.
- Zwei Breiten: **Desktop (1280)** und **Mobil (390)**. Mobil wird **automatisch geraten** und lässt sich von Hand korrigieren.
- **Timeline** mit Keyframes über den Scroll-Fortschritt (0–100 %): Deckkraft, Verschiebung, Größe, Drehung, **Videozeit**.
- Ergebnis: Gutenberg-Code, bei dem Texte, Bilder, Videos und Buttons **normale Core-Blöcke** sind. So pflegt
  der Kunde im Alltag die Inhalte im WordPress-Editor, Layout und Animation kommen aus der App.
- **Hin und zurück**: Die App lädt eine Seite aus WordPress, übernimmt dort geänderte Inhalte, sendet die Szene zurück
  und ersetzt dabei nur die Szene auf der Seite.

## Befehle

```
npm install
npm start                          # App starten
npm test                           # WordPress-REST-Tests gegen Mock-Server (test/mockwp.js)
xvfb-run -a npm run test:e2e       # Ende-zu-Ende: echte App + Mock-WP (braucht playwright global + ffmpeg)
npm run dist:mac | dist:win | dist:linux   # electron-builder, jede Plattform auf ihrem eigenen OS bauen
```

Die Builds sind unsigniert (`build.publish` ist `null`, kein Auto-Update). Versionen sind fest:
Electron 45.6.1, electron-builder 26.18.0.

## Dateien

| Datei | Rolle |
|---|---|
| `renderer/index.html` | **Der komplette Editor** in einer Datei (HTML + CSS + JS, kein Framework, kein Build-Schritt). Läuft auch ohne Electron im Browser. |
| `main.js` | Hauptprozess: Fenster, deutsches Menü, Datei-Dialoge, Projekt öffnen/speichern, Website-Export, Zugangsdaten, IPC zu `wp.js`. |
| `preload.js` | `contextBridge` → `window.planer`. Einzige Brücke zwischen Renderer und Hauptprozess. |
| `wp.js` | WordPress-REST-Client (`client()`), `replaceScene()`, `readMedia()`, `slug()`. Rein Node, gut testbar. |
| `test/mockwp.js` | Nachgebaute WP-REST-API (Basic Auth `anna` / `abcdabcdabcdabcd`, Seite #7 „Startseite“). |
| `test/wp.test.js`, `test/e2e.js` | Unit- bzw. Ende-zu-Ende-Tests. |
| `build/icon.png` | 1024-px-App-Icon (Logo: dunkles Quadrat, blaue und orange Keyframe-Raute). |
| `LIESMICH.md` | Anleitung für den Endnutzer (deutsch). |

**Zwei Kopien des Editors:** Dieselbe `renderer/index.html` wird auch als claude.ai-Artifact veröffentlicht
(Browser-Version). Änderungen deshalb so bauen, dass sie in **beiden Umgebungen** laufen: Alles, was Electron
braucht, hinter `NB` (= `window.planer`) absichern. Im Artifact gilt: keine Downloads, keine fremden Bilder
(nur `data:`/`blob:`), kein `alert/confirm`. Elemente mit der Klasse `.app-only` erscheinen nur in der App,
`.web-only` nur im Browser (`html.is-app`).

## Datenmodell (`doc`)

```js
doc = {
  id: 'bx560',              // Szenen-ID → CSS-Klasse pl-s<id>
  name: 'Atelier Nord', bg: '#f5efe6',
  h: 2400,                  // Desktop-Höhe (vom Nutzer), mh: Mobil-Höhe (berechnet von guess())
  mh: 2000,
  wp: { page: 7, link, title } | null,   // Verknüpfung mit WP-Seite
  els: [ Element ]          // Reihenfolge = Stapelreihenfolge (letztes liegt oben)
}
Element = {
  id, type: 'h'|'p'|'box'|'img'|'vid'|'btn',
  text, lvl (1–3, nur h), href (btn), src, alt (img/vid; bei vid = Beschreibung),
  vmode: 'scroll'|'loop'|'controls', dur (Videolänge s),
  d: {x,y,w,h,fs},          // Desktop-Geometrie in Design-px (Breite 1280)
  m: {x,y,w,h,fs} | null,   // Mobil-Geometrie (Breite 390)
  mAuto: true,              // true = m wird von guess() überschrieben
  st: {color, bg, ff: 'theme'|'sans'|'serif'|'mono', fw, al: 'left'|'center'|'right', rad, rot},
  kf: [{t:0..1, o:0..1, x, y, s, r, e:0|1|2, v?}]   // sortiert nach t; e = Übergang zum nächsten (Linear/Weich/Auslaufen); v = Videozeit s
}
```

- Texthöhe (`h`, `p`) ist **immer automatisch**: gemessen mit `textH()` (verstecktes Mess-Div, Cache `mcache`).
  `hOf(e, bp)` liefert die effektive Höhe.
- Konstanten: `W={d:1280,m:390}`, `VH={d:800,m:760}` (angenommene Bildschirmhöhe), `BP=768` (Umschaltbreite).
- Projektdatei `.scrollplaner` = `{app:'scrollplaner', v:1, doc}`. `importText()` versteht auch reines `doc`-JSON.
- **Alles, was von außen kommt** (Datei, WordPress, localStorage), geht durch `cleanDoc()`: Farben per Regex, Zahlen
  begrenzt, IDs bereinigt. Texte werden beim Rendern immer mit `esc()`/`br()` maskiert, nie als HTML übernommen.

## Editor-Architektur (renderer/index.html)

Ein `<script>`-Block mit `plInterp` und `plRun` (**Laufzeit**, siehe unten), danach der Editor in `{ … }`.

- Rendern: `renderAll()` = `renderCanvas()` + `renderTL()` + `renderPanel()` (+ `renderPanelKF()`).
  Die Fläche wird per `innerHTML` neu aufgebaut; **Video-Knoten** kommen aus `vcache` (`vidNode()`), damit sie nicht
  bei jedem Ziehen neu laden. Die Arbeitsfläche ist in Design-px gezeichnet und mit `transform: scale(z)` gezoomt (`--z` für Griffgrößen).
- Verlauf: `commit()` vergleicht JSON-Snapshots → `hist`/`fut` (Undo/Redo), speichert in `localStorage`
  (`scrollplaner-v1`) und setzt `dirty`. Nach jeder abgeschlossenen Änderung `commit()` aufrufen.
- Interaktion: Ziehen/Resize/Drehen über `pointerdown/move/up` auf `#stage` (`drag.mode`: `move`, `rot` oder
  Himmelsrichtungen). 8-px-Raster, Alt = frei. Drehen schreibt `st.rot` (Umschalt = 15°).
  Wer in der Mobil-Ansicht verschiebt, setzt `mAuto=false`.
- Timeline: `tlg`-Grid, Rauten `.kf` ziehbar, Lineal/Spur-Klick setzt den Abspielkopf `P`. Mobil zeigt verschobene
  Zeiten (siehe `kfsFor`).
- Eigenschaften: Eingaben mit `data-k` (`g.x`, `st.color`, `k.o`, `doc.bg` …) → `setKey()`. Buttons mit `data-act`.
- Vorlagen: `PRESETS` + `applyPreset()`: Einblendung, wenn das Element hereinscrollt. Ist es schon beim Laden sichtbar,
  wird daraus ein Ausblenden beim Wegscrollen. `videoScrub()` verteilt die Videozeit 0→dur über den Scroll-Weg.

### Mobil raten: `guess()`
1. **Hintergründe** = Flächen (`box`), die andere Elemente vollständig enthalten.
2. Übrige Elemente nach `y` in **Reihen** gruppieren (vertikale Überlappung), in der Reihe nach Spalte (`x/160`), dann `y` sortieren.
3. In eine Spalte stapeln (Rand 20, Breite 350). Schrift: `fs ≤ 18 ? fs : 18 + (fs-18)*0.55`. Bilder/Videos volle Breite,
   Buttons behalten ihre Breite (zentriert, wenn mittig), kleine Flächen auf 60 %. Abstände = halbe Original-Abstände (begrenzt).
4. Hintergründe umschließen ihre Kinder mit 40 px Luft (volle Breite, wenn sie auf Desktop volle Breite hatten).
5. Nur Elemente mit `mAuto` bekommen das Ergebnis. `doc.mh` = unterste Kante + 48.

### Zeit auf Mobil: `kfsFor(e, 'm')`
Keyframe-Zeiten werden um `entr(e,'m') - entr(e,'d')` verschoben. `entr` ist der Scroll-Fortschritt, bei dem
die Oberkante des Elements unten ins Bild kommt. x/y werden mit 0,6 skaliert. Gespeichert wird **nur** die Desktop-Zeit.
Bearbeitungen in der Mobil-Ansicht rechnen über `shift(e)` zurück.

## Export-Format (`buildBlocks()`): das Herzstück, sorgfältig ändern

```
<!-- wp:group {"align":"full","className":"pl-scene pl-s<ID>","layout":{"type":"default"}} -->
<div class="wp-block-group alignfull pl-scene pl-s<ID>">
  core/heading | core/paragraph | core/image | core/video | core/group (Fläche) | core/buttons>core/button
     … jeweils mit className "pl-el pl-e<elementId>" und SONST NICHTS (keine Inline-Styles, keine Extra-Attribute)
  <!-- wp:html -->
    <style>…</style>                                   ← buildCSS()
    <script type="application/json" class="pl-data">   ← pack(): {v,bp,d:{w,h},m:{w,h},a:{id:{d:[kf],m:[kf]}},doc:<ohne src/text>}
    <script>(function(){ var plInterp=…; var plRun=…; …init… })()</script>
  <!-- /wp:html -->
</div>
<!-- /wp:group -->
```

- **Gutenberg-Validierung:** Das Markup jedes Core-Blocks muss exakt dem entsprechen, was dessen `save()` erzeugt.
  Sonst meldet WordPress „Block enthält unerwarteten Inhalt“. Darum stecken **Position, Farben und Animation im
  CSS/JSON**, und die Blöcke tragen nur `className`. Neue Block-Attribute nur hinzufügen, wenn klar ist, wie `save()` sie ausgibt.
- CSS: Koordinaten als `calc(var(--u)*N)` und `calc(var(--ox) + var(--u)*N)`. `--u` (px pro Design-px) und `--ox`
  (Zentrierung über 1280) setzt die Laufzeit. Mobile Regeln unter `.pl-s<ID>.pl-m …`. Fast alles mit `!important`
  gegen Theme-CSS. Elemente, die die volle Breite überspannen, bekommen `left:0;width:100%`.
- **Drehung** liegt auf der CSS-Eigenschaft `rotate` (nicht in `transform`), damit sie sich mit dem `transform` der Laufzeit addiert.
- **Laufzeit** `plInterp` / `plRun` wird per `Function.toString()` in den Export kopiert. Deshalb: **ES5-kompatibel,
  in sich geschlossen**, keine Verweise auf Editor-Variablen (nur `plRun → plInterp`). `plRun(scene, scroller?)` misst
  den Fortschritt der Szene (0 = Oberkante oben, 1 = Unterkante unten), setzt `opacity`/`transform` und bei Videos
  `currentTime`. Bei `prefers-reduced-motion` passiert nichts. Die Vorschau nutzt dieselbe Funktion mit eigenem Scroll-Container.
- `standalone()` = dieselben Blöcke in einem HTML-Dokument (Website-Export).

## Import (`importText(txt, prefer)`)

- Gutenberg-Markup wird per `DOMParser` gelesen (Scripts laufen dabei nicht). Gesucht wird `script.pl-data`, bevorzugt
  die Szene mit der aktuellen bzw. gewünschten ID.
- **Inhalte kommen aus dem Markup** (WordPress ist dafür maßgeblich): Text (`<br>` → `\n`), `img/video src`, `alt`, Button-Text und `href`.
  **Layout und Animation kommen aus `pl-data`.**
- Elemente, deren `.pl-e<ID>` fehlt (in WP gelöscht), fallen weg. Neue `h1–h6`/`p`/`figure` in der Szene werden unten angehängt.
- Text bleibt **reiner Text**: Inline-Formatierung aus WP (fett, Links) geht beim Reimport verloren. Das ist bekannt und gewollt (Sicherheit).

## Electron

- Sicherheit: `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`. Externe Links → `shell.openExternal`,
  Navigation wird blockiert.
- **Achtung:** Ein Preload in der Sandbox kann **kein `require('url')`** (Fehler „module not found: url“). Darum baut
  `preload.js` die `file://`-URLs selbst (`toFileURL`, getestet für macOS- und Windows-Pfade). Dateipfade aus `<input type=file>`
  liefert `webUtils.getPathForFile`.
- `window.planer`: `openProject, saveProject, saveText, exportSite, ask, setDirty, setTitle, closeNow, openExternal,
  fileURL, onMenu, wp.{config, connect, disconnect, pages, pull, push, upload}`.
- Menüpunkte schicken `menu`-Befehle → Renderer `cmd(c)`: `new, open, openFile, save, saveAs, saveThenClose, exportWP,
  exportHTML, import, export, preview, wp, undo, redo`. Undo/Redo gehen in Textfeldern an `execCommand`, sonst an den Editor.
- Ungesicherte Änderungen: Der Renderer meldet `state:dirty`. `close` fragt nach (Speichern / Nicht speichern / Abbrechen).
  „Speichern“ → `saveThenClose` → `app:closeNow`.
- `.scrollplaner` ist als Dateityp registriert (`open-file` unter macOS, `argv` und `second-instance` unter Windows/Linux).
- Website-Export kopiert alle `file://`-Medien nach `media/` und schreibt die Pfade um.

## WordPress (`wp.js`)

- Auth: **Anwendungspasswort** über Basic Auth (Leerzeichen werden entfernt). Gespeichert in
  `userData/wordpress.json`, Passwort mit `safeStorage` verschlüsselt (sonst base64).
- REST-Basis `/wp-json/wp/v2`, automatischer Rückfall auf `?rest_route=` (bei „einfachen“ Permalinks).
  Fehlermeldungen sind deutsch.
- `pages()`: bis zu 500 Seiten, alle Status, `hasScene` = Inhalt enthält `class="pl-data"`.
- `push({pageId, title, block, sceneId})`: Mit `pageId` wird der Inhalt geholt, per `replaceScene` nur die Szene ersetzt
  (Tiefe der `wp:group`-Kommentare zählen, damit verschachtelte Flächen-Gruppen kein Problem sind) bzw. angehängt.
  Ohne `pageId` entsteht ein neuer **Entwurf**.
- `upload({src, name})`: `data:` oder `file:` → `/media`. **SVG lässt WordPress nicht zu**, daher rastert der Renderer
  SVG-`data:`-URIs vorher zu PNG (`rasterize()`). Nach dem Upload wird `e.src` auf die Mediathek-URL umgestellt und gespeichert.
- Voraussetzungen beim Kunden: WP ≥ 5.6, HTTPS, Administrator (der `wp:html`-Block mit Script braucht `unfiltered_html`).

## Konventionen

- UI-Texte deutsch, in Satzschreibweise, ohne Emojis. Zahlen mit Leerzeichen vor `%` („35 %“).
- Renderer bleibt **eine Datei ohne Abhängigkeiten**. Kurze Funktionsnamen, CSS flach. Farben über
  `--sel` (Kobalt #2f5bff, Auswahl) und `--key` (Zinnoberrot #ff5b2e, Keyframes). Hell- und Dunkelmodus laufen über `light-dark()`.
- Keine externen Dienste oder Schriften im Export (Datenschutz/DSGVO). Die Editor-Oberfläche lädt Instrument Sans von
  Google Fonts nur, wenn Internet da ist, und fällt sonst auf `system-ui` zurück.
- Nach Änderungen: `npm test`, `npm run test:e2e`, Editor im Browser öffnen (keine Konsolenfehler). Bei Export-Änderungen
  das Markup in einem echten WordPress prüfen (Block-Validierung).

## Bekannte Grenzen / mögliche nächste Schritte

- Freies Positionieren: Wird ein Text in WP deutlich länger, kann er in das nächste Element laufen.
- Im WordPress-Editor stehen die Blöcke **untereinander** (das CSS wirkt nur im Frontend). Idee: kleines WP-Plugin mit
  eigenem Block/Editor-Stylesheet für eine Live-Vorschau im Editor und Push ohne `unfiltered_html`.
- Nur **Seiten**, keine Beiträge. Eine Szene pro Projekt. Keine Mehrfachauswahl, keine Ausrichtungshilfen.
  Resize berücksichtigt die Drehung nicht.
- Scroll-Video-Scrubbing braucht Videos mit vielen Schlüsselbildern (`ffmpeg -i in.mp4 -g 5 -an out.mp4`).
- Lokale Medien werden als absolute `file://`-Pfade gespeichert (nicht portabel, bis sie hochgeladen sind).
- Builds unsigniert, kein Auto-Update, kein Planer-Familien-Designsystem (Tokens) eingebunden.
- Mögliche Wünsche des Nutzers: Planer-Familien-Optik, GSAP als optionale Laufzeit, Beiträge/CPTs, Signierung.
