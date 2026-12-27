#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"

cd "$(dirname "$0")"
mkdir -p "$CAPTURE_DIR"

export CAPTURE_URL CAPTURE_DIR
export CAPTURE_STRICT="${CAPTURE_STRICT:-1}"

set +e
/usr/bin/time -p node "${RUNTIME_DIR:?Set RUNTIME_DIR}/scripts/default-capture.mjs"
status=$?
set -e

if [[ $status -ne 0 ]]; then
  if [[ -f "$CAPTURE_DIR/final-desktop.png" && -f "$CAPTURE_DIR/final-mobile.png" ]]; then
    exit 1
  fi
  exit "$status"
fi

[[ -f "$CAPTURE_DIR/final-desktop.png" ]]
[[ -f "$CAPTURE_DIR/final-mobile.png" ]]
echo "Captured desktop and mobile screenshots in $CAPTURE_DIR"
