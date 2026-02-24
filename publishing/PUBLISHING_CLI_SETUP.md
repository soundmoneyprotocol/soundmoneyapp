# Solana Mobile dApp Store Publishing CLI Setup

Complete guide for setting up and using the Solana Mobile Publishing CLI to publish SoundMoneyApp to the dApp Store.

**Reference**: [Solana Mobile Publishing CLI Docs](https://docs.solanamobile.com/dapp-store/publishing-cli/setup)

## Overview

The Publishing CLI provides command-line tools to publish, update, and manage your app on the Solana Mobile dApp Store. It handles:
- APK submission and validation
- Metadata and asset management
- Version releases and updates
- Publication status tracking

## Prerequisites

### System Requirements

**Node.js**: Version 18-21 (v21.7.3 is stable)
```bash
# Check version
node -v

# Install from https://nodejs.org
# Or: brew install node@21 (macOS)
```

**Java Development Kit (JDK)**: Version 17+
```bash
# Check installation
java -version

# Install:
# macOS: brew install openjdk@17
# Linux: apt-get install openjdk-17-jdk
# Windows: https://adoptopenjdk.net
```

**Android SDK Build Tools**: Version 35.0.0+
```bash
# Included with Android Studio, or download standalone
# Android Studio: ~/Library/Android/sdk/build-tools/35.0.0
```

**Package Manager**: pnpm (will be set up automatically)
```bash
# corepack will manage pnpm
corepack enable
```

**Optional: FFmpeg** (for video preview assets)
```bash
# macOS: brew install ffmpeg
# Linux: apt-get install ffmpeg
# Windows: https://ffmpeg.org/download.html
```

## Installation & Setup

### 1. Navigate to Publishing Directory

```bash
cd publishing
```

### 2. Run Automated Setup Script

```bash
chmod +x setup-cli.sh
./setup-cli.sh
```

The script will:
- Verify Node.js version (18-21)
- Enable corepack and install pnpm
- Verify Java installation
- Check Android SDK build tools
- Install dependencies
- Initialize the CLI

### 3. Configure Environment Variables

Copy the example to .env:
```bash
cp .env.example .env
```

Edit .env with your configuration:
```bash
nano .env
```

Key settings to configure:

**Java Setup**:
```
JAVA_HOME=/path/to/jdk
# macOS: /opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
# Linux: /usr/lib/jvm/openjdk-17-jdk-amd64
```

**Android SDK**:
```
ANDROID_SDK_BUILD_TOOLS=/path/to/android/sdk/build-tools/35.0.0
# macOS: ~/Library/Android/sdk/build-tools/35.0.0
# Linux: ~/Android/Sdk/build-tools/35.0.0
```

**App Configuration**:
```
APP_NAME=SoundMoney
PACKAGE_NAME=com.soundmoneyprotocol.soundmoney
APP_ICON_PATH=../assets/soundmoneylogo.png
```

### 4. Initialize CLI Configuration

```bash
pnpm run init
# or
npx dapp-store init
```

This sets up the CLI with your developer account and app configuration.

## Publishing Workflow

### Step 1: Build Signed APK

From the project root:
```bash
./scripts/build-signed-apk.sh dapp-store
```

This outputs: `build/apk/dapp-store/*/SoundMoneyApp-v1.0.0.apk`

### Step 2: Validate Configuration

From publishing directory:
```bash
pnpm run validate
# Verifies environment, APK, and metadata
```

### Step 3: Preview Publication (Dry Run)

```bash
pnpm run publish:preview
# Shows what will be published without actually submitting
```

### Step 4: Publish to dApp Store

```bash
pnpm run publish
# Submits app to Solana Mobile dApp Store
```

### Step 5: Check Publication Status

```bash
pnpm run status
# Shows current app status and version information
```

## Available Commands

All commands are defined in `package.json` scripts:

```bash
# Get help
pnpm run help
npx dapp-store --help

# Initialize CLI
pnpm run init
npx dapp-store init

# Publish app
pnpm run publish
npx dapp-store publish

# Preview publication (dry-run)
pnpm run publish:preview
npx dapp-store publish --preview

# Check status
pnpm run status
npx dapp-store status

# List your apps
pnpm run list
npx dapp-store list

# Validate configuration
pnpm run validate
npx dapp-store validate

# Set app priority
pnpm run set-priority
npx dapp-store set-priority
```

## Configuration Files

### package.json
Defines Node.js environment and CLI scripts
- Node version: 18-21
- Package manager: pnpm
- CLI package: `@solana-mobile/dapp-store`

### .env
Environment configuration for build tools and app metadata
- JAVA_HOME: JDK installation path
- ANDROID_SDK_BUILD_TOOLS: Android SDK path
- APP_ICON_PATH: App icon location
- Release track: alpha, beta, release

### app.json (parent directory)
Main app configuration
- Package: `com.soundmoneyprotocol.soundmoney`
- Version: `1.0.0`
- Build type: APK (Solana Mobile)

## Metadata & Assets

### App Icon
Location: `../assets/soundmoneylogo.png`
- Format: PNG
- Minimum size: 512x512px
- Recommended: 1024x1024px

### Screenshots
Directory: `content/screenshots/`
- Format: PNG or JPG
- Recommended count: 3-5 screenshots
- Size: ~1080x1920px (mobile aspect ratio)

### App Description
File: `content/description.txt`
- Markdown supported
- Include features and benefits
- Mention Solana integration
- Call-to-action for users

### Release Notes
File: `content/changelog.txt`
- What's new in this version
- Bug fixes and improvements
- Known issues
- Future roadmap

## Publishing to Different Stores

### Solana Mobile dApp Store (Primary)
```bash
# Build APK
../scripts/build-signed-apk.sh dapp-store

# Publish via CLI
cd publishing
pnpm run publish
```

### Saga Store
```bash
# Build APK with saga-store profile
../scripts/build-signed-apk.sh saga-store

# Upload manually to https://store.saga.so
# or use separate CLI if available
```

### Google Play Store
```bash
# Build AAB (Android App Bundle)
../scripts/build-signed-apk.sh production

# Upload to Google Play Console
# https://play.google.com/console
```

## Troubleshooting

### Node.js Version Error
```
Error: Node version must be 18-21
```
**Solution**: Install Node.js 18-21
```bash
# Using nvm (Node Version Manager)
nvm install 21.7.3
nvm use 21.7.3
```

### JAVA_HOME Not Found
```
Error: JAVA_HOME is not set
```
**Solution**: Configure in .env file
```bash
# Find your JDK location
which java
# Set in .env:
JAVA_HOME=/path/to/jdk
```

### Android SDK Build Tools Not Found
```
Error: build-tools not found
```
**Solution**: Install Android SDK or configure path
```bash
# Option 1: Install via Android Studio
# Option 2: Set path in .env
ANDROID_SDK_BUILD_TOOLS=/path/to/build-tools/35.0.0
```

### APK Validation Fails
```
Error: APK signature invalid
```
**Solution**: Rebuild with proper signing
```bash
cd ..
./scripts/build-signed-apk.sh dapp-store
cd publishing
```

### CLI Commands Not Found
```
Error: dapp-store command not found
```
**Solution**: Install dependencies
```bash
pnpm install
# or
npm install
```

### Authentication Issues
```
Error: Not authenticated
```
**Solution**: Re-initialize CLI
```bash
pnpm run init
# Follow the authentication prompts
```

## Security Best Practices

### Protect Your Credentials
1. **Never commit .env to git**
   ```bash
   echo ".env" >> .gitignore
   ```

2. **Use environment variables in CI/CD**
   ```bash
   export JAVA_HOME=/path/to/jdk
   export ANDROID_SDK_BUILD_TOOLS=/path/to/build-tools
   pnpm run publish
   ```

3. **Secure developer account**
   - Enable 2FA on Solana Mobile account
   - Use strong password
   - Don't share credentials

### APK Signing Security
1. **Keep keystore file secure**
   - Don't commit to git
   - Back up in secure location
   - Use separate keystores per store

2. **Protect signing passwords**
   - Use password manager
   - Don't hardcode in scripts
   - Rotate periodically

## CI/CD Integration

### GitHub Actions Example

Create `.github/workflows/publish-dapp.yml`:

```yaml
name: Publish to dApp Store

on:
  push:
    tags:
      - 'v*'

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - uses: actions/setup-node@v3
        with:
          node-version: '21.7.3'

      - name: Enable corepack
        run: corepack enable

      - name: Install dependencies
        run: npm install -g pnpm

      - name: Build APK
        run: ./scripts/build-signed-apk.sh dapp-store
        env:
          EAS_TOKEN: ${{ secrets.EAS_TOKEN }}
          ANDROID_KEYSTORE_PASSWORD: ${{ secrets.ANDROID_KEYSTORE_PASSWORD }}

      - name: Publish to dApp Store
        working-directory: publishing
        run: pnpm install && pnpm run publish
        env:
          JAVA_HOME: /usr/lib/jvm/openjdk-17-jdk-amd64
          ANDROID_SDK_BUILD_TOOLS: /usr/lib/android-sdk/build-tools/35.0.0
```

## Version Management

### Update App Version

1. **In app.json** (root):
   ```json
   {
     "expo": {
       "version": "1.1.0"
     }
   }
   ```

2. **In .env** (publishing):
   ```
   APP_VERSION=1.1.0
   ```

3. **Update changelog**:
   ```bash
   # Add to content/changelog.txt
   echo "## v1.1.0" >> content/changelog.txt
   ```

4. **Build and publish**:
   ```bash
   ../scripts/build-signed-apk.sh dapp-store
   pnpm run publish
   ```

## Testing Before Publication

### Local Testing
```bash
# Build preview APK
../scripts/build-signed-apk.sh preview

# Install on device
adb install -r build/apk/preview/*/SoundMoneyApp-*.apk

# Test features:
# - App launches successfully
# - Wallet integration works
# - Streams play correctly
# - Creator payments process
```

### Dry-Run Publication
```bash
# Preview what will be published
pnpm run publish:preview

# Check for errors without submitting
```

## Monitoring & Updates

### Check App Status
```bash
pnpm run status
```

Output shows:
- Current version
- Publication date
- Review status
- User ratings/reviews

### Monitor Downloads
Track app analytics:
1. Visit Solana Mobile dApp Store dashboard
2. Check installation metrics
3. Monitor user engagement
4. Review crash reports

## Support & Resources

### Documentation
- [Solana Mobile dApp Store](https://docs.solanamobile.com/dapp-store)
- [Publishing CLI Setup](https://docs.solanamobile.com/dapp-store/publishing-cli/setup)
- [Publishing CLI Reference](https://docs.solanamobile.com/dapp-store/publishing-cli/)

### Community
- **Discord**: https://discord.gg/solanamobile
- **GitHub**: https://github.com/solana-mobile
- **Twitter**: @SolanaMobile

### Getting Help
- Check error messages in CLI output
- Review setup documentation
- Ask in Solana Mobile Discord
- Open GitHub issue if needed

---

**Ready to publish?** Your app is configured and ready to go!

```bash
# Final check
cd publishing
pnpm run validate

# When ready
pnpm run publish
```
