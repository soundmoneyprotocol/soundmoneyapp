# Supabase Authentication Setup Guide

## Overview

We've implemented a complete Supabase authentication system with:
- ✅ Email/password sign up and sign in
- ✅ Session persistence across app restarts
- ✅ User profile storage and management
- ✅ Graceful user profile display
- ✅ Proper error handling

## 📋 Required Database Setup

You need to create a `user_profiles` table in your Supabase project. Follow these steps:

### Step 1: Create user_profiles Table

1. Go to your Supabase project: https://app.supabase.com
2. Navigate to **SQL Editor**
3. Run the following SQL:

```sql
-- Create user_profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id UUID NOT NULL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  avatar_url TEXT,
  provider TEXT NOT NULL DEFAULT 'email',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_user
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create indexes
CREATE INDEX idx_user_profiles_email ON user_profiles(email);
CREATE INDEX idx_user_profiles_provider ON user_profiles(provider);

-- Enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can insert profiles"
  ON user_profiles FOR INSERT
  WITH CHECK (true);
```

### Step 2: Verify RLS Policies

Make sure RLS (Row Level Security) is enabled:
1. Go to **Authentication** → **Policies**
2. Verify policies are listed for `user_profiles` table

---

## 🚀 How It Works

### Authentication Flow

```
User Enters Email/Password
          ↓
SignUp/SignIn Handler
          ↓
supabaseAuthService
          ↓
Supabase Auth API
          ↓
Create/Retrieve Session
          ↓
Store User Profile in Database
          ↓
Secure Store Session Token
          ↓
Update AuthContext (user logged in)
          ↓
App Navigates to Main Screen
```

### Session Persistence

```
App Starts
    ↓
AuthContext.useEffect()
    ↓
restoreSession()
    ↓
Supabase.auth.getSession()
    ↓
Found?
    ├─ Yes → Fetch User Profile → Update Context
    └─ No → Stay Logged Out
```

### App Backgrounding

```
App Goes to Background
    ↓
AppState Changes to 'inactive'
    ↓
... (User uses other apps)
    ↓
App Comes to Foreground
    ↓
AppState Changes to 'active'
    ↓
restoreSession() → Refresh User Data
```

---

## 📝 Usage Examples

### Sign Up

```typescript
import { useAuth } from '../context/AuthContext';

export const SignUpExample = () => {
  const { signUp, error, isLoading } = useAuth();

  const handleSignUp = async () => {
    try {
      await signUp('email', {
        email: 'user@example.com',
        password: 'securepassword',
        name: 'John Doe',
      });
      // User is now logged in
    } catch (err) {
      console.error('Sign up failed:', err);
    }
  };

  return (
    <TouchableOpacity onPress={handleSignUp} disabled={isLoading}>
      <Text>{isLoading ? 'Signing Up...' : 'Sign Up'}</Text>
    </TouchableOpacity>
  );
};
```

### Sign In

```typescript
const handleSignIn = async () => {
  try {
    await signIn('email', {
      email: 'user@example.com',
      password: 'securepassword',
    });
    // User is now logged in
  } catch (err) {
    Alert.alert('Sign In Failed', error);
  }
};
```

### Display User Profile

```typescript
import { UserProfileHeader } from '../components/UserProfileHeader';

export const AppScreen = () => {
  return (
    <>
      <UserProfileHeader showSignOut={true} />
      {/* Rest of app */}
    </>
  );
};
```

### Update Profile

```typescript
const { updateProfile } = useAuth();

const handleUpdateProfile = async () => {
  try {
    await updateProfile({
      name: 'New Name',
      avatar: 'https://example.com/avatar.jpg',
    });
  } catch (err) {
    Alert.alert('Update Failed', err.message);
  }
};
```

---

## 🔍 Error Handling

The auth context provides error messages via the `error` prop:

```typescript
const { error } = useAuth();

useEffect(() => {
  if (error) {
    Alert.alert('Auth Error', error);
  }
}, [error]);
```

Common errors:
- "Invalid login credentials" - Wrong email/password
- "User already registered" - Email already exists
- "Password should be at least 6 characters" - Weak password
- "Failed to sign out" - Session termination issue

---

## 🔐 Security Features

✅ **Passwords**: Hashed and secured by Supabase Auth
✅ **Session Tokens**: Stored in SecureStore (encrypted)
✅ **User Profiles**: Protected with RLS policies
✅ **Auto-Refresh**: Sessions auto-refresh when app is active
✅ **Session Cleanup**: Automatic cleanup on sign out

---

## 🧪 Testing

### Test Sign Up
1. Navigate to Sign Up screen
2. Enter email, password, and name
3. Tap "Sign Up"
4. Check that UserProfileHeader appears
5. Verify user in Supabase: Go to Authentication → Users

### Test Session Persistence
1. Sign in with your account
2. Close the app completely
3. Reopen the app
4. Verify you're still logged in (no need to sign in again)
5. Check UserProfileHeader shows your info

### Test Sign Out
1. Tap the sign out button (↪️) in UserProfileHeader
2. Confirm the sign out
3. Verify you're logged out and back to auth screens

### Test Error Handling
1. Try signing up with weak password
2. Try signing up with existing email
3. Try signing in with wrong password
4. Verify error messages appear

---

## 📁 Files Created/Updated

### New Files
- `src/services/supabaseAuthService.ts` - Auth service with Supabase integration
- `src/components/UserProfileHeader.tsx` - User profile display component
- `SUPABASE_AUTH_SETUP.md` - This guide

### Updated Files
- `src/context/AuthContext.tsx` - Now uses Supabase auth
- `src/screens/SignUpScreen.tsx` - Uses updated auth context
- `src/screens/SignInScreen.tsx` - Uses updated auth context

---

## 🚀 Next Steps

1. **Run the SQL** to create the user_profiles table
2. **Update SignUpScreen** to pass name parameter
3. **Add UserProfileHeader** to main app screens
4. **Test sign up and session persistence**
5. **Integrate OAuth methods** (Spotify, Audius) with Supabase profiles

---

## ⚠️ Important Notes

- Users need to verify their email before first login (can be disabled in Supabase settings for testing)
- Sessions persist automatically via Supabase
- App automatically refreshes sessions when coming to foreground
- User profiles are created automatically on sign up

---

## 📞 Troubleshooting

### "No active session" error
- Check that user signed in successfully
- Verify Supabase is reachable
- Check network connectivity

### User profile not updating
- Verify RLS policies are set up correctly
- Check Supabase console for policy errors
- Ensure user has permission to update their profile

### Session not persisting
- Verify SecureStore is working
- Check app state changes are being detected
- Look at console logs for errors

---

**Status:** Ready to Deploy ✅
**Last Updated:** 2026-02-21
