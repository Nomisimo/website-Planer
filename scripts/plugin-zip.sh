#!/usr/bin/env bash
# WordPress-Plugin als installierbares ZIP (ZUS-01): dist/scrollplaner-wordpress-plugin.zip mit Ordner scrollplaner/
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/plugin-laufzeit.js --pruefen
mkdir -p dist
rm -f dist/scrollplaner-wordpress-plugin.zip
(cd wordpress-plugin && zip -q -r -X ../dist/scrollplaner-wordpress-plugin.zip scrollplaner -x '*.DS_Store')
echo "dist/scrollplaner-wordpress-plugin.zip ($(wc -c < dist/scrollplaner-wordpress-plugin.zip) Bytes)"
