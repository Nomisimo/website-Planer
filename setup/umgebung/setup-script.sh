#!/bin/bash
# Setup-Script für die Cloud-Umgebung "Scrollplaner" (claude.ai/code → Umgebung → Setup script)
# Läuft als root auf Ubuntu, vor dem Start von Claude. Ergebnis wird ~7 Tage gecacht.
# Muss unter ~5 Minuten bleiben, sonst kein Cache. Darum parallel und ohne große Extras.
# Chromium + Playwright sind in der Cloud-VM schon vorinstalliert, nicht nachladen.
set -u
LOG=/var/log/projekt-setup.log
exec > >(tee -a "$LOG") 2>&1
echo "== Setup $(date -Is)"

# 1) Systempakete: xvfb (Electron ohne Bildschirm), ffmpeg (Testvideos), Bibliotheken für Electron
apt_install() {
  export DEBIAN_FRONTEND=noninteractive
  local fehlt=""
  for p in xvfb ffmpeg libnss3 libatk-bridge2.0-0 libgtk-3-0 libgbm1 libasound2t64 fonts-dejavu-core; do
    dpkg -s "$p" >/dev/null 2>&1 || fehlt="$fehlt $p"
  done
  [ -z "$fehlt" ] && { echo "apt: alles da"; return; }
  apt-get update -qq
  apt-get install -y -qq --no-install-recommends $fehlt >/dev/null || echo "WARNUNG: apt-Pakete unvollständig:$fehlt"
  echo "apt fertig"
}

# 2) Node-Abhängigkeiten (lädt Electron, ~110 MB). Das Script startet im Ordner mit den Repo-Checkouts.
npm_install() {
  for d in website-planer website-Planer; do
    if [ -f "$d/package-lock.json" ]; then (cd "$d" && npm ci --no-audit --no-fund >/dev/null && { [ -d node_modules/electron/dist ] || node node_modules/electron/install.js; } && echo "npm ci fertig ($d)") || echo "WARNUNG: npm ci in $d fehlgeschlagen"; return; fi
  done
  echo "Repo nicht gefunden, npm ci übersprungen"
}

apt_install & A=$!
npm_install & B=$!
wait $A $B

# 3) Persönliche Claude-Anweisungen für diese Umgebung (nicht im Repo)
mkdir -p /root/.claude
cat > /root/.claude/CLAUDE.md <<'EOT'
- Antworte im Chat auf Deutsch und knapp (Skill caveman). Code, Commits, Doku normal.
- Arbeite autonom nach Skill `umsetzen`. Nicht anhalten, um zu fragen.
- Electron/E2E nur mit `xvfb-run -a`. Playwright global: `NODE_PATH=$(npm root -g)`. Fehlt node_modules: `npm ci`.
EOT

echo "== Setup fertig $(date -Is)"
