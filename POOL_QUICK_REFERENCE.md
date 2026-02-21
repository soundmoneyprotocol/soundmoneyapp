# Pool Testing & Management - Quick Reference

Fast lookup guide for common pool operations and testing procedures.

---

## 🚀 Quick Start

### Test Pool Generation (2 minutes)

```bash
# 1. Open PoolTestingScreen
App → Settings/Dev Menu → Pool Testing

# 2. Click "Run All Tests"
- Streaming ✅
- Staking ✅
- Liquidity ✅

# 3. View Results
- All tests pass → Ready to use
- Any failures → Check details
```

### Manage Pools (2 minutes)

```bash
# 1. Open PoolManagementScreen
App → Settings/Dev Menu → Pool Management

# 2. View Statistics
- See total pools, breakdown by type

# 3. Select a Pool
- Tap pool card → View details
- Copy addresses, add members

# 4. Create & Test
- Use "Launch Pool" in Bezy Screen
- Pool appears in management dashboard
```

---

## 📝 Common Operations

### Generate & Test Pool

```typescript
// 1. Generate
const pool = poolAddressService.createStreamingPool(
  'My Streaming Pool',
  'token-2022'
);

// 2. Validate
const validation = poolAddressValidator.validatePoolObject(pool);
if (validation.isValid) console.log('✅ Pool valid');

// 3. View in Dashboard
// Open PoolManagementScreen to see it listed
```

### Validate Address

```typescript
const validation = poolAddressValidator.validatePoolAddress(
  'STa1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8s'
);

if (validation.isValid) {
  console.log('✅ Valid pool address');
} else {
  validation.errors.forEach(e => console.log(`❌ ${e}`));
}
```

### Add Members to Pool

```typescript
// In PoolManagementScreen:
// 1. Tap pool card
// 2. Scroll to Members section
// 3. Click "+" button
// Auto-generates new MB-prefixed address
```

### Copy Address

```typescript
// In PoolManagementScreen or Bezy Screen:
// 1. Find address you want to copy
// 2. Tap copy button (📋 icon)
// 3. Paste in Streaming Payments field
```

---

## 🧪 Test Commands

### Run All Tests

```typescript
import { poolAddressValidator } from './services/poolAddressValidator';

const results = poolAddressValidator.runAllTests();
console.log(`Status: ${results.summary.allValid ? '✅' : '❌'}`);
console.log(`Passed: ${results.summary.passedTests}/${results.summary.totalTests}`);
```

### Test Individual Pool Type

```typescript
// Streaming
const streamingTest = poolAddressValidator.testStreamingPoolGeneration();

// Staking
const stakingTest = poolAddressValidator.testStakingPoolGeneration();

// Liquidity
const liquidityTest = poolAddressValidator.testLiquidityPoolGeneration();
```

### Test Address Uniqueness

```typescript
const uniqueness = poolAddressValidator.testAddressUniqueness();
console.log(`Generated: ${uniqueness.generatedPools}`);
console.log(`Unique: ${uniqueness.uniqueAddresses}`);
console.log(`Duplicates: ${uniqueness.duplicates}`);
```

### Generate Report

```typescript
const report = poolAddressValidator.generateTestReport();
console.log(report);
// Or save to file
```

---

## 📊 Dashboard Navigation

### Statistics Overview

```
Pool Management Dashboard
├─ Statistics Card (tap to expand)
│  ├─ Total Pools: N
│  ├─ Streaming: N
│  ├─ Staking: N
│  ├─ Liquidity: N
│  ├─ Total Members: N
│  ├─ SPL Pools: N
│  └─ Token-2022 Pools: N
```

### Filter Pools

```
Tabs: [All] [Streaming] [Staking] [Liquidity]

# Filter by Type
- All → See everything
- Streaming → 🌊 only
- Staking → 📍 only
- Liquidity → 💧 only
```

### Pool Details

```
Tap Pool Card
├─ Pool Info (name, type)
├─ Pool Address (copy button)
├─ Member Address (copy button)
├─ Metadata
│  ├─ Type
│  ├─ Token Program
│  ├─ Status (change here)
│  ├─ Created
│  └─ Tokens (if liquidity)
└─ Members
   ├─ List all members
   ├─ Add new member (+ button)
   └─ View member details
```

---

## 🎯 Address Quick Reference

### Format

```
[Prefix][42 Random Base58 Chars] = 44 total

ST + xxxxx...xxxxx = Streaming Pool
SP + xxxxx...xxxxx = Staking Pool
LP + xxxxx...xxxxx = Liquidity Pool
MB + xxxxx...xxxxx = Member Address
```

### Prefixes

| Prefix | Type | Icon | Use |
|--------|------|------|-----|
| ST | Streaming | 🌊 | Payment streams |
| SP | Staking | 📍 | Reward pools |
| LP | Liquidity | 💧 | Trading pairs |
| MB | Member | 👤 | Pool member |

### Base58 Characters

```
Valid: 123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz

Invalid (ambiguous):
❌ 0 (zero) - looks like O
❌ I (capital i) - looks like l
❌ O (capital o) - looks like 0
❌ l (lowercase L) - looks like I
```

---

## ✅ Validation Checklist

### Before Using Generated Pool

- [ ] Address starts with ST, SP, LP, or MB
- [ ] Address is exactly 44 characters
- [ ] No invalid characters (0, I, O, l)
- [ ] Pool status is "active"
- [ ] CreatedAt has valid timestamp
- [ ] Token program is SPL or Token-2022
- [ ] Pool appears in management dashboard
- [ ] Member address is valid format
- [ ] Test results show ✅ PASS

### Before Deploying to Blockchain

- [ ] All tests pass ✅
- [ ] No duplicate addresses
- [ ] Addresses copy correctly
- [ ] Members can be added
- [ ] Status can be changed
- [ ] Dashboard displays all info
- [ ] Error messages are helpful
- [ ] Documentation is complete

---

## 🔧 Troubleshooting

### Test Results Show ❌ FAIL

**Check:**
1. Is poolAddressService initialized?
2. Are all required fields present?
3. Is timestamp format correct?

**Fix:**
```typescript
// Run individual test
const test = poolAddressValidator.testStreamingPoolGeneration();
console.log('Errors:', test.validation.errors);
console.log('Result:', test.result);
```

### Duplicate Addresses Found

**Check:**
1. Did you run test multiple times?
2. Is random generation working?
3. Are addresses getting stored/reused?

**Fix:**
```typescript
const uniqueness = poolAddressValidator.testAddressUniqueness();
if (uniqueness.duplicates > 0) {
  console.log('⚠️ Duplicates found, check generation algorithm');
}
```

### Address Not Copying

**Check:**
1. Is address valid?
2. Does copy button have onPress handler?
3. Is Clipboard API working?

**Fix:**
```typescript
// In component:
<TouchableOpacity onPress={() => handleCopyAddress(address)}>
  <Ionicons name={copied ? 'checkmark' : 'copy'} size={16} />
</TouchableOpacity>
```

### Pool Not Appearing in Dashboard

**Check:**
1. Did you create the pool?
2. Is the service properly initialized?
3. Did you use correct service method?

**Fix:**
```typescript
// Reload pools
const allPools = poolAddressService.getAllPools();
setPools(allPools);
```

---

## 📱 Screen Quick Paths

### Testing Screen Flow

```
Open App
  ↓
Settings/Dev Menu
  ↓
Pool Testing
  ↓
[Run All Tests]
  ↓
View Results
  ↓
[Generate Report]
```

### Management Screen Flow

```
Open App
  ↓
Settings/Dev Menu
  ↓
Pool Management
  ↓
View Statistics
  ↓
Filter by Type
  ↓
Tap Pool Card
  ↓
View/Edit Details
```

### Pool Creation Flow

```
Open Bezy Screen
  ↓
[Launch Pool]
  ↓
See Generated Addresses
  ↓
[Copy] Pool Address
  ↓
[Copy] Member Address
  ↓
Go to Pool Management
  ↓
See Pool Listed
```

---

## 💡 Pro Tips

### Testing Multiple Times

```typescript
for (let i = 0; i < 100; i++) {
  const pool = poolAddressService.createStreamingPool(
    `Test Pool ${i}`,
    'token-2022'
  );
  const validation = poolAddressValidator.validatePoolObject(pool);
  if (!validation.isValid) {
    console.log(`Pool ${i} failed:`, validation.errors);
  }
}
```

### Quick Validation Check

```typescript
const address = pool.address;
const isValid = /^[ST|SP|LP|MB][123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz]{42}$/.test(address);
console.log(isValid ? '✅' : '❌');
```

### Generate Report Programmatically

```typescript
const report = poolAddressValidator.generateTestReport();
// Save to file (if applicable)
// Share via email/messaging
// Display in modal
```

### Batch Create Pools

```typescript
const pools = [];
const types = ['streaming', 'staking', 'liquidity'];

for (const type of types) {
  for (let i = 0; i < 5; i++) {
    if (type === 'streaming') {
      pools.push(poolAddressService.createStreamingPool(`${type}-${i}`, 'token-2022'));
    }
    // ... etc
  }
}

console.log(`Created ${pools.length} pools`);
```

---

## 📚 Reference Documents

### Detailed Guides

- **POOL_TESTING_GUIDE.md** - Comprehensive testing documentation
- **LAUNCH_POOL_FEATURE.md** - Pool address generation overview
- **DUAL_TOKEN_SUPPORT.md** - Token program details
- **POOL_IMPLEMENTATION_SUMMARY.md** - Implementation overview

### Code Files

- `src/services/poolAddressService.ts` - Pool generation
- `src/services/poolAddressValidator.ts` - Validation & testing
- `src/screens/PoolTestingScreen.tsx` - Testing UI
- `src/screens/PoolManagementScreen.tsx` - Management UI

---

## 🎓 Learning Resources

### Understanding Solana Addresses

```
Base58 Encoding: 58 characters (no 0, I, O, l)
Address Length: 44 characters
Format: Binary data encoded as base58 string

Why base58?
- Human readable
- No ambiguous characters (0/O, I/l)
- Compact representation
```

### Understanding Pool Types

```
Streaming: Real-time payment distribution
Staking: Earning rewards by locking tokens
Liquidity: Enabling token swaps (DEX)

Each needs different logic but same address format
```

### Understanding Validation

```
Format Check: Is it valid base58?
Structure Check: Does it have required fields?
Logic Check: Do values make sense?
Uniqueness Check: Is it different from others?
```

---

## ⏱️ Time Estimates

| Task | Time |
|------|------|
| Run all tests | < 1 second |
| View test results | < 2 seconds |
| Generate report | < 1 second |
| Create pool | < 500ms |
| Add member | < 500ms |
| View pool details | < 1 second |
| Change pool status | < 500ms |

---

## 🔐 Security Notes

✅ Addresses are randomly generated (cryptographically secure in production)
✅ All inputs validated before processing
✅ Enum values restricted to known types
✅ Timestamps validated for correctness
✅ Member roles validated

⚠️ On production:
- Use crypto.getRandomValues() instead of Math.random()
- Implement on-chain verification
- Add rate limiting for testing
- Store pools in secure database

---

## 📞 Quick Help

### "Why is my test failing?"
→ Check error messages in test details
→ Run `generateTestReport()` for full info
→ Verify address format

### "How do I copy an address?"
→ Tap the 📋 button next to the address
→ It will turn green (✅) briefly
→ Paste where needed

### "Can I create custom pool types?"
→ Yes, see DUAL_TOKEN_SUPPORT.md
→ Or modify poolAddressService.ts

### "What's the difference between pool and member address?"
→ Pool: Identifies the pool itself
→ Member: Identifies you in the pool

---

## 📋 Checklist: First Time Using

- [ ] Opened PoolTestingScreen
- [ ] Clicked "Run All Tests"
- [ ] All 3 tests show ✅
- [ ] Viewed test details
- [ ] Generated a report
- [ ] Opened PoolManagementScreen
- [ ] Saw pools listed
- [ ] Tapped a pool for details
- [ ] Copied pool address
- [ ] Copied member address
- [ ] Added a new member
- [ ] Changed pool status
- [ ] Filtered by pool type

---

**Last Updated:** 2026-02-20
**Version:** 1.0
**Status:** ✅ Ready for Use
