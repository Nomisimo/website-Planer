# Architektur Website Planer

Das WIE (die Spec in `docs/spec/` beschreibt das WAS). Einmal je Session lesen, vor Export/Import-Änderungen Abschnitt 4.

## 1. Überblick

```
┌──────────────── Electron-App ─────────────────┐          ┌──────── WordPress ────────┐
│ renderer/index.html  (Editor, auch Browser)   │          │ Seite: Core-Blöcke        │
│   window.planer  ◄── preload.js (Brücke)      │          │  + wp:html (CSS/JSON/JS)  │
│ main.js (Fenster, Menü, Dateien, Zugangsdaten)│─ REST ──►│ /wp-json/wp/v2/pages      │
│ wp.js   (REST-Client, Szene ersetzen, Upload) │  Basic   │ /wp-json/wp/v2/media      │
└───────────────────────────────────────────────┘  (App-PW)└───────────────────────────┘
```
Der Editor erzeugt aus einer Szene (`doc`) Gutenberg-Markup. Inhalte sind Core-Blöcke (im WP-Editor pflegbar),
Layout und Animation stecken im `wp:html`-Block. Beim Laden aus WordPress kommen Inhalte aus dem Markup, Layout aus dem JSON.

## 2. Repo und Ordner

```
renderer/index.html   Editor komplett (HTML+CSS+JS, ~75 KB). Oben <script> mit der Laufzeit, darunter der Editor in { … }
main.js               Electron-Hauptprozess: Fenster, Menü, Dialoge, Projektdateien, Website-Export, Zugangsdaten, IPC
preload.js            contextBridge → window.planer (einzige Brücke Renderer ↔ Hauptprozess)
projekt.js            Portable Projekte (FA-63): portabel() beim Speichern, aufloesen() beim Öffnen. Reines Node
wp.js                 WordPress-REST-Client: client(), replaceScene(), readMedia(), slug(). Reines Node, gut testbar
test/                 *.test.js (node --test), mockwp.js (nachgebaute REST-API), e2e.js (echte App + Mock-WP)
build/icon.png        App-Icon 1024 px
scripts/              spec-abdeckung.js
docs/, setup/, .claude/   Spec, Anleitung, Skills und Subagents (Projekt-Vorlage)
```
Fachlogik ohne DOM (Mobil-Raten, Keyframes, Export/Import) liegt heute im Editor-Script. Für Unit-Tests: im Browser mit
Playwright laden (`file://…/renderer/index.html`) und Funktionen über die Oberfläche bzw. Export prüfen, oder sie in ein
eigenes Modul auslagern, das die HTML-Datei per `<script src>` lädt.

## 3. Stack
- **Electron 45** (fest gepinnt): eine Codebasis für macOS/Windows/Linux, Node-Zugriff für Dateien und REST ohne CORS.
- **Kein Framework, kein Build**: der Editor ist eine einzelne Datei. Eine Browser-Version gibt es nicht mehr (D-74); die Datei lädt aber weiter ohne Electron (`NB === null`), weil die Unit-Tests sie per Playwright-Chromium öffnen.
- **electron-builder 26**: dmg/zip (Mac), nsis/portable (Win), AppImage (Linux). `build.publish: null`, unsigniert.
- **WordPress-REST-API + Anwendungspasswörter**: in WordPress ab 5.6 eingebaut, kein Plugin nötig.
- **Eigene Laufzeit statt GSAP**: wenige Zeilen, keine Lizenz-/Ladefragen, DSGVO-freundlich (D-07).

## 4. Schnittstellen und Formate

### 4.1 Datenmodell `doc`
```js
doc = { id:'bx560', name, bg:'#f5efe6', h:2400 /*Desktop*/, mh /*Mobil, berechnet*/, wp:{page,link,title}|null, els:[Element], gruppen?:[{id,name,kf?}] /*ZUS-27*/ }
Element = {
  id, type:'h'|'p'|'box'|'img'|'vid'|'btn'|'wp' /*wp: raw = Block-Markup, name = Blockname (ZUS-54)*/, text, lvl(1–3), href, src, alt, vmode:'scroll'|'loop'|'controls', dur,
  d:{x,y,w,h,fs},  m:{x,y,w,h,fs}|null,  mAuto:true,      // Desktop / Mobil in Design-px, mAuto → guess() überschreibt m
  st:{color,bg,ff:'theme'|'sans'|'serif'|'mono',fw,al,rad,rot},
  ko?:Element-ID,                                         // ZUS-109 nur h/p: Text aus dieser Fläche / diesem Bild (dahinter) ausstanzen
  an?:'l'|'r'|'s',  grp?, snap?, once?,                   // Rand-Anker Desktop (ZUS-23), Gruppe (ZUS-17), fertig/einmal abspielen (ZUS-25/26)
  rf?:'', av?:'o'|'m'|'u'|'s', ah?:'l'|'m'|'r'|'s',       // ZUS-130 Rahmen: rahmenVon(e,b) aus der Lage (rf='' aus), Anker senkrecht/waagerecht; Export calc() aus dem CSS des Rahmens
  kfm?:[Keyframe]                                          // ZUS-79 eigene Handy-Keyframes (t Anteil der Mobil-Strecke, x/y direkt); fehlt → aus kf umgerechnet
  kf:[{t:0..1,o,x,y,s,r,e:0|1|2,v?,pin?}]                 // nach t sortiert; e = Übergang zum nächsten; v = Videozeit s; pin = angeheftet bis zum nächsten (ZUS-20)
  // t ist ein Anteil der Strecke SP(bp) = Höhe − angenommene Fensterhöhe; der Editor zeigt px (ZUS-22) und rechnet t bei Höhenänderung um.
  // ZUS-80: optional fc,tc (#rrggbb), rd,ls,bl (Design-px), hl,sa (%); e.kp = per „+ Eigenschaft“ dazugeholte Schlüssel (KP-Liste im Editor), Laufzeit plFx(n,v,u)
  // x/y/s/r sind Versatz zur Grundposition; das Panel zeigt die direkte Lage (kfDirekt/kfDirektSetzen, ZUS-21).
  // ZUS-107: zl = Andock-Ziel (ID/Klasse), zu = Übergabe, zr = Bezugs-Mitglied (nur Gruppen-Keyframes). Laufzeit zKs() ersetzt x/y/s live.
}
```
- `els`-Reihenfolge = Stapelreihenfolge. Texthöhe immer automatisch (`textH()` misst, Cache `mcache`; `hOf(e,bp)`).
- Konstanten: `W={d:1280,m:390}`, `VH={d:800,m:760}` (angenommene Fensterhöhe), `BP=768`.
- Projektdatei `.scrollplaner` = `{app:'scrollplaner', v:2, cur, scenes:[doc, …]}` (FA-65; `v:1` mit `{doc}` wird weiter gelesen, `loadProject()`). Alles Fremde läuft durch `cleanDoc()`. Im Editor ist `doc` immer die aktive Szene `scenes[cur]`; `buildAll()` hängt alle Szenen untereinander (jede eine eigene `.pl-scene`, die Laufzeit startet jede einmal über `data-pl-on`).
- In der App kopiert Speichern lokale Medien (`file:`, `data:`-Bilder) nach `<Projektname>-medien/` neben der Datei, `src` ist dann relativ. Öffnen macht daraus wieder `file://` (nur innerhalb des Projektordners). Im Editor bleibt `src` absolut.
- Verlauf: `commit()` → JSON-Snapshot in `hist`/`fut`, `localStorage['scrollplaner-v1']`, `setDirty(true)`.

### 4.2 Wichtige Editor-Funktionen
`renderAll()` (= `renderCanvas` + `renderTL` + `renderPanel`), `guess()` (Mobil raten, FA-21; Mobil-Höhe aus Inhalt + `mobilBedarf()`, D-99), `kfsFor(e,bp)` / `zug()` / `zOff()` / `shift()`
(Mobil-Zeit t·f + s: Bewegungen behalten ihre px-Länge, FA-35; `zuM`/`vonM` rechnen Desktop- ↔ Mobil-Zeit um), `applyPreset()`, `videoScrub()`, `buildCSS()`, `pack()`, `buildBlocks()`, `standalone()`,
`importText()`, `cleanDoc()`, `cmd()` (Menübefehle), `openWp()` / `wpPull()` / `wpPush()`, `rasterize()` (SVG→PNG).
Videos auf der Fläche kommen aus `vcache` (`vidNode()`), damit sie beim Ziehen nicht neu laden.

### 4.3 Export-Format (`buildBlocks()`), das Herzstück
```
<!-- wp:group {"align":"full","className":"pl-scene pl-s<ID>","layout":{"type":"default"}} -->
<div class="wp-block-group alignfull pl-scene pl-s<ID>">
  core/heading|paragraph|image|video|group|buttons>button   je mit className "pl-el pl-e<elementId>" plus native Einstellungen (ZUS-07, D-51):
                                                    style.color, style.typography.fontWeight, style.border.radius, textAlign/align
  <!-- wp:html -->  <style>buildCSS()</style>
                    <script type="application/json" class="pl-data">pack()</script>   {v,bp,d:{w,h},m:{w,h},a:{id:{d:[kf],m:[kf]}},doc(ohne src/text)}
                    <script>(function(){var plInterp=…;var plRun=…;…})()</script>
  <!-- /wp:html -->
</div><!-- /wp:group -->
```
- **Block-Validierung:** Markup jedes Core-Blocks = exakt das, was dessen `save()` erzeugt. Neue Attribute nur, wenn das klar ist (FA-41 prüft in echtem WP).
- CSS: `calc(var(--u)*N)`, links `calc(var(--ox) + var(--u)*N)`. `--u`, `--ox`, Höhe und Klasse `.pl-m` setzt die Laufzeit.
  Mobile Regeln: `.pl-s<ID>.pl-m .pl-e<ID>`. Fast alles `!important` gegen Theme-CSS. Volle Breite → `left:0;width:100%`.
- Drehung in CSS `rotate` (addiert sich mit dem `transform` der Laufzeit).
- Browser-Animation (ZUS-103): ohne `scroller` und mit `ViewTimeline` laufen reine Scroll-Keyframes als `element.animate(…, {timeline: ViewTimeline(Szene), rangeStart:'contain 0%', rangeEnd:'contain 100%' | 'contain <Strecke>px'})`; `tick()` überspringt sie (`CE`). `probe()` vergleicht den Fortschritt, `window.plNurJs` schaltet ab. `--pd` ist dafür per `CSS.registerProperty` als Zahl registriert.
- Ausstanzen (ZUS-109): `pack().ko = {Text-ID: Ziel-ID}`. `plKo(root, K, find, neu)` legt ein unsichtbares SVG mit je einer `<mask>` pro Ziel in die Szene, setzt `mask`/`-webkit-mask: url(#…)` am Ziel und `-webkit-text-fill-color:transparent` am Text. Wörter werden an einem Klon ohne Drehung gemessen (`neu` = in `size()` und nach dem Laden der Schriften), die Lage folgt in jedem `tick()` über `DOMMatrix` (Text relativ zum Ziel). Beteiligte Elemente sind von der Browser-Animation ausgenommen. Der Editor ruft dieselbe Funktion für `#canvas` (`koEditor()`).
- Fensterhöhe (ZUS-101): `plVh()` misst 100lvh/100svh über Hilfselemente; Bühne = lvh, Zentrierung in svh, Neuberechnung nur bei echter Größenänderung. Pfad zeichnen (ZUS-100): `plPfade()` misst `getTotalLength()` (`--pl`), entfernt `pathLength`, Klassen `zgp`/`zgm` tragen die Strich-Regeln.
- Tablet (ZUS-105): Element hat neben `d`/`m` die Geometrie `t` (820 px) und `tAuto` (false = von Hand). `guessT()` läuft am Ende von `guess()`, `doc.th` = Tablet-Höhe. Export: CSS `.pl-t .pl-e<id>`, JSON `t:{w,h,vh}`, Keyframes und Gruppen je Ansicht, `ht` mit drittem Wert. Laufzeit `size()`: Klasse `pl-t` ab 600 px, wenn `D.t` da ist.
- Laufzeit `plRun(scene, scroller?)`: Fortschritt p = (−top/u)/(Höhe − max(VH, Fensterhöhe/u)), 0…1 (Design-px, ZUS-22; angeheftet: −top/(Höhe−Fensterhöhe)). Setzt `opacity`, `transform`, bei Video
  `currentTime` (pausiert). `prefers-reduced-motion` → nichts. Die Vorschau ruft sie mit eigenem Scroll-Container auf.
- Import (`importText`): `DOMParser` (Scripts laufen nicht), `script.pl-data` suchen (passende Szenen-ID bevorzugt).
  Inhalte aus Markup, Layout/Animation aus JSON, fehlende `.pl-e<ID>` fallen weg, neue h/p/figure unten anfügen.

### 4.3a Plugin-Format (FA-64, `buildBlocks(true)`)
```
<!-- wp:scrollplaner/szene {"sceneId":"<ID>","css":"…","data":{pack()},"align":"full"} -->
<div class="wp-block-scrollplaner-szene alignfull pl-scene pl-s<ID>"> … dieselben Core-Blöcke … </div>
<!-- /wp:scrollplaner/szene -->
```
- Plugin in `wordpress-plugin/scrollplaner/`: `block.json`, `editor.js` (edit = Live-Vorschau mit `--u`/`.pl-m` wie die Laufzeit, save = Wrapper + `InnerBlocks.Content`, ohne Build über `wp.*`),
  `scrollplaner.php` (`render_callback` hängt `<style>` (bereinigt) und `pl-data` (`wp_json_encode` mit HEX-Flags) an und lädt `laufzeit.js`), `laufzeit.js` wird per `node scripts/plugin-laufzeit.js` aus dem Editor erzeugt.
- Attribute werden wie `serializeAttributes()` kodiert (`--`, `<`, `>`, `&`, `\"` als `\u…`), sonst zerbricht der Block-Kommentar.
- App: `wp.hasPlugin()` fragt `/wp/v2/block-types/scrollplaner/szene`; ist es da, sendet sie das Plugin-Format. `replaceScene()` findet beide Formate. Import liest die Daten aus dem Block-Kommentar.
- **Sicherheit (ZUS-04):** `css` kann jeder Autor setzen. `scrollplaner_css($css, $id)` (PHP, Website) und `sauberCss()` in `editor.js` (Vorschau im Block-Editor) filtern gleich:
  nur Regeln, deren Selektoren alle mit `.pl-s<ID>` beginnen, keine @-Regeln/Kommentare/Escapes/`<>`, in Werten nur `calc var min max clamp rgb(a) hsl(a) linear-gradient radial-gradient blur drop-shadow` (ZUS-110). Neue CSS-Funktion im Export → beide Allowlists erweitern, sonst fällt die Regel weg.
- Plugin 1.0.0: Einstellungen → Website Planer (nur Anzeige, `manage_options`), `uninstall.php` (nichts gespeichert), ZIP per `npm run plugin:zip` → `dist/scrollplaner-wordpress-plugin.zip` (Build-Workflow lädt es als Artefakt hoch).
- **Falle wptexturize:** WordPress hält im `wp:html`-Block alles von `<` bis zum nächsten `>` für ein Tag und macht dort aus `&` ein `&#038;`. Laufzeit deshalb ohne `<` (Vergleiche mit `>`), `&` in `pl-data` als `\u0026` (Test FA-41 in `editor-export.test.js`).

### 4.3b Slider-Block (Plugin 1.1, FA-70 bis FA-79, NFA-20)
```
wordpress-plugin/scrollplaner/slider/
  regeln.json      Einzige Quelle der Einstellungen: Typ (wahl|bool|zahl|farbe|text), Grenzen, Standard. PHP und editor.js lesen sie.
  block.json       scrollplaner/slider: eigene Attribute (ohne default) + supports (align, anchor, color, spacing, typography, Rahmen)
  folie/block.json scrollplaner/folie (parent slider): ausrichtung + supports inkl. shadow
  slider.php       scrollplaner_slider_werte() filtert, *_render() baut Bühne/Pfeile/Navigation/CSS-Variablen, Registrierung
  editor.js        Seitenleiste (Vorlage, Verhalten, Übergang, Ansicht, Pfeile, Navigation, Alle Folien, Barrierefreiheit), Vorschau
  laufzeit.js      Website: ES5, liest data-spl, setzt Klassen/ARIA/scrollLeft/Höhe. Keine Abhängigkeiten
  slider.css       Basis auf Theme-Variablen (--wp--preset--color--*), :where() für niedrige Spezifität
```
- Gespeichert: `<div class="wp-block-scrollplaner-slider …">` (useBlockProps.save mit den Standard-Einstellungen) + Folien als InnerBlocks. Der Server nimmt nur das Innere (`scrollplaner_slider_innen()`) und baut den Wrapper mit `get_block_wrapper_attributes()` neu. Änderungen an Bühne, Klassen oder CSS brechen deshalb keine gespeicherten Blöcke.
- Website-Markup: `.spl` (Klassen `spl-u-<übergang> spl-m-<modus> spl-h-<höhe> spl-p-<pfeilPos|aus> spl-ps-<stil> spl-n-<nav> spl-np-<pos> spl-s-<schatten>`, CSS-Variablen `--spl-*`, `data-spl` = Laufzeit-Einstellungen) > `.spl-buehne` > `.spl-rahmen` > `.spl-bahn` > `.spl-folie` > `.spl-folie-inhalt`; Leiste mit Pause, Navigation, Pfeilen unten; `.spl-ansage` (aria-live).
- Laufzeit setzt `.spl-an` (Bedienelemente sichtbar, ohne JS bleibt die Bahn scrollbar), `.spl-scroll` (sticky Bühne, Höhe = Bühne + Stufen × scrollLaenge × Fensterhöhe), `.spl-aktiv`/`.spl-vorher`, `aria-hidden` + `inert` für verdeckte Folien.
- Neue Einstellung: in `regeln.json` und `block.json` (Test FA-70 prüft Gleichheit), Ausgabe in `scrollplaner_slider_variablen()`/`_klassen()` **und** `variablen()`/`klassen()` in editor.js (Test NFA-20 vergleicht).
- Tests: `test/slider.test.js` (PHP-Ausgabe, Filter PHP = JS, Laufzeit im Browser), `test/e2e/echtes-wp-slider.test.js` (echter Block-Editor, mit `scripts/wp-lokal.sh`; ändert auf fremden Servern keine Plugins).

### 4.3c SVG-Import (FA-90 bis FA-92, NFA-22)
- `renderer/svgimport.js` (UMD, `window.SvgImport`): `lesen()` baut das SVG nach Allowlist neu auf, `zerlegen(text,{maxTeile,alsBild})` misst unsichtbar im Dokument und liefert `{breite,hoehe,teile:[{art:'flaeche'|'text'|'bild',x,y,w,h,…}],ganz}`.
- Editor: eingebettete Kopie zwischen `SVGIMPORT START/ENDE` in `index.html`; nach Änderungen `npm run svg:einbetten`. `svgEinfuegen()` legt box/h/p/img-Elemente ohne Keyframes an.
- Builder: `Bauplan.ausSvg(r, dateiname)` (in `bauplan.js`) macht daraus einen Bauplan, `bloecke.html` lädt `svgimport.js` per `<script src>`.

### 4.4 Electron-Brücke `window.planer`
`openProject, saveProject, saveText, exportSite, ask, setDirty, setTitle, closeNow, openExternal, fileURL, onMenu,
wp.{config, connect, disconnect, pages, pull, push, upload}`. Menü → IPC `menu` → `cmd(c)`:
`new, open, openFile, save, saveAs, saveThenClose, exportWP, exportHTML, import, export, preview, wp, undo, redo`.
- Sicherheit: `contextIsolation`, `sandbox`, kein `nodeIntegration`; Navigation gesperrt, Links → `shell.openExternal`.
- **Falle:** Preload in der Sandbox hat **kein `require('url')`** → `toFileURL()` selbst gebaut; Pfade via `webUtils.getPathForFile`.
- Schließen mit ungesicherten Änderungen → Dialog → `saveThenClose` → `app:closeNow`.
- `.scrollplaner` registriert (`open-file` auf macOS, `argv`/`second-instance` sonst).
- Website-Export kopiert `file://`-Medien nach `media/`.

### 4.5 WordPress (`wp.js`)
- Basic Auth mit Anwendungspasswort (Leerzeichen entfernt). Basis `/wp-json/wp/v2`, Rückfall `?rest_route=`.
- Zugangsdaten: `userData/wordpress.json` (Rechte 600), Passwort nur per `safeStorage` verschlüsselt. Ohne Schlüsselbund (Linux ohne Keyring) bleibt es nur im Speicher bis zum Beenden, mit Hinweis im Dialog (D-34).
- `pages(type)` bis 500 Seiten bzw. Beiträge (`type` 'page'|'post', WP-09), alle Status, `hasScene`. `pull(id,type)`, `push({pageId,type,…})`; `doc.wp.type` merkt sich die Art. `push()`: mit `pageId` → Inhalt holen, `replaceScene()` (zählt
  verschachtelte `wp:group`-Kommentare) bzw. anfügen; ohne → neuer Entwurf. `upload()` für `data:`/`file:`.
- SVG lehnt WordPress ab → Renderer rastert vorher zu PNG. Nach Upload `e.src` = Mediathek-URL.
- Voraussetzungen beim Kunden: WP ≥ 5.6, HTTPS, Administrator (`wp:html` mit Script braucht `unfiltered_html`).

### 4.5a Mehrere Websites, Status, gleichzeitiges Bearbeiten (ZUS-08 bis ZUS-10)
- `wordpress.json` im Nutzerordner: `{ aktiv, sites: [{ url, user, name, enc, pass }] }` (Mode 600, Passwort per safeStorage). IPC `wp:use`, `wp:forget`.
- `doc.wp = { page, type, link, title, site, status, date, mod }`; `mod` = `modified_gmt` beim Laden/Senden.
- `wp.js`: `setStatus({pageId,type,status,gmt})`, `push({… seit, force})` liefert `{ konflikt: { am, von } }`, `sperre/sperreSetzen/sperreFrei` gegen `scrollplaner/v1/sperre/<id>` (Plugin, `sperre.php`), ohne Plugin `null`.

### 4.5b Ganze Seite (ZUS-13)
- Abschnitt `{ kind:'bloecke', name, bl:[{ id, t:'h'|'p'|'img'|'vid'|'btn'|'raw', text, lvl, src, alt, href, raw, name, st:{color,bg,al,fw} }], els:[], wp }` neben Szenen in `scenes`.
- `teile(raw)` zerlegt die oberste Ebene, `istSzene` erkennt `pl-scene`/Plugin-Block, `zuBlock` macht einen Block nur bearbeitbar, wenn `fbBlock()` ihn Zeichen für Zeichen gleich zurückschreibt, sonst `raw`. `ladeSeite(raw, link)` liefert die Abschnitte.
- Anzeige: `renderFlow()`, raw in `<iframe sandbox="allow-same-origin" srcdoc>` mit CSP `default-src 'none'` (`fbDoc`).
- Senden: `doc.wp.ganz` → alle Abschnitte mit `buildBlocks()` aneinander → `wp.push({ inhalt })` ersetzt den ganzen Inhalt.

### 4.5d Scroll-Animation für normale Blöcke (ZUS-45, D-80)
- Markierung `<!-- wp:scrollplaner/animation {"k":[…]} /-->` direkt vor dem animierten Block (in `doc.bl` ein `raw`-Block mit `name` = `scrollplaner/animation`). Helfer: `animK()`, `animRaw()`, `faZu()`, Zustand `faI`/`faKs`/`selFK`.
- Laufzeit `plBlock(m, scroller)`: animiert `m.nextElementSibling`, Fortschritt `(vh − top) / (vh + Höhe)`; Plugin gibt `<script type="application/json" class="pl-anim">` aus (`animation/animation.php`, Werte geprüft), `laufzeit.js` startet alle `.pl-anim`.
- App: Timeline `renderTLFlow()`, Panel `faSec()`, Vorschau im Block-Editor `faZeigen()`; Kurven-Editor wie bei Elementen.

### 4.5c Alle Core-Blöcke (ZUS-37)
- Nur Desktop-App: `gbLaden()` lädt `renderer/vendor/gutenberg.css`, `gutenberg.js` (offizielle `@wordpress/*`-Pakete, Versionen von WordPress 7.0 per `overrides` festgelegt), `bauplan.js` und `vendor/plugin-bloecke.js`. Die Browser-Version lädt nichts davon und zeigt die Ansicht aus 4.5b.
- Bundle bauen: `cd tools/gutenberg && npm install && npm run build` (esbuild, ein IIFE). Weggelassen: `@wordpress/vips`, `@wordpress/video-conversion`, Zeitzonendaten. Deutsch: `tools/gutenberg/sprache/de_DE.json` (JS-Übersetzungen + Block-Titel aus de_DE.po von WordPress).
- `window.PlGutenberg`: `oeffnen(el,{html,inspektor,mediaUpload,onChange})`, `blockTypen()`, `pruefen(html)`, `normalisieren(html)`, `erzeuge(name,attrs,inner)`, `setzeApi(fn)`. Außerdem `window.wp` (blocks, element, blockEditor, components, i18n, data, compose, hooks) wie in WordPress.
- Datenmodell unverändert: `onChange` liefert `serialize()`-Markup, `gbUebernehmen()` macht daraus mit `teile()`/`zuBlock()` wieder `doc.bl`. Export, Senden, Speichern wie 4.5b. Rückgängig über den App-Verlauf (Editor wird neu aufgebaut, wenn `flowBlocks()` vom zuletzt gesehenen Stand abweicht).
- Medien: `gbMedien()` liest Dateien als data-URL (Bilder > 1600 px verkleinert). `wpPush()` lädt data-URLs in `raw`-Blöcken vor dem Senden hoch und ersetzt sie durch die URL der Mediathek.
- API-Anfragen der Blöcke (`apiFetch`) beantwortet das Bundle offline mit leeren Daten; nichts geht ins Netz.
- Eigene Blöcke: `scripts/plugin-bloecke.js` baut `vendor/plugin-bloecke.js` aus `slider/editor.js`, `bausteine/editor.js`, `block.json`, `regeln.json`, CSS des Plugins (Test prüft Aktualität). Baupläne: `NB.bausteine.liste()` der verbundenen Website, sonst zuletzt geladene (`localStorage['scrollplaner-bausteine']`); CSS aus `Bauplan.css()`.
- Version: Neuere Gutenberg-Pakete speichern manche Blöcke anders, als ältere WordPress-Versionen erwarten (z. B. Cover, Datei). Deshalb die Pakete der ältesten unterstützten WordPress-Version nehmen; neuere WordPress-Versionen lesen älteres Markup über ihre Deprecations. Prüfung: `test/e2e/echtes-wp.test.js` (ZUS-36).

### 4.5e Seite wie auf der Website (ZUS-86, ZUS-87)
- `wp.js seitenStile(link, site)`: liest die öffentliche Seite (ohne Anmeldung; fremde oder nicht öffentliche Adresse → Startseite), sammelt `<link rel=stylesheet>` (nur gleiche Website, ≤ 40 Dateien, ≤ 6 MB) und `<style>` in Reihenfolge; im Seitenkörper nur `id="…-css"`. Weg: Admin-Leiste, Dashicons, Emoji, `core-block-supports`. `url()`/`@import` absolut, `media` als `@media`, `.is-style-x--3` → `.is-style-x`. `client.themeEinstellungen()` = `settings` aus `/global-styles/themes/<aktiv>`. IPC `wp:stile` → `{ url, css:[{id,css}], features, site }`; dabei CORS-Freigabe für Schriften dieser Website (`schriftenErlauben`, `webRequest.onHeadersReceived`, nur `resourceType font`).
- Renderer: `websiteStil(doc)` je `site|link` in `stilMem` und `localStorage['scrollplaner-stile:…']` (höchstens 15), einmal je Start neu, bei Fehler nach 5 min. `gbFlow()` gibt `rahmen:{stile,features}` an `PlGutenberg.oeffnen`; `gbWurzel()` = body im iframe.
- Bundle (`tools/gutenberg/eintrag.js`): `Rahmen` = `BlockTools` + `__unstableIframe` + `__unstableEditorStyles` + `BlockList` (Wurzel `wp-block-post-content has-global-padding is-layout-constrained`, Layout aus `features.layout`), Höhe folgt dem Inhalt. Inhalt-CSS im iframe: `vendor/gutenberg-inhalt.css` (components, block-editor content, block-library style/editor). `bauen.js` ersetzt die blob:-Adresse des iframes durch `srcdoc` (sonst unter file:// fremder Ursprung).
- `html()`: unveränderte Blöcke (Name, Gültigkeit, Attribute, innere Blöcke gleich) im Originaltext, auch verschachtelt; eigener Kommentar bleibt bei gleichen Attributen. `NEUERES_WP`: zusätzliche Deprecations für Markup neuerer WordPress-Versionen (Bild: `height:auto`).

- App-Stil (ZUS-89): `oeffnen(el,{leiste})` setzt `hasFixedToolbar` und zeigt `BlockToolbar` per Portal in `#gbLeisteSec` (bzw. rechts im Fenster „Block bearbeiten“). `GB_OHNE_UI` blendet Einfügepunkte und Plus-Knöpfe aus (App-Dokument und iframe über `rahmen.css`). `flowAdd()` → `gbFlowAdd()`/`gbEinfuegen(name,attrs,inner)` (hinter den gewählten Block, sonst eine Ebene höher, wo `canInsertBlockType` es erlaubt), „Block“ → `gbBlockWahl()`. Dark Mode: `filter: invert(1) hue-rotate(180deg)` auf `.plg-insp`, `.plg-leiste`, Popover, Farbfelder und Bilder zurück.

### 4.5f Blöcke wie Szenen (ZUS-131 bis ZUS-134, D-127)
- Ein Block ist eine Szene mit Ziel `wp_block` (synchronisierte Vorlage). `wp.js`: `route('wp_block')='blocks'`, `typ()`; neue Blöcke mit `status: publish`. `doc.ziel='block'` (cleanDoc behält es) markiert einen noch nicht gesendeten Block, `istBlock()`.
- `buildBlocks(plugin, vorlage)`: mit `vorlage` bekommen heading/paragraph/image/button `metadata:{bindings:{__default:{source:'core/pattern-overrides'}},name:'<Art> <Element-ID>'}` (`vlMeta`). Nur der Kommentar ändert sich.
- `wpPush`: `wpKind==='wp_block'` und neu → nur die aktuelle Szene; ist sie mit einer Seite verknüpft, bekommt der Block eine Kopie mit neuer Szenen-ID und die Verknüpfung bleibt. `blockEinfuegen(id)` holt einen Block als Kopie (neue ID) hinter die aktuelle Szene.
- Fenster: `main.js editorFenster_({bereich})`, `openBlockFenster()`; Renderer `BEREICH` aus `?bereich=bloecke`, `KEY='scrollplaner-v1-bloecke'`, `blank()` setzt `ziel`. Dirty/Titel/Schließen je Fenster (`fensterVon(e)`), Menübefehle an das fokussierte Fenster, Anmelde-Rückmeldung an das Fenster, das sie gestartet hat (`authWin`).
- `wp:alleSeiten` liefert je Website `bloecke` (wp_block mit Szene) für den Startbildschirm des Fensters Blöcke (`stBloecke`).

### 4.6 Direkt verbinden (`verbinden.js`, ZUS-02/03)
- „Im Browser verbinden“: `finden(url)` liest aus dem REST-Index `authentication['application-passwords'].endpoints.authorization` (nur gleiche Website, https bzw. localhost),
  `anfrage()` erzeugt Einmal-Code (24 Byte) und öffnet `authorize-application.php?app_name=Website Planer (Gerät, Zeit)&app_id=<feste UUID>&success_url=scrollplaner://verbunden?state=…&reject_url=scrollplaner://abgelehnt?state=…`.
- WordPress leitet nach „Genehmigen“ auf `scrollplaner://verbunden?state=…&site_url=…&user_login=…&password=…`. Die App bekommt den Link über `open-url` (macOS) bzw. `second-instance`-argv (Windows/Linux).
  `rueckmeldung()` prüft Code (zeitkonstant), Alter ≤ 10 min, einmalig, gleiche Website; dann wie `wp:connect` speichern. Fremde Links ändern die laufende Anfrage nicht.
- Name je Verbindung eindeutig, sonst lehnt WordPress ab („Each application name should be unique“).
- Schema-Anmeldung: `protocols` in package.json (macOS Info.plist, Linux .desktop) und `app.setAsDefaultProtocolClient` nur in der installierten App.

## 5. Begriffe → System
| Begriff | Im Code |
|---|---|
| Szene | `doc`, CSS `.pl-scene.pl-s<id>` |
| Element / Ebene | `doc.els[i]`, CSS `.pl-el.pl-e<id>` |
| Desktop / Mobil | `bp = 'd' / 'm'`, `e.d` / `e.m` |
| Keyframe | `e.kf[i]` |
| Laufzeit | `plInterp`, `plRun` |

## 6. Tests
- `npm test`: `node --test "test/*.test.js"`: `wp.test.js` (WP-xx gegen `test/mockwp.js`, Benutzer `anna`, App-Passwort `abcd abcd abcd abcd`, Seite #7)
  und `editor.test.js` (Editor per Playwright-Chromium über `file://`, Zustand/Funktionen über `window.__sp`, Hilfe `test/hilfe.js`).
- `xvfb-run -a npm run test:e2e`: `test/e2e/*.test.js` nacheinander; `test/e2e/app.js` startet die echte App über Playwright `_electron`
  (eigener Konfig-Ordner) und auf Wunsch Mock-WP; `testVideo()` erzeugt per ffmpeg ein Testvideo. Screenshots nach `e2e/artefakte/` (ignoriert).
- Editor-Logik im Browser: Playwright `chromium` mit `file://`; Playwright und Chromium sind in der Cloud-VM vorinstalliert (global, `NODE_PATH=$(npm root -g)`).
- Echtes WordPress: `bash scripts/wp-lokal.sh /tmp/wp.env` (WordPress aus den Ubuntu-Paketen, MariaDB, `php -S localhost:8099`, Admin und Anwendungspasswort zufällig) →
  `set -a; . /tmp/wp.env; set +a; xvfb-run -a node --test test/e2e/echtes-wp.test.js`. Läuft in der CI als Job `wordpress`. Testinhalte heißen „Website-Planer-Test …“ und werden gelöscht.
  Freigabe-Rücksprung im Test per CDP `Page.frameRequestedNavigation` abgefangen.
- Menü-Tastenkürzel kommen unter xvfb nicht an → Menübefehle im Test per `webContents.send('menu', 'save')` auslösen. Native Dialoge im Test über `app.evaluate(({dialog}) => …)` ersetzen.

## 7. Build, Release, Betrieb
- Builds nur auf dem jeweiligen System: geplant per GitHub Actions (macos-latest, windows-latest, ubuntu-latest) → Artefakte am Workflow-Lauf. Tag-Pushes gehen aus der Cloud nicht: Job `release` in build.yml legt bei Push auf main das Release `v<package.json-Version>` an, falls es fehlt (Pre-Release bei Bindestrich), nur mit Mac (Intel) und dem Plugin-ZIP, ohne Windows und Linux (D-59). Per Hand mit Eingabe `ersetzen` ersetzt er die Dateien eines bestehenden Releases.
- Unsigniert: Mac → Rechtsklick › Öffnen bzw. `xattr -cr`. Signierung = NFA-10.
- Keine Secrets im Repo. WordPress-Zugang speichert nur die App lokal.
