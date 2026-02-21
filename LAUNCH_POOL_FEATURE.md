# Launch Pool Feature

Complete implementation of "Launch Pool" functionality with automatic pool address generation for Streaming Payments integration.

---

## 📋 Overview

### What Changed

**Before:**
- "Launch Token" button in Bezy screen
- Manual pool address entry

**After:**
- "Launch Pool" button in Bezy screen
- Automatic Solana-format pool address generation
- Pool address display in Launch Pool modal
- One-click copy to clipboard
- Integration with Streaming Payments

---

## 🏗️ Architecture

### 1. **poolAddressService.ts** - New Service

Generates and manages Solana pool addresses:

```typescript
import { poolAddressService } from './services/poolAddressService';

// Create a streaming pool
const pool = poolAddressService.createStreamingPool(
  'SoundMoney Streaming Pool',
  'token-2022'
);

// Result:
// {
//   id: "stream-1708377600000",
//   address: "SPxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
//   type: "streaming",
//   name: "SoundMoney Streaming Pool",
//   tokenProgram: "token-2022",
//   status: "active"
// }
```

**Key Methods:**
- `createStreamingPool(name, tokenProgram)` - Create streaming pool
- `createStakingPool(name, tokenProgram)` - Create staking pool
- `createLiquidityPool(name, tokenA, tokenB, tokenProgram)` - Create liquidity pool
- `formatAddress(address, chars)` - Format for display
- `getLatestPoolAddress()` - Get most recent pool
- `generateDefaultPools()` - Create standard pools

**Pool Address Format:**
- Prefix: `SP` for streaming, `ST` for staking, `LP` for liquidity
- Solana base58-encoded: 44 character address
- Example: `SPa9Xyz1B2c3DeF4gHij5Klm6nOp7QrSt8UvWx9`

### 2. **BezyScreen.tsx** - Updated UI

**Changes:**
- Line 305: "Launch Token" → "Launch Pool"
- Line 438: Modal title updated
- Line 586: Button text "Launch Token on SoundMoney" → "Launch Pool on SoundMoney"
- New state: `generatedPool` for storing generated address
- New handler: `handleLaunchPool()` generates pool on button press

**Pool Generation Flow:**
```
User clicks "Launch Pool"
    ↓
poolAddressService.createStreamingPool() called
    ↓
New PoolAddress object created
    ↓
Modal shows:
  - Pool address (base58)
  - Token program (⭐ Token-2022 or 💰 SPL)
  - Copy button
  - Pool metadata
    ↓
User can copy address to clipboard
    ↓
Address ready to use in Streaming Payments
```

### 3. **StreamingPaymentsScreen.tsx** - Integration Point

Pool address input field already exists at line 450-462:

```typescript
<View style={styles.inputContainer}>
  <Text style={[styles.inputLabel, { color: colors.text.secondary }]}>
    Pool Address
  </Text>
  <TextInput
    style={[styles.input, { backgroundColor: colors.background.card, color: colors.text.primary }]}
    value={poolAddress}
    onChangeText={setPoolAddress}
    placeholder="Enter pool address"
    placeholderTextColor={colors.text.secondary}
    editable={walletConnected && !loading}
  />
</View>
```

**User Flow:**
1. Go to Bezy screen
2. Click "Launch Pool"
3. Copy pool address from modal
4. Navigate to Support Screen → Streaming Payments
5. Paste pool address into "Pool Address" field
6. Click "Connect to Pool"

---

## 🎯 Address Generation Details

### Solana Pubkey Format

Generated addresses follow Solana's base58-encoding standard:

```
Alphabet: 123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz
(No 0, I, O, or l to avoid confusion)

Format: [2-char prefix][42-char random]
Examples:
  SPa1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8s
  STx9Y8z7W6v5U4t3S2r1Q0p9O8n7M6l5K4j3
  LPf5G4h3I2j1K0l9M8n7O6p5Q4r3S2t1U0v9
```

### Token Program Support

**SPL Token** (Original)
- Standard Solana token program
- Simpler, lower cost
- No extensions
- Label: `💰 SPL`

**Token-2022** (Enhanced)
- Extended functionality
- Transfer fees, confidential balances, custom hooks
- Label: `⭐ Token-2022`

---

## 📊 Pool Types

### 1. **Streaming Pools**
For real-time payment streaming

```typescript
const streamPool = poolAddressService.createStreamingPool(
  'SoundMoney Streaming Payments',
  'token-2022'
);
// Prefix: ST
// Use: Payment flows between creator and fans
```

### 2. **Staking Pools**
For BZY/Audius coin staking

```typescript
const stakePool = poolAddressService.createStakingPool(
  'SoundMoney Premium Staking',
  'token-2022'
);
// Prefix: SP
// Use: Earn rewards through staking
```

### 3. **Liquidity Pools**
For token swaps

```typescript
const lpPool = poolAddressService.createLiquidityPool(
  'BZY/AUDIO',
  'BZYTokenMint...',
  'AudioMint...',
  'token-2022'
);
// Prefix: LP
// Use: DEX trading and liquidity provision
```

---

## 🔄 Usage Examples

### Generate Pool and Use in Streaming Payments

**Step 1: Launch Pool from Bezy Screen**
```typescript
// BezyScreen.tsx - handleLaunchPool()
const newPool = poolAddressService.createStreamingPool(
  'SoundMoney Streaming Pool',
  'token-2022'
);
setGeneratedPool(newPool);
setShowLaunchModal(true);
```

**Step 2: Display in Modal**
```
Generated Pool Address
🏊 Type: Streaming
⭐ Program: Token-2022

SPa9Xyz1B2c3DeF4gHij5Klm6nOp7QrSt8UvWx9

[📋 Copy] [Active] [Today]
```

**Step 3: Use in Streaming Payments**
```typescript
// User navigates to Streaming Payments
// Pastes address into Pool Address field:
setPoolAddress('SPa9Xyz1B2c3DeF4gHij5Klm6nOp7QrSt8UvWx9');

// Clicks "Connect to Pool"
handleConnectToPool();
```

---

## 🎛️ Configuration

### Default Pools (Generated on Demand)

```typescript
const defaultPools = poolAddressService.generateDefaultPools();
// Returns 9 pools:
// - 3 Staking pools (SPL, Token-2022, Token-2022 Private)
// - 3 Liquidity pools (BZY/AUDIO, BZY/AUDIO-P, BZY/WAVE)
// - 3 Streaming pools (Standard, Creator Revenue, Artist Royalty)
```

### Pool Statistics

```typescript
const stats = poolAddressService.getPoolStats();
// {
//   totalPools: 9,
//   liquidityPools: 3,
//   stakingPools: 3,
//   streamingPools: 3,
//   splTokenPools: 2,
//   token2022Pools: 7
// }
```

---

## 📁 Files Created/Updated

### New Files
- `src/services/poolAddressService.ts` - Pool address generation
- `LAUNCH_POOL_FEATURE.md` - This documentation

### Updated Files
- `src/screens/BezyScreen.tsx` - "Launch Token" → "Launch Pool"
  - Line 305: Button text
  - Line 438: Modal title
  - Line 586: Action button text
  - New state: `generatedPool`, `poolCopied`
  - New handler: `handleLaunchPool()`, `handleCopyPoolAddress()`

### Existing Integration Points
- `src/screens/StreamingPaymentsScreen.tsx` - Already has pool address input field
- Pool address field ready to receive generated addresses

---

## 🚀 Next Steps

### Implementation Checklist

- [ ] Test "Launch Pool" button in Bezy screen
- [ ] Verify pool address generation
- [ ] Test copy-to-clipboard functionality
- [ ] Test address paste in Streaming Payments
- [ ] Test "Connect to Pool" with generated address
- [ ] Verify SPL Token vs Token-2022 label display
- [ ] Test pool address formatting for display
- [ ] Verify pool metadata (type, status, created date)
- [ ] Test default pool generation
- [ ] Test pool statistics calculation

### Future Enhancements

1. **Blockchain Integration**
   - Deploy actual pools on Solana mainnet
   - Track on-chain pool state
   - Real transaction execution

2. **Pool Management UI**
   - Dashboard showing all user pools
   - Pool analytics and performance
   - Pool editing/configuration

3. **Advanced Features**
   - Pool templates for common setups
   - Multi-sig pool administration
   - Pool governance voting

---

## 📞 Integration with Other Features

### BZY Staking Service V2
```typescript
// Use generated pool address for staking pools
const stakingPool = poolAddressService.createStakingPool(
  'SoundMoney Premium Staking'
);
// Pass to bzyStakingServiceV2:
await bzyStakingServiceV2.depositToPool(
  userAddress,
  stakingPool.id,
  amount
);
```

### Artist Coins Service V2
```typescript
// Use for liquidity pools
const lpPool = poolAddressService.createLiquidityPool(
  'BZY/AUDIO',
  bzyMint,
  audioMint,
  'token-2022'
);
// Track in artistCoinsServiceV2
```

### Token Program Service
```typescript
// Verify token program compatibility
const program = tokenProgramService.detectTokenProgram(
  generatedPool.address
);
// Use Token-2022 features if applicable
```

---

**Status:** ✅ Ready for Integration
**Last Updated:** 2026-02-20
