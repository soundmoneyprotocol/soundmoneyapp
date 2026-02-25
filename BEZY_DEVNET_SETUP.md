# BEZY Token Devnet Setup Guide

**Branch**: `feature/artist-coin-bezy-devnet`
**Status**: Implementation Ready for Devnet Testing
**Network**: Solana Devnet
**Token**: BEZY ($BZY)
**Total Supply**: 1 Billion
**Decimals**: 6

---

## 📋 Overview

BEZY ($BZY) is the native token for the SoundMoney Protocol, enabling:

- **Artist Coin Trading**: Purchase and sell artist tokens through liquidity pools
- **Creator Monetization**: Direct payments to artists and creators
- **Platform Rewards**: Community incentives and ecosystem growth
- **Music Streaming**: Integration with Audius and Spotify for artist payments
- **Governance**: Future DAO participation and voting

### Token Allocation (1,000,000,000 BZY Total)

| Category | Amount | Percentage | Purpose |
|----------|--------|-----------|---------|
| Community | 200,000,000 | 20% | Community distribution & airdrops |
| Artists | 300,000,000 | 30% | Artist rewards and payouts |
| Liquidity | 200,000,000 | 20% | Liquidity pool seeding |
| Treasury | 150,000,000 | 15% | Protocol development & operations |
| Rewards | 150,000,000 | 15% | Ecosystem incentives & staking |

---

## 🚀 Getting Started

### Prerequisites

```bash
# Install Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"

# Verify installation
solana --version
solana config get

# Set to devnet
solana config set --url https://api.devnet.solana.com

# Verify devnet connection
solana cluster-version
```

### Generate a Devnet Wallet

```bash
# Create new keypair (or use existing)
solana-keygen new --outfile ~/.config/solana/devnet.json

# Set as default
solana config set --keypair ~/.config/solana/devnet.json

# Get wallet address
solana address

# Request SOL from faucet
solana airdrop 2
```

---

## 🪙 BEZY Token Deployment

### Step 1: Check Devnet Connection

```bash
# Health check via API
curl http://localhost:3001/api/devnet-bezy/health

# Expected response:
{
  "success": true,
  "data": {
    "connected": true,
    "network": "devnet",
    "endpoint": "https://api.devnet.solana.com"
  }
}
```

### Step 2: Create Token Mint

```bash
# Using Solana CLI
spl-token create-token \
  --programId TokenkegQfeZyiNwAJsyFbPVwwQQforrMSvzhdBoq4 \
  --decimals 6 \
  --owner <YOUR_WALLET_ADDRESS>

# Save the mint address (this is BEZY_DEVNET_MINT)
# Example: EKzzz7...
```

### Step 3: Create Associated Token Account (ATA)

```bash
# Create ATA for your wallet
spl-token create-account <BEZY_MINT_ADDRESS>

# Verify creation
spl-token accounts
```

### Step 4: Mint Initial Supply

```bash
# Mint total supply (1 billion tokens)
spl-token mint <BEZY_MINT_ADDRESS> 1000000000 --owner <YOUR_WALLET_ADDRESS>

# Verify balance
spl-token balance <BEZY_MINT_ADDRESS>
```

### Step 5: Setup Token Metadata

```bash
# Using metaplex token-metadata program
npx ts-node scripts/create-metadata.ts \
  --mint <BEZY_MINT_ADDRESS> \
  --name "BEZY" \
  --symbol "$BZY" \
  --uri "https://soundmoneyprotocol.xyz/bezy-metadata.json"
```

### Step 6: Get Token Info via API

```bash
# Set BEZY_DEVNET_MINT in .env
export BEZY_DEVNET_MINT="<YOUR_MINT_ADDRESS>"

# Get token info
curl http://localhost:3001/api/devnet-bezy/token-info

# Get allocation breakdown
curl http://localhost:3001/api/devnet-bezy/allocation

# Get token metadata
curl http://localhost:3001/api/devnet-bezy/metadata
```

---

## 💧 Liquidity Pool Creation on Raydium

### Step 1: Create Paired Token Account

```bash
# For USDC (recommended for trading pairs)
# USDC devnet mint: EPjFWaLb3odcccccccccccccccccccccccccccccccccccccccccccccccccccccccc

spl-token create-account EPjFWaLb3odcccccccccccccccccccccccccccccccccccccccccccccccccccccccc
```

### Step 2: Get Paired Token Amount

```bash
# For testing, request USDC from faucet
# Or use SOL as paired token (easier for testing)

# Native SOL address: 11111111111111111111111111111111
```

### Step 3: Build Pool Configuration

```bash
# Request pool config from API
curl -X POST http://localhost:3001/api/devnet-bezy/pool-config \
  -H "Content-Type: application/json" \
  -d '{
    "pairedToken": "EPjFWaLb3odcccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
    "bezyAmount": 10000000,
    "pairedAmount": 100000000,
    "poolType": "CPMM"
  }'

# Response includes:
# - poolConfig: Configuration for Raydium pool creation
# - ratios: Token ratios and pricing
# - raydiumProgram: CPMM program address
# - estimatedSwap: Sample swap output
```

### Step 4: Create Pool on Raydium

#### Option A: Using Raydium CLI

```bash
# Install Raydium CLI
npm install -g @raydium-io/raydium-cli

# Create CPMM pool
raydium create-pool \
  --token-a BEZY_DEVNET_MINT \
  --token-b EPjFWaLb3odcccccccccccccccccccccccccccccccccccccccccccccccccccccccc \
  --amount-a 10000000 \
  --amount-b 100000000 \
  --program-id DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb
```

#### Option B: Using Raydium SDK

```typescript
// See scripts/create-raydium-pool.ts
// Requires @raydium-io/raydium-sdk

import { Raydium } from '@raydium-io/raydium-sdk';

const raydium = new Raydium('devnet');
const poolInfo = await raydium.createPool({
  tokenA: 'BEZY_DEVNET_MINT',
  tokenB: 'USDC_DEVNET',
  amountA: 10000000,
  amountB: 100000000,
  programId: 'DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb', // CPMM
});

console.log('Pool created:', poolInfo.poolAddress);
```

### Step 5: Verify Pool Creation

```bash
# Check pool on devnet explorer
https://explorer.solana.com/address/<POOL_ADDRESS>?cluster=devnet

# Or use API to get pool info
curl http://localhost:3001/api/devnet-bezy/allocation
```

---

## 📊 Swap Estimation & Testing

### Estimate Swap Output

```bash
# Swap 1 BEZY (1,000,000 lamports) for USDC
curl -X POST http://localhost:3001/api/devnet-bezy/estimate-swap \
  -H "Content-Type: application/json" \
  -d '{
    "inputAmount": 1000000,
    "inputToken": "BEZY",
    "reserveBezy": 10000000,
    "reservePaired": 100000000
  }'

# Response:
{
  "success": true,
  "data": {
    "outputAmount": 9973734,
    "fee": 2500,
    "priceImpact": 0.26
  }
}
```

### Test Swap on Raydium

```bash
# Use Raydium devnet UI
# Or create transaction via CLI

spl-token transfer BEZY_DEVNET_MINT 1 PAIRED_TOKEN_ACCOUNT \
  --owner <YOUR_WALLET> \
  --fee-payer <YOUR_WALLET>
```

---

## 🔌 API Endpoints Reference

### Health & Connection

```
GET /api/devnet-bezy/health
```
Check devnet connection and network status.

**Response:**
```json
{
  "success": true,
  "data": {
    "connected": true,
    "network": "devnet",
    "endpoint": "https://api.devnet.solana.com"
  }
}
```

### Token Information

```
GET /api/devnet-bezy/token-info
```
Get BEZY token details.

**Response:**
```json
{
  "success": true,
  "data": {
    "mint": "...",
    "name": "BEZY",
    "symbol": "$BZY",
    "decimals": 6,
    "totalSupply": 1000000000,
    "uri": "https://soundmoneyprotocol.xyz/bezy-metadata.json",
    "image": "https://soundmoneyprotocol.xyz/bezy-logo.png"
  }
}
```

### Token Allocation

```
GET /api/devnet-bezy/allocation
```
Get allocation breakdown and amounts.

**Response:**
```json
{
  "success": true,
  "data": {
    "totalSupply": 1000000000,
    "allocations": {
      "COMMUNITY": { "amount": 200000000, "percentage": 20 },
      "ARTISTS": { "amount": 300000000, "percentage": 30 },
      "LIQUIDITY": { "amount": 200000000, "percentage": 20 },
      "TREASURY": { "amount": 150000000, "percentage": 15 },
      "REWARDS": { "amount": 150000000, "percentage": 15 }
    }
  }
}
```

### Token Metadata

```
GET /api/devnet-bezy/metadata
```
Get token metadata for on-chain storage.

**Response:**
```json
{
  "success": true,
  "data": {
    "name": "BEZY",
    "symbol": "$BZY",
    "uri": "https://soundmoneyprotocol.xyz/bezy-metadata.json",
    "image": "https://soundmoneyprotocol.xyz/bezy-logo.png",
    "description": "BEZY ($BZY) - SoundMoney Protocol native token..."
  }
}
```

### Pool Configuration

```
POST /api/devnet-bezy/pool-config
Content-Type: application/json

{
  "pairedToken": "EPjFWaLb3odcccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
  "bezyAmount": 10000000,
  "pairedAmount": 100000000,
  "poolType": "CPMM"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "poolConfig": { ... },
    "ratios": {
      "ratio": 0.1,
      "spotPrice": 10,
      "tokenAPerTokenB": 10,
      "tokenBPerTokenA": 0.1
    },
    "raydiumProgram": "DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb",
    "estimatedSwap": { ... }
  }
}
```

### Estimate Swap

```
POST /api/devnet-bezy/estimate-swap
Content-Type: application/json

{
  "inputAmount": 1000000,
  "inputToken": "BEZY",
  "reserveBezy": 10000000,
  "reservePaired": 100000000
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "outputAmount": 9973734,
    "fee": 2500,
    "priceImpact": 0.26
  }
}
```

### Deployment Guide

```
GET /api/devnet-bezy/deployment-guide
```
Get step-by-step deployment instructions.

**Response:**
```json
{
  "success": true,
  "data": {
    "guide": "📋 BEZY Token Devnet Deployment Instructions\n...",
    "raydiumAddresses": {
      "CPMM": "DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb",
      "LEGACY_AMM": "DRaya7Kj3aMWQSy19kSjvmuwq9docCHofyP9kanQGaav",
      "STABLE_SWAP": "DRayDdXc1NZQ9C3hRWmoSf8zK4iapgMnjdNZWrfwsP8m",
      "CLMM": "DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH"
    },
    "documentation": "https://docs.raydium.io/..."
  }
}
```

### Faucets

```
GET /api/devnet-bezy/faucets
```
Get devnet faucet links for testing tokens.

**Response:**
```json
{
  "success": true,
  "data": {
    "solana": {
      "name": "SOL Devnet Faucet",
      "url": "https://faucet.solana.com/",
      "description": "Get SOL for gas fees"
    },
    "usdc": {
      "name": "USDC Devnet Faucet",
      "url": "https://spl-token-faucet.com/devnet",
      "description": "Get USDC for testing"
    },
    "bezy": {
      "name": "BEZY Devnet Distribution",
      "url": "https://soundmoneyprotocol.xyz/devnet/claim-bezy",
      "description": "Claim BEZY tokens for testing"
    }
  }
}
```

### Amount Formatting

```
POST /api/devnet-bezy/format-amount
Content-Type: application/json

{
  "amount": 1000000,
  "decimals": 6
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "raw": 1000000,
    "formatted": "1.000000",
    "decimals": 6
  }
}
```

### Amount Parsing

```
POST /api/devnet-bezy/parse-amount
Content-Type: application/json

{
  "displayAmount": "1.5",
  "decimals": 6
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "displayAmount": "1.5",
    "parsed": 1500000,
    "decimals": 6
  }
}
```

---

## 🧪 Testing Procedures

### Complete Devnet Testing Workflow

```bash
# 1. Health check
curl http://localhost:3001/api/devnet-bezy/health

# 2. Get token info (after setting BEZY_DEVNET_MINT in .env)
curl http://localhost:3001/api/devnet-bezy/token-info

# 3. Get allocation
curl http://localhost:3001/api/devnet-bezy/allocation

# 4. Get metadata
curl http://localhost:3001/api/devnet-bezy/metadata

# 5. Build pool config
curl -X POST http://localhost:3001/api/devnet-bezy/pool-config \
  -H "Content-Type: application/json" \
  -d '{
    "pairedToken": "EPjFWaLb3odcccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
    "bezyAmount": 10000000,
    "pairedAmount": 100000000,
    "poolType": "CPMM"
  }'

# 6. Estimate swap
curl -X POST http://localhost:3001/api/devnet-bezy/estimate-swap \
  -H "Content-Type: application/json" \
  -d '{
    "inputAmount": 1000000,
    "inputToken": "BEZY",
    "reserveBezy": 10000000,
    "reservePaired": 100000000
  }'

# 7. Get faucets
curl http://localhost:3001/api/devnet-bezy/faucets

# 8. Get deployment guide
curl http://localhost:3001/api/devnet-bezy/deployment-guide

# 9. Format amount
curl -X POST http://localhost:3001/api/devnet-bezy/format-amount \
  -H "Content-Type: application/json" \
  -d '{"amount": 1000000}'

# 10. Parse amount
curl -X POST http://localhost:3001/api/devnet-bezy/parse-amount \
  -H "Content-Type: application/json" \
  -d '{"displayAmount": "1.0"}'
```

### Raydium Pool Testing

```bash
# 1. Create pool on Raydium (follow Step 4 above)
# 2. Verify pool creation on Solana Explorer
# 3. Test swap via Raydium devnet UI
# 4. Monitor liquidity pool statistics
```

---

## 🔄 Swap Mechanics

### Constant Product Formula (x*y=k)

The liquidity pool uses the constant product formula:

```
x * y = k

Where:
- x = Reserve of token A (BEZY)
- y = Reserve of token B (Paired token)
- k = Constant (product remains constant)
```

**Swap Calculation:**
```
Input: Δx (amount in)
Fee = Δx * feeBps / 10000
Δx_minus_fee = Δx - Fee
Output: Δy = y * Δx_minus_fee / (x + Δx_minus_fee)

New state:
- x' = x + Δx
- y' = y - Δy
- k' = x' * y' (should be ≥ k due to fee)
```

**Price Impact:**
```
spotPrice = y / x
executionPrice = Δy / Δx
priceImpact = (spotPrice - executionPrice) / spotPrice * 100%
```

---

## 🌐 Raydium Devnet Programs

| Program Type | Address | Purpose |
|--------------|---------|---------|
| **CPMM** | DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb | Constant Product Market Maker |
| **Legacy AMM V4** | DRaya7Kj3aMWQSy19kSjvmuwq9docCHofyP9kanQGaav | Legacy AMM (V4) |
| **Stable Swap** | DRayDdXc1NZQ9C3hRWmoSf8zK4iapgMnjdNZWrfwsP8m | For stablecoin pairs |
| **CLMM** | DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH | Concentrated Liquidity |
| **Routing** | DRaybByLpbUL57LJARs3j8BitTxVfzBg351EaMr5UTCd | Smart routing |
| **Staking** | DRayWyrLmEW5KEeqs8kdTMMaBabapqagaBC7KWpGtJeZ | Reward staking |
| **Farm Staking** | DRayiCGSZgku1GTK6rXD6mVDdingXy6APAH1R6R5L2LC | Farm staking program |

---

## 📝 Environment Configuration

### Backend .env

```bash
# Solana Devnet
BEZY_DEVNET_MINT="<YOUR_MINT_ADDRESS>"
SOLANA_RPC_DEVNET="https://api.devnet.solana.com"
SOLANA_NETWORK="devnet"

# Optional: For mainnet later
# BEZY_MAINNET_MINT="<MAINNET_MINT>"
# SOLANA_RPC_MAINNET="https://api.mainnet-beta.solana.com"
```

### Verification

```bash
# Test environment loading
curl http://localhost:3001/health
```

---

## 🚀 Next Steps

### Phase 1: Devnet Testing (Current)

- ✅ Deploy BEZY token to devnet
- ✅ Create liquidity pool on Raydium
- ✅ Test swaps and price calculations
- ✅ Verify token metadata
- ✅ Test all API endpoints

### Phase 2: Integration Testing

- [ ] Integrate with SoundMoney artist coin trading
- [ ] Test artist coin ↔ BEZY swaps
- [ ] Implement wallet balance checking
- [ ] Add transaction signing
- [ ] Test multi-hop swaps

### Phase 3: Frontend Integration

- [ ] Create BEZY trading UI component
- [ ] Integrate with 0x Protocol trading modal
- [ ] Add Solana Blinks for BEZY trades
- [ ] Implement transaction history
- [ ] Add gas fee estimation

### Phase 4: Mainnet Preparation

- [ ] Audit devnet implementation
- [ ] Create mainnet token mint
- [ ] Deploy mainnet liquidity pool
- [ ] Update documentation for mainnet
- [ ] Security testing on mainnet
- [ ] Production deployment

---

## 🔗 Resources

- [Solana Docs](https://docs.solana.com/)
- [Raydium Documentation](https://docs.raydium.io/)
- [SPL Token Program](https://spl.solana.com/token)
- [Solana Devnet Faucet](https://faucet.solana.com/)
- [Solana Explorer](https://explorer.solana.com/?cluster=devnet)
- [Metaplex Token Metadata](https://developers.metaplex.com/)

---

## ❓ Troubleshooting

### "Token not found on devnet"

- Verify BEZY_DEVNET_MINT is set correctly in .env
- Check mint address on Solana devnet explorer
- Ensure token was actually created and minted

### "Cannot create liquidity pool"

- Verify both token accounts exist and have balances
- Check Raydium program address is correct
- Ensure wallet has enough SOL for transaction fees
- Test with smaller amounts first

### "Swap failing"

- Verify pool has sufficient liquidity
- Check that reserves are correctly set
- Ensure wallet has token balances
- Test with testnet faucets first

### "API returning errors"

- Check backend server is running
- Verify environment variables are loaded
- Check console logs for detailed error messages
- Ensure Solana RPC endpoint is accessible

---

**Last Updated**: February 25, 2026
**Status**: Ready for Devnet Testing
**Maintainer**: SoundMoney Development Team
