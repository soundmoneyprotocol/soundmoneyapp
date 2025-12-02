# SoundMoney Mobile App

A React Native mobile application for the SoundMoney platform, built with Expo and TypeScript. This app provides a modern, dark-themed interface for managing music NFTs, tracking audience analytics, and handling cryptocurrency transactions.

## 🎨 Design System

The app implements the SoundMoney design system with:

- **Dark Mode Theme**: Primary dark background (#0A0A0A) with card-based layouts
- **Colorful Accents**: Vibrant brand colors including cyan (#00D9FF), magenta (#FF00FF), and neon green (#00FF88)
- **Modern Typography**: Clean, readable type hierarchy
- **Smooth Animations**: React Native's native animations for fluid interactions
- **Responsive Components**: Flexible layouts that adapt to different screen sizes

## 📱 Features

### Home Screen
- Hero section with call-to-action buttons
- Feature showcase grid
- Featured content carousel
- Platform statistics

### Dashboard Screen
- Welcome header with notifications
- Quick action cards
- Colorful impact statistics with circular visualizations
- Recent activity feed
- Trending categories

### Audience Screen
- Overview metrics with percentage changes
- Demographics with donut charts
- Engagement metrics with progress bars
- Top locations list

### Vault Screen
- Total balance display
- Asset management (ETH, USDC, SOUND tokens)
- NFT collection grid
- Transaction history
- Send/Receive/Swap functionality

## 🛠️ Tech Stack

- **Framework**: React Native with Expo
- **Language**: TypeScript
- **Navigation**: React Navigation (Bottom Tabs)
- **Graphics**: React Native SVG for custom visualizations
- **Styling**: StyleSheet API with theme system

## 📦 Installation

1. Install dependencies:
```bash
cd SoundMoneyApp
npm install
```

2. Start the development server:
```bash
npm start
```

3. Run on your preferred platform:
```bash
# iOS (requires macOS)
npm run ios

# Android
npm run android

# Web
npm run web
```

## 🎯 Component Library

### Core Components

#### `<Card />`
Reusable card container with variants:
- `default`: Basic card style
- `elevated`: Card with shadow
- `bordered`: Card with border

#### `<Button />`
Customizable button with multiple variants:
- `primary`: Accent color background
- `secondary`: Tertiary background
- `outline`: Transparent with border
- `ghost`: Transparent

Sizes: `small`, `medium`, `large`

#### `<StatCard />`
Analytics card with optional donut chart visualization

#### `<ContentCard />`
Media content card with image, title, subtitle, tags, and badge

## 🎨 Theme Customization

The theme is defined in `src/theme/colors.ts`:

```typescript
import { colors, spacing, typography, borderRadius } from '../theme/colors';
```

### Color Palette
- Background colors (primary, secondary, tertiary, card)
- Brand colors (primary, secondary, accent, etc.)
- Text colors (primary, secondary, tertiary)
- Functional colors (success, warning, error, info)

### Design Tokens
- Spacing: xs (4px) to xxl (48px)
- Border Radius: sm (8px) to full (9999px)
- Typography: h1, h2, h3, body, caption, small
- Shadows: small, medium, large

## 📂 Project Structure

```
SoundMoneyApp/
├── src/
│   ├── components/         # Reusable UI components
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── ContentCard.tsx
│   │   └── StatCard.tsx
│   ├── screens/           # Main app screens
│   │   ├── HomeScreen.tsx
│   │   ├── DashboardScreen.tsx
│   │   ├── AudienceScreen.tsx
│   │   └── VaultScreen.tsx
│   ├── navigation/        # Navigation configuration
│   │   └── AppNavigator.tsx
│   └── theme/            # Design tokens and colors
│       └── colors.ts
├── App.tsx               # Root component
└── package.json         # Dependencies
```

## 🚀 Development

### Adding New Screens

1. Create screen component in `src/screens/`
2. Import in `src/navigation/AppNavigator.tsx`
3. Add to bottom tab navigator

### Creating New Components

1. Create component file in `src/components/`
2. Import theme utilities from `src/theme/colors.ts`
3. Export component for use in screens

### Styling Guidelines

- Use theme colors and spacing constants
- Maintain consistent border radius
- Apply shadows for elevation hierarchy
- Use typography presets for text
- Keep dark mode as primary theme

## 🔗 Blockchain Integration

The app is designed for blockchain developers with support for:

- Ethereum wallet integration
- NFT display and management
- Token balance tracking
- Transaction history
- Smart contract interactions (implementation ready)

## 📝 Next Steps

To fully implement blockchain functionality:

1. **Wallet Connection**: Integrate WalletConnect or MetaMask
2. **Web3 Provider**: Add ethers.js or web3.js
3. **Smart Contracts**: Connect to SoundMoney protocol contracts
4. **NFT Metadata**: Fetch and display NFT images and metadata
5. **Real-time Data**: Add WebSocket connections for live updates

## 🎯 Code Connect Integration

This project is ready for Figma Code Connect integration. To set up:

1. Install Code Connect CLI:
```bash
npm install --save-dev @figma/code-connect
```

2. Create Code Connect mappings:
```bash
npx figma connect create
```

3. Follow the prompts to link Figma components to code components

## 📄 License

Built for SoundMoney Protocol

## 🤝 Contributing

This is a showcase implementation based on the SoundMoney Figma designs. For production use, additional features, testing, and security measures should be implemented.
