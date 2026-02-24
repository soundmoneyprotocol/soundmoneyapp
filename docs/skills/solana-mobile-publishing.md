---
name: solana-mobile-publishing
version: 1.0
description: Publish and distribute apps on Solana Mobile ecosystem
homepage: https://publish.solanamobile.com/dashboard
metadata:
  dashboard: publish.solanamobile.com/dashboard
  settings: publish.solanamobile.com/dashboard/settings/preferences
  service: solanaMobilePublishingService
---

# Solana Mobile Publishing Skill

This file provides technical reference for publishing and distributing apps on the Solana Mobile ecosystem through https://publish.solanamobile.com/dashboard.

## Overview

Solana Mobile publishing enables distribution of apps across:
- **Android**: Google Play Store / Solana Mobile Saga Store
- **iOS**: Apple App Store / TestFlight
- **Web**: Web3 app registry and distribution
- **Integration**: Wallet, blockchain programs, token transfers

## Path Prefix Structure

All publishing assets are organized under these prefixes:

### App Builds & Releases
```
builds/android/v*/*.apk
builds/ios/v*/*.ipa
builds/web/v*/*.js
releases/stable/v*/manifest.json
releases/beta/v*/manifest.json
releases/alpha/v*/manifest.json
```

### Metadata & Configuration
```
metadata/manifest/app.json
metadata/icons/{size}/icon.png
metadata/screenshots/{device}/screenshot.png
metadata/descriptions/en.txt
metadata/privacy/privacy_policy.pdf
metadata/terms/terms_of_service.pdf
```

### Wallet Integration
```
wallet/integration/config.json
wallet/transactions/sol/{txHash}.json
wallet/transactions/tokens/{txHash}.json
```

### Solana Network
```
solana/programs/devnet/{programId}/deployment.json
solana/programs/testnet/{programId}/deployment.json
solana/programs/mainnet/{programId}/deployment.json
solana/rpc/endpoints.json
```

### Music Content (SoundMoney)
```
content/tracks/{artistId}/{trackId}/audio.mp3
content/covers/{trackId}/cover.jpg
content/metadata/{trackId}/metadata.json
content/streaming/config.json
```

### Payments & Monetization
```
payments/receipts/{userId}/{transactionId}.pdf
payments/transactions/{fromAddress}/{toAddress}/{txHash}.json
payments/revenue/{period}/report.pdf
payments/payouts/{walletAddress}/payout.json
payments/bzy/{fromAddress}/{toAddress}/{txHash}.json
```

### Analytics
```
analytics/installs/{date}/metrics.json
analytics/usage/{date}/metrics.json
analytics/crashes/{date}/report.json
analytics/performance/{date}/logs.json
analytics/engagement/{date}/data.json
```

### Distribution
```
distribution/playstore/listing.json
distribution/appstore/listing.json
distribution/saga-store/listing.json
distribution/testflight/build.ipa
```

## Service Implementation

**File**: `src/services/solanaMobilePublishingService.ts`

### Initialize Service

```typescript
import { solanaMobilePublishingService } from '@/services/solanaMobilePublishingService'

solanaMobilePublishingService.initialize({
  appId: 'com.soundmoney.app',
  publisherName: 'SoundMoney Protocol',
  appVersion: '1.0.0',
  platform: 'android' // or 'ios', 'web'
})
```

### Generate Paths

```typescript
// Android build
const androidPath = solanaMobilePublishingService.getAndroidBuildPath(
  '1.0.0',
  'soundmoney-1.0.0.apk'
)
// → builds/android/v1.0.0/soundmoney-1.0.0.apk

// iOS build
const iosPath = solanaMobilePublishingService.getIOSBuildPath(
  '1.0.0',
  'soundmoney-1.0.0.ipa'
)
// → builds/ios/v1.0.0/soundmoney-1.0.0.ipa

// Release version
const releasePath = solanaMobilePublishingService.getReleasePath(
  'stable',
  '1.0.0',
  'manifest.json'
)
// → releases/stable/v1.0.0/manifest.json

// App icon
const iconPath = solanaMobilePublishingService.getAppIconPath(
  '512x512',
  'icon.png'
)
// → metadata/icons/512x512/icon.png

// Music track
const trackPath = solanaMobilePublishingService.getMusicTrackPath(
  'artist123',
  'track456',
  'song.mp3'
)
// → content/tracks/artist123/track456/song.mp3

// Wallet transaction
const txPath = solanaMobilePublishingService.getWalletTransactionPath(
  'sol',
  '5abc123def456...'
)
// → wallet/transactions/sol/5abc123def456....json

// BZY token transfer
const bzyPath = solanaMobilePublishingService.getBZYTokenTransferPath(
  'user1Address',
  'user2Address',
  '5xyz789...'
)
// → payments/bzy/user1Address/user2Address/5xyz789....json

// Analytics metrics
const metricsPath = solanaMobilePublishingService.getAnalyticsMetricPath(
  'installs',
  '2026-02-23'
)
// → analytics/installs/2026-02-23/metrics.json

// Program deployment
const programPath = solanaMobilePublishingService.getProgramDeploymentPath(
  'mainnet',
  '4k3Dyjzvzp8eMZWUXbBCjEvwSvsrH3BPZTNuSvghsCga'
)
// → solana/programs/mainnet/4k3Dyjzvzp8eMZWUXbBCjEvwSvsrH3BPZTNuSvghsCga/deployment.json
```

### Utility Methods

```typescript
// Validate file size (default: 1000 MB max)
const isValid = solanaMobilePublishingService.validateFileSize(
  fileSizeInBytes,
  maxSizeInMB
)

// Validate file type
const isApk = solanaMobilePublishingService.validateFileType(
  'soundmoney.apk',
  ['apk', 'ipa', 'js']
)

// Generate timestamped filename
const fileName = solanaMobilePublishingService.generateFileName('soundmoney.apk')
// → soundmoney-1708705200000.apk

// Get app manifest
const manifest = solanaMobilePublishingService.generateAppManifest()
```

## Dashboard Configuration

**URL**: https://publish.solanamobile.com/dashboard/settings/preferences

Configuration areas:

1. **App Settings**
   - App ID: `com.soundmoney.app`
   - Version: `1.0.0`
   - Publisher: `SoundMoney Protocol`

2. **Release Configuration**
   - Build type: Release / Beta / Alpha
   - Platforms: Android, iOS, Web
   - Staging directory: `releases/{type}/v{version}/`

3. **Wallet Integration**
   - Network: Devnet, Testnet, Mainnet
   - Program IDs: Deploy contract addresses
   - RPC Endpoints: Configure Solana endpoints

4. **Analytics & Monitoring**
   - Track installs, usage, crashes
   - Monitor app performance
   - Review user engagement

5. **Music & Content**
   - Track upload paths: `content/tracks/{artistId}/{trackId}/`
   - Cover art: `content/covers/{trackId}/`
   - Metadata configuration

6. **Payment Processing**
   - SOL transactions: `wallet/transactions/sol/`
   - Token transfers: `payments/bzy/`
   - Revenue reporting: `payments/revenue/`

## Build & Release Workflow

### 1. Build Phase
```
Android: builds/android/v{version}/*.apk
iOS: builds/ios/v{version}/*.ipa
Web: builds/web/v{version}/*.js
```

### 2. Staging Phase
```
Validate files in: temp/staging/
Cache builds: temp/cache/
```

### 3. Release Phase
```
Stable: releases/stable/v{version}/
Beta: releases/beta/v{version}/
Alpha: releases/alpha/v{version}/
```

### 4. Distribution Phase
```
PlayStore: distribution/playstore/
AppStore: distribution/appstore/
Saga Store: distribution/saga-store/
TestFlight: distribution/testflight/
```

## Integration Points

### Music Streaming
- Track files: `content/tracks/`
- Cover art: `content/covers/`
- Metadata: `content/metadata/`
- Streaming config: `content/streaming/config.json`

### Wallet & Payments
- Wallet config: `wallet/integration/config.json`
- SOL transactions: `wallet/transactions/sol/`
- Token transfers: `payments/bzy/`
- Payment receipts: `payments/receipts/`

### Solana Programs
- Devnet: `solana/programs/devnet/`
- Testnet: `solana/programs/testnet/`
- Mainnet: `solana/programs/mainnet/`

### Analytics
- Install metrics: `analytics/installs/`
- Usage data: `analytics/usage/`
- Crash reports: `analytics/crashes/`
- Performance logs: `analytics/performance/`

## Links

| Resource              | URL                                              |
| --------------------- | ------------------------------------------------ |
| Dashboard             | https://publish.solanamobile.com/dashboard       |
| Settings              | https://publish.solanamobile.com/dashboard/settings/preferences |
| Documentation         | https://docs.solanamobile.com                    |
| Developer Docs        | https://docs.solanamobile.com/developers         |
| Solana Mobile Website  | https://solanamobile.com                         |
| GitHub (Solana Mobile)| https://github.com/solana-mobile                 |
| Saga Store            | https://store.saga.so                            |

## Best Practices

1. **Versioning**: Always use semantic versioning (MAJOR.MINOR.PATCH)
2. **File Organization**: Organize by version and platform
3. **Testing**: Use beta/alpha releases before stable
4. **Analytics**: Monitor metrics in each environment
5. **Security**: Never commit credentials, use environment variables
6. **Backup**: Maintain releases for rollback capability
7. **Documentation**: Keep metadata and descriptions current
