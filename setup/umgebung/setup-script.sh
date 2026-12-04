#!/bin/bash
# Setup-Script für die Cloud-Umgebung "{{PROJEKT}}" (claude.ai/code → Umgebung → Setup script)
# Läuft als root auf Ubuntu, vor dem Start von Claude. Ergebnis wird ~7 Tage gecacht.
# Muss unter ~5 Minuten bleiben, sonst kein Cache. Darum parallel und ohne große Extras.
# Chromium + Playwright sind in der Cloud-VM schon vorinstalliert, nicht nachladen.
set -u
LOG=/var/log/projekt-setup.log
exec > >(tee -a "$LOG") 2>&1
echo "== Setup $(date -Is)"

# 1) Systempakete (TODO: nur was das Projekt wirklich braucht)
apt_install() {
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq --no-install-recommends \
    poppler-utils fonts-dejavu-core >/dev/null || echo "WARNUNG: apt-Pakete unvollständig"
  echo "apt fertig"
}

# 2) Datenbank (TODO: löschen, wenn keine gebraucht wird). Beispiel PostgreSQL:
db_setup() {
  command -v pg_isready >/dev/null || { echo "kein PostgreSQL, übersprungen"; return; }
  service postgresql start >/dev/null 2>&1 || true
  for _ in $(seq 1 20); do pg_isready -q && break; sleep 1; done
  su postgres -c "psql -tAc \"SELECT 1 FROM pg_roles WHERE rolname='projekt'\"" | grep -q 1 \
    || su postgres -c "psql -c \"CREATE ROLE projekt LOGIN SUPERUSER PASSWORD 'projekt'\""
  for db in projekt_dev projekt_test; do
    su postgres -c "psql -tAc \"SELECT 1 FROM pg_database WHERE datname='$db'\"" | grep -q 1 \
      || su postgres -c "createdb -O projekt $db"
  done
  echo "datenbank fertig"
}

apt_install & A=$!
db_setup & B=$!
wait $A $B

# 3) Persönliche Claude-Anweisungen für diese Umgebung (nicht im Repo)
mkdir -p /root/.claude
cat > /root/.claude/CLAUDE.md <<'EOT'
- Antworte im Chat auf Deutsch und knapp (Skill caveman). Code, Commits, Doku normal.
- Arbeite autonom nach Skill `umsetzen`. Nicht anhalten, um zu fragen.
- TODO: Hinweise zur Umgebung (z. B. „Datenbank vor Tests mit `bash scripts/db-test.sh` starten“).
EOT

echo "== Setup fertig $(date -Is)"
