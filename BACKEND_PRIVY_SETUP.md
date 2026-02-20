# Privy Backend Setup Guide

## Overview
This guide explains the backend implementation for Privy automatic wallet creation. The backend handles:
- JWT verification
- User authentication with Privy
- Embedded wallet management
- Transaction signing
- API endpoints for the mobile app

## Files Created

### 1. **Service Layer** (`backend/src/services/privyService.ts`)
Core Privy integration service with:
- Email authentication
- OAuth (Google, Apple) support
- Embedded wallet retrieval
- Transaction signing
- Token verification using JWKS

### 2. **API Routes** (`backend/src/routes/privy.ts`)
Six REST API endpoints:
- `POST /api/privy/auth/email` - Email authentication
- `POST /api/privy/auth/social` - OAuth authentication
- `GET /api/privy/wallets` - Get user's embedded wallets
- `POST /api/privy/wallets/sign` - Sign transactions
- `POST /api/privy/wallets/export` - Export wallet data
- `POST /api/privy/auth/logout` - Logout user

### 3. **Server Configuration** (`backend/src/server.ts`)
Updated to:
- Import and register Privy routes
- Configure auth middleware for protected endpoints
- Add Privy environment variable validation

### 4. **Dependencies** (`backend/package.json`)
Added:
- `jsonwebtoken` - JWT handling
- `jwks-rsa` - JWKS key retrieval
- `axios` - HTTP client for Privy API

## Environment Setup

Ensure your `.env` file has:

```bash
# Privy Configuration (already in your .env)
APP_ID=cmlu1ugkg001r0cjus6n85a4v
PRIVY_APP_SECRET=privy_app_secret_51DoCTWrQBX15mZZdbR4zHuDF9U6ZpccRYtaH8QBrCQsqj8Xk78v3MKSUXg6Yr8G3AR4EbVgwJCcqttsrUWCFMQg
JWKS_ENDPOINT=https://auth.privy.io/api/v1/apps/cmlu1ugkg001r0cjus6n85a4v/jwks.json
```

## Installation

1. **Install Dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Build TypeScript**
   ```bash
   npm run build
   ```

3. **Run Development Server**
   ```bash
   npm run dev
   ```

The server will start at `http://localhost:3001`

## API Endpoints

### 1. Email Authentication
```bash
POST http://localhost:3001/api/privy/auth/email
Content-Type: application/json

{
  "email": "user@example.com"
}

Response:
{
  "success": true,
  "message": "Privy email authentication successful",
  "data": {
    "auth_token": "eyJhbGc...",
    "user": {
      "id": "privy_abc123...",
      "email": "user@example.com",
      "created_at": "2024-01-01T00:00:00Z"
    },
    "wallets": [
      {
        "address": "0x742d35Cc6634C0532925a3b844Bc9e7595f...",
        "chain_type": "ethereum",
        "imported": false,
        "verified_at": "2024-01-01T00:00:00Z"
      },
      {
        "address": "9B5X3f4EJVeKyhNuSnLHMfJmxvEhtR2BdjKE7...",
        "chain_type": "solana",
        "imported": false,
        "verified_at": "2024-01-01T00:00:00Z"
      }
    ]
  }
}
```

### 2. OAuth Authentication (Google/Apple)
```bash
POST http://localhost:3001/api/privy/auth/social
Content-Type: application/json

{
  "provider": "google",
  "token": "oauth_token_here_optional"
}

Response:
{
  "success": true,
  "message": "Privy google authentication successful",
  "data": {
    "auth_token": "eyJhbGc...",
    "user": { ... },
    "wallets": [ ... ]
  }
}
```

### 3. Get Embedded Wallets
```bash
GET http://localhost:3001/api/privy/wallets
Authorization: Bearer <auth_token>

Response:
{
  "success": true,
  "message": "Embedded wallets retrieved",
  "data": {
    "wallets": [
      {
        "address": "0x742d35Cc6634C0532925a3b844Bc9e7595f...",
        "chain_type": "ethereum",
        "imported": false,
        "verified_at": "2024-01-01T00:00:00Z"
      },
      {
        "address": "9B5X3f4EJVeKyhNuSnLHMfJmxvEhtR2BdjKE7...",
        "chain_type": "solana",
        "imported": false,
        "verified_at": "2024-01-01T00:00:00Z"
      }
    ]
  }
}
```

### 4. Sign Transaction
```bash
POST http://localhost:3001/api/privy/wallets/sign
Authorization: Bearer <auth_token>
Content-Type: application/json

{
  "chain_type": "ethereum",
  "transaction": {
    "to": "0x...",
    "from": "0x...",
    "value": "1000000000000000000",
    "data": "0x..."
  }
}

Response:
{
  "success": true,
  "message": "Transaction signed successfully",
  "data": {
    "signature": "0x...",
    "chain_type": "ethereum"
  }
}
```

### 5. Export Wallet
```bash
POST http://localhost:3001/api/privy/wallets/export
Authorization: Bearer <auth_token>
Content-Type: application/json

{
  "chain_type": "ethereum"
}

Response:
{
  "success": true,
  "message": "Wallet exported successfully",
  "data": {
    "address": "0x...",
    "chain_type": "ethereum",
    // Additional export data
  }
}
```

### 6. Logout
```bash
POST http://localhost:3001/api/privy/auth/logout
Authorization: Bearer <auth_token>

Response:
{
  "success": true,
  "message": "Logged out successfully"
}
```

### 7. Health Check
```bash
GET http://localhost:3001/api/privy/health

Response:
{
  "success": true,
  "message": "Privy service is healthy",
  "data": {
    "configured": true,
    "app_id": "configured",
    "app_secret": "configured",
    "jwks_endpoint": "configured"
  }
}
```

## Integration with Frontend

The frontend `privyService` calls these endpoints. Endpoint registration in `server.ts`:

```typescript
// Public endpoints (no auth required)
app.use('/api/privy/auth', privyRoutes);

// Protected endpoints (require Bearer token)
app.use('/api/privy', authMiddleware, privyRoutes);
```

## Key Features

### Automatic Wallet Creation
When a user authenticates, Privy automatically creates:
- **Ethereum** embedded wallet (EVM compatible)
- **Solana** embedded wallet

Both are ready to use immediately after authentication.

### JWT Token Verification
- Uses JWKS endpoint to verify Privy tokens
- Tokens are validated server-side before processing
- Invalid tokens are rejected with 401 Unauthorized

### Transaction Signing
- Secure transaction signing using Privy's embedded wallets
- Supports both Ethereum and Solana chains
- Signatures returned for broadcasting to blockchain

## Security Considerations

1. **JWKS Verification**
   - Tokens are verified using Privy's public keys from JWKS endpoint
   - Ensures tokens are authentic and issued by Privy

2. **Bearer Token Authentication**
   - Protected endpoints require valid Bearer token in Authorization header
   - Invalid/expired tokens result in 401 errors

3. **Environment Variables**
   - Never commit secrets to version control
   - Use `.env` file for local development
   - Use environment variables in production

4. **Rate Limiting**
   - API endpoints are protected by rate limiting middleware
   - Prevents abuse and DDoS attacks

5. **CORS Configuration**
   - Only allows requests from configured origins
   - Protects against cross-origin attacks

## Testing

### Using cURL
```bash
# Email auth
curl -X POST http://localhost:3001/api/privy/auth/email \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'

# Get wallets (with token)
curl -X GET http://localhost:3001/api/privy/wallets \
  -H "Authorization: Bearer YOUR_TOKEN"

# Check health
curl http://localhost:3001/api/privy/health
```

### Using Postman
1. Create new request
2. Select POST for auth endpoints
3. Set URL: `http://localhost:3001/api/privy/auth/email`
4. Set Headers: `Content-Type: application/json`
5. Set Body: `{"email": "test@example.com"}`
6. Send and check response
7. Copy `auth_token` from response
8. Use token in Authorization header for protected endpoints

## Troubleshooting

### "Missing required Privy environment variables"
- Check `.env` file exists in `backend/` directory
- Verify APP_ID, PRIVY_APP_SECRET, and JWKS_ENDPOINT are set
- Restart dev server after updating `.env`

### "Invalid token"
- Ensure token is from a successful authentication
- Check token hasn't expired (tokens expire after 7 days)
- Verify Authorization header format: `Bearer <token>`

### "Failed to retrieve wallets"
- Ensure user is authenticated with valid token
- Check Privy API is accessible
- Verify JWKS_ENDPOINT is correct

### Package Installation Issues
```bash
# Clear cache and reinstall
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

## Next Steps

1. **Database Integration** (Optional)
   - Store user data in Supabase/database
   - Track wallet associations
   - Store transaction history

2. **Production Deployment**
   - Set environment variables on hosting platform
   - Use HTTPS for all endpoints
   - Enable CORS for your frontend domain

3. **Additional Features**
   - Add webhook support for transaction confirmations
   - Implement transaction history
   - Add balance checking endpoint
   - Support wallet recovery/backup

## References

- [Privy Documentation](https://docs.privy.io)
- [Embedded Wallets Guide](https://docs.privy.io/user-guide/embedded-wallets)
- [JWT Token Verification](https://docs.privy.io/user-guide/authentication)
- [Express.js Documentation](https://expressjs.com)

## Support

For issues with the implementation:
1. Check the logs in terminal running `npm run dev`
2. Verify all environment variables are set correctly
3. Review endpoint responses for error messages
4. Check Privy dashboard for account status
