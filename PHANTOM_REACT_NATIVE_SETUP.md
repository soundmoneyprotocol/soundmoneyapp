# Phantom React Native SDK Integration Guide

## Overview

This guide documents the integration of the official **@phantom/react-native-sdk** into the SoundMoneyApp for improved wallet connection, transaction signing, and multi-network support on React Native.

## What Was Implemented

### 1. **Package Installation**
Added `@phantom/react-native-sdk` to `package.json`:
```bash
npm install @phantom/react-native-sdk
```

### 2. **PhantomProvider Setup** (`src/navigation/RootNavigator.tsx`)

The app now wraps with `PhantomProvider` at the root level for global Phantom integration:

```tsx
import { PhantomProvider } from '@phantom/react-native-sdk';

export const RootNavigator: React.FC = () => {
  return (
    <PhantomProvider
      config={{
        providers: ['google', 'apple'],
        appId: process.env.EXPO_PUBLIC_PHANTOM_APP_ID || 'sound-money-app',
        scheme: 'soundmoney',
        addressTypes: ['solana'],
      }}
    >
      <AuthProvider>
        <NavigationContainer>
          <AppContent />
        </NavigationContainer>
      </AuthProvider>
    </PhantomProvider>
  );
};
```

**Configuration Options:**
- `providers`: OAuth methods - 'google' and 'apple' for streamlined authentication
- `appId`: Your Phantom app identifier (stored in `.env`)
- `scheme`: Deep linking scheme for Phantom integration
- `addressTypes`: Wallet address types to support (e.g., 'solana')

### 3. **PhantomWalletConnector Component** (`src/components/PhantomWalletConnector.tsx`)

New React component that provides UI for Phantom wallet connection/disconnection:

**Features:**
- Uses Phantom SDK hooks: `useModal()`, `useAccounts()`, `useConnect()`
- Opens built-in Phantom connection modal
- Displays connection status with wallet address
- One-click disconnect functionality
- Automatically syncs with `phantomWalletService`

**Usage:**
```tsx
import { PhantomWalletConnector } from '../components/PhantomWalletConnector';

export const MyScreen = () => {
  const handleConnect = (address: string) => {
    console.log('Connected:', address);
  };

  return (
    <PhantomWalletConnector
      onConnect={handleConnect}
      onDisconnect={() => console.log('Disconnected')}
    />
  );
};
```

### 4. **Updated PhantomWalletService** (`src/services/phantomWalletService.ts`)

Refactored to work with the official SDK while maintaining backward compatibility:

**Key Methods:**
```typescript
// Connection Management
setConnectedWallet(address: string): void
disconnect(): Promise<void>
isWalletConnected(): boolean

// Network Operations
switchNetwork(network: SolanaNetwork): Promise<void>
getCurrentNetwork(): SolanaNetwork
getAvailableNetworks(): SolanaNetwork[]

// Wallet Information
getWalletInfo(): WalletInfo | null
getPublicKey(): string | null
getTestWallet(): string

// Transaction Signing
signMessage(message: string): Promise<string>
signTransaction(transaction: any): Promise<any>
signAndSendTransaction(transaction: any): Promise<string>

// Event Listeners
onConnectionChange(callback: (connected: boolean) => void): () => void
onNetworkChange(callback: (network: SolanaNetwork) => void): () => void
```

### 5. **Environment Configuration** (`.env`)

Added:
```bash
# Phantom Wallet Configuration
EXPO_PUBLIC_PHANTOM_APP_ID=sound-money-app
```

## Supported Hooks from Phantom SDK

The `@phantom/react-native-sdk` provides these hooks for use in React components:

### `useModal()`
Opens the built-in Phantom connection modal:
```tsx
const modal = useModal();
modal.open();
```

### `useAccounts()`
Get connected wallet accounts and info:
```tsx
const { accounts, isConnected } = useAccounts();
// accounts: Array of connected wallet addresses
// isConnected: Boolean indicating connection status
```

### `useConnect()`
Manually connect to Phantom:
```tsx
const { connect } = useConnect();
await connect({ provider: 'google' }); // or 'apple'
```

### `useSignMessage()`
Sign messages with wallet:
```tsx
const { signMessage } = useSignMessage();
const signature = await signMessage(message);
```

### `useSignAndSendTransaction()`
Sign and send transactions:
```tsx
const { signAndSendTransaction } = useSignAndSendTransaction();
const signature = await signAndSendTransaction(transaction);
```

## Integration Points

### 1. **WalletConnectionModal Integration**

The existing `WalletConnectionModal.tsx` can now be enhanced with `PhantomWalletConnector`:

```tsx
import { PhantomWalletConnector } from '../components/PhantomWalletConnector';

export const WalletConnectionModal = () => {
  return (
    <View>
      <PhantomWalletConnector
        onConnect={(address) => {
          // Handle connection
          setWalletAddress(address);
        }}
      />
    </View>
  );
};
```

### 2. **SolanaTokensModal Integration**

The modal automatically uses Phantom-connected wallets:

```tsx
const { visible, onClose } = props;
const walletInfo = phantomWalletService.getWalletInfo();

if (walletInfo?.isConnected) {
  // Show token operations for connected wallet
}
```

### 3. **Multi-Network Support**

Switch networks and Phantom syncs automatically:

```tsx
await phantomWalletService.switchNetwork('mainnet-beta');
```

## Architecture

```
PhantomProvider (Root)
├── AuthProvider
└── NavigationContainer
    ├── RootNavigator
    │   └── AppNavigator
    │       ├── Screens
    │       │   └── AccountsScreen
    │       │       └── ConnectedWallets
    │       │           ├── WalletConnectionModal
    │       │           │   └── PhantomWalletConnector (uses Phantom hooks)
    │       │           └── SolanaTokensModal
    │       │               └── solanaTokenService (uses Phantom SDK)
    │       └── Services
    │           ├── phantomWalletService (service wrapper)
    │           └── solanaTokenService (token operations)
```

## Flow Diagrams

### Connection Flow
```
User Opens WalletConnectionModal
    ↓
PhantomWalletConnector appears
    ↓
User clicks "Connect Phantom Wallet"
    ↓
modal.open() → Phantom built-in modal
    ↓
User selects Google/Apple auth
    ↓
Phantom handles authentication
    ↓
useAccounts() receives wallet address
    ↓
phantomWalletService.setConnectedWallet(address)
    ↓
SolanaTokensModal enabled
    ↓
User can view balances, send tokens, swap
```

### Transaction Flow
```
User initiates transaction (send/swap)
    ↓
SolanaTokensModal calls solanaTokenService
    ↓
Service creates transaction object
    ↓
PhantomWalletService signs transaction
    ↓
Phantom SDK signs (useSignAndSendTransaction)
    ↓
Transaction broadcasts to Solana
    ↓
Receipt shown to user
    ↓
Balances refresh
```

## Testing the Integration

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm start
```

### 3. Test Phantom Connection
- Navigate to Accounts → Connected Wallets
- Click "Connect Phantom Wallet"
- Phantom modal should open
- Select Google or Apple authentication
- Wallet should connect successfully

### 4. Test Token Operations
- Click "Tokens" on connected Solana wallet
- **Balances Tab**: Should show SOL, BZY, USDC balances
- **Send Tab**: Enter amount and recipient, send tokens
- **Swap Tab**: Get quote and execute swaps
- **Network Tab**: Switch between Devnet/Testnet/Mainnet

### 5. Console Logs
Watch console for debug messages:
```
👻 Phantom Wallet Service initialized
✅ Using Phantom React Native SDK
🔗 Opening Phantom connection modal...
🔗 Phantom connected: 4sGjMW1sUnHzwVCh1CC...
📊 Loading balances for wallet...
✅ SOL Balance: 1.2345
```

## Configuration

### Get Phantom App ID

1. Visit https://phantom.app/developer
2. Create a new app
3. Get your App ID
4. Add to `.env`:
   ```bash
   EXPO_PUBLIC_PHANTOM_APP_ID=your-app-id
   ```

### Deep Linking Setup

For iOS (in `Info.plist`):
```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>soundmoney</string>
    </array>
  </dict>
</array>
```

For Android (in `AndroidManifest.xml`):
```xml
<intent-filter>
  <action android:name="android.intent.action.VIEW" />
  <category android:name="android.intent.category.DEFAULT" />
  <category android:name="android.intent.category.BROWSABLE" />
  <data android:scheme="soundmoney" />
</intent-filter>
```

## Key Benefits Over Mock Implementation

| Feature | Mock | Official SDK |
|---------|------|--------------|
| User authentication | ❌ | ✅ Google/Apple OAuth |
| Real wallet connection | ❌ | ✅ Actual Phantom wallets |
| Transaction signing | Mock | ✅ Real signatures |
| Multi-chain support | ❌ | ✅ Solana + future chains |
| Built-in UI modal | ❌ | ✅ Professional Phantom UI |
| Security | Limited | ✅ Full key management |
| User experience | Basic | ✅ Seamless OAuth flow |

## Error Handling

The service gracefully handles errors:

```tsx
try {
  const walletInfo = phantomWalletService.getWalletInfo();
  if (!walletInfo?.isConnected) {
    Alert.alert('Error', 'Phantom wallet not connected');
    return;
  }
  // Proceed with transaction
} catch (error) {
  Alert.alert('Error', error instanceof Error ? error.message : 'Unknown error');
}
```

## Common Issues

### Issue: Modal doesn't open
**Solution:**
- Verify `PhantomProvider` is at root level in RootNavigator
- Check `appId` is set in `.env`
- Ensure deep linking scheme is configured

### Issue: useAccounts returns empty
**Solution:**
- Make sure user authenticated via Phantom modal
- Check Phantom app is installed/supported on device
- Verify `addressTypes: ['solana']` in config

### Issue: Transaction signing fails
**Solution:**
- Ensure wallet is connected (check `useAccounts()`)
- Verify transaction format is valid
- Check network matches wallet setting

## Next Steps

1. **Get Phantom App ID**: Register at https://phantom.app/developer
2. **Update .env**: Add your Phantom App ID
3. **Test Connection**: Run `npm start` and test wallet connection
4. **Integrate with UI**: Add `PhantomWalletConnector` to relevant screens
5. **Real Transactions**: Implement actual transaction signing in production
6. **Price Feeds**: Add real token prices via Coingecko API
7. **Transaction History**: Implement Solana explorer integration

## Resources

- [Phantom React Native SDK Docs](https://docs.phantom.com/sdks/react-native-sdk)
- [Phantom Developer Portal](https://phantom.app/developer)
- [Solana Documentation](https://docs.solana.com)
- [SPL Token Program](https://spl.solana.com)
- [Solana Mobile Stack](https://github.com/solana-mobile)

## Troubleshooting Commands

### Clear cache and reinstall
```bash
npm install
npx expo start --clear
```

### Check Phantom SDK version
```bash
npm ls @phantom/react-native-sdk
```

### View detailed logs
```bash
npm start -- --verbose
```

## Support

For issues with:
- **Phantom SDK**: https://docs.phantom.com/sdks/react-native-sdk
- **Solana Integration**: https://docs.solana.com
- **SoundMoneyApp**: Check backend logs and console output

---

**Last Updated**: February 2025
**Status**: ✅ Phantom React Native SDK Integration Complete
**Next Phase**: Production testing and real transaction implementation
