// Werkzeuge für die Bilder und Videos der Anleitung (README): App starten, Mauszeiger und Untertitel einblenden,
// Bildschirmfotos hell und dunkel, kurze Videos als GIF. Läuft wie die Ende-zu-Ende-Tests unter xvfb.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { startApp, ROOT } = require('../../test/e2e/app');

const ZIEL = path.join(ROOT, 'docs', 'bilder');
const BREITE = 1440, HOEHE = 900;

// Mauszeiger und Untertitel als Teil der Seite: Bildschirmaufnahmen zeigen den echten Zeiger nicht
const OVERLAY = () => {
  if (window.__rmZeiger) return;
  const st = document.createElement('style');
  st.textContent = `#__rmZ{position:fixed;left:0;top:0;width:22px;height:22px;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px);transition:none}
#__rmZ svg{width:22px;height:22px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))}
#__rmZ.klick::after{content:"";position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;background:rgba(47,91,255,.35)}
#__rmU{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483646;pointer-events:none;background:rgba(17,18,20,.9);color:#fff;font:600 17px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;padding:10px 18px;border-radius:10px;text-align:center;max-width:70%;box-shadow:0 6px 20px rgba(0,0,0,.25)}
#__rmU small{display:block;font-weight:400;font-size:14px;opacity:.85}
#__rmU[hidden],#__rmZ[hidden]{display:none}`;
  document.head.appendChild(st);
  const z = document.createElement('div'); z.id = '__rmZ'; z.hidden = true;
  z.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 2l15 11.5-6.6.9 3.9 7.4-2.9 1.5-3.9-7.5L4 20z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  const u = document.createElement('div'); u.id = '__rmU'; u.hidden = true;
  document.body.append(z, u);
  addEventListener('mousemove', (e) => { z.style.transform = `translate(${e.clientX - 3}px,${e.clientY - 2}px)`; }, true);
  addEventListener('mousedown', () => z.classList.add('klick'), true);
  addEventListener('mouseup', () => z.classList.remove('klick'), true);
  window.__rmZeiger = (an) => { z.hidden = !an; };
  window.__rmText = (t, k) => { if (!t) { u.hidden = true; return; } u.innerHTML = ''; u.append(t); if (k) { const s = document.createElement('small'); s.textContent = k; u.append(s); } u.hidden = false; };
};

async function app({ wordpress = false, wpOptionen = {}, theme = 'light' } = {}) {
  const A = await startApp({ wordpress, wpOptionen });
  await A.app.evaluate(({ BrowserWindow }, [b, h]) => { const w = BrowserWindow.getAllWindows()[0]; w.setContentSize(b, h); }, [BREITE, HOEHE]);
  await A.w.waitForFunction(([b]) => innerWidth === b, [BREITE]);
  await A.menu(theme === 'dark' ? 'themeDark' : 'themeLight');
  await A.w.evaluate(OVERLAY);
  A.overlay = (seite = A.w) => seite.evaluate(OVERLAY);
  A.zeiger = (an, seite = A.w) => seite.evaluate((a) => window.__rmZeiger && window.__rmZeiger(a), an);
  A.text = (t, k, seite = A.w) => seite.evaluate(([t, k]) => window.__rmText && window.__rmText(t, k), [t || '', k || '']);
  // Bildschirmfoto ohne Zeiger und Untertitel
  A.foto = async (name, seite = A.w, opt = {}) => {
    fs.mkdirSync(ZIEL, { recursive: true });
    await seite.evaluate(() => { window.__rmZeiger && window.__rmZeiger(false); window.__rmText && window.__rmText(''); });
    await seite.waitForTimeout(250);
    await seite.screenshot({ path: path.join(ZIEL, name + '.png'), ...opt });
  };
  // Maus sanft bewegen (sichtbar im Video)
  A.hin = async (x, y, schritte = 18, seite = A.w) => { await seite.mouse.move(x, y, { steps: schritte }); };
  A.klick = async (sel, seite = A.w) => {
    const b = await seite.locator(sel).first().boundingBox();
    await A.hin(b.x + b.width / 2, b.y + b.height / 2, 18, seite);
    await seite.waitForTimeout(150);
    await seite.locator(sel).first().click();
  };
  A.warte = (ms, seite = A.w) => seite.waitForTimeout(ms);
  A.beispiel = async () => {
    const txt = fs.readFileSync(path.join(ROOT, 'docs', 'beispiele', 'deutschlandkarte.scrollplaner'), 'utf8');
    await A.w.evaluate((t) => { const S = window.__sp; S.sel = null; S.loadProject(JSON.parse(t)); S.commit(); S.renderAll(); }, txt);
    await A.w.waitForTimeout(400);
  };
  return A;
}

// Aufnahme über die Bildschirmübertragung von Chromium; Bilder kommen nur bei Änderungen, daher mit Zeitstempeln zusammensetzen
async function aufnahme(seite) {
  const cdp = await seite.context().newCDPSession(seite);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rm-vid-'));
  const bilder = [];
  cdp.on('Page.screencastFrame', async (f) => {
    const datei = path.join(dir, String(bilder.length).padStart(5, '0') + '.jpg');
    fs.writeFileSync(datei, Buffer.from(f.data, 'base64'));
    bilder.push({ datei, t: f.metadata.timestamp });
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (_) {}
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: BREITE, maxHeight: HOEHE, everyNthFrame: 1 });
  return {
    async stopp(name, { breite = 960, fps = 12 } = {}) {
      await seite.waitForTimeout(600);
      const ende = Date.now() / 1000;
      await cdp.send('Page.stopScreencast');
      await cdp.detach().catch(() => {});
      if (bilder.length < 2) throw new Error('Zu wenige Bilder für ' + name);
      let liste = '';
      bilder.forEach((b, i) => {
        const bis = i + 1 < bilder.length ? bilder[i + 1].t : Math.max(ende, b.t + 0.5);
        liste += `file '${b.datei}'\nduration ${Math.max(0.001, bis - b.t).toFixed(3)}\n`;
      });
      liste += `file '${bilder[bilder.length - 1].datei}'\n`;
      fs.writeFileSync(path.join(dir, 'liste.txt'), liste);
      fs.mkdirSync(ZIEL, { recursive: true });
      const gif = path.join(ZIEL, name + '.gif');
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'liste.txt'),
        '-vf', `fps=${fps},scale=${breite}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`,
        '-loop', '0', gif]);
      fs.rmSync(dir, { recursive: true, force: true });
      return gif;
    },
  };
}

module.exports = { app, aufnahme, ZIEL, BREITE, HOEHE };
