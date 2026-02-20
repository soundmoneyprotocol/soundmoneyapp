# Solana SPL Token Integration Guide

## Overview
This guide documents the complete Solana and SPL token integration added to the ConnectedWallets modal, including token balances, send/receive, swaps, and network switching.

## What Was Implemented

### 1. **Solana Token Service** (`src/services/solanaTokenService.ts`)
Core service for Solana blockchain operations:
- ✅ SPL token balance checking (SOL, BZY, USDC)
- ✅ Multi-token balance retrieval
- ✅ Send SOL transactions
- ✅ Send SPL token transactions
- ✅ Network switching (mainnet/testnet/devnet)
- ✅ Network info & status checking
- ✅ Swap quotes (Jupiter integration ready)
- ✅ Transaction history
- ✅ RPC connection management

### 2. **Phantom Wallet Service** (`src/services/phantomWalletService.ts`)
Phantom wallet management:
- ✅ Phantom wallet connection/disconnection
- ✅ Auto-reconnect to previously connected wallet
- ✅ Network switching via Phantom
- ✅ Transaction signing
- ✅ Message signing
- ✅ Connection status monitoring
- ✅ Event listeners (connection/network changes)
- ✅ Persistent wallet data (AsyncStorage)

### 3. **Solana Tokens Modal** (`src/components/SolanaTokensModal.tsx`)
Comprehensive UI for Solana operations with 4 tabs:

#### Tab 1: Balances
- Display all SPL token balances
- Show connection status
- Real-time balance updates
- Token details (symbol, name, amount)

#### Tab 2: Send
- Send SOL to any wallet
- Send SPL tokens to any wallet
- Recipient address input
- Amount input with available balance hint
- Transaction confirmation & signature display

#### Tab 3: Swap
- Get swap quotes (SOL ↔ BZY, SOL ↔ USDC, etc.)
- View swap details:
  - Receive amount
  - Price impact
  - Transaction fee
- Execute swap transaction
- Quote display with detailed breakdown

#### Tab 4: Network
- View current network (Mainnet/Testnet/Devnet)
- Switch between networks with radio buttons
- Network status indicator
- Production vs Testing labels

### 4. **Updated WalletConnectionModal** (`src/components/WalletConnectionModal.tsx`)
Enhanced with:
- New "Tokens" button for Solana wallets
- Integration with SolanaTokensModal
- Pass wallet address to tokens modal
- Seamless UX for token management

## Supported Tokens

The system is pre-configured for:

```typescript
SOL  - Solana (native)
BZY  - Bezy Token (SPL)
USDC - USD Coin (SPL)
```

Add more tokens by updating `TOKENS` in `solanaTokenService.ts`:

```typescript
export const TOKENS = {
  SOL: { symbol: 'SOL', name: 'Solana', decimals: 9, mint: null },
  BZY: { symbol: 'BZY', name: 'Bezy Token', decimals: 6, mint: 'BZYx3kVg4...' },
  USDC: { symbol: 'USDC', name: 'USD Coin', decimals: 6, mint: 'EPjFWaLb3o...' },
  // Add custom tokens here
};
```

## Supported Networks

```
mainnet-beta  - Production Solana network
testnet       - Testing network (faucet available)
devnet        - Development network (unlimited faucet)
```

## User Flow

### 1. Viewing Token Balances
```
User Opens ConnectedWallets Modal
    ↓
Views "Wallets" tab
    ↓
Clicks "Tokens" button on Solana wallet
    ↓
SolanaTokensModal opens to Balances tab
    ↓
Loads all SPL token balances
    ↓
Displays SOL, BZY, USDC balances
    ↓
Shows connection status
```

### 2. Sending Tokens
```
User Clicks "Tokens" on Solana wallet
    ↓
Clicks "Send" tab
    ↓
Selects token (SOL/BZY/USDC)
    ↓
Enters amount & recipient address
    ↓
Clicks "Send" button
    ↓
Phantom wallet prompts to sign
    ↓
Transaction broadcasted
    ↓
Signature displayed
    ↓
Balances refresh
```

### 3. Swapping Tokens
```
User Clicks "Tokens" on Solana wallet
    ↓
Clicks "Swap" tab
    ↓
Selects from/to tokens
    ↓
Enters amount to swap
    ↓
Clicks "Get Quote"
    ↓
Displays swap details (amount, impact, fee)
    ↓
Clicks "Execute Swap"
    ↓
Phantom signs transaction
    ↓
Swap executed
    ↓
Balances update
```

### 4. Switching Networks
```
User Clicks "Tokens" on Solana wallet
    ↓
Clicks "Network" tab
    ↓
Selects network (Mainnet/Testnet/Devnet)
    ↓
Confirms network switch
    ↓
Balances refresh on new network
    ↓
Network info updates
```

## Key Features

### 🔄 Real-time Balance Updates
- Fetches balances from Solana RPC
- Supports multiple tokens simultaneously
- Handles token account creation

### 💳 Send & Receive
- Native SOL transfers
- SPL token transfers
- Associated token account handling
- Transaction signature confirmation

### 🔀 Token Swaps
- Quote generation for token pairs
- Price impact calculation
- Transaction fee estimation
- Jupiter integration ready (mock for now)

### 🌐 Multi-Network Support
- Mainnet production
- Testnet for testing
- Devnet for development
- Persistent network preference

### 👻 Phantom Wallet
- Auto-connect to previous wallet
- Connection persistence
- Network awareness
- Event listeners for changes

### 🛡️ Security
- Phantom handles key management
- No private keys in app
- User confirmation for transactions
- AsyncStorage encryption

## Installation & Setup

### 1. Ensure Dependencies are Installed
```bash
npm install
```

Required packages already in `package.json`:
- `@solana/web3.js` - Solana blockchain
- `@solana/spl-token` - SPL token support

### 2. Add Token Mints (Important!)
Update token mint addresses in `solanaTokenService.ts`:

```typescript
export const TOKENS = {
  // ... other tokens
  BZY: {
    symbol: 'BZY',
    name: 'Bezy Token',
    decimals: 6,
    mint: 'YOUR_BZY_MINT_ADDRESS', // Replace this
  },
};
```

### 3. Start Development Server
```bash
npm start
```

## API Reference

### solanaTokenService

#### Methods:
```typescript
// Network Management
switchNetwork(network: SolanaNetwork): void
getCurrentNetwork(): SolanaNetwork
getNetworkInfo(): Promise<NetworkInfo>

// Balance Operations
getSolBalance(walletAddress: string): Promise<string>
getTokenBalance(walletAddress: string, tokenMint: string): Promise<string>
getAllTokenBalances(walletAddress: string): Promise<TokenBalance[]>

// Transaction Operations
sendSol(wallet: any, toAddress: string, amount: number): Promise<TransactionResult>
sendToken(wallet: any, toAddress: string, tokenMint: string, amount: number): Promise<TransactionResult>
getSwapQuote(fromToken: string, toToken: string, amount: string): Promise<SwapQuote>
executeSwap(wallet: any, fromToken: string, toToken: string, amount: string): Promise<TransactionResult>

// History
getTransactionHistory(walletAddress: string, limit?: number): Promise<Transaction[]>
```

### phantomWalletService

#### Methods:
```typescript
// Connection
connectToPhantom(): Promise<WalletInfo>
disconnect(): Promise<void>
isWalletConnected(): boolean

// Network
switchNetwork(network: SolanaNetwork): Promise<void>
getCurrentNetwork(): SolanaNetwork
getAvailableNetworks(): SolanaNetwork[]

// Signing
signMessage(message: string): Promise<string>
signTransaction(transaction: any): Promise<any>
signAndSendTransaction(transaction: any): Promise<string>

// Status
getConnectionStatus(): ConnectionStatus
getWalletInfo(): WalletInfo | null
getPublicKey(): PublicKey | null

// Events
onConnectionChange(callback: (connected: boolean) => void): () => void
onNetworkChange(callback: (network: SolanaNetwork) => void): () => void
```

## Configuration

### Custom RPC Endpoints
In `solanaTokenService.ts`, modify `initializeConnections()`:

```typescript
const networks: Record<SolanaNetwork, string> = {
  'mainnet-beta': 'https://your-rpc-endpoint.com',
  'testnet': 'https://your-testnet-rpc.com',
  'devnet': 'https://your-devnet-rpc.com',
};
```

### Add New Tokens
In `solanaTokenService.ts`:

```typescript
export const TOKENS = {
  // ... existing tokens
  CUSTOM: {
    symbol: 'CUSTOM',
    name: 'Custom Token',
    decimals: 8,
    mint: 'CUSTOM_MINT_ADDRESS',
  },
};
```

## Testing Checklist

- [ ] Can view SOL balance
- [ ] Can view SPL token balances
- [ ] Can send SOL to valid address
- [ ] Can send SPL tokens
- [ ] Transaction signatures display
- [ ] Can get swap quotes
- [ ] Can view swap details
- [ ] Can execute swap (if provider configured)
- [ ] Can switch between networks
- [ ] Network indicator updates
- [ ] Connection status shows correctly
- [ ] Balances refresh after transactions
- [ ] Phantom wallet persists connection
- [ ] Can disconnect wallet

## Troubleshooting

### "Failed to get token balance"
- Check token mint address is correct
- Ensure wallet has tokens for the network
- Verify RPC endpoint is accessible

### "Phantom wallet not installed"
- Install Phantom wallet browser extension
- Or use web.phantom.app for testing

### "Transaction failed"
- Check wallet has sufficient SOL for fees
- Verify recipient address is valid
- Check network selection matches wallet

### "Network switch failed"
- Ensure network is supported (mainnet/testnet/devnet)
- Verify RPC endpoint for network is accessible
- Reconnect Phantom wallet if issues persist

## Advanced: Jupiter Swap Integration

To enable real swaps with Jupiter:

1. Install Jupiter SDK:
```bash
npm install @jup-ag/api @jup-ag/react-hook
```

2. Update `executeSwap()` in solanaTokenService.ts:
```typescript
// Replace mock implementation with actual Jupiter API calls
```

3. Get API key from https://api.jup.ag/

## Performance Optimization

### Caching
The service caches RPC connections:
```typescript
private connections: Map<SolanaNetwork, Connection> = new Map();
```

### Batch Operations
Get multiple token balances at once:
```typescript
const balances = await solanaTokenService.getAllTokenBalances(address);
```

### Event Listeners
Subscribe to changes instead of polling:
```typescript
phantomWalletService.onNetworkChange((network) => {
  // Handle network change
});
```

## Next Steps

1. **Add Real Swap Provider**
   - Integrate Jupiter API for real swaps
   - Add slippage tolerance settings

2. **Token Transfers History**
   - Display transaction history in modal
   - Add transaction details view

3. **Balance Refresh**
   - Add pull-to-refresh functionality
   - Auto-refresh on intervals

4. **Token Search**
   - Add token search/filter
   - Display token prices

5. **Custom Tokens**
   - Allow users to add custom tokens
   - Persist custom token list

## Resources

- [Solana Documentation](https://docs.solana.com)
- [SPL Token Program](https://spl.solana.com)
- [Jupiter Aggregator](https://jup.ag)
- [Phantom Wallet](https://phantom.app)
- [Solana Web3.js](https://github.com/solana-labs/solana-web3.js)

## Support

For issues:
1. Check RPC endpoint is responsive
2. Verify token mint addresses
3. Ensure Phantom is installed
4. Check network selection
5. Review console logs for detailed errors

---

**Last Updated**: February 2025
**Status**: ✅ Complete & Ready for Testing
