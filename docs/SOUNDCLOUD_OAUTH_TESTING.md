# SoundCloud OAuth Testing Guide

Quick start guide for testing the SoundCloud OAuth 2.1 integration with your configured callback URL.

## Checklist Before Testing

- [ ] SoundCloud credentials in `backend/.env`:
  - `SOUNDCLOUD_CLIENT_ID=eVe6sMd2FHF2Nf5AS2CywaCUvW8JQgIB`
  - `SOUNDCLOUD_CLIENT_SECRET=s0BBjPTI8w52q3vTUFuxeAX7Q5xaV8xz`

- [ ] Redirect URI registered in SoundCloud:
  - `https://sound-money-backend.loca.lt/api/oauth/soundcloud/callback`

- [ ] Backend running on localtunnel:
  ```bash
  cd backend
  npx localtunnel --port 8082 --subdomain sound-money-backend
  ```

- [ ] Backend OAuth route active:
  - `/api/oauth/soundcloud/callback` endpoint configured
  - Handles PKCE token exchange
  - Returns success/error HTML

## Test Workflow

### 1. Start Localtunnel (in one terminal)

```bash
cd backend
npx localtunnel --port 8082 --subdomain sound-money-backend
```

Output:
```
your url is: https://sound-money-backend.loca.lt
```

### 2. Start Backend Server (in another terminal)

```bash
cd backend
npm run dev
```

Should show:
```
✅ Backend running on http://localhost:8082
```

### 3. Verify Callback Route is Active

```bash
# Test the callback endpoint
curl "https://sound-money-backend.loca.lt/api/oauth/soundcloud/callback?code=test123"

# Should show error HTML (because code is invalid)
# But confirms the route is active
```

### 4. Initialize OAuth Service in App

```typescript
import { soundcloudOAuthService } from '@/services/soundcloudOAuthService'

soundcloudOAuthService.initialize({
  clientId: process.env.SOUNDCLOUD_CLIENT_ID,
  clientSecret: process.env.SOUNDCLOUD_CLIENT_SECRET,
  redirectUri: 'https://sound-money-backend.loca.lt/api/oauth/soundcloud/callback',
  scopes: ['non-expiring', 'login', 'user:read:private'],
})
```

### 5. Test Login Flow

```typescript
async function testSoundCloudLogin() {
  try {
    // Start OAuth flow
    const token = await soundcloudOAuthService.startOAuthFlow()

    console.log('✅ Login successful!')
    console.log('User:', token.user.username)
    console.log('Token:', token.access_token)

    // Test API call
    const tracks = await soundcloudOAuthService.searchTracks('music')
    console.log('Found', tracks.length, 'tracks')
  } catch (error) {
    console.error('❌ Login failed:', error)
  }
}

// Call from button or test component
testSoundCloudLogin()
```

## Expected Flow

### Success Flow:
1. ✅ Click "Login with SoundCloud"
2. ✅ Browser opens: `https://soundcloud.com/oauth/authorize?...`
3. ✅ User logs in and grants permission
4. ✅ Redirects to: `https://sound-money-backend.loca.lt/api/oauth/soundcloud/callback?code=XXX`
5. ✅ Backend exchanges code for token (using PKCE)
6. ✅ Returns success HTML with spinner
7. ✅ Token posted to WebView
8. ✅ App receives token and closes WebView
9. ✅ User logged in with SoundCloud account

### Error Flow:
1. ❌ User denies permission
2. ❌ Redirects with error: `?error=access_denied`
3. ❌ Backend returns error HTML
4. ❌ App displays error message

## Backend Logs to Monitor

```bash
# Terminal showing backend logs should show:

# When callback is received:
🎵 SoundCloud OAuth Callback received
   Code: ✓ Present
   State: ✓ Present

# When token exchange succeeds:
✅ SoundCloud access token obtained successfully
   Scopes: non-expiring login user:read:private

# When there's an error:
❌ SoundCloud token exchange error: [error message]
```

## Common Test Errors

### Error: Invalid Redirect URI
```
Error: redirect_uri_mismatch
Description: The redirect_uri parameter doesn't match...
```
**Fix**: Verify redirect URI matches exactly in SoundCloud app settings:
- No trailing slash
- Case-sensitive
- HTTPS only (not HTTP)

### Error: Invalid Code
```
Error: invalid_code
Description: Code is invalid or expired
```
**Fix**: Authorization code expires in 10 minutes. Re-start login flow.

### Error: Missing Code Verifier
```
Error: invalid_request
Description: code_verifier missing
```
**Fix**: Backend PKCE handler may need adjustment. Check `soundcloudOAuthService` stores verifier correctly.

### Error: Invalid Client
```
Error: invalid_client
Description: Invalid client_id or client_secret
```
**Fix**: Verify credentials in `backend/.env`:
- Check client ID is correct: `eVe6sMd2FHF2Nf5AS2CywaCUvW8JQgIB`
- Check secret is correct
- No extra spaces or quotes

## Testing Checklist

- [ ] Backend is running on localtunnel
- [ ] OAuth route responds to `/api/oauth/soundcloud/callback`
- [ ] Redirect URI registered in SoundCloud app
- [ ] OAuth service initialized with correct credentials
- [ ] Login button triggers `startOAuthFlow()`
- [ ] Browser opens SoundCloud login page
- [ ] Token exchange succeeds
- [ ] Token received by app
- [ ] API calls work (search tracks, get user info)
- [ ] Logout clears token from secure storage

## API Test Commands

After successful login:

```typescript
// Get current user
const user = soundcloudOAuthService.getCurrentUser()
console.log('User:', user.username, user.followers_count)

// Search tracks
const tracks = await soundcloudOAuthService.searchTracks('electronic')
console.log('Found', tracks.length, 'tracks')

// Get trending
const trending = await soundcloudOAuthService.getTrendingTracks()
console.log('Trending:', trending[0]?.title)

// Like a track
await soundcloudOAuthService.likeTrack(tracks[0].id)
console.log('✅ Liked track')

// Get user tracks
const userTracks = await soundcloudOAuthService.getUserTracks(user.id)
console.log('User has', userTracks.length, 'tracks')
```

## Troubleshooting

### WebView doesn't close after login
**Solution**: Check console logs for token posting errors. Ensure `expo-web-browser` is properly installed.

### Token not persisting after restart
**Solution**: Check `expo-secure-store` permissions. Try manual logout/login.

### API calls fail after login
**Solution**: Verify token is valid with `isTokenValid()` before making calls.

### Redirect loop in browser
**Solution**: Clear browser cache. Verify redirect URI has no extra characters (spaces, slashes, etc).

## Production Testing

When ready for production:

1. Update redirect URI in `backend/.env`:
   ```bash
   SOUNDCLOUD_REDIRECT_URI=https://api.soundmoneyprotocol.xyz/api/oauth/soundcloud/callback
   ```

2. Register new redirect URI in SoundCloud app settings

3. Deploy backend to production

4. Test flow with production domain

## Next Steps

- [ ] Complete OAuth flow testing
- [ ] Integrate SoundCloud login button in UI
- [ ] Add music discovery features
- [ ] Enable SoundCloud creator integration
- [ ] Test on actual Saga device

---

Ready to test? Start with localtunnel and verify the callback endpoint! 🎵
