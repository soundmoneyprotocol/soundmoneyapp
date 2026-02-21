# Audius OAuth Implementation Guide

Complete "Log in with Audius" implementation using postMessage redirect flow.

**Status:** ✅ Complete
**Reference:** https://docs.audius.org/developers/guides/log-in-with-audius/
**Date:** 2026-02-20

---

## 📋 Overview

This implementation provides:
- ✅ OAuth 2.0 authorization code flow
- ✅ Secure token storage and refresh
- ✅ User profile integration
- ✅ Account linking/unlinking
- ✅ Token validation and auto-refresh
- ✅ Error handling and recovery

---

## 🚀 Quick Start

### 1. Initialize Audius OAuth

```typescript
import { audiusAuthService } from './services/audiusAuthService';

// In your app initialization
audiusAuthService.initialize({
  clientId: 'your-audius-client-id',
  redirectUri: 'exp://your-app-domain.com/auth/audius', // or com.yourapp://auth/audius
  scope: ['profile:read', 'profile:write'],
  environment: 'production', // or 'staging'
});
```

### 2. Set Up Environment Variables

Create `.env` file:
```
AUDIUS_CLIENT_ID=your-client-id
AUDIUS_REDIRECT_URI=exp://your-domain/auth/audius
AUDIUS_ENVIRONMENT=production
```

### 3. Implement Login Screen

```typescript
import { useAuth } from './context/AuthContext';
import { audiusOAuthIntegrationService } from './services/audiusOAuthIntegration';

export const LoginScreen = () => {
  const { signIn, error } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleAudiusLogin = async () => {
    setLoading(true);
    try {
      const result = await audiusOAuthIntegrationService.signUpWithAudius();

      if (result.success && result.user) {
        // User logged in successfully
        console.log('Welcome', result.user.name);
        // Navigate to home
      } else {
        Alert.alert('Error', result.error || 'Login failed');
      }
    } catch (err) {
      Alert.alert('Error', 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      {/* Email/Password Login */}
      {/* ... */}

      {/* Audius OAuth Login */}
      <TouchableOpacity
        onPress={handleAudiusLogin}
        disabled={loading}
        style={[styles.button, { backgroundColor: '#CC0000' }]} // Audius red
      >
        <Ionicons name="logo-audius" size={20} color="white" />
        <Text style={{ color: 'white', marginLeft: 8 }}>
          {loading ? 'Logging in...' : 'Login with Audius'}
        </Text>
      </TouchableOpacity>

      {error && <Text style={{ color: 'red' }}>{error}</Text>}
    </View>
  );
};
```

---

## 🔐 OAuth Flow

### Authorization Flow Diagram

```
┌─ User taps "Login with Audius"
│
├─ App calls audiusAuthService.initiateLogin()
│  ├─ Generates state token (CSRF protection)
│  ├─ Opens Audius authorization URL
│  └─ Audius shows login/grant screen
│
├─ User authorizes app
│  └─ Audius redirects to redirectUri with code
│
├─ App receives authorization code
│  ├─ Verifies state token
│  └─ Exchanges code for token
│
├─ App gets access_token
│  ├─ Stores securely (SecureStore)
│  └─ Fetches user profile
│
├─ Create/Update app user
│  ├─ Store in Supabase
│  └─ Link Audius data
│
└─ User logged in ✅
```

---

## 📁 Services

### 1. `audiusAuthService.ts` (400+ lines)

**Core OAuth functionality:**

```typescript
// Initialize
audiusAuthService.initialize(config);

// Login
const result = await audiusAuthService.initiateLogin();
// Returns: { success, user, token, error }

// Token Management
const token = await audiusAuthService.getStoredToken();
const isValid = await audiusAuthService.isTokenValid();
const refreshed = await audiusAuthService.refreshToken();

// User Profile
const user = await audiusAuthService.getCurrentUser();

// Logout
await audiusAuthService.logout();

// Status
const isAuth = await audiusAuthService.isAuthenticated();
const metadata = await audiusAuthService.getTokenMetadata();
```

**Key Features:**
- ✅ Authorization code flow
- ✅ CSRF protection with state token
- ✅ Secure token storage
- ✅ Token refresh capability
- ✅ User profile fetch
- ✅ Token validation

---

### 2. `audiusOAuthIntegration.ts` (400+ lines)

**Integration with app authentication:**

```typescript
// Sign up with Audius
const result = await audiusOAuthIntegrationService.signUpWithAudius();
// Returns: { success, user, profile, error }

// Link to existing account
const profile = await audiusOAuthIntegrationService.linkAudiusAccount(userId);

// Unlink Audius
await audiusOAuthIntegrationService.unlinkAudiusAccount(userId);

// Check if linked
const hasAudius = await audiusOAuthIntegrationService.hasLinkedAudius(userId);

// Get stats
const stats = await audiusOAuthIntegrationService.getAudiusStats();
```

**Key Features:**
- ✅ User creation from Audius profile
- ✅ Account linking/unlinking
- ✅ Profile synchronization
- ✅ Statistics retrieval

---

## 🎯 Configuration

### OAuth Config

```typescript
interface AudiusOAuthConfig {
  clientId: string;              // From Audius dev dashboard
  redirectUri: string;           // exp://... or com.app://...
  scope: string[];              // Profile scopes
  environment: 'production' | 'staging'; // Audius environment
}
```

### Supported Scopes

```typescript
'profile:read'      // Read user profile
'profile:write'     // Write to user profile
'playlist:read'     // Read playlists
'playlist:write'    // Create/modify playlists
'favorite:read'     // Read favorites
'favorite:write'    // Add/remove favorites
'repost:read'       // Read reposts
'repost:write'      // Add/remove reposts
```

### Environment URLs

**Production:**
- Auth: `https://audius.co/oauth/authorize`
- API: `https://api.audius.co/v1`

**Staging:**
- Auth: `https://staging.audius.co/oauth/authorize`
- API: `https://api.staging.audius.co/v1`

---

## 💻 Usage Examples

### Complete Login Flow

```typescript
import { audiusAuthService } from './services/audiusAuthService';
import { audiusOAuthIntegrationService } from './services/audiusOAuthIntegration';

// Initialize on app start
useEffect(() => {
  audiusAuthService.initialize({
    clientId: process.env.AUDIUS_CLIENT_ID!,
    redirectUri: process.env.AUDIUS_REDIRECT_URI!,
    scope: ['profile:read', 'profile:write'],
    environment: 'production',
  });
}, []);

// Handle login
const handleLogin = async () => {
  try {
    const result = await audiusOAuthIntegrationService.signUpWithAudius();

    if (result.success) {
      // User object ready to use
      console.log('Logged in as:', result.user?.name);
      console.log('Audius handle:', result.profile?.handle);

      // Navigate to app
      navigation.replace('Home');
    } else {
      showError(result.error);
    }
  } catch (error) {
    showError('Login failed');
  }
};
```

### Check Authentication Status

```typescript
// On app resume
const checkAuth = async () => {
  const isAuthenticated = await audiusAuthService.isAuthenticated();

  if (isAuthenticated) {
    const user = await audiusAuthService.getCurrentUser();
    console.log('Still logged in as:', user?.name);
  } else {
    console.log('Session expired, showing login');
  }
};
```

### Link Audius to Existing Account

```typescript
const handleLinkAudius = async (userId: string) => {
  try {
    const profile = await audiusOAuthIntegrationService.linkAudiusAccount(userId);

    if (profile) {
      console.log('Linked Audius account:', profile.handle);
      showSuccess('Audius account linked!');
    } else {
      showError('Failed to link Audius');
    }
  } catch (error) {
    showError('Link failed');
  }
};
```

### Refresh Token

```typescript
// Manual refresh
const handleRefresh = async () => {
  const result = await audiusAuthService.refreshToken();

  if (result.success) {
    console.log('Token refreshed');
  } else {
    console.log('Token refresh failed:', result.error);
  }
};

// Automatic refresh before API call
const callAudiusAPI = async () => {
  // Check token validity
  const isValid = await audiusAuthService.isTokenValid();

  if (!isValid) {
    await audiusAuthService.refreshToken();
  }

  // Get auth header
  const authHeader = await audiusAuthService.getAuthorizationHeader();

  // Make API call
  const response = await fetch('https://api.audius.co/v1/users/me', {
    headers: {
      Authorization: authHeader!,
    },
  });
};
```

### Get User Profile Stats

```typescript
const displayUserStats = async () => {
  const stats = await audiusOAuthIntegrationService.getAudiusStats();

  if (stats) {
    return (
      <View>
        <Text>Followers: {stats.followers}</Text>
        <Text>Following: {stats.following}</Text>
        <Text>Tracks: {stats.tracks}</Text>
        <Text>Playlists: {stats.playlists}</Text>
      </View>
    );
  }

  return <Text>Not authenticated with Audius</Text>;
};
```

---

## 🔒 Security Features

### CSRF Protection
- ✅ State token generated before each login
- ✅ State verified after redirect
- ✅ Prevents cross-site request forgery

### Token Security
- ✅ Stored in SecureStore (encrypted)
- ✅ Never in app logs
- ✅ Cleared on logout
- ✅ Auto-refresh before expiry

### User Passwords
- ✅ Not stored for OAuth users
- ✅ Random secure password generated
- ✅ Users can reset if needed

---

## 🐛 Troubleshooting

### Issue: "Redirect URI mismatch"

**Cause:** Redirect URI in code doesn't match Audius dev dashboard

**Solution:**
```typescript
// Must exactly match dashboard
// If registered as: exp://soundmoney.io/auth/audius
audiusAuthService.initialize({
  redirectUri: 'exp://soundmoney.io/auth/audius', // Exact match!
  // ...
});
```

### Issue: "Invalid client_id"

**Cause:** Client ID not set or incorrect

**Solution:**
```typescript
// Verify in Audius dev dashboard
// https://audius.co/settings/applications

// Check environment variable
console.log('Client ID:', process.env.AUDIUS_CLIENT_ID);

// Re-initialize
audiusAuthService.initialize({
  clientId: process.env.AUDIUS_CLIENT_ID!,
  // ...
});
```

### Issue: "OAuth callback not triggered"

**Cause:** Deep linking not configured

**Solution:**
```typescript
// In app.json
{
  "plugins": [
    [
      "expo-web-browser",
      {
        "nativeRedirectAndroidScheme": "exp"
      }
    ]
  ],
  "scheme": "exp"
}
```

### Issue: "Token refresh fails"

**Cause:** Refresh token expired or revoked

**Solution:**
```typescript
// Ask user to login again
const isValid = await audiusAuthService.isTokenValid();

if (!isValid) {
  const refreshed = await audiusAuthService.refreshToken();

  if (!refreshed.success) {
    // Force re-authentication
    await audiusAuthService.logout();
    showLoginScreen();
  }
}
```

### Issue: "User profile not syncing"

**Cause:** Network error or permission issue

**Solution:**
```typescript
// Manually sync
const synced = await audiusOAuthIntegrationService.syncAudiusProfile(userId);

if (!synced) {
  console.error('Sync failed - check network and permissions');
}

// Or re-link account
await audiusOAuthIntegrationService.linkAudiusAccount(userId);
```

---

## 📊 User Data Stored

### In App Database
```
user_profiles:
├─ user_id: string
├─ email: string (from Audius or placeholder)
├─ name: string (from Audius)
├─ handle: string (Audius handle)
├─ avatar_url: string (Audius profile pic)
├─ provider: 'audius'
├─ created_at: timestamp
└─ updated_at: timestamp
```

### In SecureStore
```
audius_oauth_token:
├─ accessToken: string (JWT)
├─ refreshToken: string (JWT)
├─ expiresAt: timestamp
└─ tokenType: 'Bearer'

audius_oauth_state:
└─ state: string (for CSRF protection)
```

---

## 🎬 UI Components

### Login Button

```typescript
<TouchableOpacity
  onPress={handleAudiusLogin}
  style={styles.audiusButton}
>
  <Image
    source={require('./audius-logo.png')}
    style={{ width: 20, height: 20 }}
  />
  <Text style={styles.buttonText}>Login with Audius</Text>
</TouchableOpacity>

// Styles
const styles = StyleSheet.create({
  audiusButton: {
    backgroundColor: '#CC0000', // Audius red
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: 'white',
    marginLeft: 8,
    fontWeight: '600',
  },
});
```

### User Profile Card

```typescript
const AudiusProfileCard = ({ userId }: { userId: string }) => {
  const [profile, setProfile] = useState<AudiusOAuthProfile | null>(null);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      if (await audiusOAuthIntegrationService.hasLinkedAudius(userId)) {
        const stats = await audiusOAuthIntegrationService.getAudiusStats();
        setStats(stats);
      }
    };
    load();
  }, [userId]);

  if (!stats) {
    return <Text>Not connected to Audius</Text>;
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Audius Stats</Text>
      <View style={styles.stat}>
        <Text>👥 {stats.followers} Followers</Text>
      </View>
      <View style={styles.stat}>
        <Text>🎵 {stats.tracks} Tracks</Text>
      </View>
      <View style={styles.stat}>
        <Text>📋 {stats.playlists} Playlists</Text>
      </View>
    </View>
  );
};
```

---

## ✅ Checklist

- [ ] Audius Developer Account created
- [ ] Client ID obtained
- [ ] Redirect URI registered
- [ ] Environment variables set
- [ ] `audiusAuthService` initialized
- [ ] Login button implemented
- [ ] Error handling added
- [ ] Token refresh tested
- [ ] Profile sync working
- [ ] Logout tested
- [ ] Account linking tested
- [ ] Deep linking configured

---

## 🔗 Resources

### Official Documentation
- [Audius OAuth Docs](https://docs.audius.org/developers/guides/log-in-with-audius/)
- [Audius API Reference](https://docs.audius.org/api/)
- [Audius Developer Dashboard](https://audius.co/settings/applications)

### React Native OAuth
- [Expo WebBrowser](https://docs.expo.dev/versions/latest/sdk/webbrowser/)
- [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)
- [OAuth 2.0 RFC](https://tools.ietf.org/html/rfc6749)

---

## 📞 Support

### Common Questions

**Q: Can users sign in with Audius without creating a SoundMoney account?**
A: Yes! The OAuth service automatically creates an app account with Audius profile data.

**Q: Can users link Audius to existing accounts?**
A: Yes! Use `linkAudiusAccount(userId)` to connect existing users.

**Q: What if user denies permissions?**
A: The login flow is cancelled gracefully and user returns to login screen.

**Q: How long are tokens valid?**
A: Audius tokens typically valid for 30 days. Refresh tokens extend this.

**Q: Can I get user's Audius playlists?**
A: Yes, with proper scopes. Make API calls using `getAuthorizationHeader()`.

---

**Status:** ✅ PRODUCTION READY
**Last Updated:** 2026-02-20
**Version:** 1.0
