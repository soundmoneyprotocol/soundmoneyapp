# SoundCloud OAuth 2.1 Setup Guide

Complete guide for integrating SoundCloud OAuth 2.1 with PKCE into SoundMoneyApp for music discovery and user authentication.

**Reference**: [SoundCloud API Documentation](https://developers.soundcloud.com/docs/api/guide)

## Overview

SoundCloud OAuth 2.1 requires:
- **PKCE Flow**: `code_challenge` and `code_challenge_method=S256` (required)
- **Exact Redirect URI**: Must match exactly during app setup and authentication
- **Non-expiring Tokens**: SoundCloud provides long-lived tokens
- **Scopes**: Define what your app can access from user accounts

## Prerequisites

### Required
- SoundCloud developer account: https://soundcloud.com/you/apps
- Backend server for OAuth callbacks (localtunnel for development)
- Knowledge of OAuth 2.1 flow

### Optional
- User authentication integration
- Music discovery and search features

## Step 1: Register Your App on SoundCloud

1. **Go to SoundCloud Apps Dashboard**
   - URL: https://soundcloud.com/you/apps
   - Log in with your SoundCloud account

2. **Create New Application**
   - Click "Create a New Application"
   - Fill in application details:
     - Name: `SoundMoney`
     - Description: `Music streaming app with creator monetization`
     - Website URL: `https://soundmoneyprotocol.xyz`
     - Redirect URI (add multiple):
       - Development: `http://localhost:8082/api/oauth/soundcloud/callback`
       - Testing: `https://sound-money-backend.loca.lt/api/oauth/soundcloud/callback`
       - Production: `https://api.soundmoneyprotocol.xyz/api/oauth/soundcloud/callback`
       - Mobile: `soundmoney://oauth/soundcloud/callback` (custom scheme)

3. **Accept Terms**
   - Agree to SoundCloud API terms

4. **Get Credentials**
   - Copy `Client ID`
   - Copy `Client Secret`
   - Note the redirect URIs you registered

## Step 2: Configure Environment Variables

Update `backend/.env` with your credentials:

```bash
# ==========================================
# SOUNDCLOUD OAUTH Configuration
# ==========================================
# Get from: https://soundcloud.com/you/apps
SOUNDCLOUD_CLIENT_ID=eVe6sMd2FHF2Nf5AS2CywaCUvW8JQgIB
SOUNDCLOUD_CLIENT_SECRET=s0BBjPTI8w52q3vTUFuxeAX7Q5xaV8xz

# Redirect URIs - Register ALL these in SoundCloud app settings
SOUNDCLOUD_REDIRECT_URI=http://localhost:8082/api/oauth/soundcloud/callback
SOUNDCLOUD_REDIRECT_URI_PROD=https://api.soundmoneyprotocol.xyz/api/oauth/soundcloud/callback
SOUNDCLOUD_REDIRECT_URI_TUNNEL=https://sound-money-backend.loca.lt/api/oauth/soundcloud/callback
SOUNDCLOUD_REDIRECT_URI_MOBILE=soundmoney://oauth/soundcloud/callback

# PKCE is required by SoundCloud OAuth 2.1
SOUNDCLOUD_USE_PKCE=true
```

## Step 3: Initialize OAuth Service

In your app:

```typescript
import { soundcloudOAuthService } from '@/services/soundcloudOAuthService'

// Initialize service
soundcloudOAuthService.initialize({
  clientId: process.env.SOUNDCLOUD_CLIENT_ID,
  clientSecret: process.env.SOUNDCLOUD_CLIENT_SECRET,
  redirectUri: process.env.SOUNDCLOUD_REDIRECT_URI,
  scopes: ['non-expiring', 'login', 'user:read:private'],
})
```

## Step 4: Implement OAuth Flow

### Start Authentication

```typescript
async function handleSoundCloudLogin() {
  try {
    const token = await soundcloudOAuthService.startOAuthFlow()

    console.log('✅ Authenticated with SoundCloud')
    console.log('User:', token.user.username)

    // User is now authenticated
  } catch (error) {
    console.error('❌ SoundCloud auth failed:', error)
  }
}
```

### Check Authentication Status

```typescript
const token = await soundcloudOAuthService.retrieveStoredToken()

if (token && soundcloudOAuthService.isTokenValid()) {
  console.log('✅ User is logged in:', token.user.username)
  const accessToken = soundcloudOAuthService.getAccessToken()
}
```

### Logout

```typescript
async function handleLogout() {
  await soundcloudOAuthService.logout()
  console.log('✅ Logged out from SoundCloud')
}
```

## Step 5: Use SoundCloud API

### Get User's Tracks

```typescript
const user = soundcloudOAuthService.getCurrentUser()
if (user) {
  const tracks = await soundcloudOAuthService.getUserTracks(user.id)
  console.log('User tracks:', tracks)
}
```

### Search Tracks

```typescript
const results = await soundcloudOAuthService.searchTracks('electronic music')
console.log('Search results:', results)
```

### Get Trending Tracks

```typescript
const trending = await soundcloudOAuthService.getTrendingTracks('electronic')
console.log('Trending tracks:', trending)
```

### Like a Track

```typescript
await soundcloudOAuthService.likeTrack(trackId)
console.log('✅ Track liked')
```

## PKCE Flow Explained

SoundCloud requires PKCE for security:

1. **Generate Verifier** (128 random characters)
2. **Create Challenge** (SHA256 hash of verifier)
3. **Include in Authorization Request**
4. **Include Verifier in Token Exchange**

### Why PKCE?

- Prevents authorization code interception attacks
- Works on mobile and desktop
- Recommended by OAuth 2.1 specification

## Redirect URI Configuration

### Development
```
http://localhost:8082/api/oauth/soundcloud/callback
```

### Production
```
https://api.soundmoneyprotocol.xyz/api/oauth/soundcloud/callback
```

### Mobile Deep Linking
```
soundmoney://oauth/soundcloud/callback
```

## Scopes Reference

| Scope | Purpose |
|-------|---------|
| `non-expiring` | Token doesn't expire |
| `login` | Basic user identification |
| `user:read:private` | Access private user info |
| `user:read:email` | Access user email |

## API Endpoints

- `GET /me` - Current user
- `GET /tracks` - Search/list tracks
- `GET /users/{id}/tracks` - User tracks
- `POST /me/likes/tracks` - Like track
- `GET /playlists` - Search playlists

All endpoints require `oauth_token` parameter.

## Error Handling

```typescript
try {
  const token = await soundcloudOAuthService.startOAuthFlow()
} catch (error) {
  if (error.message.includes('Invalid redirect_uri')) {
    // Check SoundCloud app settings
  } else if (error.message.includes('cancelled')) {
    // User cancelled login
  }
}
```

## Security Best Practices

1. **Secure Storage**: Tokens stored encrypted in device
2. **Token Validation**: Always check `isTokenValid()` before use
3. **Logout**: Clear token when needed
4. **PKCE**: Service handles 128-char verifier + SHA256
5. **Environment Variables**: Never commit credentials

## Testing

```typescript
async function testLogin() {
  const token = await soundcloudOAuthService.startOAuthFlow()
  console.log('User:', token.user.username)

  // Test API calls
  const tracks = await soundcloudOAuthService.searchTracks('music')
  console.log('Found:', tracks.length, 'tracks')
}
```

## Integration with SoundMoney

- **Music Discovery**: Search SoundCloud tracks in browse
- **Creator Integration**: Enable SoundCloud artists to create pools
- **Playlist Sync**: Sync SoundCloud playlists with SoundMoney

## References

- [SoundCloud API Guide](https://developers.soundcloud.com/docs/api/guide)
- [OAuth 2.1 Specification](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1-09)
- [PKCE Explained](https://www.oauth.com/oauth2-servers/pkce/)
- [SoundCloud Apps](https://soundcloud.com/you/apps)

---

Ready to integrate SoundCloud! All redirect URIs must be registered in your SoundCloud app settings.
