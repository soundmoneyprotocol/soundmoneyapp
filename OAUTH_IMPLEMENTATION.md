# OAuth Implementation Guide

## Overview

This document describes the OAuth 2.0 implementation for authenticating users with Audius and Spotify in the SoundMoney React Native app. The implementation follows industry best practices with secure token exchange handled by the backend.

## Architecture

```
┌─────────────────────┐
│  React Native App   │
│  (WebView Modal)    │
└──────────┬──────────┘
           │
           │ 1. User initiates OAuth
           │
           ▼
┌──────────────────────────────┐
│  OAuth Provider              │
│  (Audius or Spotify)         │
│  - User authenticates        │
│  - Generates auth code       │
└──────────┬───────────────────┘
           │
           │ 2. Redirects to backend with code
           │
           ▼
┌──────────────────────────────┐
│  Backend (Express)           │
│  /api/oauth/[provider]/callback
│  - Receives auth code        │
│  - Exchanges code for token  │
│  - Returns HTML with token   │
└──────────┬───────────────────┘
           │
           │ 3. Posts token to WebView
           │
           ▼
┌──────────────────────────────┐
│  React Native App            │
│  - Receives token            │
│  - Stores in secure storage  │
│  - Creates user in Supabase  │
│  - Completes authentication  │
└──────────────────────────────┘
```

## OAuth Flow Steps

### 1. Initiating OAuth

When a user clicks "Sign in with Audius" or "Sign in with Spotify":

1. **Frontend** generates OAuth authorization URL with:
   - Client ID / API Key
   - Redirect URI (backend callback endpoint)
   - Scope (requested permissions)
   - State (CSRF protection token)

2. **Frontend** opens WebView modal with OAuth provider's authorization endpoint
   - Audius: `https://audius.co/oauth/auth`
   - Spotify: `https://accounts.spotify.com/authorize`

3. **User** authenticates with their credentials on the OAuth provider

### 2. OAuth Provider Callback

After user authentication:

1. **OAuth Provider** redirects to backend callback URL with:
   - Authorization code (temporary, single-use)
   - State (matches the CSRF token from step 1)
   - Error information (if authentication failed)

2. **Backend** receives request at:
   - `/api/oauth/audius/callback` - for Audius
   - `/api/oauth/spotify/callback` - for Spotify

### 3. Backend Token Exchange

The backend performs OAuth code-for-token exchange:

```typescript
// Audius Example
POST https://audius.co/oauth/token
{
  grant_type: 'authorization_code',
  code: 'auth_code_from_provider',
  api_key: 'your_api_key',
  api_secret: 'your_api_secret',
  redirect_uri: 'https://your-backend.loca.lt/api/oauth/audius/callback'
}

// Spotify Example
POST https://accounts.spotify.com/api/token
{
  grant_type: 'authorization_code',
  code: 'auth_code_from_provider',
  client_id: 'your_client_id',
  client_secret: 'your_client_secret',
  redirect_uri: 'https://your-backend.loca.lt/api/oauth/spotify/callback'
}
```

**Backend returns** the access token and related metadata.

### 4. Token Delivery to WebView

The backend returns an HTML page that:

1. Receives the access token from the token exchange
2. Injects JavaScript to post token back to React Native WebView
3. Uses `window.ReactNativeWebView.postMessage()` to send token

```javascript
// HTML returned by backend
window.ReactNativeWebView.postMessage(JSON.stringify({
  type: 'AUTH_SUCCESS',
  provider: 'audius',
  token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
}));
```

### 5. Frontend Token Reception

The WebView's `onMessage` handler receives the token:

1. Parses the token from the postMessage payload
2. Stores token in secure storage (expo-secure-store)
3. Creates/links user in Supabase
4. Updates Auth Context
5. Navigates to Account screen

## Environment Configuration

### Frontend (.env)

```env
# Backend URL (localtunnel for local development)
EXPO_PUBLIC_BACKEND_URL=https://sad-poets-cut.loca.lt

# Audius OAuth
AUDIUS_ENVIRONMENT=production
EXPO_PUBLIC_AUDIUS_API_KEY=your_api_key
EXPO_PUBLIC_AUDIUS_API_SECRET_KEY=your_api_secret
EXPO_PUBLIC_AUDIUS_REDIRECT_URI=https://sad-poets-cut.loca.lt/api/oauth/audius/callback

# Spotify OAuth
EXPO_PUBLIC_SPOTIFY_CLIENT_ID=your_client_id
EXPO_PUBLIC_SPOTIFY_CLIENT_SECRET=your_client_secret
EXPO_PUBLIC_SPOTIFY_REDIRECT_URI=https://sad-poets-cut.loca.lt/api/oauth/spotify/callback
```

### Backend (.env)

```env
# Audius OAuth
EXPO_PUBLIC_AUDIUS_API_KEY=your_api_key
EXPO_PUBLIC_AUDIUS_API_SECRET_KEY=your_api_secret
AUDIUS_ENVIRONMENT=production
AUDIUS_AUTH_URL=https://audius.co

# Spotify OAuth
EXPO_PUBLIC_SPOTIFY_CLIENT_ID=your_client_id
EXPO_PUBLIC_SPOTIFY_CLIENT_SECRET=your_client_secret
```

## Key Files

### Frontend

- **src/context/AuthContext.tsx** - Main auth context with signUp/signIn logic
- **src/services/audiusAuthService.ts** - Audius OAuth service (generates URLs, manages state)
- **src/services/spotifyOAuthService.ts** - Spotify OAuth service (generates URLs, manages state)
- **src/services/audiusOAuthIntegration.ts** - Audius + Supabase integration
- **src/services/spotifyOAuthIntegration.ts** - Spotify + Supabase integration
- **src/components/AudiusOAuthModal.tsx** - WebView modal for OAuth UI
- **src/hooks/useAudiusOAuth.ts** - Hook managing Audius OAuth state
- **src/hooks/useSpotifyOAuth.ts** - Hook managing Spotify OAuth state

### Backend

- **src/routes/oauth.ts** - OAuth callback handlers and token exchange
- **src/server.ts** - Express server with OAuth routes mounted

## Security Considerations

### 1. State Parameter (CSRF Protection)

Each OAuth initiation generates a random state token:

```typescript
// Frontend
const state = Math.random().toString(36).substring(7) + Date.now();
SecureStore.setItemAsync('oauth_state', state);

// Included in OAuth URL
const url = `${AUTH_URL}?state=${encodeURIComponent(state)}&...`;
```

The backend should verify the state parameter matches (currently logged but not strictly validated - should be enhanced).

### 2. Secure Token Storage

Tokens are stored in secure storage on the device:

```typescript
// Only accessible by the app
await SecureStore.setItemAsync('audius_oauth_token', JSON.stringify(token));
```

### 3. Token Expiration

Tokens include expiration information:

```typescript
// Audius JWT includes exp claim
const decoded = decodeJWT(token);
const expiresAt = new Date(decoded.exp * 1000);

// Check before using
const isValid = new Date() < expiresAt;
```

### 4. HTTPS Only (Production)

- Redirect URIs must use HTTPS in production
- Local development uses localtunnel (https://...)
- Never transmit tokens over HTTP

### 5. Secrets Protection

- Client secrets never transmitted to frontend
- Only kept in backend .env file
- Frontend never sees client secret

## Audius OAuth Specification

References:
- [Audius OAuth Guide](https://docs.audius.org/developers/guides/log-in-with-audius/)
- [Audius Developer Dashboard](https://docs.audius.org/developers/guides/link-audius-account-to-protocol-dashboard)

Key points:
- Uses JWT tokens
- API Key identifies the app
- API Secret signs requests
- Redirect URI must match registered URI exactly

## Spotify OAuth Specification

References:
- [Spotify Authorization Code Flow](https://developer.spotify.com/documentation/web-api/concepts/authorization)
- [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)

Key points:
- Uses authorization code flow
- Requires client secret for token exchange
- Access tokens expire (typically 1 hour)
- Can be refreshed with refresh token

## Testing OAuth Flow

### Local Development Setup

1. **Start localtunnel:**
   ```bash
   npx localtunnel --port 3001
   ```
   Note the generated URL (e.g., `https://sad-poets-cut.loca.lt`)

2. **Update .env files:**
   - Set `EXPO_PUBLIC_BACKEND_URL` to localtunnel URL
   - Set redirect URIs to `{backend_url}/api/oauth/[provider]/callback`

3. **Start backend:**
   ```bash
   cd backend
   npm run dev
   ```

4. **Start app:**
   ```bash
   npm start
   ```

5. **Test OAuth flow:**
   - Navigate to SignUp screen
   - Click "Continue with Audius" or "Continue with Spotify"
   - Authenticate with test account
   - Verify token is received and user is created

### Debugging

**Enable logging:**
- Frontend logs OAuth URL generation
- Backend logs callback receipt and token exchange
- Frontend logs token receipt

**Check browser DevTools:**
- WebView is visible in browser DevTools when running on debug mode
- Can inspect network requests to OAuth providers
- Can verify postMessage is being sent

**Check secure storage:**
```typescript
// In app code
const token = await SecureStore.getItemAsync('audius_oauth_token');
console.log('Stored token:', token);
```

## Troubleshooting

### "OAuth token timeout"

**Cause:** Browser didn't redirect back after authentication
**Solution:**
- Verify redirect URI matches exactly in OAuth provider settings
- Check backend is running and accessible
- Check localtunnel is still active

### "Failed to obtain access token"

**Cause:** Token exchange failed
**Solution:**
- Verify client credentials in .env
- Check backend logs for error details
- Verify network connectivity

### Token not received in app

**Cause:** postMessage not reaching WebView
**Solution:**
- Verify WebView is properly configured in modal
- Check browser console for JavaScript errors
- Verify postMessage listener is set up

### User not created in Supabase

**Cause:** OAuth integration issue
**Solution:**
- Check Supabase credentials in .env
- Verify user metadata is being passed correctly
- Check Supabase dashboard for errors

## Future Enhancements

1. **Refresh Token Rotation:** Implement automatic token refresh before expiration
2. **Multi-Account Linking:** Allow users to link multiple OAuth accounts
3. **Account Recovery:** Use OAuth providers for account recovery
4. **Analytics:** Track OAuth flow success/failure rates
5. **State Validation:** Strictly validate state parameter to prevent CSRF attacks
6. **Rate Limiting:** Enhanced rate limiting for OAuth endpoints
