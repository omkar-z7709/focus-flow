#!/bin/bash
# FocusFlow Setup Script

echo "🚀 Setting up FocusFlow..."

# Backend
echo "📦 Installing backend dependencies..."
cd backend
npm install
cd ..

# Frontend
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo "✅ Setup complete!"
echo ""
echo "To start the app:"
echo "  Terminal 1: cd backend && npm start"
echo "  Terminal 2: cd frontend && npm start"
echo ""
echo "Backend: http://localhost:3001"
echo "Frontend: http://localhost:3000"
