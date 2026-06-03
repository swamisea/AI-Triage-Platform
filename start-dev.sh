#!/bin/bash

# Start both frontend and backend development servers

set -e

echo "🚀 Starting Brightwheel AI Triage Platform..."
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if node_modules exist in frontend and backend
if [ ! -d "frontend/node_modules" ]; then
  echo -e "${BLUE}📦 Installing frontend dependencies...${NC}"
  cd frontend
  npm install
  cd ..
fi

if [ ! -d "backend/node_modules" ]; then
  echo -e "${BLUE}📦 Installing backend dependencies...${NC}"
  cd backend
  npm install
  cd ..
fi

echo ""
echo -e "${GREEN}✓ Dependencies ready${NC}"
echo ""
echo -e "${BLUE}Starting servers...${NC}"
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:3001"
echo ""
echo "Press Ctrl+C to stop both servers"
echo ""

# Start both servers in parallel
cd frontend && npm run dev &
FRONTEND_PID=$!

cd ../backend && npm run dev &
BACKEND_PID=$!

# Handle graceful shutdown
trap "kill $FRONTEND_PID $BACKEND_PID 2>/dev/null; echo 'Servers stopped'" EXIT

# Wait for both processes
wait
