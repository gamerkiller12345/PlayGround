#!/usr/bin/env bash
# Install, build, publish worker metadata, and serve the built app in the foreground.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd -P)"
cd "$SCRIPT_DIR"
PROJECT_DIR="$SCRIPT_DIR"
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

/usr/bin/time -p /usr/bin/python3 - "$PROJECT_DIR" "$DIST_DIR" "$WEB_DIR" <<'PY'
import json
import sys
from pathlib import Path
project, dist, web = sys.argv[1:4]
web_dir = Path(web)
web_dir.mkdir(parents=True, exist_ok=True)
(web_dir / "deployment-output.json").write_text(json.dumps({
    "project": project,
    "directory": dist,
}))
PY

exec /usr/bin/time -p npx vite preview --host 0.0.0.0 --port "$PORT" --strictPort
