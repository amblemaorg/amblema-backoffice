#!/usr/bin/env bash
# Smoke test of the PRODUCTION build behind the production nginx image and vhost, including
# the Angular service worker and the update from the Angular 11 bundle that users have cached.
#
# 1. Copies /app (no node_modules, dist, e2e) to /tmp/smoke INSIDE the dev container and, only
#    in that copy, points the `production` fileReplacements to environment.smoke.ts (production
#    flag on, so the service worker is enabled, but local API). The repo is never modified.
# 2. Builds `--configuration production` into /tmp/smoke-dist (container) and copies it out.
#    Fails if the new bundle contains `amblema.org/api`.
# 3. Extracts the versioned Angular 11 bundle from git (OLD_REF) as the "old" build.
# 4. Starts devbinaural/nginx-angular with vhost-template.conf mounted as docker-compose.yml
#    does. ONE origin (SMOKE_PORT) serves $WORK/dist/browser, a symlink the update test
#    swaps between old/ and new/ (same origin, so the service worker update path is real).
# 5. Runs the `smoke` Playwright project (it needs SMOKE_PROD=1, set here).
#
# Cleanup (trap, also on failure): nginx container, /tmp/smoke and /tmp/smoke-dist in the dev
# container, and $WORK on the host. SMOKE_KEEP=1 keeps them for debugging.
# Never touches dist/, e2e-playwright/.dist, docker-compose*.yml, vhost-template.conf or angular.json.
set -euo pipefail
cd "$(dirname "$0")/.."
E2E_DIR="$PWD"
REPO="$(cd .. && pwd)"
CONTAINER="${BACKOFFICE_CONTAINER:-amblema-backoffice-dev-qa}"
IMAGE="${SMOKE_IMAGE:-devbinaural/nginx-angular:latest}"
OLD_REF="${SMOKE_OLD_REF:-3b1c3783}"
export SMOKE_PORT="${SMOKE_PORT:-2106}"
NGINX_NAME="amblema-smoke-prod-nginx"
WORK="$(mktemp -d /tmp/smoke-prod.XXXXXX)"
chmod 755 "$WORK"
export SMOKE_DIR="$WORK"

cleanup() {
  local status=$?
  if [ "${SMOKE_KEEP:-0}" = "1" ]; then
    echo "== SMOKE_KEEP=1: left $WORK, container $NGINX_NAME and $CONTAINER:/tmp/smoke*"
  else
    docker rm -f "$NGINX_NAME" >/dev/null 2>&1 || true
    docker exec "$CONTAINER" rm -rf /tmp/smoke /tmp/smoke-dist >/dev/null 2>&1 || true
    rm -rf "$WORK"
  fi
  exit $status
}
trap cleanup EXIT INT TERM

if (exec 3<>"/dev/tcp/127.0.0.1/$SMOKE_PORT") 2>/dev/null; then
  echo "!! Port $SMOKE_PORT is in use (set SMOKE_PORT)." >&2
  exit 1
fi
docker image inspect "$IMAGE" >/dev/null 2>&1 || { echo "!! Image $IMAGE not present locally." >&2; exit 1; }
docker rm -f "$NGINX_NAME" >/dev/null 2>&1 || true

echo "== copy /app to $CONTAINER:/tmp/smoke and point production to a local-API environment"
docker exec "$CONTAINER" sh -c '
  set -e
  rm -rf /tmp/smoke /tmp/smoke-dist && mkdir /tmp/smoke
  cd /app
  tar cf - --exclude=./node_modules --exclude=./dist --exclude=./e2e-playwright --exclude=./.angular --exclude=./.git --exclude=./.superpowers . | tar xf - -C /tmp/smoke
  ln -s /app/node_modules /tmp/smoke/node_modules
  cd /tmp/smoke
  sed -e "s#https://amblema.org/api/#http://localhost:10505/#" -e "s#https://amblema.org/#http://localhost:2005/#" \
    src/environments/environment.prod.ts > src/environments/environment.smoke.ts
  grep -q "localhost:10505" src/environments/environment.smoke.ts
  ! grep -q "amblema.org" src/environments/environment.smoke.ts
  node -e "
    const fs = require(\"fs\");
    const cfg = JSON.parse(fs.readFileSync(\"angular.json\", \"utf8\"));
    for (const p of Object.values(cfg.projects)) {
      const prod = p.architect && p.architect.build && p.architect.build.configurations && p.architect.build.configurations.production;
      if (prod) prod.fileReplacements = [{ replace: \"src/environments/environment.ts\", with: \"src/environments/environment.smoke.ts\" }];
    }
    fs.writeFileSync(\"angular.json\", JSON.stringify(cfg, null, 2));
  "
'

echo "== ng build --configuration production (in /tmp/smoke)"
# `|| true` only on the filter side: the build's own exit status still fails the script (pipefail).
docker exec "$CONTAINER" sh -c 'cd /tmp/smoke && ./node_modules/.bin/ng build --configuration production --output-path=/tmp/smoke-dist' \
  | { grep -vE "CommonJS|configuring-commonjs|^$" || true; }
docker cp "$CONTAINER:/tmp/smoke-dist/browser" "$WORK/new" >/dev/null
if grep -rlq 'amblema.org/api' "$WORK/new" --include='*.js'; then
  echo "!! The new bundle references the production API (amblema.org/api)." >&2
  exit 1
fi
grep -rlq 'localhost:10505' "$WORK/new" --include='*.js' || { echo "!! The new bundle does not use the local API." >&2; exit 1; }
[ -f "$WORK/new/ngsw.json" ] || { echo "!! The new bundle has no ngsw.json (service worker disabled?)." >&2; exit 1; }

echo "== extract the Angular 11 bundle from git ($OLD_REF:dist/browser)"
mkdir "$WORK/old-extract"
git -C "$REPO" archive "$OLD_REF" dist/browser | tar -x -C "$WORK/old-extract"
mv "$WORK/old-extract/dist/browser" "$WORK/old"
rm -rf "$WORK/old-extract"
mkdir "$WORK/dist"
ln -s ../new "$WORK/dist/browser"

echo "== start $IMAGE on 127.0.0.1:$SMOKE_PORT (vhost-template.conf as in docker-compose.yml)"
docker run -d --rm --name "$NGINX_NAME" -p "127.0.0.1:$SMOKE_PORT:80" -w /home/amblema \
  -v "$WORK:/home/amblema:ro" \
  -v "$REPO/vhost-template.conf:/etc/nginx/conf.d/default.conf:ro" \
  "$IMAGE" /bin/bash -c "exec nginx -g 'daemon off;'" >/dev/null
for _ in $(seq 1 30); do
  curl -fs -o /dev/null "http://127.0.0.1:$SMOKE_PORT/" && break
  sleep 1
done
curl -fs -o /dev/null "http://127.0.0.1:$SMOKE_PORT/" || { docker logs "$NGINX_NAME" >&2; echo "!! nginx did not answer." >&2; exit 1; }

echo "== playwright --project=smoke"
cd "$E2E_DIR"
SMOKE_PROD=1 npx playwright test --project=smoke --reporter=list "$@"
