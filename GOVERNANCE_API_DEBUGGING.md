# Governance API Debugging Guide

## Problem
Getting `Error: Failed to fetch proposals` when trying to load governance proposals.

## Solution Steps

### Step 1: Check Console Logs
Rebuild the app with the new logging:
```bash
# In one terminal
cd /Users/casmirpatterson/soundmoneyapp
expo start --clear

# In another terminal, view device logs
# iOS: Run in Xcode console
# Android: adb logcat
```

### Step 2: Look for These Log Messages

**On app startup, you should see:**
```
🏛️ Governance Hook Initialized: {
  API_BASE_URL: "https://wet-stingray-38.loca.lt",
  hasUser: true,
  userId: "your-user-id",
  hasToken: true,
  tokenLength: 450
}
```

**When loading proposals, you should see:**
```
📤 Fetching proposals: {
  url: "https://wet-stingray-38.loca.lt/api/playlists/governance/proposals",
  token: "eyJhbGciOiJIUzI1NiIs...",
  userId: "your-user-id"
}

📥 Fetch response: { status: 200, ok: true }

✅ Proposals fetched: { count: 0 }
```

### Step 3: Diagnose Issues

#### Issue A: No Token
**Log shows:**
```
hasToken: false
token: "NO TOKEN"
```

**Fix:**
1. Make sure you're logged in
2. Check that AuthContext is wrapping the app
3. Verify login completed successfully

#### Issue B: Wrong API URL
**Log shows:**
```
url: "http://localhost:3001/api/playlists/governance/proposals"
```

**Fix:**
1. Check `.env` file: should be `https://wet-stingray-38.loca.lt`
2. Backend must be running on that URL (not localhost:3001)
3. Verify localtunnel is active: `lt --port 3001`

#### Issue C: Network Errors
**Console shows:**
```
❌ Fetch proposals exception: TypeError: Network request failed
```

**Fix:**
1. Check internet connection
2. Verify backend is running: `npm run dev` in backend folder
3. Verify the URL is accessible: `curl https://wet-stingray-38.loca.lt`
4. Check if localtunnel tunnel is still active

#### Issue D: 401 Unauthorized
**Log shows:**
```
📥 Fetch response: { status: 401, ok: false }
❌ HTTP Error: { status: 401, body: "Invalid or expired token" }
```

**Fix:**
1. Token is invalid or expired
2. Sign out and sign back in to get fresh token
3. Check that token is being passed in Authorization header
4. Verify backend auth middleware is correct

#### Issue E: 404 Not Found
**Log shows:**
```
📥 Fetch response: { status: 404, ok: false }
```

**Fix:**
1. API endpoint doesn't exist
2. Verify routes are registered in backend/src/server.ts
3. Check that playlistGovernance routes are imported and mounted
4. Verify the route path is correct

#### Issue F: CORS Error
**Console shows:**
```
TypeError: NetworkError when attempting to fetch resource
```

**Fix:**
1. Backend may not have CORS headers
2. Check backend/src/server.ts for CORS configuration
3. May need to add: `app.use(cors())`
4. Or configure specific origins

### Step 4: Backend Health Check

Run these in your terminal to verify the backend is working:

```bash
# Test if backend is running
curl -v http://localhost:3001/health

# Test governance endpoint without auth (should fail with 401)
curl -v http://localhost:3001/api/playlists/governance/proposals

# Test with a valid token
curl -v http://localhost:3001/api/playlists/governance/proposals \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Step 5: Check Backend Logs

Look at the backend console output when you make requests:
```
# Should see something like:
✅ API Server running on http://localhost:3001
GET /api/playlists/governance/proposals - 200
POST /api/playlists/governance/create-proposal - 201
```

If you see errors, the issue is in the backend implementation.

### Step 6: Verify Route Registration

Check that governance routes are properly registered:

**File**: `backend/src/server.ts`

Should have:
```typescript
import playlistGovernanceRoutes from './routes/playlistGovernance';
import realmsIntegrationRoutes from './routes/realmsIntegration';

// Routes
app.use('/api/playlists/governance', authMiddleware, playlistGovernanceRoutes);
app.use('/api/realms', authMiddleware, realmsIntegrationRoutes);
```

### Common Issues Checklist

- [ ] Backend server is running (`npm run dev` in backend)
- [ ] User is logged in and has a valid token
- [ ] API_BASE_URL in .env is correct (not localhost:3001)
- [ ] Localtunnel is active and URL is accessible
- [ ] Console logs show token is being sent
- [ ] Backend receives the request (check backend logs)
- [ ] Backend returns 200 status, not 401/404/500
- [ ] CORS is properly configured

### Still Having Issues?

1. **Share console logs** - Screenshot or paste the logs from browser/device
2. **Check backend logs** - What does the server print when you try to load?
3. **Test with curl** - Does `curl` to the same endpoint work?
4. **Clear cache** - `expo start --clear` to rebuild
5. **Restart backend** - Stop and restart `npm run dev` in backend

### Real-Time Debugging

You can also add this to any React component to test:

```typescript
import { useAuth } from '../context/AuthContext';

export const DebugComponent = () => {
  const { user } = useAuth();

  return (
    <View>
      <Text>User ID: {user?.id}</Text>
      <Text>Has Token: {user?.token ? 'YES' : 'NO'}</Text>
      <Text>Token Length: {user?.token?.length || 0}</Text>
      <Text>API URL: {process.env.EXPO_PUBLIC_API_BASE_URL}</Text>
    </View>
  );
};
```

---

## Quick Reference

| Error | Cause | Fix |
|-------|-------|-----|
| `Failed to fetch proposals` | Network/API error | Check backend server, URL, network |
| `Invalid or expired token` (401) | Bad or expired token | Sign in again to refresh token |
| `Not found` (404) | Route doesn't exist | Check route registration in server.ts |
| `Network request failed` | Network unreachable | Check backend URL, internet, localtunnel |
| `No token` | User not authenticated | Sign in to the app first |
| `CORS error` | Backend blocked request | Add CORS headers to backend |

---

**Need more help?** Check the console logs first using the steps above - they will tell you exactly where the request is failing.
