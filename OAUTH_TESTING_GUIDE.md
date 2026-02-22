# OAuth Implementation - Testing Guide

## What Was Implemented

### Backend Changes
1. **New OAuth Routes** (`src/routes/oauth.ts`)
   - `GET /api/oauth/audius/callback` - Handles Audius OAuth callbacks
   - `GET /api/oauth/spotify/callback` - Handles Spotify OAuth callbacks
   - Both endpoints:
     - Receive authorization codes from OAuth providers
     - Exchange codes for access tokens
     - Return HTML that posts tokens to WebView via postMessage

2. **Backend Server Update** (`src/server.ts`)
   - Mounted OAuth routes at `/api/oauth`
   - OAuth routes are public (no authentication required)
   - Added to server startup log

3. **Backend Configuration** (`backend/.env`)
   - Added Audius API credentials
   - Added Spotify credentials
   - Added Audius environment configuration

### Frontend Changes
1. **Auth Context Update** (`src/context/AuthContext.tsx`)
   - Updated to use `EXPO_PUBLIC_BACKEND_URL` environment variable
   - Redirect URIs now point to backend OAuth callback handlers:
     - Audius: `{backend_url}/api/oauth/audius/callback`
     - Spotify: `{backend_url}/api/oauth/spotify/callback`
   - Added console logs for debugging

2. **Frontend Configuration** (`.env`)
   - Updated redirect URIs to point to backend callbacks
   - Added `EXPO_PUBLIC_BACKEND_URL` configuration
   - All OAuth credentials configured

### Documentation
1. **OAUTH_IMPLEMENTATION.md** - Comprehensive OAuth implementation guide
2. **OAUTH_TESTING_GUIDE.md** - This file

## Testing Steps

### Prerequisites
- Backend running on localhost:3001
- Localtunnel active and accessible
- App running on emulator/device or Expo Go

### Step 1: Set Up Localtunnel

```bash
# Terminal 1: Start localtunnel
npx localtunnel --port 3001

# You should see:
# your url is: https://sad-poets-cut.loca.lt
```

**Important:** If you get a different URL, update:
- `EXPO_PUBLIC_BACKEND_URL` in `.env`
- Redirect URIs in `.env`
- Register new redirect URIs in Audius/Spotify dashboards

### Step 2: Start Backend

```bash
# Terminal 2: Start backend
cd backend
npm run dev

# You should see:
# 🚀 SoundMoney Backend API Server Started
# 🎵 OAuth:      http://localhost:3001/api/oauth
```

### Step 3: Start Frontend

```bash
# Terminal 3: Start Expo
npm start

# Select platform (iOS, Android, or Expo Go)
```

### Step 4: Test Audius OAuth

1. Navigate to SignUp screen
2. Click "🎵 Continue with Audius" button
3. A WebView modal should open showing Audius login
4. Log in with your Audius account (or create a test account)
5. You should see:
   - Backend logs: "🎵 Audius OAuth Callback received"
   - Backend logs: "✅ Audius JWT token obtained successfully"
   - Frontend logs: "✅ Token received in hook"
   - Spinner page: "Authentication Successful - Completing audius sign in..."
   - Modal closes automatically
   - User account created (should navigate to Account screen)

### Step 5: Test Spotify OAuth

1. Navigate to SignUp screen
2. Click "🎵 Continue with Spotify" button
3. A WebView modal should open showing Spotify login
4. Log in with your Spotify account
5. You should see:
   - Backend logs: "🎵 Spotify OAuth Callback received"
   - Backend logs: "✅ Spotify access token obtained successfully"
   - Frontend logs: "✅ Token received in hook"
   - Spinner page: "Authentication Successful - Completing spotify sign in..."
   - Modal closes automatically
   - User account created (should navigate to Account screen)

## Expected Console Output

### Backend (on successful Audius auth)
```
🎵 Audius OAuth Callback received
   Code: ✓ Present
   State: ✓ Present
🔍 Processing Audius token...
✅ Audius JWT token obtained successfully
   User: DJBenitoBZY (@djbenitobzy)
```

### Frontend (on token reception)
```
✅ Token received in hook
🎵 Starting Audius OAuth sign up...
✅ User signed up with Audius OAuth
   Name: DJ Benitobzy
```

## Troubleshooting

### Issue: "OAuth token timeout"
**Symptoms:** Modal stays open, nothing happens after login

**Causes:**
1. Redirect URI doesn't match (typo or different localtunnel URL)
2. Backend not running or not accessible
3. Localtunnel tunnel closed

**Solutions:**
- Check localtunnel is still active (window still running)
- Verify backend is running: `curl http://localhost:3001/health`
- Verify backend is accessible from web: `curl https://sad-poets-cut.loca.lt/health`
- Check redirect URIs in `.env` match localtunnel URL

### Issue: "Server error - Failed to obtain access token"
**Symptoms:** Spinner page shows error

**Causes:**
1. API credentials wrong in `.env`
2. Redirect URI mismatch with provider settings
3. Network/connectivity issue

**Solutions:**
- Verify `EXPO_PUBLIC_AUDIUS_API_KEY` is correct in both app and backend `.env`
- Verify `EXPO_PUBLIC_AUDIUS_API_SECRET_KEY` is correct
- Check backend error logs for details

### Issue: Token received but user not created
**Symptoms:** Modal closes but app doesn't navigate to Account screen

**Causes:**
1. Supabase credentials issue
2. User creation failed silently
3. Navigation function not working

**Solutions:**
- Check Supabase dashboard for new user records
- Check browser console for JavaScript errors
- Check Audius/Spotify profile fetching logs

### Issue: WebView modal won't open
**Symptoms:** Click button but nothing happens

**Causes:**
1. OAuth URL not generated (service not initialized)
2. WebView component issue
3. Modal state not toggling

**Solutions:**
- Check console for "Failed to get OAuth URL" errors
- Verify `AuthContext.tsx` initialization logs show "✅ Audius OAuth initialized"
- Check app logs don't show any critical errors

## Monitoring OAuth Requests

### Backend - Check OAuth callback logs
```bash
# In running backend terminal, watch for:
grep -i "oauth callback" <log_file>
```

### Frontend - Check token reception
```bash
# In Expo console, watch for:
grep -i "token received" <log_output>
```

### Network - Monitor requests
1. Browser DevTools (when WebView opens a browser tab)
2. Proxy debugger (Charles, Fiddler)
3. Check OAuth provider's logs/dashboard

## Security Checklist

- [ ] Redirect URIs are HTTPS only (even in local dev with localtunnel)
- [ ] API keys are not committed to git (only in .env)
- [ ] State tokens are being generated and stored
- [ ] Tokens are stored in secure storage (SecureStore)
- [ ] Tokens expire appropriately
- [ ] Client secrets are only in backend .env, never in app

## Next Steps

After successful OAuth testing:

1. **Multi-Account Linking**
   - Allow users to link multiple OAuth accounts
   - Enhance the Supabase user metadata

2. **Token Refresh**
   - Implement automatic token refresh before expiration
   - Handle refresh token flow for Spotify

3. **Production Deployment**
   - Use production localtunnel URL (not local)
   - Register redirect URIs with Audius and Spotify
   - Update environment variables

4. **Error Handling**
   - Better error messages to users
   - Error recovery options
   - Retry mechanisms

5. **Analytics**
   - Track OAuth flow completion rates
   - Monitor error rates
   - Track which providers are most used

## Testing Checklist

- [ ] Localtunnel running and accessible
- [ ] Backend running and OAuth logs working
- [ ] Frontend .env configured with backend URL
- [ ] Audius OAuth flow completes end-to-end
- [ ] Spotify OAuth flow completes end-to-end
- [ ] User is created in Supabase after OAuth
- [ ] Token is stored securely in app
- [ ] App navigates to Account screen after OAuth
- [ ] Sign out clears OAuth tokens
- [ ] Can sign in again after sign out

## Questions or Issues?

Refer to:
1. `OAUTH_IMPLEMENTATION.md` - Detailed architecture and specifications
2. Backend logs - Check for error messages
3. Browser console - Check for JavaScript errors
4. Supabase dashboard - Check for user creation
5. OAuth provider dashboards - Check registered credentials
