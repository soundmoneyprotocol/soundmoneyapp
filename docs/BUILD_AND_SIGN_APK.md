# Building and Signing APK for Solana Mobile dApp Store

Complete guide for building and signing the SoundMoneyApp Android APK for submission to the Solana Mobile dApp Store.

**Reference**: [Solana Mobile Documentation](https://docs.solanamobile.com/dapp-store/build-and-sign-an-apk)

## Prerequisites

### Required Software
- **Java Development Kit (JDK)**: Version 11 or higher
  - macOS: `brew install openjdk@11`
  - Linux: `apt install openjdk-11-jdk`
  - Windows: Download from oracle.com

- **Android SDK**: (Optional, for local testing)
  - Android Studio includes SDK tools
  - Or download standalone: https://developer.android.com/studio/command-line-tools

- **Node.js & npm**: Version 16+ (already required for app)

- **Expo CLI**: `npm install -g expo-cli`

- **EAS CLI**: `npm install -g eas-cli`

### Project Setup
```sh
# Install dependencies
npm install

# Link EAS to your Expo account (one time)
eas login
```

## Step 1: Create a Signing Keystore

A keystore is a secure file containing your signing key. It's required to sign the APK for distribution.

### Important Notes
- **Unique keystores**: Create separate keystores for different stores:
  - One for Solana Mobile dApp Store
  - One for Google Play Store
  - Do NOT reuse keystores across different stores
- **Security**: Store the keystore file and password securely
- **Backup**: Losing the keystore means you cannot update the app
- **Not in Git**: Never commit keystore files to version control

### Generate Keystore

**Automated (Recommended):**
```bash
chmod +x scripts/create-keystore.sh
./scripts/create-keystore.sh
```

**Manual:**
```bash
keytool -genkey -v \
  -keystore soundmoney.keystore \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10950 \
  -alias soundmoney \
  -dname "CN=SoundMoney Protocol,OU=Engineering,O=SoundMoney,L=Internet,ST=Decentralized,C=US"
```

### Verify Keystore
```bash
keytool -list -v -keystore soundmoney.keystore -alias soundmoney
```

### Store Keystore Securely
```bash
# Add to .gitignore
echo "*.keystore" >> .gitignore

# Back up keystore in secure location
cp soundmoney.keystore ~/secure-backup/soundmoney.keystore

# Protect file permissions
chmod 600 soundmoney.keystore
```

## Step 2: Configure EAS Build

EAS (Expo Application Services) handles the build process and signing.

### Store Keystore in EAS
```bash
eas credentials
```

Follow the prompts:
1. Select platform: **Android**
2. Select credentials context: **soundmoney** (or your app)
3. Choose action: **Upload a new Keystore**
4. Provide keystore file path: `./soundmoney.keystore`
5. Provide keystore password: (your password)
6. Provide key alias: `soundmoney`
7. Provide key password: (same as keystore or different)

### EAS Configuration
Your `eas.json` already includes `dapp-store` profile:

```json
{
  "build": {
    "dapp-store": {
      "distribution": "internal",
      "android": {
        "buildType": "apk",
        "gradleCommand": "./gradlew assembleRelease"
      }
    }
  }
}
```

## Step 3: Build the APK

### Automated Build Script (Recommended)
```bash
chmod +x scripts/build-signed-apk.sh
./scripts/build-signed-apk.sh dapp-store
```

### Manual EAS Build
```bash
# Build for dApp Store
eas build --platform android --profile dapp-store --wait

# Output will be saved to build/apk/dapp-store/
```

### Preview Build (for testing)
```bash
./scripts/build-signed-apk.sh preview
```

### Production Build (Google Play)
```bash
./scripts/build-signed-apk.sh production
```

## Step 4: Verify APK Signature

### Using apksigner (Recommended)
```bash
# Install apksigner (comes with Android SDK)
# macOS: brew install android-sdk

# Verify signature
apksigner verify --print-certs build/apk/dapp-store/*/SoundMoneyApp-*.apk
```

Expected output:
```
Verifies
Verified using v1 scheme (JAR signing): true
Verified using v2 scheme (APK Signature Scheme v2): true
Number of signers: 1
Signer #1 certificate DN: CN=SoundMoney Protocol, OU=Engineering, ...
Signer #1 key size: 2048
...
```

### Inspect APK
```bash
# List APK contents
unzip -l build/apk/dapp-store/*/SoundMoneyApp-*.apk

# Extract AndroidManifest
unzip -p build/apk/dapp-store/*/SoundMoneyApp-*.apk AndroidManifest.xml | xxd | head -20
```

## Step 5: Prepare for Submission

### Verify APK Details
```bash
# Check package name
aapt dump badging build/apk/dapp-store/*/SoundMoneyApp-*.apk | grep "package:"

# Should output: package: name='com.soundmoneyprotocol.soundmoney' ...
```

### File Locations
- APK file: `build/apk/dapp-store/{timestamp}/SoundMoneyApp-*.apk`
- Size: Typically 50-150 MB (uncompressed)
- Target API: 34+ (Android 14+)

### Create Submission Bundle
```bash
# Archive build outputs
tar -czf soundmoney-dapp-store-v1.0.0.tar.gz \
  build/apk/dapp-store/ \
  docs/BUILD_AND_SIGN_APK.md \
  app.json
```

## Step 6: Submit to Solana Mobile dApp Store

### Dashboard Submission
1. **Go to**: https://publish.solalamobile.com/dashboard
2. **Settings**: https://publish.solanamobile.com/dashboard/settings/preferences
3. **Upload APK**:
   - App ID: `com.soundmoneyprotocol.soundmoney`
   - Version: `1.0.0`
   - APK file: `soundmoney-dapp-store-v1.0.0.apk`
4. **Configure Metadata**:
   - App name: SoundMoney
   - Description: Music streaming with creator monetization
   - Icons: `assets/soundmoneylogo.png`
   - Screenshots: 2-5 device screenshots
5. **Review & Submit**

### Alternative: Google Play Store
Same process but use `./scripts/build-signed-apk.sh production` for AAB format.

## Troubleshooting

### Build Failures

**"Keystore was tampered with, or password was incorrect"**
- Verify keystore password is correct
- Regenerate keystore if password is lost

**"Keystore not found"**
- Check EAS credentials are configured
- Run `eas credentials` to upload keystore

**"Build timed out"**
- EAS builds sometimes take 10-15 minutes
- Check EAS build status at https://expo.dev

### Signing Issues

**"APK signing failed"**
- Verify keystore file exists and is readable
- Check keystore password is correct
- Try regenerating keystore

**"apksigner verify shows warnings"**
- Ensure you're using RSA 2048-bit key (2048 minimum)
- Regenerate keystore with correct parameters

### APK Won't Install

**"App not installed" error**
- Ensure device/emulator API level matches (Android 14+)
- Check device storage has space
- Try: `adb install -r soundmoney.apk`

## Security Best Practices

### Keystore Management
1. **Never commit keystore to git**
   ```bash
   echo "*.keystore" >> .gitignore
   git rm --cached soundmoney.keystore 2>/dev/null || true
   ```

2. **Back up keystore securely**
   - Use encrypted storage
   - Store offline backup
   - Document password securely

3. **Separate keystores for different stores**
   - dApp Store keystore: `soundmoney-dapp.keystore`
   - Play Store keystore: `soundmoney-play.keystore`

4. **Limit keystore access**
   - Set file permissions: `chmod 600 *.keystore`
   - Only share with build CI/CD system

### Password Management
1. **Use strong passwords**
   - Minimum 12 characters
   - Mix uppercase, lowercase, numbers, symbols

2. **Store passwords securely**
   - Use password manager
   - Set as CI/CD environment variables
   - Never hardcode in scripts

3. **Rotate regularly**
   - Annual password rotation
   - After team changes

## CI/CD Integration

### GitHub Actions Example
```yaml
name: Build APK

on:
  push:
    branches: [main]
    paths:
      - 'src/**'
      - 'app.json'

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Build APK
        run: |
          npm install -g eas-cli
          eas build --platform android --profile dapp-store --wait
        env:
          EAS_TOKEN: ${{ secrets.EAS_TOKEN }}
          ANDROID_KEYSTORE_PASSWORD: ${{ secrets.ANDROID_KEYSTORE_PASSWORD }}
          ANDROID_KEY_PASSWORD: ${{ secrets.ANDROID_KEY_PASSWORD }}

      - name: Upload APK
        uses: actions/upload-artifact@v3
        with:
          name: soundmoney-apk
          path: build/apk/dapp-store/
```

## Development Testing

### Test on Saga Device/Emulator
```bash
# Build for testing
./scripts/build-signed-apk.sh preview

# Install on connected device
adb install -r build/apk/preview/*/SoundMoneyApp-*.apk

# View logs
adb logcat | grep SoundMoney
```

### Test Wallet Integration
1. Open app on Saga device
2. Connect to Solana wallet
3. Test transaction signing
4. Verify SPL token transfers

## Version Updates

### Update App Version
```bash
# In app.json
{
  "expo": {
    "version": "1.1.0"
  }
}

# Build new version
./scripts/build-signed-apk.sh dapp-store
```

### Changelog
```bash
# Document changes
echo "
## v1.1.0
- Added creator monetization
- Improved streaming rewards
- Fixed download integration
" >> CHANGELOG.md
```

## References

- [Solana Mobile dApp Store Docs](https://docs.solanamobile.com/dapp-store/build-and-sign-an-apk)
- [Expo EAS Build Documentation](https://docs.expo.dev/eas-update/introduction/)
- [Android App Signing](https://developer.android.com/studio/publish/app-signing)
- [keytool Documentation](https://docs.oracle.com/en/java/javase/11/tools/keytool.html)

## Support

- **Solana Mobile Discord**: https://discord.gg/solanamobile
- **Expo Community**: https://discord.gg/expo
- **dApp Store Issues**: Contact Solana Mobile support
