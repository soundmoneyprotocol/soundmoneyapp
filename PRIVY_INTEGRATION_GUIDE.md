# Privy Integration Implementation Guide

## Overview
This guide documents the Privy integration implemented in the SoundMoneyApp for automatic embedded wallet creation (Base & Solana) with email and social authentication.

## What Was Implemented

### 1. **Privy Service** (`src/services/privyService.ts`)
A new service that handles all Privy-related operations:
- Email authentication via Privy
- Social authentication (Google, Apple) via Privy
- Embedded wallet retrieval (auto-created for Base & Solana)
- Transaction signing with Privy wallets
- Wallet export functionality
- Authentication state management with AsyncStorage

### 2. **Updated Wallet Management Service** (`src/services/walletManagementService.ts`)
Integrated Privy as the primary embedded wallet provider:
- Replaced Magic Link with Privy authentication methods
- `authenticateWithEmail()` - Now uses Privy service
- `authenticateWithSocial()` - Now uses Privy service (Google/Apple)
- Automatic conversion of Privy embedded wallets to internal `ConnectedWallet` format
- Full transaction signing support with Privy wallets
- Kepler and Phantom wallet support remains unchanged

### 3. **Updated Wallet Connection Modal** (`src/components/WalletConnectionModal.tsx`)
UI updates to reflect Privy integration:
- Changed "Magic Wallet" to "Privy Wallet" with lock icon 🔐
- Updated description to highlight automatic Base & Solana wallet creation
- Added info message: "Wallets for both Base and Solana will be automatically created"
- All connection flows updated to use new Privy service methods
- Three wallet types now supported:
  - **Privy Wallet** (Base & Solana) - Recommended
  - **Kepler Wallet** (Cosmos & Saga)
  - **Phantom Wallet** (Solana)

### 4. **Environment Configuration** (`.env`)
Added Privy configuration:
```
EXPO_PUBLIC_PRIVY_APP_ID=cmlu1ugkg001r0cjus6n85a4v
```

## Architecture

```
┌─────────────────────────────────────────┐
│   WalletConnectionModal (UI Component)  │
│   - Connect Tab                         │
│   - Wallets Tab                         │
│   - Settings Tab                        │
└──────────────────┬──────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│   walletManagementService               │
│   - Email/Social Auth (Privy)           │
│   - Wallet CRUD operations              │
│   - Balance & Transaction management    │
└──────────────────┬──────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│   privyService                          │
│   - Privy API communication             │
│   - Token management                    │
│   - Embedded wallet operations          │
└──────────────────┬──────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│   Backend API Endpoints (Required)      │
│   - /privy/auth/email                   │
│   - /privy/auth/social                  │
│   - /privy/wallets                      │
│   - /privy/wallets/export               │
│   - /privy/wallets/sign                 │
│   - /privy/auth/logout                  │
└──────────────────┬──────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│   Privy API (Backend)                   │
│   - Using APP_ID & PRIVY_APP_SECRET     │
│   - Using JWKS_ENDPOINT for JWT verify  │
└─────────────────────────────────────────┘
```

## Backend API Endpoints Required

The frontend expects the following endpoints to be implemented in your backend:

### 1. Email Authentication
```
POST /api/privy/auth/email
Content-Type: application/json

Body:
{
  "email": "user@example.com"
}

Response:
{
  "auth_token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "created_at": "2024-01-01T00:00:00Z"
  },
  "wallets": [
    {
      "address": "0x...",
      "chain_type": "base",
      "imported": false,
      "verified_at": "2024-01-01T00:00:00Z"
    },
    {
      "address": "...",
      "chain_type": "solana",
      "imported": false,
      "verified_at": "2024-01-01T00:00:00Z"
    }
  ]
}
```

### 2. Social Authentication
```
POST /api/privy/auth/social
Content-Type: application/json

Body:
{
  "provider": "google" | "apple"
}

Response:
{
  // Same as email authentication response
}
```

### 3. Get Embedded Wallets
```
GET /api/privy/wallets
Authorization: Bearer {auth_token}

Response:
{
  "wallets": [
    {
      "address": "0x...",
      "chain_type": "base",
      "imported": false,
      "verified_at": "2024-01-01T00:00:00Z"
    },
    {
      "address": "...",
      "chain_type": "solana",
      "imported": false,
      "verified_at": "2024-01-01T00:00:00Z"
    }
  ]
}
```

### 4. Export Wallet
```
POST /api/privy/wallets/export
Authorization: Bearer {auth_token}
Content-Type: application/json

Body:
{
  "chain_type": "base" | "solana"
}

Response:
{
  "address": "0x...",
  "chain_type": "base",
  "// Additional export data based on Privy's export capability"
}
```

### 5. Sign Transaction
```
POST /api/privy/wallets/sign
Authorization: Bearer {auth_token}
Content-Type: application/json

Body:
{
  "chain_type": "base" | "solana",
  "transaction": {
    "to": "0x...",
    "from": "0x...",
    "value": "1000000000000000000",
    // ... additional transaction fields
  }
}

Response:
{
  "signature": "0x..."
}
```

### 6. Logout
```
POST /api/privy/auth/logout
Authorization: Bearer {auth_token}

Response:
{
  "success": true
}
```

## Backend Implementation Notes

### Using Privy Client in Backend
Use your existing Privy credentials to implement these endpoints:
```
APP_ID=cmlu1ugkg001r0cjus6n85a4v
PRIVY_APP_SECRET=privy_app_secret_51DoCTWrQBX15mZZdbR4zHuDF9U6ZpccRYtaH8QBrCQsqj8Xk78v3MKSUXg6Yr8G3AR4EbVgwJCcqttsrUWCFMQg
JWKS_ENDPOINT=https://auth.privy.io/api/v1/apps/cmlu1ugkg001r0cjus6n85a4v/jwks.json
```

### Privy Configuration (Backend)
Ensure your PrivyProvider (on backend if applicable) is configured with:
```javascript
{
  appId: 'cmlu1ugkg001r0cjus6n85a4v',
  config: {
    embeddedWallets: {
      base: {
        createOnLogin: 'users-without-wallets', // Auto-create wallets
      },
      solana: {
        createOnLogin: 'users-without-wallets', // Auto-create wallets
      },
    },
  }
}
```

This configuration ensures that when a user authenticates, Privy automatically creates embedded wallets for both Base and Solana.

## User Flow

### Connection Flow
1. User opens WalletConnectionModal
2. Selects "Privy Wallet" (Recommended)
3. Chooses authentication method:
   - Email + Enter email address
   - Google OAuth
   - Apple OAuth
4. Frontend calls `walletManagementService.authenticateWithEmail()` or `.authenticateWithSocial()`
5. Service calls backend `/privy/auth/email` or `/privy/auth/social`
6. Backend uses Privy API to authenticate user and get embedded wallets
7. Backend returns auth_token + wallet addresses for both Base & Solana
8. Frontend receives wallets, converts to `ConnectedWallet` format
9. Wallets are displayed in "Wallets" tab

### Wallet Usage Flow
1. User initiates a transaction (e.g., send funds)
2. App calls `walletManagementService.signTransaction(walletId, transaction)`
3. Service calls backend `POST /privy/wallets/sign`
4. Backend uses Privy to sign transaction with embedded wallet
5. Signature returned to frontend
6. Transaction submitted to blockchain

## Storage & Security

### Local Storage
- Privy auth data stored in AsyncStorage at key: `privy_user_data`
- Connected wallets stored at key: `connected_wallets`
- Data encrypted at rest by AsyncStorage

### JWT Token Management
- JWT tokens stored locally and included in Authorization header
- Should be refreshed on app startup
- Cleared on logout

## Environment Variables

### Frontend (.env)
```
EXPO_PUBLIC_PRIVY_APP_ID=cmlu1ugkg001r0cjus6n85a4v
EXPO_PUBLIC_API_BASE_URL=http://localhost:3001/api
```

### Backend (.env)
```
APP_ID=cmlu1ugkg001r0cjus6n85a4v
PRIVY_APP_SECRET=privy_app_secret_51DoCTWrQBX15mZZdbR4zHuDF9U6ZpccRYtaH8QBrCQsqj8Xk78v3MKSUXg6Yr8G3AR4EbVgwJCcqttsrUWCFMQg
JWKS_ENDPOINT=https://auth.privy.io/api/v1/apps/cmlu1ugkg001r0cjus6n85a4v/jwks.json
```

## Next Steps

1. **Implement Backend Endpoints** - Create `/privy/*` endpoints in your backend
2. **Privy SDK Installation** - Install Privy SDK in your backend (if not already done)
3. **Test Integration** - Test email/social auth flow end-to-end
4. **Deploy** - Deploy backend changes before releasing to users
5. **Monitor** - Track authentication success rates and wallet creation

## Migration from Magic Link

If you were previously using Magic Link:
- Old `MAGIC_EMBEDDED` wallet type references are now `PRIVY_EMBEDDED`
- The `walletManagementService` automatically handles the migration
- Existing wallets can remain if stored, but new ones use Privy

## References

- [Privy Documentation](https://docs.privy.io)
- [Automatic Wallet Creation](https://docs.privy.io/basics/react/advanced/automatic-wallet-creation)
- [Embedded Wallets](https://docs.privy.io/user-guide/embedded-wallets/overview)

## Support

For issues with the integration:
1. Check backend endpoint responses
2. Verify Privy credentials in backend .env
3. Check browser console logs for detailed errors
4. Review AsyncStorage data for stored auth tokens
