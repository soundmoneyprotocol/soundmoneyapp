# Dual Token Program Support

Complete support for both **SPL Token** and **Token-2022** programs across SoundMoney.

**Reference Documentation:**
- [Solana Stake Pool](https://www.solana-program.com/docs/stake-pool/overview)
- [Token-2022 On-Chain](https://www.solana-program.com/docs/token-2022/onchain)

---

## 📋 Architecture Overview

### Token Program Comparison

| Feature | SPL Token | Token-2022 |
|---------|-----------|-----------|
| Program ID | `TokenkegQfeZyiNwAJsyFbPVwwQQfKP4xMH6DjJiL7` | `TokenzQdBbjWhAr4idvVY6medoc4U2yn27fuNvCtin` |
| Mint Account Size | 165 bytes | 165+ bytes (with extensions) |
| Transfer Instruction | `transfer` | `transfer_checked` |
| Transfer Fees | ❌ Not supported | ✅ Per-transfer fees |
| Confidential Balances | ❌ No | ✅ Encrypted balances |
| Custom Hooks | ❌ No | ✅ Transfer hooks |
| Immutable Owner | ⚠️ Limited | ✅ Full support |

---

## 🏗️ Service Architecture

### 1. **tokenProgramService** - Core Abstraction Layer

Unified API handling both token programs:

```typescript
import { tokenProgramService, TokenProgramType } from './services/tokenProgramService';

// Detect token program
const program = tokenProgramService.detectTokenProgram(tokenProgramAddress);
// Returns: 'spl-token' | 'token-2022'

// Get program ID
const programId = tokenProgramService.getTokenProgramId('token-2022');

// Parse mint info (handles both programs)
const mintInfo = tokenProgramService.parseMintInfo(data, address, 'token-2022');
// Returns: TokenMintInfo with extensions if Token-2022

// Calculate transfer fees (Token-2022)
const fee = tokenProgramService.calculateTransferFee('1000', {
  baseFee: 50, // 0.5%
  maxFee: '1000',
});

// Get transfer instruction
const instruction = tokenProgramService.getTransferInstruction(
  {
    programType: 'token-2022',
    source: '...',
    destination: '...',
    authority: '...',
    amount: '1000',
    decimals: 6,
  },
  { baseFee: 50, maxFee: '1000' }
);
```

### 2. **bzyStakingServiceV2** - Dual-Program Staking

Full staking support for both token types:

```typescript
import { bzyStakingServiceV2 } from './services/bzyStakingServiceV2';

// Get all pools
const allPools = bzyStakingServiceV2.getStakePools();

// Get pools by program
const splPools = bzyStakingServiceV2.getPoolsByProgram('spl-token');
const t22Pools = bzyStakingServiceV2.getPoolsByProgram('token-2022');

// Deposit to pool (automatic fee handling)
const position = await bzyStakingServiceV2.depositToPool(
  userAddress,
  'pool-t22-1',
  '1000'
  // Fees calculated automatically for Token-2022
);

// Get user positions filtered by program
const splPositions = bzyStakingServiceV2.getUserPositionsByProgram(
  userAddress,
  'spl-token'
);

// Get statistics by program
const splStats = bzyStakingServiceV2.getStakingStatsByProgram('spl-token');
const allStats = bzyStakingServiceV2.getAllStakingStats();
```

### 3. **artistCoinsServiceV2** - Dual-Token Trading

Trading support for both SPL and Token-2022 coins:

```typescript
import { artistCoinsServiceV2 } from './services/artistCoinsServiceV2';

// Get coins by program
const splCoins = artistCoinsServiceV2.getCoinsByProgram('spl-token');
const t22Coins = artistCoinsServiceV2.getCoinsByProgram('token-2022');

// Buy coin (automatic fee handling)
const trade = await artistCoinsServiceV2.buyCoin(
  userAddress,
  'coin-artist-2-t22',
  '100',
  '0.20' // max price
  // Transfer fees calculated for Token-2022
);

// Get positions by program
const userT22Positions = artistCoinsServiceV2.getUserPositionsByProgram(
  userAddress,
  'token-2022'
);

// Calculate swap with fee impact
const swap = artistCoinsServiceV2.calculateSwapAmount(
  'pool-t22-1',
  '1000',
  true // exact input
);
// Returns: { outputAmount, fee, impactPercent }
```

---

## 🎯 Token-2022 Extensions

### Transfer Fee Configuration

Coins can charge per-transfer fees:

```typescript
interface TransferWithFeeConfig {
  baseFee: number;        // Basis points (50 = 0.5%)
  maxFee: string;         // Maximum fee per transfer
  transferFeeAccount?: string; // Where fees accumulate
}

// Automatic fee calculation
const fee = tokenProgramService.calculateTransferFee('1000', {
  baseFee: 50,
  maxFee: '1000',
});
// Result: '5.00000000' BZY
```

### Confidential Balances

For private staking/trading:

```typescript
// Token-2022 pools can enable confidential balances
const pool: StakePoolV2 = {
  // ...
  extensions: {
    hasTransferFee: false,
    hasConfidentialBalance: true,  // ✅ Enabled
    hasCustomHooks: false,
  },
};
```

### Custom Transfer Hooks

Additional logic during transfers:

```typescript
// Automatically tracked in extensions
const coin: ArtistCoin = {
  // ...
  extensions: ['transfer_fee', 'custom_hooks'],
  // Custom hook might enforce: vesting, staking requirements, etc.
};
```

---

## 🔄 Migration Guide

### From SPL Token to Dual Support

#### Step 1: Update Service Calls

**Before (SPL only):**
```typescript
import { bzyStakingService } from './services/bzyStakingService';
const pools = bzyStakingService.getStakePools();
```

**After (Dual support):**
```typescript
import { bzyStakingServiceV2 } from './services/bzyStakingServiceV2';
const allPools = bzyStakingServiceV2.getStakePools();
const splPools = bzyStakingServiceV2.getPoolsByProgram('spl-token');
const t22Pools = bzyStakingServiceV2.getPoolsByProgram('token-2022');
```

#### Step 2: Handle Fees in UI

**Updated Model:**
```typescript
interface StakingTransaction {
  amount: string;
  fee?: string;          // New: Transfer fee if Token-2022
  feeProgram: TokenProgramType;
  // ... other fields
}
```

**Display Example:**
```typescript
const fee = transaction.fee ? parseFloat(transaction.fee) : 0;
const net = parseFloat(transaction.amount) - fee;

<Text>Amount: {transaction.amount} BZY</Text>
{fee > 0 && (
  <Text style={{color: 'orange'}}>
    Transfer Fee: -{fee.toFixed(4)} BZY ({transaction.feeProgram})
  </Text>
)}
<Text>Net: {net.toFixed(4)} BZY</Text>
```

#### Step 3: Update Components

**BZYStakingModal:**
```typescript
// Show which program each pool uses
<View style={styles.poolBadge}>
  <Text>{pool.tokenProgram === 'token-2022' ? '⭐ Token-2022' : 'SPL'}</Text>
</View>

// Display fees for Token-2022
{pool.transferFeeConfig && (
  <Text>Transfer Fee: {(pool.transferFeeConfig.baseFee / 100).toFixed(2)}%</Text>
)}
```

---

## 📊 Statistics & Monitoring

### Get Stats by Program

```typescript
// SPL Token statistics
const splStats = bzyStakingServiceV2.getStakingStatsByProgram('spl-token');
// {
//   totalStaked: "1500000.00000000",
//   totalPoolTokens: "1500000.00000000",
//   averageAPY: 12.5,
//   participantCount: 245,
//   totalTransferFees: "0.00000000"
// }

// Token-2022 statistics
const t22Stats = bzyStakingServiceV2.getStakingStatsByProgram('token-2022');
// {
//   totalStaked: "2800000.00000000",
//   totalPoolTokens: "2800000.00000000",
//   averageAPY: 15.0,
//   participantCount: 382,
//   totalTransferFees: "45000.00000000"  // Accumulated transfer fees
// }

// Combined statistics
const allStats = bzyStakingServiceV2.getAllStakingStats();
// {
//   totalStaked: "4300000.00000000",
//   totalByProgram: {
//     'spl-token': "1500000.00000000",
//     'token-2022': "2800000.00000000"
//   },
//   averageAPY: 14.1,
//   participantCount: 627,
//   totalFees: "45000.00000000"
// }
```

### Market Statistics

```typescript
const marketStats = artistCoinsServiceV2.getMarketStats();
// {
//   totalCoins: 4,
//   totalMarketCap: "860000000.00000000",
//   coinsOnSPL: 2,
//   coinsOnT22: 2,
//   avgTransferFee: 37.5  // Average basis points
// }
```

---

## 🔐 Security Considerations

### Transfer Fee Handling

Token-2022 transfer fees are mandatory:

```typescript
// BEFORE: Calculate withdrawal
const amount = (poolTokens / totalTokens) * totalStaked;

// AFTER: Account for fees
const amount = (poolTokens / totalTokens) * totalStaked;
const fee = tokenProgramService.calculateTransferFee(amount, feeConfig);
const netAmount = amount - fee;  // User receives this
```

### Confidential Balances

Private staking/trading encrypted on-chain:

```typescript
// User balances are encrypted when extension enabled
const position: UserStakePositionV2 = {
  // ...
  // These fields remain public for ownership proof
  poolTokens: "100.00000000",

  // Actual amount might be encrypted on-chain
  // Decryption requires user's private key
};
```

---

## 🚀 Deployment Checklist

- [ ] Test staking on SPL Token pools
- [ ] Test staking on Token-2022 pools
- [ ] Verify transfer fee calculations
- [ ] Test with different fee percentages (0.3%, 0.5%, 1%)
- [ ] Test confidential balance operations
- [ ] Test trading both coin types
- [ ] Verify liquidity pool swaps with fees
- [ ] Test transaction history across programs
- [ ] Validate APY calculations with/without fees
- [ ] Test user experience with mixed portfolios

---

## 📁 Files Added/Updated

### New Files
- `src/services/tokenProgramService.ts` - Core token program abstraction
- `src/services/bzyStakingServiceV2.ts` - Dual-token staking
- `src/services/artistCoinsServiceV2.ts` - Dual-token coin trading
- `DUAL_TOKEN_SUPPORT.md` - This file

### Files to Update
- `src/components/BZYStakingModal.tsx` - Add Token-2022 pool display
- `src/screens/StreamingPaymentsScreen.tsx` - Link staking feature
- Theme colors for Token-2022 indicators (⭐ vs standard)

---

## 🎓 Learning Resources

### Understanding SPL Token vs Token-2022

1. **SPL Token (Simpler)**
   - Fixed 165-byte account size
   - No extensions
   - Faster, lower cost
   - Limited features

2. **Token-2022 (Extensible)**
   - Variable account size
   - Extensions for features
   - Transfer fees, privacy, custom logic
   - Future-proof design

### Common Patterns

**Pattern 1: Check Program Type**
```typescript
if (coin.tokenProgram === 'token-2022') {
  // Handle Token-2022 specific logic
  // e.g., transfer fees, confidential balances
} else {
  // Handle SPL Token logic
}
```

**Pattern 2: Calculate with Fees**
```typescript
const gross = parseFloat(amount);
const fee = coin.tokenProgram === 'token-2022'
  ? parseFloat(calculateFee(amount))
  : 0;
const net = gross - fee;
```

**Pattern 3: Display Program Info**
```typescript
const programLabel = pool.tokenProgram === 'token-2022'
  ? `Token-2022 ${pool.extensions?.join(', ')}`
  : 'SPL Token';
```

---

## ❓ FAQ

**Q: Which token program should users prefer?**
A: It depends on needs:
- SPL Token: Lower costs, simpler
- Token-2022: Privacy, advanced features, ecosystem alignment

**Q: Are transfer fees taken from staking rewards?**
A: Yes, fees are automatically deducted. We show net amounts to users.

**Q: Can I swap between programs?**
A: Not directly. Users need separate transactions for each program's tokens.

**Q: What if I hold both SPL and Token-2022 versions of a coin?**
A: They're separate assets. Your portfolio might show both.

**Q: Are confidential balances readable by me?**
A: Only with your private key. The protocol handles encryption/decryption.

---

**Status:** ✅ Ready for Implementation
**Last Updated:** 2026-02-20
