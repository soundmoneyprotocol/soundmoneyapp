#!/bin/bash

# SoundMoney Backend Setup Script
echo "🚀 Setting up SoundMoney Backend..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js 18+ first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm not found. Please install npm first."
    exit 1
fi

echo "✅ Node.js and npm are installed"

# Navigate to backend directory
cd backend

echo "📦 Installing backend dependencies..."

# Install dependencies with retries
for i in {1..3}; do
    if npm install --timeout=300000; then
        echo "✅ Dependencies installed successfully"
        break
    else
        echo "⚠️  Installation failed, retrying... (attempt $i/3)"
        if [ $i -eq 3 ]; then
            echo "❌ Failed to install dependencies after 3 attempts"
            echo "Try running manually: cd backend && npm install"
            exit 1
        fi
        sleep 5
    fi
done

echo "🔧 Setting up environment..."

# Check if .env exists, if not copy from .env.example
if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "✅ Environment file created from template"
    else
        echo "❌ No .env.example found"
        exit 1
    fi
else
    echo "✅ Environment file exists"
fi

echo "📋 Backend setup complete!"
echo ""
echo "🔍 Next Steps:"
echo "1. Update backend/.env with your credentials:"
echo "   - SUPABASE_SERVICE_KEY (from Supabase Dashboard > Settings > API)"
echo "   - STRIPE_WEBHOOK_SECRET (run: stripe listen --forward-to localhost:3001/webhooks/stripe)"
echo ""
echo "2. Set up database tables:"
echo "   - Open your Supabase SQL Editor"
echo "   - Copy and paste contents of database/setup.sql"
echo "   - Run the script"
echo ""
echo "3. Start the backend server:"
echo "   cd backend && npm run dev"
echo ""
echo "4. In a separate terminal, set up Stripe webhooks:"
echo "   stripe login"
echo "   npm run stripe:listen"
echo ""
echo "🎉 Ready to integrate with your SoundMoney app!"