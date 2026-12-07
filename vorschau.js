// Vorschaubilder der WordPress-Seiten für den Startbildschirm (ZUS-82).
// Die veröffentlichte Seite wird in einem unsichtbaren, abgeschotteten Fenster geladen und abfotografiert.
// Bilder liegen als JPEG im Einstellungsordner, Schlüssel = Adresse + letzte Änderung (neue Änderung = neues Bild).
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Nur veröffentlichte Seiten der eigenen Website; Entwürfe sind ohne Anmeldung nicht sichtbar.
function erlaubt(site, link, status) {
  if (status !== 'publish') return false;
  try {
    const a = new URL(String(site)), b = new URL(String(link));
    return /^https?:$/.test(b.protocol) && a.host === b.host;
  } catch (_) { return false; }
}
const schluessel = (link, mod) => crypto.createHash('sha1').update(String(link) + '|' + String(mod || '')).digest('hex').slice(0, 20);

// höchstens 300 Bilder behalten, die ältesten fallen weg
function aufraeumen(ordner, max = 300) {
  try {
    const l = fs.readdirSync(ordner).filter((f) => f.endsWith('.jpg')).map((f) => ({ f, t: fs.statSync(path.join(ordner, f)).mtimeMs }));
    if (l.length <= max) return;
    l.sort((a, b) => a.t - b.t).slice(0, l.length - max).forEach((x) => fs.unlinkSync(path.join(ordner, x.f)));
  } catch (_) { /* egal */ }
}

function vorschau({ BrowserWindow, ordner, breite = 1280, hoehe = 800, bild = 480, wartezeit = 15000, gleichzeitig = 2 }) {
  const laufend = new Map();
  let aktiv = 0;
  const warten = [];
  const platz = () => (aktiv < gleichzeitig ? (aktiv++, Promise.resolve()) : new Promise((ok) => warten.push(ok)));
  const frei = () => { const n = warten.shift(); if (n) n(); else aktiv--; };

  async function aufnehmen(link, html) {
    const w = new BrowserWindow({ show: false, width: breite, height: hoehe, paintWhenInitiallyHidden: true, webPreferences: { backgroundThrottling: false, sandbox: true, contextIsolation: true, nodeIntegration: false, partition: 'vorschau' } });
    const wc = w.webContents;
    wc.setAudioMuted(true);
    wc.setWindowOpenHandler(() => ({ action: 'deny' }));
    try {
      await Promise.race([
        html ? w.loadURL('data:text/html;charset=utf-8;base64,' + Buffer.from(html, 'utf8').toString('base64')) : w.loadURL(link),
        new Promise((_, nein) => setTimeout(() => nein(new Error('Zeit abgelaufen')), wartezeit)),
      ]);
      await new Promise((ok) => setTimeout(ok, 700)); // Schriften, Bilder, erste Animation
      const img = await wc.capturePage({ x: 0, y: 0, width: breite, height: hoehe });
      if (img.isEmpty()) throw new Error('Leeres Bild');
      return img.resize({ width: bild }).toJPEG(72);
    } finally { if (!w.isDestroyed()) w.destroy(); }
  }

  // liefert data:-URL oder '' (keine Vorschau möglich).
  // Veröffentlicht: Bild der Website. Entwurf (html): Bild der Vorschau aus der App, die der Editor als eigenständiges HTML liefert.
  // nurCache: nur nachsehen, nichts aufnehmen (der Editor baut das HTML erst, wenn kein Bild da ist).
  return async function hole({ site, link, status, mod, html, nurCache }) {
    const entwurf = status !== 'publish';
    if (entwurf ? !link : !erlaubt(site, link, status)) return '';
    if (html != null && (typeof html !== 'string' || html.length > 20e6)) return '';
    const datei = path.join(ordner, schluessel((entwurf ? 'app|' : '') + link, mod) + '.jpg');
    try { return 'data:image/jpeg;base64,' + fs.readFileSync(datei).toString('base64'); } catch (_) { /* noch nicht da */ }
    if (laufend.has(datei)) return laufend.get(datei);
    if (nurCache || (entwurf && !html)) return '';
    const p = (async () => {
      await platz();
      try {
        const jpg = await aufnehmen(link, entwurf ? html : null);
        fs.mkdirSync(ordner, { recursive: true });
        fs.writeFileSync(datei, jpg);
        aufraeumen(ordner);
        return 'data:image/jpeg;base64,' + jpg.toString('base64');
      } catch (_) { return ''; } finally { frei(); laufend.delete(datei); }
    })();
    laufend.set(datei, p);
    return p;
  };
}

module.exports = { vorschau, erlaubt, schluessel, aufraeumen };
