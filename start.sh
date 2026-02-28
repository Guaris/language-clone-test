#!/bin/bash
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
PIDFILE="$ROOT/.pids"

echo "Starting LinguaLink..."

# Backend
cd "$ROOT/backend"
source venv/bin/activate
python manage.py runserver 8000 &
echo $! >> "$PIDFILE"
echo "  ✓ Django running at http://localhost:8000"

# Frontend
cd "$ROOT/frontend"
npm run dev &
echo $! >> "$PIDFILE"
echo "  ✓ Vite running at http://localhost:5173"

echo ""
echo "Done. Run ./stop.sh to shut everything down."
