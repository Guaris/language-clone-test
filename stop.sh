#!/bin/bash

ROOT="$(cd "$(dirname "$0")" && pwd)"
PIDFILE="$ROOT/.pids"

echo "Stopping LinguaLink..."

if [ -f "$PIDFILE" ]; then
  while read pid; do
    if kill -0 "$pid" 2>/dev/null; then
      kill "$pid"
      echo "  ✓ Stopped process $pid"
    fi
  done < "$PIDFILE"
  rm "$PIDFILE"
else
  echo "  No .pids file found — nothing to stop."
fi

echo "Done."
