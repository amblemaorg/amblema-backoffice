#!/usr/bin/env bash
# Run the mutating suite serially and, whatever the result, leave amblema_qa reseeded
# so the read-only suite and later runs start from the QA seed.
# Each spec reseeds and logs in on its own (tests/mutating/session.ts).
# Usage: tools/verify-mutating.sh [extra playwright args]
set -euo pipefail
cd "$(dirname "$0")/.."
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
