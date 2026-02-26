# Solana Blinks - Artist Coin Trading Links

**Branch**: `feature/artist-coin-blinks`
**Status**: Initial Implementation
**Integration Type**: Solana Actions Spec (Blinks)

---

## 📋 Overview

Solana Blinks are shareable transaction links that enable one-click trading of artist coins. Users can share links on social media, Discord, Twitter, etc., and recipients can execute transactions directly without leaving the social app or website.

### What are Blinks?

- **Blockchain Links**: URLs that unfurl into interactive transaction previews
- **One-Click Trading**: Execute swaps, tips, and purchases with a single click
- **No App Required**: Works in Discord, Twitter, web, apps without installation
- **Solana Actions Spec**: Standards-based implementation for compatibility

### Key Benefits for Artists

✅ **Viral Growth**: Share trading links on social media
✅ **Instant Liquidity**: One-click buying for fans
✅ **Direct Tips**: Accept SOL donations directly
✅ **Token Swaps**: Enable USDC → Artist Coin trades
✅ **No Friction**: No app downloads or wallet switching required

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────┐
│  Social Media / Web / Discord               │
│  (Share Blink URL)                          │
└────────────────┬────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────┐
│  Solana Blink Client (Wallet Extension)     │
│  - Unfurls the link                         │
│  - Displays transaction preview             │
│  - Signs & broadcasts transaction           │
└────────────────┬────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────┐
│  Backend API: /api/solana-actions           │
│  ├─ GET: Return action metadata             │
│  ├─ POST: Build unsigned transaction        │
│  └─ Share URL: Generate shareable link      │
└────────────────┬────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────┐
│  Solana Blockchain                          │
│  - Execute swap/transfer                    │
│  - Confirm transaction                      │
│  - Update balances                          │
└─────────────────────────────────────────────┘
```

---

## 🔗 Blink Types

### 1. Buy Blink
Purchase artist coins directly

**URL Pattern**:
```
GET /api/solana-actions/buy?artistId={id}&artistName={name}&amount={optional}
POST /api/solana-actions/buy (with signed transaction)
```

**Response**:
```json
{
  "title": "Buy ARTIST - Artist Name",
  "icon": "🎵",
  "description": "Buy artist coin with a single click",
  "label": "Buy ARTIST",
  "links": {
    "actions": [
      {
        "label": "Buy 100 Tokens",
        "href": "/api/solana-actions/buy?artistId=xyz&amount=100"
      }
    ]
  }
}
```

**Share Example**:
```
🎵 Buy Luna's artist coin on Solana!
https://dial.to/?action=http://localhost:8082/api/solana-actions/buy
```

### 2. Sell Blink
Liquidate artist coin holdings

**URL Pattern**:
```
GET /api/solana-actions/sell?artistId={id}&artistName={name}
POST /api/solana-actions/sell (with signed transaction)
```

### 3. Tip Blink
Send SOL directly to artist wallet

**URL Pattern**:
```
GET /api/solana-actions/tip?artistId={id}&artistName={name}&artistWallet={address}
POST /api/solana-actions/tip (with signed transaction)
```

**Share Example**:
```
💎 Support Luna directly on Solana!
https://dial.to/?action=http://localhost:8082/api/solana-actions/tip
```

### 4. Swap Blink
Exchange tokens (USDC ↔ Artist Coin)

**URL Pattern**:
```
GET /api/solana-actions/swap?artistId={id}&fromToken={from}&toToken={to}
POST /api/solana-actions/swap (with signed transaction)
```

---

## API Endpoints

### Buy Actions

**GET /api/solana-actions/buy**
Returns buy blink metadata
```bash
curl "http://localhost:8082/api/solana-actions/buy?artistId=artist_123&artistName=Luna%20Chen"
```

**POST /api/solana-actions/buy**
Creates unsigned buy transaction
```bash
curl -X POST http://localhost:8082/api/solana-actions/buy \
  -H "Content-Type: application/json" \
  -d '{
    "account": "11111111111111111111111111111111",
    "artistId": "artist_123",
    "amount": 100
  }'
```

### Sell Actions

**GET /api/solana-actions/sell**
Returns sell blink metadata

**POST /api/solana-actions/sell**
Creates unsigned sell transaction

### Tip Actions

**GET /api/solana-actions/tip**
Returns tip blink metadata

**POST /api/solana-actions/tip**
Creates unsigned tip transaction

### Swap Actions

**GET /api/solana-actions/swap**
Returns swap blink metadata

**POST /api/solana-actions/swap**
Creates unsigned swap transaction

### Share URL Generation

**GET /api/solana-actions/share-url**
Generates shareable Blink URL
```bash
curl "http://localhost:8082/api/solana-actions/share-url?action=buy&artistId=artist_123&artistName=Luna%20Chen"
```

**Response**:
```json
{
  "success": true,
  "data": {
    "blinkUrl": "https://dial.to/?action=...",
    "shareMessage": "🎵 Buy Luna Chen's artist coin on Solana! Support your favorite creator with one click. https://dial.to/?action=...",
    "shortUrl": "https://dial.to/?action=..."
  }
}
```

---

## 🚀 Integration Examples

### Share a Buy Link on Twitter

```typescript
const artistId = 'artist_123';
const artistName = 'Luna Chen';

// Get share URL
const response = await fetch(
  `/api/solana-actions/share-url?action=buy&artistId=${artistId}&artistName=${artistName}`
);
const { data } = await response.json();

// Tweet
const tweetText = encodeURIComponent(data.shareMessage);
window.open(`https://twitter.com/intent/tweet?text=${tweetText}`);
```

### Display Blink in Web App

```typescript
// Get blink metadata
const response = await fetch(
  `/api/solana-actions/buy?artistId=artist_123&artistName=Luna%20Chen`
);
const blink = await response.json();

// Render in UI
<div className="blink-card">
  <h2>{blink.title}</h2>
  <p>{blink.description}</p>
  <div className="actions">
    {blink.links.actions.map(action => (
      <a href={action.href}>{action.label}</a>
    ))}
  </div>
</div>
```

### Enable Multiple Amount Options

**Fixed Amounts**:
```
- Buy 100 Tokens
- Buy 500 Tokens
- Buy 1000 Tokens
```

**Dynamic Amount**:
```
- Buy {amount} Tokens (user fills in amount)
```

---

## 📝 Blink Workflow

### User Perspective

1. **See Blink**: User sees link in social media (Twitter, Discord, etc.)
2. **Click Link**: Tap the Blink URL
3. **Wallet Opens**: Phantom/Solflare opens with transaction preview
4. **Review**: User sees transaction details (amount, fee, recipient)
5. **Sign**: User approves the transaction
6. **Broadcast**: Wallet broadcasts to Solana network
7. **Confirm**: Transaction confirmed, user sees success

### Developer Perspective

1. **GET Request**: Client requests blink metadata at endpoint
2. **Return Metadata**: Server returns action definition (title, description, inputs)
3. **POST Request**: User submits form with wallet address
4. **Build Transaction**: Server creates unsigned transaction
5. **Sign**: Client wallet signs the transaction
6. **Broadcast**: Client broadcasts signed transaction
7. **Confirm**: Transaction confirmed on-chain

---

## 🔒 Security Considerations

✅ **No Private Keys**: Server never handles private keys
✅ **Unsigned Only**: Transactions unsigned until user approves
✅ **Validation**: Server validates wallet addresses
✅ **Read-Only First**: GET request for metadata before POST
✅ **Standard Spec**: Follows Solana Actions specification

---

## 🧪 Testing

### Test Buy Blink

```bash
# Get metadata
curl "http://localhost:8082/api/solana-actions/buy?artistId=test&artistName=TestArtist"

# Create transaction
curl -X POST http://localhost:8082/api/solana-actions/buy \
  -H "Content-Type: application/json" \
  -d '{
    "account": "11111111111111111111111111111111",
    "artistId": "test",
    "amount": 100
  }'
```

### Test Share URL

```bash
curl "http://localhost:8082/api/solana-actions/share-url?action=buy&artistId=test&artistName=TestArtist"
```

### Test with Solana CLI

```bash
# Create transaction with Solana CLI
solana-cli blink-action http://localhost:8082/api/solana-actions/buy
```

---

## 📊 Features

### Implemented

✅ Buy artist coins
✅ Sell artist coins
✅ Send tips/donations
✅ Token swaps (USDC ↔ Artist Coin)
✅ Share URL generation
✅ Multi-action support
✅ Wallet validation
✅ Transaction building

### Coming Soon

🔄 Multi-step flows (transfer + memo)
🔄 Composable actions
🔄 Analytics & tracking
🔄 Rate limiting per wallet
🔄 Transaction history
🔄 Batch operations

---

## 🎨 UI Component Ideas

### Blink Share Button

```typescript
<BlinkShareButton
  artistId="artist_123"
  artistName="Luna Chen"
  action="buy"
  network="devnet"
/>
```

### Blink Preview

```typescript
<BlinkPreview
  title="Buy Luna's Coin"
  description="Support your favorite artist"
  icon="🎵"
  actions={actions}
/>
```

### Share Modal

```typescript
<BlinkShareModal
  visible={true}
  blinkUrl="https://dial.to/?action=..."
  shareMessage="Buy Luna's coin..."
  onShare={(platform) => {}}
/>
```

---

## 📚 References

- [Solana Actions Spec](https://solana.com/docs/clients/javascript#actions)
- [Blinks Documentation](https://opensource.circle.so/blinks)
- [Dial.to Blink Service](https://dial.to/)
- [Orbit Flare Templates](https://github.com/orbitflare/templates)

---

## 🚀 Next Steps

1. ✅ Implement Solana Actions spec
2. ✅ Create transaction builders
3. ✅ Add share URL generation
4. [ ] Build React Native UI components
5. [ ] Integrate with artist profiles
6. [ ] Add analytics tracking
7. [ ] Production deployment
8. [ ] Mainnet support

---

**Status**: ✅ Ready for testing
**Last Updated**: February 25, 2026

