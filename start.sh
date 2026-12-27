#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
PROJECT_DIR="$PWD"
PORT="${PORT:-3000}"
export PORT
WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
mkdir -p "$WEB_DIR"

/usr/bin/time -p npm install --no-audit --no-fund
/usr/bin/time -p npm run build

DIST_DIR="$PROJECT_DIR/dist"
if [[ ! -f "$DIST_DIR/index.html" ]]; then
  echo "Build defect: $DIST_DIR/index.html does not exist." >&2
  exit 1
fi

/usr/bin/time -p /usr/bin/python3 - <<PY
import json
from pathlib import Path
web = Path("$WEB_DIR")
web.mkdir(parents=True, exist_ok=True)
(web / "deployment-output.json").write_text(json.dumps({
    "project": "$PROJECT_DIR",
    "directory": "$DIST_DIR"
}))
PY

exec /usr/bin/time -p npx vite preview --host 0.0.0.0 --port "$PORT" --strictPort
