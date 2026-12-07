#!/usr/bin/env bash
# Build the backoffice for E2E: AOT + optimized, DEFAULT configuration (environment.ts,
# local API http://localhost:10505). Never --configuration=production: environment.prod.ts
# points to the real API (https://amblema.org/api/).
# Builds inside the dev container and copies the result to e2e-playwright/.dist.
# Takes ~1 min with the application builder (esbuild); rebuild only when src/ changes.
# `ng` directly, not `npx ng`: npm 8 runs npx as the owner of /app (not root), which cannot
# write the .angular/cache that ng serve (root) creates.
set -euo pipefail
cd "$(dirname "$0")/.."
CONTAINER="${BACKOFFICE_CONTAINER:-amblema-backoffice-dev-qa}"
docker exec "$CONTAINER" sh -c 'cd /app && rm -rf /tmp/e2e-dist && ng build --aot --optimization --output-hashing=all --source-map=false --output-path=/tmp/e2e-dist' | grep -vE "CommonJS|configuring-commonjs|^$"
rm -rf .dist
# The application builder writes the browser bundle to <output-path>/browser.
docker cp "$CONTAINER:/tmp/e2e-dist/browser" .dist >/dev/null
if grep -lq 'amblema.org/api' .dist/*.js; then
  rm -rf .dist
  echo "!! The build references the production API. Removed." >&2
  exit 1
fi
grep -lq 'localhost:10505' .dist/*.js || { rm -rf .dist; echo "!! The build does not use the local API. Removed." >&2; exit 1; }
echo "== .dist ready ($(du -sh .dist | cut -f1)), local API only"
