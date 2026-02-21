# Audius OAuth Integration Guide

## Overview
This guide explains how the Audius OAuth login has been integrated into the SoundMoney app's signup/signin flow.

## What Was Implemented

### 1. **authService.ts Enhancement**
Updated the authentication service to support Audius OAuth:

**New Methods:**
- `authenticateWithAudius()` - Handles Audius OAuth flow
- `verifyAudiusToken(token, apiKey)` - Verifies JWT token with Audius API

**Features:**
- ✅ OAuth 2.0 Token (implicit) flow
- ✅ JWT token verification via Audius API
- ✅ CSRF protection with state parameter
- ✅ Automatic user data mapping from Audius response
- ✅ Fallback to JWT payload if API verification fails
- ✅ Integration with existing secure token storage

### 2. **SignUpScreen.tsx**
Added "Continue with Audius" button with:
- 🎵 Music note emoji icon
- Audius brand color (#CC0000 - Audius red)
- Positioned as first option (music-first platform)
- Consistent with existing social buttons

### 3. **SignInScreen.tsx**
Added "Continue with Audius" button with:
- Same styling as SignUp
- First login option for consistency
- Full OAuth flow support

## Technical Details

### OAuth Flow
```
1. User taps "Continue with Audius" button
2. App launches browser to: https://audius.co/oauth/auth
3. Audius server displays login/permission screen
4. User approves access
5. Audius redirects to app with JWT token in fragment
6. App extracts token from redirect URI
7. App verifies token with Audius API: GET /v1/users/verify_token
8. User data is extracted and stored
9. User is authenticated in SoundMoney
```

### Required Environment Variable

Add to your `.env` file:
```bash
EXPO_PUBLIC_AUDIUS_API_KEY=your_audius_api_key_here
```

**To get your API key:**
1. Visit https://docs.audius.org/developers/guides/log-in-with-audius
2. Register for Audius Developer access
3. Generate an API key
4. Add it to your environment variables

### Token Flow Details

**Audius OAuth Parameters:**
```typescript
{
  api_key: string,           // Your Audius API key
  redirect_uri: string,      // App's redirect URI (auto-generated)
  response_mode: 'fragment', // Token in URL fragment
  state: string,             // CSRF protection token
  scope: 'read'             // OAuth scope
}
```

**Token Response:**
Audius returns a JWT token containing:
```json
{
  "sub": "user_id",
  "email": "user@example.com",
  "name": "User Name",
  "handle": "audius_handle",
  "profilePicture": "image_url",
  "verified": true,
  "apiKey": "user_api_key",
  "iat": 1234567890
}
```

### User Data Mapping

Audius OAuth data is mapped to SoundMoney user format:
```typescript
{
  id: string;              // From Audius user_id or JWT sub
  email: string;           // From Audius email
  name: string;            // From Audius name or handle
  avatar?: string;         // From Audius profile_picture
  provider: 'audius';      // Provider identifier
}
```

## Integration with Existing Auth Flow

### AuthContext.ts
The existing AuthContext already supports provider-based authentication:

```typescript
// In signIn or signUp methods
const result = await authService.authenticateWithProvider(method);
// method = 'audius' | 'spotify' | 'apple' | etc.
```

### How It Works
1. User taps "Continue with Audius" button
2. `handleSocialSignIn('audius')` or `handleSocialSignUp('audius')` is called
3. `onSignIn('audius')` or `onSignUp('audius')` invokes AuthContext
4. AuthContext calls `authService.authenticateWithProvider('audius')`
5. Service detects 'audius' provider and calls `authenticateWithAudius()`
6. OAuth flow completes and returns authenticated user
7. AuthContext stores user and token
8. Navigation updates to authenticated state

## Setup Instructions

### 1. Get Audius API Key
```bash
# Visit https://docs.audius.org/developers/guides/log-in-with-audius
# Click "Create an Application"
# Fill in application details
# Copy your API key
```

### 2. Add Environment Variable
```bash
# In your .env file:
EXPO_PUBLIC_AUDIUS_API_KEY=your_api_key_here

# Example:
EXPO_PUBLIC_AUDIUS_API_KEY=abc123def456ghi789jkl
```

### 3. Reload App
```bash
# If using Expo:
expo start --clear

# Or rebuild if necessary:
expo prebuild --clean
eas build --platform ios --profile development
```

### 4. Test Login
1. Open the app
2. Navigate to Sign Up or Sign In
3. Tap "Continue with Audius" button
4. Follow Audius login flow
5. Grant permissions
6. Return to app authenticated

## File Structure

```
src/
├── services/
│   └── authService.ts              # ✅ Updated with Audius OAuth
├── screens/
│   ├── SignUpScreen.tsx            # ✅ Added Audius button
│   └── SignInScreen.tsx            # ✅ Added Audius button
├── context/
│   └── AuthContext.tsx             # No changes needed
└── navigation/
    ├── RootNavigator.tsx           # No changes needed
    └── OnboardingNavigator.tsx     # No changes needed
```

## Features

### ✅ Implemented
- OAuth 2.0 Token flow with Audius
- JWT token verification
- CSRF protection with state parameter
- Secure token storage
- User data extraction and mapping
- Error handling and fallbacks
- Integration with existing auth system
- Support for both sign up and sign in
- Consistent UI with other social providers

### 🔄 Future Enhancements
- [ ] Direct Audius profile data retrieval (beyond JWT)
- [ ] Audius artist verification badge
- [ ] Access to Audius artist coins through user account
- [ ] Audius content discovery integration
- [ ] Link existing account with Audius
- [ ] Social features (follow, collaborate with other Audius users)

## Troubleshooting

### "Audius API key not configured"
**Solution:** Add `EXPO_PUBLIC_AUDIUS_API_KEY` to your `.env` file

```bash
EXPO_PUBLIC_AUDIUS_API_KEY=your_key_here
```

### Token verification fails
**Solution:** Verify your API key is correct and has OAuth permissions enabled

```bash
# In Audius dashboard, check:
1. API key is active
2. OAuth login is enabled
3. Redirect URI matches your app's URI
```

### No token received from Audius
**Solution:** Check browser console for Audius auth errors

```bash
# Common causes:
1. Invalid API key
2. Redirect URI mismatch
3. User declined permissions
4. Audius service down
```

### User data not being saved
**Solution:** Check that token verification succeeds

```typescript
// In authService.ts, verifyAudiusToken() should:
1. Decode JWT successfully
2. Make API call to /v1/users/verify_token
3. Return user object
```

## Testing

### Test Audius Login (Sign Up)
```
1. Tap "Sign Up" on Welcome screen
2. Tap "Continue with Audius"
3. Log in with Audius account
4. Grant permissions
5. Should redirect to app with user logged in
```

### Test Audius Login (Sign In)
```
1. Tap "Sign In" on Welcome screen
2. Tap "Continue with Audius"
3. Log in with Audius account
4. Grant permissions
5. Should redirect to app with user logged in
```

### Test with Invalid Token
```
1. Intercept network request in browser dev tools
2. Modify JWT token to invalid value
3. Verify error handling catches it
4. App should show error alert
```

## Security Considerations

### ✅ Security Measures Implemented
- **CSRF Protection:** State parameter included in OAuth flow
- **Token Storage:** JWT stored securely using expo-secure-store
- **Token Verification:** JWT verified with Audius API endpoint
- **Fragment Response:** Token in URL fragment (not query string) prevents logging

### Best Practices
1. **Keep API Key Secure:** Never commit to version control
2. **Use Environment Variables:** Always use `.env` for secrets
3. **Verify Tokens:** Always verify tokens with Audius API
4. **Use HTTPS:** Ensure redirect URI uses HTTPS in production
5. **Rotate Keys Regularly:** Rotate API keys annually

## API References

- **Audius OAuth Guide:** https://docs.audius.org/developers/guides/log-in-with-audius
- **Audius API Documentation:** https://docs.audius.org/
- **OAuth 2.0 Spec:** https://oauth.net/2/
- **JWT Specification:** https://jwt.io/

## Code Examples

### Basic Sign In with Audius
```typescript
import { useAuth } from './context/AuthContext';

export const SignInExample = () => {
  const { signIn, isLoading } = useAuth();

  const handleAudiusSignIn = async () => {
    try {
      await signIn('audius');
      // User is now authenticated
      // Navigation will automatically update
    } catch (error) {
      console.error('Sign in failed:', error);
    }
  };

  return (
    <TouchableOpacity onPress={handleAudiusSignIn} disabled={isLoading}>
      <Text>Sign In with Audius</Text>
    </TouchableOpacity>
  );
};
```

### Access Current User
```typescript
import { useAuth } from './context/AuthContext';

export const UserProfile = () => {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Text>Not logged in</Text>;
  }

  return (
    <View>
      <Text>Name: {user?.name}</Text>
      <Text>Email: {user?.email}</Text>
      <Text>Provider: {user?.provider}</Text>
    </View>
  );
};
```

## Changelog

### Version 1.0 - Initial Release
- ✅ Audius OAuth 2.0 implementation
- ✅ JWT token verification
- ✅ SignUp integration
- ✅ SignIn integration
- ✅ Environment configuration
- ✅ Error handling

## Support

For issues or questions:
1. Check troubleshooting section above
2. Review Audius documentation: https://docs.audius.org/
3. Check app console logs for error details
4. Verify `.env` configuration

---

**Status:** Ready for Testing ✅
**Last Updated:** 2026-02-20
**Dependencies:** expo-auth-session, expo-secure-store, fetch API
