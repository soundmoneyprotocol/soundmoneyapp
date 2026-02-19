# SoundMoney Backend API

A Node.js/Express backend service for the SoundMoney platform with Stripe payments and Supabase integration.

## 🚀 Quick Setup

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Environment Setup
```bash
# Copy environment template
cp .env.example .env

# Update .env with your credentials:
# - Get SUPABASE_SERVICE_KEY from your Supabase dashboard > Settings > API
# - Get STRIPE_WEBHOOK_SECRET by running: stripe listen --forward-to localhost:3001/webhooks/stripe
```

### 3. Database Setup
Run the SQL setup script in your Supabase SQL Editor:
```sql
-- Copy and paste contents of ../database/setup.sql
```

### 4. Start Development Server
```bash
npm run dev
```

### 5. Set Up Stripe Webhooks (Terminal 2)
```bash
# Install Stripe CLI if not already installed
# macOS: brew install stripe/stripe-cli/stripe
# Windows/Linux: https://stripe.com/docs/stripe-cli

# Login to Stripe
stripe login

# Forward webhooks to local server
npm run stripe:listen
```

## 🛠️ API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/signin` - User login
- `POST /api/auth/signout` - User logout
- `GET /api/auth/me` - Get current user

### Payments
- `POST /api/payments/create-intent` - Create payment intent for BEZY purchase
- `POST /api/payments/confirm` - Confirm payment intent
- `GET /api/payments/transactions` - Get transaction history
- `GET /api/payments/calculate` - Calculate BEZY tokens for USD amount

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `GET /api/users/stats` - Get user statistics

### BEZY
- `GET /api/bezy/balance` - Get BEZY balance
- `GET /api/bezy/transactions` - Get BEZY transactions
- `GET /api/bezy/price` - Get current BEZY price

### Webhooks
- `POST /webhooks/stripe` - Stripe webhook handler

## 🧪 Testing

### Health Check
```bash
curl http://localhost:3001/health
```

### Test Webhook
```bash
curl -X POST http://localhost:3001/webhooks/test \
  -H "Content-Type: application/json" \
  -d '{"test": true}'
```

## 🔧 Development Commands

```bash
# Start development server with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run tests
npm test

# Lint code
npm run lint

# Listen to Stripe webhooks
npm run stripe:listen
```

## 📁 Project Structure

```
backend/
├── src/
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Express middleware
│   ├── routes/         # API routes
│   ├── services/       # Business logic
│   ├── types/          # TypeScript types
│   └── utils/          # Utility functions
├── dist/               # Compiled JavaScript
└── .env               # Environment variables
```

## 🌐 Integration with Mobile App

Update your mobile app's backend URL:
```typescript
// In your mobile app .env
EXPO_PUBLIC_API_BASE_URL=http://localhost:3001/api/v1
```

## 🔐 Environment Variables

Required variables in `.env`:
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_SERVICE_KEY` - Service role key from Supabase
- `STRIPE_SECRET_KEY` - Stripe secret key
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook secret (from `stripe listen`)

## 📊 Monitoring

- Health check: `GET /health`
- Request logs via Morgan middleware
- Error tracking with structured error responses

## 🐛 Troubleshooting

### Database Connection Issues
1. Verify SUPABASE_URL and SUPABASE_SERVICE_KEY
2. Check if database tables exist (run setup.sql)
3. Ensure RLS policies are configured correctly

### Stripe Webhook Issues
1. Ensure Stripe CLI is running: `stripe listen --forward-to localhost:3001/webhooks/stripe`
2. Update STRIPE_WEBHOOK_SECRET with the secret from Stripe CLI
3. Test webhook endpoint: `POST /webhooks/test`

### CORS Issues
1. Update ALLOWED_ORIGINS in .env
2. Ensure mobile app is using correct backend URL

---

✅ Your backend is now ready to handle Stripe payments and Supabase integration!