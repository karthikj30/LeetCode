#!/bin/bash
# Runs all checks, four at a time. Start the server first: python3 tests/serve.py 8123
cd "$(dirname "$0")/.."; L=${1:-/tmp/dsa-app-log}; U=${2:-http://localhost:8123/}; mkdir -p "$L"; rm -f "$L"/*.txt
(echo "python3 tests/check_animations.py 15"; for t in crawl-mobile:{1,2}/2 crawl-desktop:{1,2}/2 crawl-big:{1,2}/2 anim:{1,2}/2 solve:{1,2}/2 code offline use; do echo "node tests/check_app.js $t $U"; done) | xargs -P 4 -I{} bash -c 'n=$(echo "{}" | sed -E "s/.*(check_[a-z]+)\.[a-z]+ ([^ ]*).*/\1-\2/; s#[:/]#-#g"); s=$SECONDS; timeout 200 {} > "'"$L"'/$n.txt" 2>&1 || true; echo "($((SECONDS-s)) s)" >> "'"$L"'/$n.txt"'
cat "$L"/*.txt
