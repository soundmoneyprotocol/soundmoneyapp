# OAuth Redirect URI Configuration Guide

## 🚨 **INVALID_CLIENT Error Fix**

Your current development server: `exp://192.168.1.103:8081`

**You need to add these redirect URIs to your social media app configurations:**

---

## 🎵 **Spotify Configuration**

**Go to:** [Spotify Developer Dashboard](https://developer.spotify.com/dashboard/applications)
**App:** Your Spotify app with Client ID: `4aec567679fb42968da4d35408c24557`

**Add this Redirect URI:**
```
https://auth.expo.io/@anonymous/SoundMoneyApp
```

**Note:** Spotify only accepts the Expo-managed redirect URI. Other URLs like `soundmoneyapp://` or `exp://` will be rejected by Spotify's dashboard.

---

## 📧 **Google Configuration**

**Go to:** [Google Cloud Console](https://console.developers.google.com/)
**Project:** Your project with Client ID: `rapchain`

**Add these Authorized Redirect URIs:**
```
exp://192.168.1.103:8081
https://auth.expo.io/@anonymous/SoundMoneyApp
soundmoneyapp://oauth
com.soundmoney.app:/oauth
```

---

## 🍎 **Apple Sign In Configuration**

**Go to:** [Apple Developer Portal](https://developer.apple.com/account/resources/identifiers/list)

**Add these Return URLs:**
```
exp://192.168.1.103:8081
https://auth.expo.io/@anonymous/SoundMoneyApp
soundmoneyapp://oauth
```

---

## 🔊 **SoundCloud Configuration**

**Go to:** [SoundCloud Apps](https://soundcloud.com/you/apps)

**Add these Redirect URIs:**
```
exp://192.168.1.103:8081
soundmoneyapp://oauth
```

---

## 🎬 **TikTok Configuration**

**Go to:** [TikTok Developers](https://developers.tiktok.com/)

**Add these Redirect URIs:**
```
exp://192.168.1.103:8081
soundmoneyapp://oauth
```

---

## 🐦 **Twitter/X Configuration**

**Go to:** [Twitter Developer Portal](https://developer.twitter.com/en/portal/dashboard)

**Add these Callback URLs:**
```
exp://192.168.1.103:8081
soundmoneyapp://oauth
```

---

## 📷 **Instagram Configuration**

**Go to:** [Facebook Developers](https://developers.facebook.com/apps/)

**Add these Valid OAuth Redirect URIs:**
```
exp://192.168.1.103:8081
soundmoneyapp://oauth
```

---

## 🔄 **After Adding Redirect URIs:**

1. **Save** all configurations in each platform
2. **Wait 5-10 minutes** for changes to propagate
3. **Restart** your Expo app
4. **Test** the authentication again

---

## 📱 **Production URLs (for later):**

When you publish your app, also add:
```
https://yourapp.com/oauth/callback
com.soundmoney.app:/oauth
```

---

## 🆘 **Still Getting Errors?**

1. **Check the exact error message** - it might specify which URL is expected
2. **Try refreshing** the Expo development server
3. **Clear Metro cache**: `npx expo start --clear`
4. **Double-check** the Client ID matches what's in your `.env` file