# 🚀 BEZY Bonding Curve & Prediction Markets System

## Overview

BEZY is SoundMoney's native governance and prediction market token built on Solana using a bonding curve mechanism. It enables users to stake tokens for voting power in music prediction markets while maintaining a fair price discovery mechanism through algorithmic market making.

## 🏗️ System Architecture

### Core Components

1. **Bonding Curve Contract** (`bezy-bonding`)
2. **Prediction Market Integration**
3. **Voting Power System**
4. **Reward Distribution Mechanism**
5. **Web Dashboard Interface**

## 💰 Bonding Curve Mechanics

### Price Formula

The BEZY token price follows a linear bonding curve:

```
price = base_price + (supply * slope) / Q
```

Where:
- `base_price`: Starting price (configurable)
- `supply`: Current circulating supply
- `slope`: Price increase rate (configurable)
- `Q`: Precision multiplier (1,000,000,000)

### Key Features

- **Fair Price Discovery**: Price increases with demand
- **Instant Liquidity**: Always able to buy/sell tokens
- **No Rug Pulls**: Reserve backing guarantees value
- **Deflationary Pressure**: Staking removes tokens from circulation

## 🗳️ Voting Power System

### VP Calculation

Voting Power uses square root function for diminishing returns:

```
VP = sqrt(staked_amount) * 1000
```

This prevents whale dominance while rewarding larger stakes proportionally.

### Tier System

| Tier | BEZY Required | AUDIO Required | Voting Power | Prediction Bonus |
|------|---------------|----------------|--------------|------------------|
| BRONZE | 1,000 | 100 | 31,623 | 1.0x |
| SILVER | 5,000 | 500 | 70,711 | 1.2x |
| GOLD | 25,000 | 2,500 | 158,114 | 1.5x |
| PLATINUM | 100,000 | 10,000 | 316,228 | 2.0x |
| DIAMOND | 500,000 | 50,000 | 707,107 | 3.0x |

## 🎯 Prediction Markets

### Market Types

```rust
enum PredictionType {
    STREAMING_NUMBERS,    // "Will this track hit 1M streams?"
    CHART_PERFORMANCE,    // "Will this track hit top 100?"
    COLLABORATION,        // "Artist X will collab with Artist Y"
    ALBUM_RELEASE,        // "Album drops before Q2 2024"
    VENUE_ATTENDANCE,     // "Tiny house venue sells out"
    VIRAL_MOMENT,         // "Goes viral on TikTok (1M views)"
    AWARD_NOMINATION,     // "Gets Grammy nomination"
    PLATFORM_MILESTONE    // "Reaches 100K Audius followers"
}
```

### Staking Process

1. **Choose Prediction**: Select active prediction market
2. **Stake BEZY**: Lock tokens for market duration
3. **Gain VP**: Receive voting power based on stake amount
4. **Make Prediction**: Use VP to vote on outcomes
5. **Wait for Resolution**: Market resolves at end date
6. **Claim Rewards**: Winners get rewards, losers get partial return

### Reward Structure

**Winners:**
- Get original stake back
- Plus tier-based bonus:
  - Bronze: +20%
  - Silver: +35%
  - Gold: +50%
  - Platinum: +75%
  - Diamond: +100%

**Losers:**
- Get 90% of original stake back
- 10% goes to winner pool

## 🔧 Technical Implementation

### Solana Program Structure

```rust
#[program]
pub mod bezy_bonding {
    // Core bonding curve functions
    pub fn initialize(ctx: Context<Initialize>, ...) -> Result<()>
    pub fn buy_tokens(ctx: Context<BuyTokens>, amount: u64) -> Result<()>
    pub fn sell_tokens(ctx: Context<SellTokens>, amount: u64) -> Result<()>

    // Prediction market functions
    pub fn stake_for_predictions(ctx: Context<StakeForPredictions>, ...) -> Result<()>
    pub fn unstake_after_prediction(ctx: Context<UnstakeAfterPrediction>, ...) -> Result<()>
    pub fn create_prediction_pool(ctx: Context<CreatePredictionPool>, ...) -> Result<()>
    pub fn resolve_prediction_market(ctx: Context<ResolvePredictionMarket>, ...) -> Result<()>
}
```

### Account Structure

**BondingCurveState:**
```rust
pub struct BondingCurveState {
    pub owner: Pubkey,
    pub mint: Pubkey,          // BEZY token mint
    pub reserve: Pubkey,       // SOL reserve account
    pub supply: u128,          // Current token supply
    pub base_price: u128,      // Starting price
    pub slope: u128,           // Price increase rate
    pub decimals: u8,          // Token decimals
    pub total_volume: u128,    // Total trading volume
    pub prediction_pools: u64, // Number of prediction pools
    pub active_predictions: u64, // Active staking positions
}
```

**StakeAccount:**
```rust
pub struct StakeAccount {
    pub user: Pubkey,
    pub staked_amount: u128,
    pub prediction_market_id: String,
    pub stake_timestamp: i64,
    pub unstake_timestamp: i64,
    pub voting_power: u128,
    pub is_active: bool,
}
```

## 🌐 Frontend Integration

### React Components

**BezyDashboard:**
- Real-time bonding curve chart
- Buy/sell interface
- Voting power display
- Prediction market list
- Staking management

**Key Features:**
- Wallet integration
- Transaction signing
- Real-time updates
- Tier progression tracking

### TypeScript SDK

```typescript
import { BezyBondingClient } from '@/sdk/bezy-bonding';

// Initialize client
const client = new BezyBondingClient(program, connection, wallet);

// Buy tokens
const tx = await client.buyTokens(1000);

// Stake for predictions
const stakeTx = await client.stakeForPredictions(
    500,
    "music_track123_streaming_numbers"
);

// Check voting power
const vp = await client.getUserTotalVotingPower(userPubkey);
```

## 📊 Economic Model

### Revenue Streams

1. **Transaction Fees**: 1% on all buy/sell transactions
2. **Prediction Fees**: 5% on prediction market rewards
3. **Early Unstaking**: 2% penalty for unstaking before market resolution

### Token Utility

- **Governance**: Vote on platform parameters
- **Predictions**: Stake for prediction market access
- **Rewards**: Earn rewards for correct predictions
- **Access**: Higher tiers unlock premium features

### Deflationary Mechanisms

- **Staking**: Locks tokens reducing circulating supply
- **Burning**: 10% of fees burned permanently
- **Rewards**: Net positive for accurate predictors

## 🛡️ Security Features

### Smart Contract Security

- **Anchor Framework**: Type-safe Rust development
- **PDA Accounts**: Secure account derivation
- **Access Controls**: Role-based permissions
- **Overflow Protection**: Safe math operations
- **Reentrancy Guards**: Prevent recursive calls

### Economic Security

- **Reserve Backing**: SOL reserve guarantees liquidity
- **Time Locks**: Prevent immediate unstaking
- **Slashing Protection**: Gradual unstaking mechanism
- **Oracle Integration**: External data for predictions

## 🚀 Deployment Guide

### Prerequisites

```bash
# Install Anchor
curl -sSf https://install.anchor-lang.com | sh

# Install Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/v1.16.0/install)"
```

### Build & Deploy

```bash
# Navigate to contract directory
cd apps/contracts/programs/bezy-bonding

# Build the program
anchor build

# Deploy to devnet
anchor deploy --provider.cluster devnet

# Deploy to mainnet
anchor deploy --provider.cluster mainnet
```

### Configuration

```toml
[programs.localnet]
bezy_bonding = "BeZy1ZwP3VXhj8BgGg8fUeMeWjJfQBr8tkXfCpF3rPW1"

[programs.devnet]
bezy_bonding = "BeZy1ZwP3VXhj8BgGg8fUeMeWjJfQBr8tkXfCpF3rPW1"
```

## 📈 Analytics & Monitoring

### Key Metrics

- **Total Value Locked (TVL)**: Total BEZY staked
- **Prediction Accuracy**: % of correct predictions
- **User Tiers**: Distribution across VP tiers
- **Market Activity**: Active prediction markets
- **Token Velocity**: Trading volume/supply ratio

### Dashboard Features

- Real-time bonding curve visualization
- Prediction market leaderboards
- User portfolio tracking
- Tier progression analytics
- ROI calculations

## 🔮 Future Enhancements

### Phase 2 Features

- **Cross-chain Bridging**: Ethereum/Polygon support
- **Automated Market Making**: LP token rewards
- **Governance Voting**: Platform parameter control
- **NFT Integration**: Stake NFTs for bonus VP
- **Social Features**: Prediction leagues and tournaments

### Advanced Mechanics

- **Dynamic Pricing**: Volatility-adjusted bonding curve
- **Insurance Pools**: Protect against prediction losses
- **Leveraged Predictions**: Amplified risk/reward
- **Multi-token Staking**: Stake multiple assets
- **Yield Farming**: Additional reward streams

## 📝 Usage Examples

### Basic Trading

```typescript
// Buy 1000 BEZY tokens
const buyTx = await bezyClient.buyTokens(1000);

// Check current price
const price = await bezyClient.getCurrentPrice();
console.log(`Current BEZY price: ${price} SOL`);

// Sell 500 BEZY tokens
const sellTx = await bezyClient.sellTokens(500);
```

### Prediction Staking

```typescript
// Stake for music prediction
const stakeResult = await bezySystem.stakeForPredictionAccess(
    "user123",
    "track_viral_prediction_001",
    "GOLD",
    30 * 24 * 3600 // 30 days
);

console.log(`Staked ${stakeResult.stakeRecord.bezyAmount} BEZY`);
console.log(`Voting power: ${stakeResult.votingPower}`);
```

### Market Creation

```typescript
// Create new prediction market
const marketTx = await bezyClient.createPredictionPool(
    "track123_1m_streams",
    0, // STREAMING_NUMBERS type
    Date.now() + (30 * 24 * 3600), // 30 days from now
    1000 // Minimum 1000 BEZY stake
);
```

## 🔍 Testing

### Unit Tests

```bash
# Run all tests
anchor test

# Run specific test
anchor test --skip-deploy -- --test test_buy_tokens
```

### Integration Tests

```typescript
describe('BEZY Bonding Curve', () => {
    it('should calculate correct price', async () => {
        const price = calculateBuyPrice(0, 1000, 1000, 100);
        expect(price).toEqual(expectedPrice);
    });

    it('should stake tokens correctly', async () => {
        const result = await bezyClient.stakeForPredictions(500, "test_market");
        expect(result).toBeDefined();
    });
});
```

## 🆘 Support & Resources

- **Documentation**: `/docs/BEZY_BONDING_CURVE_SYSTEM.md`
- **API Reference**: `/docs/api/bezy-bonding.md`
- **Examples**: `/examples/bezy-usage/`
- **Discord**: `#bezy-support` channel
- **GitHub Issues**: Bug reports and feature requests

---

## Summary

The BEZY Bonding Curve system provides:

✅ **Fair Price Discovery** through algorithmic market making
✅ **Decentralized Governance** via voting power mechanism
✅ **Engaging Prediction Markets** for music industry events
✅ **Sustainable Economics** with multiple revenue streams
✅ **Security First** approach with comprehensive testing
✅ **Seamless Integration** with SoundMoney ecosystem

This system creates a robust foundation for music industry prediction markets while maintaining token value through carefully designed economic incentives.