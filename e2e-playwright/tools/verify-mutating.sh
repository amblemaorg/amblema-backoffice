#!/usr/bin/env bash
# Run the mutating suite serially and, whatever the result, leave amblema_qa reseeded
# so the read-only suite and later runs start from the QA seed.
# Each spec reseeds and logs in on its own (tests/mutating/session.ts).
# Usage: tools/verify-mutating.sh [extra playwright args]
set -euo pipefail
cd "$(dirname "$0")/.."
# Mail guard: the flows approve requests and create users, which try to send email.
# Abort before touching amblema_qa unless the backend runs with docker-compose.e2e.yml
# (blank Gmail/SMTP credentials). reseedAndLogin repeats the check for direct runs.
api="${E2E_API_URL:-http://localhost:10505}"
case "$api" in
  http://localhost:*|http://127.0.0.1:*) ;;
  *) echo "!! E2E_API_URL must point to the local stack, got $api"; exit 1 ;;
esac
answer=$(curl -s -X POST "$api/test-email" -H 'Content-Type: application/json' \
  -d '{"to":"nobody@example.invalid"}' || true)
if [[ "$answer" != *"SMTP credenciales no configuradas"* ]]; then
  echo "!! mail guard: the backend may send email (/test-email answered: ${answer:-no answer})."
  echo "!! Start it with docker-compose.e2e.yml. Nothing was run or reseeded."
  exit 1
fi
echo "== mail guard: SMTP credentials blank"
reseed() {
  echo "== seed_qa.py --reset (cleanup)"
  docker exec -w /home amblema_development_back python scripts/seed_qa.py --reset | tail -1
}
trap reseed EXIT
echo "== mutating suite"
status=0
start=$(date +%s)
npx playwright test --project=mutating --workers=1 "$@" || status=$?
echo "== duration: $(( $(date +%s) - start ))s"
exit $status
