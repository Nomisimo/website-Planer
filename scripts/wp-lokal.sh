#!/usr/bin/env bash
# Lokales WordPress zum Testen (FA-41, FA-64, WP-04): Ubuntu-Pakete, MariaDB, PHP-Server auf localhost:8099.
# Aufruf: bash scripts/wp-lokal.sh [env-datei]   (WP_QUELLE=aktuell: neueste Version von wordpress.org statt Ubuntu-Paket)
#   → schreibt WP_URL, WP_USER, WP_APP_PASSWORD, WP_PASSWORD, WP_PLUGIN_DIR
# Danach: set -a; . <env-datei>; set +a; xvfb-run -a node --test test/e2e/echtes-wp.test.js
set -euo pipefail
ZIEL=/opt/wp; PORT=8099; AUS="${1:-/tmp/wp-lokal.env}"
SUDO=""; [ "$(id -u)" = 0 ] || SUDO="sudo"
if [ ! -d /usr/share/wordpress ]; then
  $SUDO apt-get update -qq
  DEBIAN_FRONTEND=noninteractive $SUDO apt-get install -y -qq --no-install-recommends \
    wordpress wordpress-theme-twentytwentyfour mariadb-server php-cli php-mysql php-curl php-xml php-mbstring php-gd >/dev/null
fi
pgrep -x mariadbd >/dev/null || pgrep -x mysqld >/dev/null || { $SUDO setsid -f mysqld_safe --user=mysql </dev/null >/tmp/mysqld.log 2>&1; for i in $(seq 30); do $SUDO mysqladmin ping >/dev/null 2>&1 && break; sleep 1; done; }
DBPW=$(head -c 12 /dev/urandom | base64 | tr -dc A-Za-z0-9)
$SUDO mysql -uroot -e "CREATE DATABASE IF NOT EXISTS wptest; CREATE USER IF NOT EXISTS 'wp'@'localhost'; ALTER USER 'wp'@'localhost' IDENTIFIED BY '$DBPW'; GRANT ALL ON wptest.* TO 'wp'@'localhost'; FLUSH PRIVILEGES;"
$SUDO rm -rf "$ZIEL"
if [ "${WP_QUELLE:-}" = aktuell ]; then
  # Neueste Version (der Block-Editor der App erzeugt Markup wie WordPress 7.0, ZUS-36)
  $SUDO mkdir -p "$ZIEL"; $SUDO chown "$(id -u):$(id -g)" "$ZIEL"
  curl -fsSL https://wordpress.org/latest.tar.gz | tar -xz -C "$ZIEL" --strip-components=1
else
  $SUDO cp -rL /usr/share/wordpress "$ZIEL"; $SUDO chown -R "$(id -u):$(id -g)" "$ZIEL"
fi
rm -f "$ZIEL/wp-config.php"; mkdir -p "$ZIEL/wp-content/"{uploads,plugins,themes}
[ -d "$ZIEL/wp-content/themes/twentytwentyfour" ] || cp -rL /usr/share/wordpress/wp-content/themes/twentytwentyfour "$ZIEL/wp-content/themes/" 2>/dev/null || cp -rL /var/lib/wordpress/wp-content/themes/twentytwentyfour "$ZIEL/wp-content/themes/"
cat > "$ZIEL/wp-config.php" <<PHP
<?php
define('DB_NAME','wptest');define('DB_USER','wp');define('DB_PASSWORD','$DBPW');define('DB_HOST','localhost');
define('DB_CHARSET','utf8mb4');define('DB_COLLATE','');
foreach(['AUTH_KEY','SECURE_AUTH_KEY','LOGGED_IN_KEY','NONCE_KEY','AUTH_SALT','SECURE_AUTH_SALT','LOGGED_IN_SALT','NONCE_SALT'] as \$k)define(\$k,'$DBPW'.\$k);
define('WP_ENVIRONMENT_TYPE','local');define('WP_HOME','http://localhost:$PORT');define('WP_SITEURL','http://localhost:$PORT');
define('WP_CONTENT_DIR','$ZIEL/wp-content');define('AUTOMATIC_UPDATER_DISABLED',true);define('WP_HTTP_BLOCK_EXTERNAL',true);
\$table_prefix='wp_';
if(!defined('ABSPATH'))define('ABSPATH','$ZIEL/');
require_once ABSPATH.'wp-settings.php';
PHP
cat > "$ZIEL/router.php" <<'PHP'
<?php
$p = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($p !== '/' && file_exists(__DIR__ . $p) && !is_dir(__DIR__ . $p)) return false;
if (is_dir(__DIR__ . $p) && file_exists(__DIR__ . rtrim($p, '/') . '/index.php')) { require __DIR__ . rtrim($p, '/') . '/index.php'; return; }
$_SERVER['SCRIPT_NAME'] = '/index.php'; $_SERVER['SCRIPT_FILENAME'] = __DIR__ . '/index.php';
require __DIR__ . '/index.php';
PHP
pkill -f "php -S localhost:$PORT" 2>/dev/null || true
setsid -f php -S "localhost:$PORT" -t "$ZIEL" "$ZIEL/router.php" </dev/null >/tmp/wp-server.log 2>&1
for i in $(seq 20); do curl -s -o /dev/null "http://localhost:$PORT/wp-login.php" && break; sleep 0.5; done
PW=$(head -c 12 /dev/urandom | base64 | tr -dc A-Za-z0-9)Aa1
curl -s -o /dev/null --data-urlencode weblog_title=Website-Planer-Test --data-urlencode user_name=scrollplaner-test \
  --data-urlencode admin_password="$PW" --data-urlencode admin_password2="$PW" --data-urlencode pw_weak=1 \
  --data-urlencode admin_email=test@example.org --data-urlencode blog_public=0 "http://localhost:$PORT/wp-admin/install.php?step=2"
APP=$(php -r "\$_SERVER['HTTP_HOST']='localhost:$PORT'; require '$ZIEL/wp-load.php'; switch_theme('twentytwentyfour'); update_option('permalink_structure','/%postname%/');
  \$u=get_user_by('login','scrollplaner-test'); list(\$p)=WP_Application_Passwords::create_new_application_password(\$u->ID,['name'=>'scrollplaner']); echo \$p;")
umask 077
printf 'WP_URL=http://localhost:%s\nWP_USER=scrollplaner-test\nWP_APP_PASSWORD=%s\nWP_PASSWORD=%s\nWP_PLUGIN_DIR=%s/wp-content/plugins\n' "$PORT" "$APP" "$PW" "$ZIEL" > "$AUS"
echo "WordPress $(php -r "include '$ZIEL/wp-includes/version.php'; echo \$wp_version;") läuft auf http://localhost:$PORT, Zugang in $AUS"
