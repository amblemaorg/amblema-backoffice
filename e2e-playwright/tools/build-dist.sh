#!/usr/bin/env bash
# Build the backoffice for E2E: AOT + optimized, DEFAULT configuration (environment.ts,
# local API http://localhost:10505). Never --configuration=production: environment.prod.ts
# points to the real API (https://amblema.org/api/).
# Builds inside the dev container (Node 14) and copies the result to e2e-playwright/.dist.
# Takes ~10 min on a 4-core machine; rebuild only when src/ changes.
set -euo pipefail
cd "$(dirname "$0")/.."
CONTAINER="${BACKOFFICE_CONTAINER:-amblema-backoffice-dev-qa}"
docker exec "$CONTAINER" sh -c 'cd /app && rm -rf /tmp/e2e-dist && npx ng build --aot --optimization --build-optimizer --output-hashing=all --source-map=false --output-path=/tmp/e2e-dist' | grep -vE "CommonJS|configuring-commonjs|^$"
rm -rf .dist
docker cp "$CONTAINER:/tmp/e2e-dist" .dist >/dev/null
if grep -lq 'amblema.org/api' .dist/*.js; then
  rm -rf .dist
  echo "!! The build references the production API. Removed." >&2
  exit 1
fi
grep -lq 'localhost:10505' .dist/*.js || { rm -rf .dist; echo "!! The build does not use the local API. Removed." >&2; exit 1; }
echo "== .dist ready ($(du -sh .dist | cut -f1)), local API only"
