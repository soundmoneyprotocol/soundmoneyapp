# 🚀 BEZY Bonding Curve Implementation Plan & Database Design

## Executive Summary

This document outlines the comprehensive implementation plan for integrating BEZY bonding curve functionality into the SoundMoney ecosystem. The plan covers database architecture, API development, Solana integration, and deployment strategies.

---

## 📊 Current System Analysis

### Database Architecture
- **Primary DB**: Supabase PostgreSQL
- **Authentication**: Supabase Auth with RLS policies
- **Storage**: Supabase Storage for media assets
- **Real-time**: Supabase Realtime for live updates

### Existing Tables (Relevant to BEZY)
1. **Streaming System**: `creators`, `subscriptions`, `settlement_history`, `streaming_metrics`
2. **Music NFT System**: `music_nft_universal_accounts`, `rights_holders`, `distribution_records`
3. **Token Support**: `supported_tokens` (already includes BEZY)

### Current API Structure
- **Framework**: Next.js 14 App Router
- **API Routes**: `/api/streaming/*`, `/api/nft-accounts/*`
- **Authentication**: Supabase Auth integration
- **Validation**: Zod schemas

---

## 🏗️ BEZY Database Schema Design

### Core BEZY Tables

#### 1. `bezy_bonding_curve_state`
```sql
CREATE TABLE bezy_bonding_curve_state (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- On-chain references
    program_id TEXT NOT NULL,
    bonding_curve_pda TEXT NOT NULL UNIQUE,
    mint_address TEXT NOT NULL,
    reserve_vault_pda TEXT NOT NULL,

    -- Current state
    current_supply DECIMAL(20, 6) NOT NULL DEFAULT 0,
    current_price DECIMAL(20, 6) NOT NULL DEFAULT 0,
    base_price DECIMAL(20, 6) NOT NULL,
    slope DECIMAL(20, 6) NOT NULL,
    decimals INTEGER NOT NULL DEFAULT 6,

    -- Volume tracking
    total_volume_sol DECIMAL(20, 6) DEFAULT 0,
    total_volume_usd DECIMAL(20, 6) DEFAULT 0,
    daily_volume_sol DECIMAL(20, 6) DEFAULT 0,
    daily_volume_usd DECIMAL(20, 6) DEFAULT 0,

    -- Transaction counters
    buy_count BIGINT DEFAULT 0,
    sell_count BIGINT DEFAULT 0,

    -- Last update tracking
    last_price_update TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_sync_slot BIGINT DEFAULT 0,

    -- Status
    is_active BOOLEAN DEFAULT true,
    is_frozen BOOLEAN DEFAULT false,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 2. `bezy_transactions`
```sql
CREATE TABLE bezy_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Transaction identification
    signature TEXT NOT NULL UNIQUE,
    slot BIGINT NOT NULL,
    block_time TIMESTAMP WITH TIME ZONE NOT NULL,

    -- User details
    user_wallet TEXT NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,

    -- Transaction details
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('buy', 'sell')),
    bezy_amount DECIMAL(20, 6) NOT NULL,
    sol_amount DECIMAL(20, 6) NOT NULL,
    price_per_token DECIMAL(20, 6) NOT NULL,

    -- Pre/post state
    pre_supply DECIMAL(20, 6) NOT NULL,
    post_supply DECIMAL(20, 6) NOT NULL,
    pre_price DECIMAL(20, 6) NOT NULL,
    post_price DECIMAL(20, 6) NOT NULL,

    -- Fees
    platform_fee_sol DECIMAL(20, 6) DEFAULT 0,
    gas_fee_sol DECIMAL(20, 6) DEFAULT 0,

    -- Status
    status TEXT DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'failed')),
    error_message TEXT,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 3. `bezy_prediction_stakes`
```sql
CREATE TABLE bezy_prediction_stakes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Stake identification
    stake_pda TEXT NOT NULL UNIQUE,
    prediction_market_id TEXT NOT NULL,

    -- User details
    user_wallet TEXT NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,

    -- Stake details
    staked_amount DECIMAL(20, 6) NOT NULL,
    voting_power DECIMAL(20, 6) NOT NULL,
    tier TEXT NOT NULL CHECK (tier IN ('BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND')),
    prediction_choice JSONB NOT NULL,

    -- Timeline
    stake_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    lock_duration INTEGER NOT NULL, -- seconds
    unlock_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,

    -- Resolution
    is_resolved BOOLEAN DEFAULT false,
    is_winner BOOLEAN DEFAULT false,
    final_payout DECIMAL(20, 6) DEFAULT 0,
    resolution_timestamp TIMESTAMP WITH TIME ZONE,

    -- Transaction references
    stake_tx_signature TEXT NOT NULL,
    unstake_tx_signature TEXT,

    -- Status
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'unstaked', 'resolved')),

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 4. `bezy_prediction_markets`
```sql
CREATE TABLE bezy_prediction_markets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Market identification
    market_id TEXT NOT NULL UNIQUE,
    market_pda TEXT NOT NULL UNIQUE,

    -- Market details
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    prediction_type TEXT NOT NULL CHECK (prediction_type IN (
        'STREAMING_NUMBERS',
        'CHART_PERFORMANCE',
        'COLLABORATION',
        'ALBUM_RELEASE',
        'VENUE_ATTENDANCE',
        'VIRAL_MOMENT',
        'AWARD_NOMINATION',
        'PLATFORM_MILESTONE'
    )),

    -- Associated content
    content_id TEXT, -- Track/album/artist ID
    content_metadata JSONB DEFAULT '{}'::jsonb,

    -- Market parameters
    min_stake_amount DECIMAL(20, 6) NOT NULL,
    max_stake_amount DECIMAL(20, 6),
    total_stake_pool DECIMAL(20, 6) DEFAULT 0,
    participant_count INTEGER DEFAULT 0,

    -- Timeline
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    resolution_deadline TIMESTAMP WITH TIME ZONE NOT NULL,

    -- Resolution
    is_resolved BOOLEAN DEFAULT false,
    winning_outcome JSONB,
    resolution_data JSONB DEFAULT '{}'::jsonb,
    resolved_by TEXT, -- wallet address
    resolution_timestamp TIMESTAMP WITH TIME ZONE,

    -- Oracle integration
    oracle_source TEXT,
    oracle_endpoint TEXT,
    verification_threshold INTEGER DEFAULT 1,

    -- Status
    status TEXT DEFAULT 'active' CHECK (status IN ('pending', 'active', 'ended', 'resolved', 'cancelled')),

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 5. `bezy_user_profiles`
```sql
CREATE TABLE bezy_user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,

    -- Wallet details
    primary_wallet TEXT NOT NULL UNIQUE,
    associated_wallets TEXT[] DEFAULT '{}',

    -- BEZY Holdings
    total_bezy_balance DECIMAL(20, 6) DEFAULT 0,
    available_balance DECIMAL(20, 6) DEFAULT 0,
    staked_balance DECIMAL(20, 6) DEFAULT 0,

    -- Voting Power
    total_voting_power DECIMAL(20, 6) DEFAULT 0,
    current_tier TEXT DEFAULT 'NONE' CHECK (current_tier IN ('NONE', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND')),
    tier_progress DECIMAL(5, 2) DEFAULT 0, -- percentage to next tier

    -- Trading Stats
    total_buy_volume DECIMAL(20, 6) DEFAULT 0,
    total_sell_volume DECIMAL(20, 6) DEFAULT 0,
    trade_count INTEGER DEFAULT 0,
    avg_trade_size DECIMAL(20, 6) DEFAULT 0,

    -- Prediction Stats
    total_predictions INTEGER DEFAULT 0,
    correct_predictions INTEGER DEFAULT 0,
    accuracy_rate DECIMAL(5, 2) DEFAULT 0,
    total_prediction_earnings DECIMAL(20, 6) DEFAULT 0,
    current_active_stakes INTEGER DEFAULT 0,

    -- Achievements
    achievements JSONB DEFAULT '[]'::jsonb,
    badges JSONB DEFAULT '[]'::jsonb,

    -- Preferences
    notification_preferences JSONB DEFAULT '{
        "price_alerts": false,
        "prediction_results": true,
        "tier_upgrades": true,
        "trading_notifications": false
    }'::jsonb,

    -- Timestamps
    last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 6. `bezy_price_history`
```sql
CREATE TABLE bezy_price_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Price data
    price DECIMAL(20, 6) NOT NULL,
    supply DECIMAL(20, 6) NOT NULL,
    volume_24h DECIMAL(20, 6) DEFAULT 0,
    market_cap DECIMAL(20, 6) DEFAULT 0,

    -- Time buckets for analytics
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    time_bucket TEXT NOT NULL CHECK (time_bucket IN ('1m', '5m', '15m', '1h', '4h', '1d')),

    -- OHLC data
    open_price DECIMAL(20, 6),
    high_price DECIMAL(20, 6),
    low_price DECIMAL(20, 6),
    close_price DECIMAL(20, 6),

    -- Volume data
    buy_volume DECIMAL(20, 6) DEFAULT 0,
    sell_volume DECIMAL(20, 6) DEFAULT 0,
    transaction_count INTEGER DEFAULT 0,

    -- Unique constraint per time bucket
    UNIQUE(timestamp, time_bucket),

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 7. `bezy_analytics_snapshots`
```sql
CREATE TABLE bezy_analytics_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Snapshot metadata
    snapshot_date DATE NOT NULL UNIQUE,
    snapshot_type TEXT DEFAULT 'daily' CHECK (snapshot_type IN ('hourly', 'daily', 'weekly', 'monthly')),

    -- Trading metrics
    total_volume DECIMAL(20, 6) DEFAULT 0,
    buy_volume DECIMAL(20, 6) DEFAULT 0,
    sell_volume DECIMAL(20, 6) DEFAULT 0,
    transaction_count INTEGER DEFAULT 0,
    unique_traders INTEGER DEFAULT 0,

    -- Price metrics
    opening_price DECIMAL(20, 6) DEFAULT 0,
    closing_price DECIMAL(20, 6) DEFAULT 0,
    high_price DECIMAL(20, 6) DEFAULT 0,
    low_price DECIMAL(20, 6) DEFAULT 0,
    avg_price DECIMAL(20, 6) DEFAULT 0,

    -- Supply metrics
    total_supply DECIMAL(20, 6) DEFAULT 0,
    circulating_supply DECIMAL(20, 6) DEFAULT 0,
    staked_supply DECIMAL(20, 6) DEFAULT 0,
    market_cap DECIMAL(20, 6) DEFAULT 0,

    -- Prediction market metrics
    active_prediction_markets INTEGER DEFAULT 0,
    total_staked_in_predictions DECIMAL(20, 6) DEFAULT 0,
    prediction_participants INTEGER DEFAULT 0,
    resolved_predictions INTEGER DEFAULT 0,

    -- Tier distribution
    bronze_holders INTEGER DEFAULT 0,
    silver_holders INTEGER DEFAULT 0,
    gold_holders INTEGER DEFAULT 0,
    platinum_holders INTEGER DEFAULT 0,
    diamond_holders INTEGER DEFAULT 0,

    -- Growth metrics
    new_holders INTEGER DEFAULT 0,
    new_traders INTEGER DEFAULT 0,
    holder_retention_rate DECIMAL(5, 2) DEFAULT 0,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Indexes for Performance

```sql
-- Core indexes
CREATE INDEX idx_bezy_transactions_user_wallet ON bezy_transactions(user_wallet);
CREATE INDEX idx_bezy_transactions_type_time ON bezy_transactions(transaction_type, block_time DESC);
CREATE INDEX idx_bezy_transactions_signature ON bezy_transactions(signature);

CREATE INDEX idx_bezy_prediction_stakes_user ON bezy_prediction_stakes(user_wallet);
CREATE INDEX idx_bezy_prediction_stakes_market ON bezy_prediction_stakes(prediction_market_id);
CREATE INDEX idx_bezy_prediction_stakes_status ON bezy_prediction_stakes(status);
CREATE INDEX idx_bezy_prediction_stakes_unlock ON bezy_prediction_stakes(unlock_timestamp) WHERE status = 'active';

CREATE INDEX idx_bezy_prediction_markets_status ON bezy_prediction_markets(status);
CREATE INDEX idx_bezy_prediction_markets_end_time ON bezy_prediction_markets(end_time) WHERE status = 'active';
CREATE INDEX idx_bezy_prediction_markets_type ON bezy_prediction_markets(prediction_type);

CREATE INDEX idx_bezy_user_profiles_wallet ON bezy_user_profiles(primary_wallet);
CREATE INDEX idx_bezy_user_profiles_tier ON bezy_user_profiles(current_tier);
CREATE INDEX idx_bezy_user_profiles_balance ON bezy_user_profiles(total_bezy_balance DESC);

CREATE INDEX idx_bezy_price_history_time ON bezy_price_history(timestamp DESC);
CREATE INDEX idx_bezy_price_history_bucket ON bezy_price_history(time_bucket, timestamp DESC);

CREATE INDEX idx_bezy_analytics_date ON bezy_analytics_snapshots(snapshot_date DESC);
CREATE INDEX idx_bezy_analytics_type ON bezy_analytics_snapshots(snapshot_type);
```

---

## 🔗 API Implementation Plan

### Phase 1: Core BEZY Operations

#### 1. Bonding Curve API Endpoints

**`/api/bezy/bonding-curve`**
- `GET` - Get current bonding curve state
- `POST /calculate-price` - Calculate buy/sell prices
- `POST /simulate-trade` - Simulate trade without execution

**`/api/bezy/transactions`**
- `GET` - Get user transaction history
- `POST` - Submit new transaction for monitoring
- `GET /:signature` - Get transaction details

#### 2. Price & Analytics API

**`/api/bezy/price`**
- `GET` - Current BEZY price and stats
- `GET /history` - Historical price data
- `GET /chart` - OHLC chart data

**`/api/bezy/analytics`**
- `GET /overview` - System overview metrics
- `GET /trading` - Trading volume metrics
- `GET /holders` - Holder distribution
- `GET /tiers` - Tier distribution

#### 3. User Management API

**`/api/bezy/profile`**
- `GET` - Get user BEZY profile
- `POST` - Create/update profile
- `GET /balance` - Get current balances
- `GET /voting-power` - Calculate voting power

### Phase 2: Prediction Markets

#### 4. Prediction Market API

**`/api/bezy/prediction-markets`**
- `GET` - List active markets
- `POST` - Create new market (admin)
- `GET /:id` - Get market details
- `POST /:id/resolve` - Resolve market (oracle)

**`/api/bezy/stakes`**
- `GET` - Get user stakes
- `POST` - Create new stake
- `POST /:id/unstake` - Unstake position
- `GET /:id/rewards` - Calculate rewards

### Phase 3: Advanced Features

#### 5. Governance & Voting

**`/api/bezy/governance`**
- `GET /proposals` - List governance proposals
- `POST /proposals` - Create proposal
- `POST /:id/vote` - Vote on proposal

#### 6. Real-time Subscriptions

**WebSocket endpoints via Supabase Realtime:**
- Price updates
- Transaction confirmations
- Prediction market updates
- Tier progression notifications

---

## 🔧 Service Architecture

### 1. BEZY Price Calculation Service

```typescript
class BezyPriceService {
  // Calculate buy price for given amount
  calculateBuyPrice(currentSupply: number, amount: number): number

  // Calculate sell price for given amount
  calculateSellPrice(currentSupply: number, amount: number): number

  // Simulate trade impact
  simulateTradeImpact(type: 'buy' | 'sell', amount: number): TradeSimulation

  // Get current bonding curve state
  getCurrentState(): BondingCurveState
}
```

### 2. Solana Integration Service

```typescript
class SolanaBezyService {
  // Initialize connection to Solana
  initialize(rpcEndpoint: string, programId: string): void

  // Monitor transactions
  startTransactionMonitoring(): void

  // Get account state
  getBondingCurveAccount(): BondingCurveAccount

  // Listen for events
  subscribeToEvents(): EventSubscription
}
```

### 3. Prediction Market Service

```typescript
class PredictionMarketService {
  // Create new prediction market
  createMarket(params: MarketParams): PredictionMarket

  // Resolve market outcome
  resolveMarket(marketId: string, outcome: Outcome): void

  // Calculate rewards
  calculateRewards(marketId: string): RewardDistribution

  // Update voting power tiers
  updateUserTier(userId: string): UserTier
}
```

### 4. Analytics Service

```typescript
class BezyAnalyticsService {
  // Generate daily snapshots
  generateDailySnapshot(): AnalyticsSnapshot

  // Calculate trading metrics
  calculateTradingMetrics(timeframe: string): TradingMetrics

  // Track tier progression
  trackTierProgression(): TierMetrics

  // Export analytics data
  exportData(format: 'json' | 'csv'): AnalyticsExport
}
```

---

## 🚀 Deployment Strategy

### Phase 1: Foundation (Week 1-2)
1. ✅ Database migrations
2. ✅ Core API endpoints
3. ✅ Solana program deployment (devnet)
4. ✅ Basic price calculation service
5. ✅ User profile management

### Phase 2: Trading (Week 3-4)
1. 🔄 Transaction monitoring service
2. 🔄 Real-time price updates
3. 🔄 Trading interface integration
4. 🔄 Analytics dashboard
5. 🔄 Error handling & retry logic

### Phase 3: Predictions (Week 5-6)
1. 📅 Prediction market creation
2. 📅 Staking mechanisms
3. 📅 Voting power calculations
4. 📅 Market resolution workflows
5. 📅 Reward distribution

### Phase 4: Advanced Features (Week 7-8)
1. 🔮 Governance voting
2. 🔮 Advanced analytics
3. 🔮 Tier progression tracking
4. 🔮 Achievement system
5. 🔮 Performance optimization

### Phase 5: Production (Week 9-10)
1. 🎯 Mainnet deployment
2. 🎯 Load testing
3. 🎯 Security audits
4. 🎯 User acceptance testing
5. 🎯 Launch preparation

---

## 🔒 Security Considerations

### Database Security
- Row Level Security (RLS) policies for all tables
- Encrypted sensitive data (API keys, private info)
- Audit logging for all critical operations
- Regular backup and disaster recovery

### API Security
- Rate limiting on all endpoints
- Input validation with Zod schemas
- JWT authentication validation
- CORS configuration
- SQL injection prevention

### Solana Integration Security
- Program upgrade authority management
- PDA derivation validation
- Transaction signature verification
- Slippage protection
- Frontrunning mitigation

---

## 📊 Monitoring & Observability

### Key Metrics to Track
1. **Trading Volume**: Daily/weekly/monthly volume
2. **Price Stability**: Volatility measurements
3. **User Engagement**: Active traders, prediction participants
4. **System Performance**: API response times, error rates
5. **Blockchain Health**: Transaction success rates, slot lag

### Alerting System
- Price volatility alerts
- High error rate notifications
- Failed transaction monitoring
- Unusual trading patterns
- System performance degradation

### Dashboard Requirements
- Real-time price and volume charts
- User tier distribution
- Prediction market overview
- System health monitoring
- Revenue and fee tracking

---

## 🧪 Testing Strategy

### Unit Testing
- Price calculation functions
- Tier progression logic
- Voting power calculations
- API endpoint responses
- Database operations

### Integration Testing
- End-to-end trading flows
- Prediction market lifecycle
- Solana program interactions
- Real-time updates
- Error scenarios

### Load Testing
- High-volume trading simulation
- Concurrent user scenarios
- Database performance under load
- API rate limit testing
- Solana transaction throughput

---

## 📈 Success Metrics

### Technical KPIs
- API uptime > 99.9%
- Average response time < 200ms
- Transaction success rate > 99%
- Zero critical security incidents
- Database query performance < 100ms

### Business KPIs
- Daily active users
- Trading volume growth
- Prediction market participation
- User tier progression rates
- Revenue generation from fees

### User Experience KPIs
- Time to complete trade < 30s
- Prediction market ease of use
- Dashboard load time < 3s
- Mobile responsiveness score > 90
- User satisfaction rating > 4.5/5

---

## 🔄 Maintenance & Updates

### Regular Maintenance
- Daily price history aggregation
- Weekly analytics snapshot generation
- Monthly user tier recalculation
- Quarterly security reviews
- Semi-annual performance optimization

### Update Procedures
- Database migration testing
- API versioning strategy
- Solana program upgrade process
- Frontend deployment pipeline
- Rollback procedures

### Monitoring Tools
- Application monitoring (DataDog/New Relic)
- Database monitoring (pganalyze)
- Blockchain monitoring (Custom dashboards)
- Error tracking (Sentry)
- Performance monitoring (Lighthouse CI)

---

This comprehensive plan provides a roadmap for implementing the BEZY bonding curve system while maintaining high standards for security, performance, and user experience.