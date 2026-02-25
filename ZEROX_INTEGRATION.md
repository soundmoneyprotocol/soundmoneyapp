# 0x Protocol Integration - Artist Coin Trading Pools

**Branch**: `feature/0x-artist-coin-trading`
**Status**: Initial Implementation
**Integration Type**: DEX Aggregation for Artist Coin Trading

---

## 📋 Overview

This feature integrates the 0x Protocol to enable seamless artist coin trading and liquidity pool management. Users can trade artist coins against multiple tokens (USDC, SOL, USDT) with optimal prices aggregated across all available DEXes.

### Key Benefits
- ✅ Best price execution across multiple DEXes
- ✅ Low slippage and smart routing
- ✅ Real-time quotes and price discovery
- ✅ Liquidity pool management for artists
- ✅ Governance token integration
- ✅ Fee sharing with liquidity providers

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────┐
│        SoundMoney App (React Native)           │
├─────────────────────────────────────────────────┤
│  ArtistCoinTradingModal Component              │
│  ├─ Buy/Sell Interface                         │
│  ├─ Real-time Price Quotes                     │
│  └─ Trade Execution UI                         │
└────────────────┬────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────┐
│   Backend API (Node.js/Express)                │
├─────────────────────────────────────────────────┤
│  /api/zerox Routes                             │
│  ├─ GET /quote - Non-binding quotes            │
│  ├─ GET /price - Firm prices for execution     │
│  ├─ GET /tokens - Supported tokens             │
│  ├─ GET /pools - Liquidity pools               │
│  ├─ POST /pools/create - Artist coin pools     │
│  └─ GET /health - API connectivity             │
└────────────────┬────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────┐
│    0x Protocol API                              │
├─────────────────────────────────────────────────┤
│  https://api.0x.org/swap/v1/quote              │
│  https://api.0x.org/swap/v1/price              │
│  https://api.0x.org/swap/v1/tokens             │
└─────────────────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────┐
│   DEX Network                                   │
├─────────────────────────────────────────────────┤
│  Uniswap • SushiSwap • Curve • Balancer • etc  │
└─────────────────────────────────────────────────┘
```

---

## 🔧 Configuration

### Environment Variables

Add to `backend/.env`:

```bash
# 0x Protocol Configuration
ZEROX_API_KEY=your_0x_api_key_here
ZEROX_BASE_URL=https://api.0x.org
```

Get API key from: https://docs.0x.org/docs/introduction/develop-with-ai/mcp-setup

### Frontend Configuration

No additional configuration needed - uses `EXPO_PUBLIC_API_BASE_URL` for backend communication.

---

## 📁 File Structure

### Backend Services

**`backend/src/services/zeroxService.ts`** (380+ lines)
- Core 0x Protocol integration
- Quote management
- Token data fetching
- Liquidity pool handling
- Artist coin pool configuration
- Price impact calculation
- Connection validation

**`backend/src/routes/zerox.ts`** (250+ lines)
- GET `/api/zerox/quote` - Get non-binding swap quotes
- GET `/api/zerox/price` - Get firm swap prices
- GET `/api/zerox/tokens` - Get supported tokens
- GET `/api/zerox/token/:address` - Get token metadata
- GET `/api/zerox/pools` - Get liquidity pools
- POST `/api/zerox/pools/create` - Create artist coin pool
- POST `/api/zerox/price-impact` - Calculate price impact
- GET `/api/zerox/health` - API connectivity check

### Frontend Services

**`src/services/zeroxTradingService.ts`** (350+ lines)
- Frontend wrapper for 0x API
- Swap quote fetching
- Swap price execution
- Token data retrieval
- Liquidity pool queries
- Artist coin pool creation
- Token amount formatting
- Amount parsing utilities

### Frontend Components

**`src/components/ArtistCoinTradingModal.tsx`** (400+ lines)
- Full trading interface
- Buy/Sell functionality
- Real-time quote display
- Price impact visualization
- Token selection
- Trade execution UI
- Network fee display
- DEX source information

---

## 🔄 API Endpoints

### Quote Endpoint
```
GET /api/zerox/quote?sellToken=USDC&buyToken=artistCoin&sellAmount=1000000&slippagePercentage=0.01
```

**Response:**
```json
{
  "success": true,
  "data": {
    "price": "0.0001",
    "grossPrice": "0.00009999",
    "sellTokenAddress": "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    "buyTokenAddress": "0x...",
    "allowanceTarget": "0x111111111111111111111111111111111111",
    "sellAmount": "1000000",
    "buyAmount": "100",
    "sources": [
      { "name": "Uniswap V3", "proportion": "0.5" },
      { "name": "SushiSwap", "proportion": "0.5" }
    ],
    "gas": "120000",
    "gasPrice": "30000000000",
    "estimatedGas": "0.0036",
    "estimatedGasUSD": "12.50"
  }
}
```

### Price Endpoint (for execution)
```
GET /api/zerox/price?sellToken=USDC&buyToken=artistCoin&sellAmount=1000000&takerAddress=0x...&slippagePercentage=0.01
```

**Response:**
```json
{
  "success": true,
  "data": {
    "price": "0.0001",
    "guaranteedPrice": "0.00009998",
    "to": "0x111111111111111111111111111111111111",
    "data": "0x...",
    "value": "0",
    "gas": "120000",
    "gasPrice": "30000000000",
    "buyTokenAddress": "0x...",
    "sellTokenAddress": "0x...",
    "buyAmount": "100",
    "sellAmount": "1000000"
  }
}
```

### Artist Coin Pool Creation
```
POST /api/zerox/pools/create
```

**Request:**
```json
{
  "artistId": "artist_123",
  "artistCoinAddress": "0x...",
  "pairingToken": "USDC"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "artistId": "artist_123",
    "artistCoin": "0x...",
    "pairingToken": "USDC",
    "features": {
      "directSwap": true,
      "liquidityProvision": true,
      "governanceEnabled": true,
      "feeSharing": true
    },
    "config": {
      "swapFeePercentage": 0.25,
      "lpFeeShare": 0.7,
      "artistShare": 0.3
    }
  }
}
```

---

## 💱 Trading Flow

### 1. User Selects Token Pair
```
Artist Coin ↔ USDC/SOL/USDT
```

### 2. User Enters Amount
```
Amount → Service calculates Wei value
```

### 3. Fetch Quote
```
Frontend calls: zeroxTradingService.getSwapQuote()
Backend calls: 0x API /quote endpoint
Display: Price, impact, network fee, sources
```

### 4. User Reviews & Confirms
```
Display:
- Input amount
- Output amount
- Price breakdown
- Network fee
- Price impact percentage
- DEX sources used
```

### 5. Execute Trade (On Confirmation)
```
Frontend calls: zeroxTradingService.getSwapPrice()
Backend gets firm price from 0x
Execute transaction on blockchain
Show transaction hash
```

---

## 🎨 Artist Coin Pool Configuration

Each artist coin gets a dedicated trading pool with:

**Features:**
- Direct swap capability
- Liquidity provision for community
- Governance token integration
- Fee sharing mechanism

**Fee Structure:**
- **Swap Fee**: 0.25% per trade
- **LP Share**: 70% to liquidity providers
- **Artist Share**: 30% to artist wallet

---

## 📊 Supported Tokens

**Built-in Pairing Tokens:**
- USDC (Ethereum)
- SOL (Solana)
- USDT (Ethereum)

**Additional Tokens:**
- All tokens supported by 0x API
- Fetched dynamically via `/tokens` endpoint

---

## 🔐 Security Considerations

### Token Validation
- ✅ Verify token addresses before trading
- ✅ Check decimals and scaling
- ✅ Validate liquidity availability

### Price Protection
- ✅ Slippage tolerance (default 1%)
- ✅ Price impact warnings (>2% shows alert)
- ✅ Timeout protection

### Execution Safety
- ✅ Firm price guarantees
- ✅ Signed transaction verification
- ✅ Network fee estimation
- ✅ Failed transaction recovery

---

## 🚀 Usage Examples

### Basic Trade
```typescript
const quote = await zeroxTradingService.getSwapQuote(
  'USDC',                    // Sell token
  'ARTIST_COIN',            // Buy token
  '1000000000000000000',    // Amount in wei (1 USDC)
  undefined,
  0.01                       // 1% slippage
);

console.log(`Get ${quote.buyAmount} tokens for ${quote.sellAmount}`);
```

### Create Artist Pool
```typescript
const pool = await zeroxTradingService.createArtistCoinPool(
  'artist_abc123',
  '0xArtistCoinAddress',
  'USDC'
);

console.log(`Pool created with fee structure:`, pool.config);
```

### Price Impact Check
```typescript
const impact = await zeroxTradingService.calculatePriceImpact(
  '0.0001',    // Execution price
  '0.000099'   // Market price
);

console.log(`Price impact: ${impact.priceImpactPercentage}%`);
```

---

## 🧪 Testing

### Test Quote Fetching
```bash
curl "http://localhost:8082/api/zerox/quote?sellToken=USDC&buyToken=DAI&sellAmount=1000000&slippagePercentage=0.01"
```

### Test Token List
```bash
curl "http://localhost:8082/api/zerox/tokens?chainId=1"
```

### Test Health Check
```bash
curl "http://localhost:8082/api/zerox/health"
```

### Test Pool Creation
```bash
curl -X POST http://localhost:8082/api/zerox/pools/create \
  -H "Content-Type: application/json" \
  -d '{
    "artistId": "test_artist",
    "artistCoinAddress": "0x...",
    "pairingToken": "USDC"
  }'
```

---

## 🔄 Integration Checklist

- [x] Environment variables configured
- [x] Backend service created
- [x] API routes implemented
- [x] Frontend service created
- [x] Trading modal component
- [x] Quote fetching
- [x] Price calculation
- [x] Artist coin pool support
- [ ] Real wallet integration (Privy)
- [ ] Transaction signing
- [ ] Mainnet deployment
- [ ] Analytics tracking
- [ ] Error monitoring

---

## 📈 Next Steps

### Phase 1: Core Trading (Current)
- [x] Basic swap quotes
- [x] Price discovery
- [x] Artist pool configuration
- [ ] Real transaction execution

### Phase 2: Advanced Features
- [ ] Limit orders
- [ ] Recurring trades
- [ ] Liquidity management UI
- [ ] Performance analytics

### Phase 3: Ecosystem Integration
- [ ] Artist governance dashboard
- [ ] Fee distribution tracking
- [ ] Community liquidity pools
- [ ] Token staking integration

---

## 📚 References

- [0x Protocol Docs](https://docs.0x.org/)
- [0x Swap API Guide](https://docs.0x.org/docs/api/swap-api/introduction)
- [0x Protocol GitHub](https://github.com/0xProject)
- [DEX Aggregation Overview](https://docs.0x.org/docs/guides/dex-aggregation-best-practices)

---

## 🤝 Support

For 0x Protocol specific questions:
- 📖 Documentation: https://docs.0x.org/
- 💬 Discord: https://discordapp.com/invite/d3FMB6JHJP
- 🐛 GitHub Issues: https://github.com/0xProject/protocol/issues

---

**Status**: ✅ Ready for integration testing
**Last Updated**: February 25, 2026
