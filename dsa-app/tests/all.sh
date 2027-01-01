#!/bin/bash
# Runs all checks, four at a time. Needs Chromium with Playwright and a Postgres database (the tables dsa_* in it are deleted!).
# Usage: tests/all.sh postgresql://postgres@127.0.0.1:5432/test [folder for the reports]
cd "$(dirname "$0")/.."; DB=$1; L=${2:-/tmp/dsa-app-log}; [ -n "$DB" ] || { echo "Which test database? See the first lines of this file."; exit 2; }; L="$L/$(date +%H%M%S)"; mkdir -p "$L"; echo "Reports: $L"
TEST_DB=$DB node tests/check_api.mjs 2>&1 | tee "$L/api.txt"
node tests/serve.mjs 8133 & A=$!; node tests/serve.mjs 8134 "$DB" & B=$!; trap 'kill $A $B' EXIT; sleep 1.5; U=http://localhost:8133/
(echo "node tests/check_together.cjs http://localhost:8134/"; echo "python3 tests/check_animations.py 15"; for t in crawl-mobile:{1..4}/4 crawl-desktop:{1,2}/2 crawl-big:{1,2}/2 anim:{1,2}/2 quest:{1..4}/4 quest-big:{1..4}/4 solve:{1..4}/4 press:{1..4}/4 code offline use; do echo "node tests/check_app.cjs $t $U"; done) | xargs -P 4 -I{} bash -c 'n=$(echo "{}" | sed -E "s/.*(check_[a-z]+)\.[a-z]+ ([^ ]*).*/\1-\2/; s#[:/]#-#g"); s=$SECONDS; timeout 900 {} > "'"$L"'/$n.txt" 2>&1; echo "(end $?, $((SECONDS-s)) s)" >> "'"$L"'/$n.txt"'
tail -n 50 "$L"/*.txt
