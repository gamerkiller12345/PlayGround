#!/usr/bin/env bash
# Once-per-worker prerequisites for headless browser capture.
set -euo pipefail

# The capture runtime's bundled Chromium revision can lag behind the revision
# installed in the worker cache. Alias the installed build when the expected
# one is missing so capture.sh can launch a browser.
PW_RUNTIME="${HOME}/.local/share/omgithub-playwright/node_modules/playwright-core"
PW_CACHE="${HOME}/.cache/ms-playwright"
if [[ -f "$PW_RUNTIME/browsers.json" && -d "$PW_CACHE" ]]; then
  expected="$(/usr/bin/python3 - "$PW_RUNTIME/browsers.json" <<'PY'
import json, sys
data = json.load(open(sys.argv[1]))
print(next((b["revision"] for b in data.get("browsers", []) if b.get("name") == "chromium"), ""))
PY
)"
  if [[ -n "$expected" && ! -x "$PW_CACHE/chromium-$expected/chrome-linux64/chrome" && ! -x "$PW_CACHE/chromium-$expected/chrome-linux/chrome" ]]; then
    installed="$(find "$PW_CACHE" -maxdepth 1 -type d -name 'chromium-*' ! -name "chromium-$expected" | sort -V | tail -1)"
    if [[ -n "$installed" && -d "$installed/chrome-linux64" ]]; then
      ln -sfn "$(basename "$installed")" "$PW_CACHE/chromium-$expected"
    fi
  fi
fi
