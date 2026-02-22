# Solana Services Integration Guide

This guide explains how to use the new production-ready Solana services for balance fetching, transaction tracking, and wallet integration.

## 📦 New Services Overview

### 1. **solanaRpcService.ts** - RPC Integration
Low-level Solana blockchain interactions with fallback support.

**Key Features:**
- Real SOL balance fetching
- SPL token balance queries
- Transaction confirmation tracking
- Fee estimation
- RPC endpoint switching with fallbacks

**Usage Examples:**

```typescript
import { solanaRpcService } from '../services/solanaRpcService';

// Get SOL balance
const balance = await solanaRpcService.getBalance('YOUR_WALLET_ADDRESS');
console.log(`Balance: ${balance} SOL`);

// Get all token balances
const tokens = await solanaRpcService.getTokenBalances('YOUR_WALLET_ADDRESS');
tokens.forEach(token => {
  console.log(`${token.symbol}: ${token.uiAmount}`);
});

// Wait for transaction confirmation
const status = await solanaRpcService.confirmTransaction(signature, 30000);
if (status.status === 'success') {
  console.log('Transaction confirmed!');
}

// Get transaction details
const tx = await solanaRpcService.getTransaction(signature);
console.log(`Block time: ${tx?.blockTime}`);

// Switch RPC endpoint
await solanaRpcService.switchRpcEndpoint('https://api.mainnet-beta.solana.com');
```

---

### 2. **useSolanaBalance.ts** - React Hook
React hooks for real-time balance updates with auto-refresh.

**Hooks Provided:**

#### `useSolanaBalance()`
Fetches and monitors SOL balance with automatic refresh.

```typescript
import { useSolanaBalance } from '../hooks/useSolanaBalance';

export const BalanceComponent = () => {
  const {
    solBalance,           // The current balance
    loading,              // Loading state
    error,                // Any errors
    lastUpdated,          // Last update timestamp
    isStale,              // Is cache stale?
    refetch,              // Manual refresh function
    formattedBalance,     // "1.2345 SOL"
    formattedBalanceShort,// "1.23 SOL"
    estimatedUsd,         // "185.25 USD"
  } = useSolanaBalance({
    refreshInterval: 10000,  // Auto-refresh every 10 seconds
    walletAddress: undefined, // Use connected wallet (optional)
    autoRefresh: true,        // Enable auto-refresh
    enableStaleCheck: true,   // Check if balance is stale
    staleThreshold: 60000,    // Consider stale after 60 seconds
  });

  if (loading) return <Text>Loading balance...</Text>;
  if (error) return <Text>Error: {error.message}</Text>;

  return (
    <View>
      <Text style={{ fontSize: 24, fontWeight: 'bold' }}>
        {formattedBalance}
      </Text>
      <Text style={{ color: '#666' }}>
        ≈ ${estimatedUsd}
      </Text>
      {isStale && <Text style={{ color: 'orange' }}>Data is stale</Text>}
      <TouchableOpacity onPress={refetch}>
        <Text>Refresh</Text>
      </TouchableOpacity>
    </View>
  );
};
```

#### `useSolanaTokenBalances()`
Fetches all SPL token balances.

```typescript
import { useSolanaTokenBalances } from '../hooks/useSolanaBalance';

export const TokenListComponent = () => {
  const {
    tokens,      // Array of token objects
    loading,     // Loading state
    error,       // Any errors
    refetch,     // Manual refresh
    tokenCount,  // Number of tokens
  } = useSolanaTokenBalances({
    refreshInterval: 15000,
    autoRefresh: true,
  });

  return (
    <View>
      <Text>Tokens: {tokenCount}</Text>
      <FlatList
        data={tokens}
        keyExtractor={(item) => item.mint}
        renderItem={({ item }) => (
          <View>
            <Text>{item.symbol}</Text>
            <Text>{item.uiAmount}</Text>
          </View>
        )}
      />
      <TouchableOpacity onPress={refetch}>
        <Text>Refresh Tokens</Text>
      </TouchableOpacity>
    </View>
  );
};
```

---

### 3. **transactionHistoryService.ts** - Transaction Tracking
Manages transaction history, caching, and monitoring.

**Key Features:**
- Fetch transaction history
- Get detailed transaction info
- Track pending transactions
- Cache with auto-expiry
- Export transaction history

**Usage Examples:**

```typescript
import { transactionHistoryService } from '../services/transactionHistoryService';

// Get transaction history
const history = await transactionHistoryService.getTransactionHistory(
  'YOUR_WALLET_ADDRESS',
  50  // limit to 50 transactions
);
history.forEach(tx => {
  console.log(`${tx.signature}: ${tx.status}`);
});

// Get detailed transaction info
const details = await transactionHistoryService.getTransactionDetails(signature);
console.log(`Amount: ${details?.amount}`);
console.log(`Fee: ${details?.fee}`);

// Track a pending transaction
const status = await transactionHistoryService.trackPendingTransaction(
  transactionSignature,
  30000  // 30 second timeout
);
if (status.status === 'success') {
  console.log('Transaction confirmed!');
}

// Get pending transactions
const pending = transactionHistoryService.getPendingTransactions();
console.log(`Pending: ${pending.length}`);

// Check transaction status
const status = await transactionHistoryService.getTransactionStatus(signature);

// Clear expired cache
await transactionHistoryService.clearExpiredCache();

// Get cache stats
const stats = transactionHistoryService.getStatistics();
console.log(`Cached: ${stats.cachedTransactions}`);
console.log(`Pending: ${stats.pendingTransactions}`);

// Export transaction history
const json = await transactionHistoryService.exportTransactionHistory(walletAddress);
console.log(json);
```

---

## 🔌 Integration with Existing Services

### Update: walletManagementService.ts

Add real balance fetching instead of mock data:

```typescript
// Add to walletManagementService.ts
import { solanaRpcService } from './solanaRpcService';

async getWalletBalance(walletId: string): Promise<WalletBalance | null> {
  try {
    const wallet = this.wallets.get(walletId);
    if (!wallet || wallet.chain !== SupportedChain.SOLANA) {
      return null;
    }

    // Use real RPC service instead of mock
    const solBalance = await solanaRpcService.getBalance(wallet.address);
    const tokens = await solanaRpcService.getTokenBalances(wallet.address);

    const tokenBalances: Record<string, string> = {};
    for (const token of tokens) {
      tokenBalances[token.symbol] = token.balance;
    }

    return {
      native: solBalance.toString(),
      tokens: tokenBalances,
    };
  } catch (error) {
    console.error('Failed to get wallet balance:', error);
    return null;
  }
}
```

### Update: StreamingPaymentsScreen.tsx

Track streaming payments with real transactions:

```typescript
import { transactionHistoryService } from '../services/transactionHistoryService';
import { useSolanaBalance } from '../hooks/useSolanaBalance';

export const StreamingPaymentsScreen = () => {
  const { solBalance, formattedBalance, refetch: refreshBalance } = useSolanaBalance({
    refreshInterval: 5000,
  });
  const [transactionSignature, setTransactionSignature] = useState<string | null>(null);

  const handleStartPayment = async (amount: number) => {
    try {
      // Send transaction...
      const txSignature = await sendTransaction(...);
      setTransactionSignature(txSignature);

      // Track the transaction
      const status = await transactionHistoryService.trackPendingTransaction(
        txSignature
      );

      if (status.status === 'success') {
        // Refresh balance after successful transaction
        await refreshBalance();
        Alert.alert('Success', 'Payment confirmed!');
      }
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <View>
      <Text>Balance: {formattedBalance}</Text>
      {/* Payment UI */}
    </View>
  );
};
```

---

## 🌐 Environment Setup

Add to your `.env` file:

```bash
# Solana RPC Configuration
EXPO_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
# For production, use a provider:
# EXPO_PUBLIC_SOLANA_RPC_URL=https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
# Or Alchemy: https://solana-devnet.g.alchemy.com/v2/YOUR_API_KEY
# Or QuickNode: https://devnet.helius-rpc.com/

# Phantom Configuration
EXPO_PUBLIC_PHANTOM_APP_ID=your-phantom-app-id
EXPO_PUBLIC_APP_SCHEME=yourappscheme
```

---

## 🎯 Best Practices

### Balance Fetching
```typescript
// ✅ Good: Use hook with auto-refresh
const { solBalance } = useSolanaBalance({ refreshInterval: 10000 });

// ❌ Avoid: Manual service calls in render loops
const balance = await solanaRpcService.getBalance(address); // In useEffect only!
```

### Error Handling
```typescript
// ✅ Good: Check for errors and stale data
const { solBalance, error, isStale, refetch } = useSolanaBalance();

if (error) return <ErrorView error={error} onRetry={refetch} />;
if (isStale) return <Text>Refreshing...</Text>;

// ❌ Avoid: Ignoring errors
const balance = await solanaRpcService.getBalance(address); // No error handling
```

### Transaction Tracking
```typescript
// ✅ Good: Always track pending transactions
const status = await transactionHistoryService.trackPendingTransaction(signature);

// ❌ Avoid: Fire and forget
await sendTransaction(...); // No tracking
```

---

## 📊 Performance Considerations

### Caching
- Transaction cache expires after 24 hours
- Auto-refresh respects network intervals
- Stale data detection prevents using old balance

### RPC Optimization
- Fallback RPC endpoints prevent total failures
- Connection pooling reduces overhead
- Batch requests where possible

### Memory Management
- Clear expired cache periodically: `transactionHistoryService.clearExpiredCache()`
- Unsubscribe from listeners on component unmount
- Use `cleanup()` when services no longer needed

---

## 🐛 Troubleshooting

### RPC Connection Failed
```typescript
// Try switching RPC endpoint
const success = await solanaRpcService.switchRpcEndpoint(
  'https://api.mainnet-beta.solana.com'
);
```

### Balance Not Updating
```typescript
// Check if wallet is connected
const isConnected = phantomWalletService.isWalletConnected();

// Manually refresh
const { refetch } = useSolanaBalance();
await refetch();
```

### Stale Transaction Data
```typescript
// Clear old cache
await transactionHistoryService.clearExpiredCache();

// Check cache statistics
const stats = transactionHistoryService.getStatistics();
console.log(`Cache size: ${stats.cacheSize}`);
```

---

## 🚀 Next Steps

1. **Integrate with WalletConnectionModal** - Use `useSolanaBalance` to show real balances
2. **Add Transaction History Screen** - Display transactions from `transactionHistoryService`
3. **Implement Payment Confirmation** - Use transaction tracking for BZY payments
4. **Add Balance Notifications** - Alert users when balance changes significantly
5. **Support Token Swaps** - Track swap transactions and parse swap details

---

## 📚 Related Files

- `src/services/solanaRpcService.ts` - RPC service
- `src/hooks/useSolanaBalance.ts` - React hooks
- `src/services/transactionHistoryService.ts` - Transaction service
- `src/services/phantomWalletService.ts` - Phantom wallet (existing)
- `src/services/walletManagementService.ts` - Wallet management (existing)

---

**Last Updated:** 2026-02-20
