#!/usr/bin/env bash
# Capture desktop and mobile screenshots of CAPTURE_URL into CAPTURE_DIR.
# Exit 75 for temporary navigation/browser failures, 1 for script/rendering defects.
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd -P)"
cd "$SCRIPT_DIR"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
mkdir -p "$CAPTURE_DIR"

export CAPTURE_URL CAPTURE_DIR RUNTIME_DIR
export CAPTURE_STRICT="${CAPTURE_STRICT:-1}"

set +e
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
status=$?
set -e

if [[ $status -ne 0 ]]; then
  # A transient failure is 75; any incomplete capture or rendering defect is 1.
  if [[ $status -eq 75 ]]; then
    exit 75
  fi
  exit 1
fi

/usr/bin/time -p test -f "$CAPTURE_DIR/final-desktop.png"
/usr/bin/time -p test -f "$CAPTURE_DIR/final-mobile.png"
echo "Captured desktop and mobile screenshots in $CAPTURE_DIR"
