#!/usr/bin/env bash
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"

# Check .env
if [ ! -f "$ROOT/backend/.env" ]; then
  echo "⚠️  backend/.env not found. Copy .env.example and fill in your keys."
  echo "   cp $ROOT/.env.example $ROOT/backend/.env"
  exit 1
fi

echo "🚀 Starting CareerForge..."

# Kill any leftover processes on our ports
lsof -n -iTCP:8000 -sTCP:LISTEN | awk 'NR>1{print $2}' | xargs kill -9 2>/dev/null || true
lsof -n -iTCP:1421 -sTCP:LISTEN | awk 'NR>1{print $2}' | xargs kill -9 2>/dev/null || true
pkill -9 -f "uvicorn main:app" 2>/dev/null || true
pkill -9 -f "Electron" 2>/dev/null || true
sleep 1

# Start backend
echo "📡 Starting FastAPI backend on http://localhost:8000"
cd "$ROOT/backend"
pip install -r requirements.txt -q 2>&1 | tail -5
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

# Start Vite dev server
echo "🎨 Starting React frontend on http://localhost:1420"
cd "$ROOT/desktop"
npm install -q 2>&1 | tail -5
npm run dev &
FRONTEND_PID=$!

# Start Electron background agent (opens floating bar on demand)
echo "🖥️  Starting Electron background agent on http://127.0.0.1:1421"
sleep 2 && npm run electron &
ELECTRON_PID=$!

echo ""
echo "✅ CareerForge is running!"
echo "   Backend:  http://localhost:8000"
echo "   Frontend: http://localhost:1420"
echo "   API Docs: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop all services."

trap "kill $BACKEND_PID $FRONTEND_PID $ELECTRON_PID 2>/dev/null; exit 0" INT TERM
wait
