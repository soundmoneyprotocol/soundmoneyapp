# 🚀 SoundMoney Platform Setup Guide

## Prerequisites

### System Requirements

- **Operating System**: macOS, Linux, or Windows with WSL2
- **Python**: 3.11 or higher
- **Node.js**: 18.0 or higher
- **Git**: 2.30 or higher
- **FFmpeg**: Latest version for audio processing

### Required Services

- **Supabase Account**: Database and authentication
- **Cloudflare Account**: R2 storage and CDN
- **Spotify Developer Account**: Music API access
- **Google Developer Account**: YouTube Music API access
- **Stripe Account**: Payment processing
- **Redis Instance**: Caching and task queue

---

## 🗃️ Database Setup (Supabase)

### 1. Create Supabase Project

1. Go to [Supabase](https://supabase.com) and create new project
2. Set project name: `soundmoney-platform`
3. Choose region closest to your users
4. Generate strong database password

### 2. Configure Authentication

```sql
-- Enable email authentication
INSERT INTO auth.providers (id, name) VALUES ('email', 'email');

-- Create user profiles table
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE,
  updated_at TIMESTAMP WITH TIME ZONE,
  username TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  website TEXT,

  PRIMARY KEY (id),
  UNIQUE(username),
  CONSTRAINT username_length CHECK (char_length(username) >= 3)
);

-- Set up Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone."
  ON profiles FOR SELECT
  USING ( true );

CREATE POLICY "Users can insert their own profile."
  ON profiles FOR INSERT
  WITH CHECK ( auth.uid() = id );

CREATE POLICY "Users can update own profile."
  ON profiles FOR UPDATE
  USING ( auth.uid() = id );
```

### 3. Get Database Credentials

```bash
# From your Supabase project settings
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## ☁️ Cloudflare R2 Storage Setup

### 1. Create R2 Bucket

```bash
# Install Wrangler CLI
npm install -g wrangler

# Login to Cloudflare
wrangler login

# Create R2 bucket
wrangler r2 bucket create soundmoney-storage
```

### 2. Configure R2 Credentials

1. Go to Cloudflare Dashboard → R2 → Manage R2 API tokens
2. Create new token with R2 permissions
3. Note your Account ID and credentials

```bash
CLOUDFLARE_ACCOUNT_ID=your-account-id
CLOUDFLARE_R2_ACCESS_KEY=your-access-key
CLOUDFLARE_R2_SECRET_KEY=your-secret-key
CLOUDFLARE_R2_BUCKET=soundmoney-storage
```

### 3. Set Up Custom Domain (Optional)

```bash
# Configure custom domain for R2
wrangler r2 bucket domain add soundmoney-storage --domain cdn.soundmoney.app
```

---

## 🎵 Music Platform API Setup

### Spotify API

1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Create new app: "SoundMoney Platform"
3. Add redirect URIs:
   - `http://localhost:3000/auth/spotify/callback`
   - `https://your-domain.com/auth/spotify/callback`

```bash
SPOTIFY_CLIENT_ID=your-client-id
SPOTIFY_CLIENT_SECRET=your-client-secret
```

### YouTube Music API

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create new project: "SoundMoney Platform"
3. Enable YouTube Data API v3
4. Create credentials (API Key and OAuth 2.0)

```bash
GOOGLE_API_KEY=your-api-key
GOOGLE_CLIENT_ID=your-oauth-client-id
GOOGLE_CLIENT_SECRET=your-oauth-client-secret
```

### Audius API

```bash
# Audius API is open, no authentication required
AUDIUS_API_HOST=https://discoveryprovider.audius.co
```

---

## 💳 Payment Setup (Stripe)

### 1. Create Stripe Account

1. Go to [Stripe Dashboard](https://dashboard.stripe.com)
2. Get API keys from Developers → API keys

```bash
# Test keys (for development)
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...

# Live keys (for production)
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
```

### 2. Configure Webhooks

```bash
# Install Stripe CLI
curl -s https://packages.stripe.com/api/security/keypair/stripe-cli-gpg/public | gpg --dearmor | sudo tee /usr/share/keyrings/stripe.gpg
echo "deb [signed-by=/usr/share/keyrings/stripe.gpg] https://packages.stripe.com/stripe-cli-debian-local stable main" | sudo tee -a /etc/apt/sources.list.d/stripe.list
sudo apt update && sudo apt install stripe

# Login to Stripe
stripe login

# Forward events to local server (development)
stripe listen --forward-to localhost:8000/webhooks/stripe/
```

---

## 📦 Backend Installation

### 1. Clone Repository

```bash
git clone https://github.com/soundmoneyprotocol/soundmoneyapp.git
cd soundmoneyapp
```

### 2. Python Environment Setup

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r backend/requirements.txt
```

### 3. Environment Configuration

```bash
# Copy environment template
cp backend/.env.example backend/.env

# Edit with your credentials
nano backend/.env
```

**Complete .env file:**
```bash
# Django Settings
SECRET_KEY=your-super-secret-key-change-this-in-production
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1,your-domain.com

# Database (Supabase)
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-key
DATABASE_URL=postgresql://postgres:your-password@db.your-project-id.supabase.co:5432/postgres

# Storage (Cloudflare R2)
CLOUDFLARE_ACCOUNT_ID=your-account-id
CLOUDFLARE_R2_ACCESS_KEY=your-access-key
CLOUDFLARE_R2_SECRET_KEY=your-secret-key
CLOUDFLARE_R2_BUCKET=soundmoney-storage
CLOUDFLARE_R2_DOMAIN=cdn.soundmoney.app

# Music Platform APIs
SPOTIFY_CLIENT_ID=your-spotify-client-id
SPOTIFY_CLIENT_SECRET=your-spotify-client-secret
GOOGLE_API_KEY=your-youtube-api-key
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Payment Processing
STRIPE_PUBLISHABLE_KEY=pk_test_your-key
STRIPE_SECRET_KEY=sk_test_your-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret

# Cache & Queue
REDIS_URL=redis://localhost:6379/0
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0

# Security
CORS_ALLOWED_ORIGINS=http://localhost:3000,https://your-domain.com
CSRF_TRUSTED_ORIGINS=http://localhost:3000,https://your-domain.com
```

### 4. Database Migration

```bash
cd backend

# Run migrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Load initial data (optional)
python manage.py loaddata fixtures/initial_data.json
```

### 5. Static Files & Media

```bash
# Collect static files
python manage.py collectstatic --noinput

# Create media directories
mkdir -p media/uploads/audio
mkdir -p media/uploads/images
```

---

## 📱 Mobile App Setup

### 1. Install Dependencies

```bash
# Install Node.js dependencies
npm install

# Install iOS dependencies (macOS only)
cd ios && pod install && cd ..

# Install Expo CLI globally
npm install -g @expo/cli
```

### 2. Environment Configuration

```bash
# Copy environment template
cp .env.example .env

# Edit with your configuration
nano .env
```

**Mobile .env file:**
```bash
# API Configuration
EXPO_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
EXPO_PUBLIC_WS_BASE_URL=ws://localhost:8000/ws

# Authentication
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Payment
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your-key

# Social Media OAuth
EXPO_PUBLIC_SPOTIFY_CLIENT_ID=your-spotify-client-id
EXPO_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id

# Feature Flags
EXPO_PUBLIC_ENABLE_OFFLINE_MODE=true
EXPO_PUBLIC_ENABLE_SOCIAL_LOGIN=true
```

### 3. Configure App.json

```json
{
  "expo": {
    "name": "SoundMoney",
    "slug": "soundmoney-app",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "automatic",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#000000"
    },
    "assetBundlePatterns": ["**/*"],
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.soundmoney.app"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#000000"
      },
      "package": "com.soundmoney.app"
    },
    "web": {
      "favicon": "./assets/favicon.png"
    },
    "plugins": [
      "@stripe/stripe-react-native"
    ]
  }
}
```

---

## 🔧 Development Services

### 1. Start Redis (Required for Celery)

```bash
# Using Docker
docker run -d -p 6379:6379 redis:alpine

# Using Homebrew (macOS)
brew install redis
brew services start redis

# Using apt (Ubuntu/Debian)
sudo apt install redis-server
sudo systemctl start redis-server
```

### 2. Start Backend Services

```bash
# Terminal 1: Django development server
cd backend
python manage.py runserver

# Terminal 2: Celery worker
celery -A soundmoney worker --loglevel=info

# Terminal 3: Celery beat (for scheduled tasks)
celery -A soundmoney beat --loglevel=info
```

### 3. Start Mobile Development

```bash
# Start Expo development server
npx expo start

# Or for specific platforms
npx expo run:ios      # iOS Simulator
npx expo run:android  # Android Emulator
```

---

## 🧪 Testing Setup

### Backend Tests

```bash
cd backend

# Install test dependencies
pip install pytest pytest-django pytest-cov

# Run tests
pytest

# Run with coverage
pytest --cov=.

# Run specific test file
pytest tests/test_music_api.py
```

### Mobile Tests

```bash
# Install test dependencies
npm install --save-dev jest @testing-library/react-native

# Run tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test
npm test -- UserLibrary.test.tsx
```

---

## 📊 Monitoring Setup

### 1. Error Tracking (Sentry)

```bash
# Backend
pip install sentry-sdk[django]

# Mobile
npm install @sentry/react-native
```

Add to Django settings:
```python
import sentry_sdk
from sentry_sdk.integrations.django import DjangoIntegration

sentry_sdk.init(
    dsn="https://your-dsn@sentry.io/project-id",
    integrations=[DjangoIntegration()],
    traces_sample_rate=1.0,
)
```

### 2. Performance Monitoring

```bash
# Install DataDog agent
DD_API_KEY=your-api-key DD_SITE="datadoghq.com" bash -c "$(curl -L https://s3.amazonaws.com/dd-agent/scripts/install_script.sh)"
```

---

## 🚀 Production Deployment

### 1. Environment Variables

```bash
# Update for production
DEBUG=False
SECRET_KEY=your-production-secret-key
ALLOWED_HOSTS=your-domain.com

# Use production database
DATABASE_URL=your-production-db-url

# Use live API keys
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
```

### 2. Docker Deployment

```dockerfile
# backend/Dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    ffmpeg \
    libsndfile1 \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application
COPY . .

# Run application
CMD ["gunicorn", "soundmoney.wsgi:application", "--bind", "0.0.0.0:8000"]
```

```yaml
# docker-compose.yml
version: '3.8'
services:
  web:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
    depends_on:
      - redis

  worker:
    build: ./backend
    command: celery -A soundmoney worker --loglevel=info
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
    depends_on:
      - redis

  redis:
    image: redis:alpine
    ports:
      - "6379:6379"
```

### 3. Mobile App Deployment

```bash
# Build for iOS
eas build --platform ios

# Build for Android
eas build --platform android

# Submit to app stores
eas submit --platform ios
eas submit --platform android
```

---

## ✅ Verification Checklist

### Backend Services
- [ ] Django server running on http://localhost:8000
- [ ] Admin panel accessible at http://localhost:8000/admin
- [ ] API endpoints responding at http://localhost:8000/api/v1
- [ ] Celery worker processing tasks
- [ ] Redis connection established
- [ ] Database migrations completed
- [ ] File uploads working to R2

### Mobile App
- [ ] Expo development server running
- [ ] App loads in simulator/emulator
- [ ] Authentication flow working
- [ ] API communication established
- [ ] Music search functioning
- [ ] File downloads working

### External Services
- [ ] Supabase database accessible
- [ ] Cloudflare R2 bucket accessible
- [ ] Spotify API responding
- [ ] YouTube Music API responding
- [ ] Stripe test mode working
- [ ] Redis cache functioning

---

## 🆘 Troubleshooting

### Common Issues

**Django Migration Errors:**
```bash
# Reset migrations (development only)
python manage.py migrate --fake-initial
python manage.py migrate
```

**Celery Connection Issues:**
```bash
# Check Redis connection
redis-cli ping

# Restart Celery worker
pkill -f celery
celery -A soundmoney worker --loglevel=info
```

**Mobile App Not Connecting to API:**
```bash
# Check network configuration
expo doctor

# Clear Metro cache
npx expo start --clear
```

**FFmpeg Issues:**
```bash
# Install FFmpeg (Ubuntu)
sudo apt update && sudo apt install ffmpeg

# Install FFmpeg (macOS)
brew install ffmpeg
```

### Getting Help

- **Documentation**: [docs.soundmoney.app](https://docs.soundmoney.app)
- **Discord**: [SoundMoney Community](https://discord.gg/soundmoney)
- **GitHub Issues**: [Report Bug](https://github.com/soundmoneyprotocol/soundmoneyapp/issues)

---

**Setup Complete! 🎉**

Your SoundMoney platform is now ready for development. Start building amazing music experiences!