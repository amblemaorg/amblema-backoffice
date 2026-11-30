#!/usr/bin/env bash
# Verification run: fresh seed, one run of the read-only suite, and a check that the
# read-only tests did not change amblema_qa (document counts before == after).
# Usage: tools/verify.sh [extra playwright args]
set -euo pipefail
cd "$(dirname "$0")/.."
echo "== seed_qa.py --reset"
docker exec -w /home amblema_development_back python scripts/seed_qa.py --reset | tail -1
before=$(bash tools/qa-db-counts.sh)
echo "== readonly suite"
status=0
start=$(date +%s)
npx playwright test --project=readonly "$@" || status=$?
echo "== duration: $(( $(date +%s) - start ))s"
after=$(bash tools/qa-db-counts.sh)
if [ "$before" != "$after" ]; then
  echo "!! amblema_qa changed during the read-only suite:"
  diff <(echo "$before") <(echo "$after") || true
  exit 1
fi
echo "== amblema_qa unchanged ($(echo "$before" | wc -l) collections)"
exit $status
