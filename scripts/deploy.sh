#!/usr/bin/env bash
# Deploy the draygo.net site from this machine. Only the static build (out/) goes up:
# no source, no git, no node_modules. The server's .env.production is read for the build
# and is never overwritten.
#
#   ./scripts/deploy.sh
#
# 1. builds here, using the public URLs from the server's .env.production
# 2. syncs out/ to the server (pm2 "draygo-frontend" serves that folder on port 3021)
# 3. checks that the live page is serving this build
set -euo pipefail

HOST="${DRAYGO_HOST:-draygo}"
REMOTE_DIR="${DRAYGO_FRONTEND_DIR:-/var/www/html/draygo-frontend}"
PUBLIC_URL="${DRAYGO_FRONTEND_URL:-https://draygo.net/}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# A leftover NODE_ENV=production makes npm skip devDependencies, and a leftover
# PREVIEW or ASSET_PREFIX would publish the site under the wrong path.
unset NODE_ENV PREVIEW ASSET_PREFIX

ENV_FILE="$(mktemp)"
cleanup() { rm -f "$ENV_FILE"; }
trap cleanup EXIT

echo "==> production env from $HOST (build-time public URLs)"
scp -q "$HOST:$REMOTE_DIR/.env.production" "$ENV_FILE"

echo "==> install and build (local)"
npm ci --no-audit --no-fund
set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a
npm run build

CSS="$(grep -oE '/_next/static/css/[^"]+\.css' out/index.html | head -1)"
[ -n "$CSS" ] || { echo "build has no css reference in out/index.html"; exit 1; }

echo "==> sync out/ to $HOST:$REMOTE_DIR/out"
rsync -az --delete --human-readable "$ROOT/out/" "$HOST:$REMOTE_DIR/out/"

echo "==> site API (server/site-api.mjs, pm2 draygo-site-api; server/.env stays on the server)"
ssh "$HOST" "mkdir -p '$REMOTE_DIR/server'"
rsync -az "$ROOT/server/site-api.mjs" "$ROOT/server/.env.example" "$HOST:$REMOTE_DIR/server/"
ssh "$HOST" bash -s -- "$REMOTE_DIR" <<'REMOTE'
set -euo pipefail
cd "$1"
if [ ! -f server/.env ]; then echo "server/.env missing on the server: site API not (re)started"; exit 0; fi
if pm2 describe draygo-site-api >/dev/null 2>&1; then pm2 restart draygo-site-api --update-env >/dev/null
else pm2 start server/site-api.mjs --name draygo-site-api --cwd "$1" >/dev/null; pm2 save >/dev/null; fi
sleep 2
curl -sf http://127.0.0.1:3022/svc/health >/dev/null && echo "site API healthy" || { echo "site API health check failed"; exit 1; }
REMOTE

echo "==> check"
ssh "$HOST" bash -s -- "$CSS" <<'REMOTE'
set -euo pipefail
code=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3021/)
echo "port 3021: $code"
[ "$code" = "200" ] || { echo "health check failed"; exit 1; }
curl -s http://127.0.0.1:3021/ | grep -q "$1" || { echo "live page is not serving $1"; exit 1; }
echo "serving $1"
REMOTE
public=$(curl -s -o /dev/null -w "%{http_code}" "$PUBLIC_URL")
echo "$PUBLIC_URL -> $public"
[ "$public" = "200" ] || { echo "public check failed"; exit 1; }

echo "==> done: $PUBLIC_URL"
