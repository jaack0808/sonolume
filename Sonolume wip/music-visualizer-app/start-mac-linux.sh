#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if command -v python3 >/dev/null 2>&1; then
  PY=python3
elif command -v python >/dev/null 2>&1; then
  PY=python
else
  echo "Python not found. Please install Python 3 and try again."
  exit 1
fi

echo "Starting Sonolume local server at http://localhost:8080"
echo "(Press Ctrl+C to stop)"

# Try to open the browser (macOS / Linux)
if command -v open >/dev/null 2>&1; then
  open "http://localhost:8080/" >/dev/null 2>&1 &
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "http://localhost:8080/" >/dev/null 2>&1 &
fi

exec $PY -m http.server 8080
