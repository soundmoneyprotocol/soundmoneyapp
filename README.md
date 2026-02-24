# 🎵 SoundMoney App

A comprehensive React Native mobile application for the SoundMoney Protocol, enabling music streaming with creator monetization, blockchain-based payments, and multi-platform music discovery. Built with Expo, TypeScript, and powered by Solana, Audius, Spotify, and SoundCloud integrations.

## ✨ Key Features

### 🎵 Music Streaming & Discovery
- **Multi-Platform Integration**: Audius, Spotify, and SoundCloud OAuth authentication
- **Music Discovery**: Browse and discover tracks from multiple music platforms
- **Streaming with Earnings**: Users earn BZY tokens while listening ($0.01/second model)
- **Downloads Management**: Download tracks for offline playback
- **Play History Tracking**: Complete tracking of all listening activity

### 💰 Creator Monetization
- **Direct Fan-to-Artist Payments**: Artists receive 95% of payment from fans
- **Streaming Pool Deployment**: Create and manage Solana-based streaming pools
- **Streaming Tokens**: Launch streaming tokens with community engagement features
- **Staking & Rewards**: Earn BZY tokens through streaming token staking
- **Creator Profiles**: Showcase artist information and earnings

### 💎 Token Economics (BZY)
- **Streaming Token**: Platform-native token for all transactions
- **BEZY Allocation**: Community (20%), Artists (30%), Liquidity (20%), Treasury (15%), Rewards (15%)
- **Burn-to-Airdrop**: 10x multiplier system for token optimization
- **SAGA Integration**: Cross-chain token bridge for Saga blockchain

### 📊 Analytics & Dashboard
- **Data Monetization**: Track and monetize personal data sharing
- **Leaderboard**: Real-time streaming rewards and artist rankings
- **Listening Analytics**: Detailed play tracking with earnings breakdown
- **Privacy Controls**: Manage data sharing and privacy settings
- **Streaming Rewards**: View earnings from listening and data contributions

### 🔐 Security & Authentication
- **OAuth 2.1 with PKCE**: Secure authentication across all platforms
- **Encrypted Token Storage**: expo-secure-store for secure credential management
- **Multi-wallet Support**: Privy wallet integration for blockchain transactions
- **Session Management**: Automatic login persistence and refresh

### 🏠 Key Screens

#### Feed Screen
- Personalized music feed with trending tracks
- Real-time updates and recommendations
- Track preview and quick play functionality

#### Bezy Screen
- $BEZY token overview and statistics
- Pool launching for streaming revenue
- Token allocation visualization (pie chart)
- Creator monetization features
- Community governance voting

#### Downloads Screen
- View purchased tracks with download status
- Download to device for offline playback
- Track statistics (count, storage, spent)
- Creator support information

#### My Downloads (Account)
- Complete download management
- Download statistics dashboard
- Download-to-phone functionality
- Track purchase history and pricing

#### Leaderboard/Streaming Rewards
- Top earning artists and tracks
- Daily streaming growth metrics
- Artist earnings breakdown
- Listener earning calculations

#### Data Monetization
- Track monetization value
- Data sharing settings
- Privacy management tools
- Earnings from data contributions

#### Artist Coins Marketplace
- Browse and stake on artist coins
- Pool creation and management
- Community governance features

## 🛠️ Tech Stack

### Frontend
- **Framework**: React Native with Expo
- **Language**: TypeScript
- **Navigation**: React Navigation (Tab & Stack navigators)
- **State Management**: React Context + Hooks
- **Styling**: StyleSheet API with comprehensive theme system

### Backend Services
- **Authentication**: OAuth 2.1 (Audius, Spotify, SoundCloud)
- **Database**: Supabase (PostgreSQL)
- **Blockchain**: Solana (Token-2022 standard)
- **Storage**: AWS S3 (hot storage), Arweave (permanent archival)
- **Payment Processing**: Stripe integration

### External Integrations
- **Music Platforms**: Audius, Spotify, SoundCloud APIs
- **Blockchain**: Solana, Saga, Base chain
- **Wallet**: Privy for wallet management
- **Analytics**: Play history tracking service

## 📦 Installation

### Prerequisites
- Node.js 16+ and npm/yarn
- Expo CLI: `npm install -g expo-cli`
- macOS for iOS development (optional)

### Setup

1. Clone the repository:
```bash
git clone https://github.com/soundmoneyprotocol/soundmoneyapp.git
cd soundmoneyapp
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
# Create .env file with OAuth credentials and API keys
cp .env.example .env
# Update with your credentials:
# - EXPO_PUBLIC_AUDIUS_API_KEY
# - EXPO_PUBLIC_SPOTIFY_CLIENT_ID
# - SOUNDCLOUD_CLIENT_ID
# - SUPABASE_URL and SUPABASE_ANON_KEY
# - Other required API keys
```

4. Start development server:
```bash
npm start
```

5. Run on desired platform:
```bash
# iOS (macOS only)
npm run ios

# Android
npm run android

# Web
npm run web

# Expose to network
npm start -- --tunnel
```

## 🔗 OAuth Setup

### SoundCloud OAuth
```bash
# Testing redirect URI
https://sound-money-backend.loca.lt/api/oauth/soundcloud/callback

# Production redirect URI
https://api.soundmoneyprotocol.xyz/api/oauth/soundcloud/callback

# Start localtunnel for development
npx localtunnel --port 8082 --subdomain sound-money-backend
```

See `docs/SOUNDCLOUD_OAUTH_SETUP.md` for complete SoundCloud configuration.

### Audius & Spotify
Refer to individual service documentation:
- Audius: https://docs.audius.org/developers/guides/log-in-with-audius/
- Spotify: https://developer.spotify.com/documentation/web-api

## 📁 Project Structure

```
soundmoneyapp/
├── src/
│   ├── components/
│   │   ├── MyDownloadsModal.tsx
│   │   ├── MyUploadsModal.tsx
│   │   ├── CreatorMonetizationCard.tsx
│   │   ├── BezyCoinPieChart.tsx
│   │   └── ... (other modals and components)
│   ├── screens/
│   │   ├── BezyScreen.tsx              # BEZY token & pool management
│   │   ├── DownloadsScreen.tsx         # Music downloads
│   │   ├── FeedScreen.tsx              # Music feed
│   │   ├── LeaderboardScreen.tsx       # Streaming rewards
│   │   ├── DarkProfileScreen.tsx       # Account management
│   │   ├── DataMonetizationScreen.tsx  # Data monetization
│   │   ├── StreamingPaymentsScreen.tsx # Creator payments
│   │   ├── ArtistCoinsScreen.tsx       # Artist coins
│   │   └── ... (other screens)
│   ├── services/
│   │   ├── soundcloudOAuthService.ts
│   │   ├── audiusOAuthIntegration.ts
│   │   ├── spotifyOAuthIntegration.ts
│   │   ├── s3UploadService.ts
│   │   ├── arweaveStorageService.ts
│   │   ├── solanaMobilePublishingService.ts
│   │   ├── playHistoryService.ts
│   │   └── ... (other services)
│   ├── hooks/
│   │   ├── useAudiusOAuth.ts
│   │   ├── useBlockchain.ts
│   │   ├── useSolana.ts
│   │   └── ... (other hooks)
│   ├── context/
│   │   ├── AuthContext.tsx
│   │   └── ... (other providers)
│   ├── navigation/
│   │   └── RootNavigator.tsx
│   ├── theme/
│   │   └── colors.ts
│   └── App.tsx
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   │   └── oauth.ts                # OAuth callback handlers
│   │   ├── services/
│   │   │   └── supabase.ts
│   │   └── server.ts
│   ├── .env                            # Backend configuration
│   └── package.json
├── docs/
│   ├── SOUNDCLOUD_OAUTH_SETUP.md
│   ├── SOUNDCLOUD_OAUTH_TESTING.md
│   ├── BUILD_AND_SIGN_APK.md
│   └── ... (other documentation)
├── .env                                # Frontend environment variables
├── app.json                            # Expo configuration
├── eas.json                            # EAS build profiles
└── package.json
```

## 🎨 Design System

### Theme Colors
- **Primary Background**: #0A0A0A (Deep black)
- **Card Background**: #1a1a1a (Slightly lighter)
- **Brand Accent**: #00D9FF (Cyan)
- **Brand Secondary**: #FF00FF (Magenta)
- **Success**: Green indicator color
- **Error**: Red for destructive actions

### Spacing Scale
- xs: 4px, sm: 8px, md: 12px, lg: 16px, xl: 24px, xxl: 48px

### Typography
- H1, H2, H3: Heading styles
- Body: Regular text
- Caption: Small text
- Small: Extra small text

## 🚀 Development Workflow

### Adding a New Feature

1. Create components in `src/components/`
2. Create/update screens in `src/screens/`
3. Add services in `src/services/` if external API integration needed
4. Create hooks in `src/hooks/` for reusable logic
5. Update navigation in `src/navigation/` if needed
6. Test with `npm start`

### Building for Production

#### Android APK
```bash
# Create signed APK
./scripts/create-keystore.sh          # Generate signing key (first time only)
./scripts/build-signed-apk.sh          # Build and sign APK
```

#### Solana Mobile Deployment
```bash
cd publishing
npm install
./setup-cli.sh                         # Configure publishing CLI
npm run publish                        # Submit to dApp Store
```

## 📊 Key Metrics & Formulas

### Streaming Revenue
- **Artist Earnings**: $0.01 per second streamed
- **Listener Earnings**: Base price × listening duration (variable by artist)
- **Creator Income**: 95% of fan payment
- **Platform Fee**: 5% of transaction

### Token Economics
- **Total BEZY**: Fixed supply
- **Burn Multiplier**: 10x airdrop on SAGA (4,000 BEZY → 40,000 BEZY)
- **Fan Earning Rate**: 0.0015 BZY per second per uploaded track

## 🔐 Security Features

### OAuth & Authentication
- PKCE (Proof Key for Public Clients) for SoundCloud
- Encrypted token storage with expo-secure-store
- Automatic token refresh handling
- Session management

### Blockchain Security
- Non-expiring tokens where possible
- Secure wallet integration via Privy
- Smart contract-based pools for transparency

### Data Privacy
- User data monetization with explicit consent
- Privacy controls in Data Monetization screen
- Encrypted storage of sensitive information

## 📝 Environment Variables

Required for development:

```bash
# Auth
EXPO_PUBLIC_AUDIUS_API_KEY=
EXPO_PUBLIC_AUDIUS_API_SECRET_KEY=
EXPO_PUBLIC_SPOTIFY_CLIENT_ID=
EXPO_PUBLIC_SPOTIFY_CLIENT_SECRET=
SOUNDCLOUD_CLIENT_ID=
SOUNDCLOUD_CLIENT_SECRET=

# Backend
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_KEY=

# Blockchain
SAGA_RPC_URL=
SOLANA_RPC_URL=
BEZY_TOKEN_ADDRESS=

# Storage
AWS_S3_BUCKET_NAME=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=

# Wallet
PRIVY_APP_SECRET=

# Payment
STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
```

## 🧪 Testing

### Test OAuth Flows
See `docs/SOUNDCLOUD_OAUTH_TESTING.md` for detailed testing procedures.

### Test Play Tracking
1. Navigate to Downloads Screen
2. Play a track (simulated 5-second play)
3. Check console logs for play session tracking
4. View earned BZY calculation

### Test Downloads
1. Purchase a track from creator
2. Tap "Download to Device" in My Downloads
3. Verify download progress modal
4. Check "Downloaded to iPhone" status

## 🎯 Roadmap

### Phase 1: Music Streaming (Current)
- ✅ OAuth integration (Audius, Spotify, SoundCloud)
- ✅ Music discovery and playback
- ✅ Creator monetization system
- ✅ Data monetization dashboard
- ✅ Play history tracking

### Phase 2: Advanced Features (In Progress)
- 🔄 Streaming Token AMM/DEX Liquidity Pools
- 🔄 Advanced staking mechanisms
- 🔄 Governance participation
- 🔄 Analytics improvements

### Phase 3: Ecosystem Expansion
- 📅 Podcast support
- 📅 Live streaming integration
- 📅 Advanced creator tools
- 📅 Community features

## 📚 Documentation

- [SoundCloud OAuth Setup](docs/SOUNDCLOUD_OAUTH_SETUP.md)
- [SoundCloud OAuth Testing](docs/SOUNDCLOUD_OAUTH_TESTING.md)
- [APK Build & Sign Guide](docs/BUILD_AND_SIGN_APK.md)
- [Arweave Integration](docs/agents/arweave.md)
- [Solana Mobile Publishing](docs/agents/solana-mobile.md)

## 🤝 Contributing

This is an active development project. Contributions are welcome!

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Commit changes: `git commit -am 'Add your feature'`
3. Push to branch: `git push origin feature/your-feature`
4. Create a Pull Request to `main`

## 📄 License

Built for SoundMoney Protocol

## 🙋 Support

For issues, questions, or feedback:
1. Check existing documentation in `/docs`
2. Review GitHub issues
3. Create a new issue with detailed description

---

**Built with ❤️ for the SoundMoney Protocol**

Generated with [Claude Code](https://claude.com/claude-code)
