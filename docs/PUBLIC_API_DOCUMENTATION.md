# 🚀 SoundMoney Public API Documentation

## 📋 **Table of Contents**
- [Overview](#overview)
- [Authentication](#authentication)
- [Rate Limiting](#rate-limiting)
- [Multi-Chain Support](#multi-chain-support)
- [API Endpoints](#api-endpoints)
- [SDKs & Libraries](#sdks--libraries)
- [Examples](#examples)
- [Error Handling](#error-handling)
- [Webhooks](#webhooks)
- [Changelog](#changelog)

---

## 🌟 **Overview**

The SoundMoney Public API provides developers with unified access to blockchain-native music streaming, payment processing, and metadata management across multiple chains (Ethereum, Polygon, Solana). Build the next generation of music applications with real-time payment streams, dynamic NFT metadata, and cross-platform integration.

### **Base URL**
```
Production: https://api.soundmoney.app/v1
Staging: https://api-staging.soundmoney.app/v1
```

### **Key Features**
- 🎵 **Unified Music Discovery**: Search across Spotify, YouTube Music, Audius, and user-generated content
- 💰 **Real-time Payment Streams**: Superfluid-powered streaming payments
- 🔗 **Multi-chain Support**: Ethereum, Polygon, and Solana integration
- 📊 **Dynamic Metadata**: Extensible, updateable NFT metadata
- 🎨 **UGC Platform**: User-generated content with blockchain ownership
- ⚡ **Real-time Events**: WebSocket streaming for live updates

---

## 🔐 **Authentication**

### **API Key Authentication**
```http
Authorization: Bearer YOUR_API_KEY
```

### **OAuth2 for User Actions**
```http
Authorization: Bearer USER_ACCESS_TOKEN
```

### **Getting API Keys**
1. Sign up at [developers.soundmoney.app](https://developers.soundmoney.app)
2. Create a new application
3. Generate API keys (public/secret pairs)

### **Scopes**
```javascript
const scopes = {
  'music:read':       'Read music catalog and metadata',
  'music:stream':     'Stream music content',
  'payments:create':  'Create payment streams',
  'metadata:write':   'Update dynamic metadata',
  'ugc:upload':       'Upload user-generated content',
  'analytics:read':   'Access usage analytics'
};
```

---

## 📊 **Rate Limiting**

### **Rate Limits by Plan**

| Plan | Requests/Hour | Burst | Concurrent Streams | WebSocket Connections |
|------|---------------|-------|-------------------|----------------------|
| **Free** | 1,000 | 100 | 5 | 2 |
| **Developer** | 10,000 | 500 | 50 | 10 |
| **Pro** | 100,000 | 2,000 | 500 | 50 |
| **Enterprise** | Unlimited | Unlimited | Unlimited | Unlimited |

### **Rate Limit Headers**
```http
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1640995200
X-RateLimit-Retry-After: 60
```

### **Rate Limit Handling**
```javascript
if (response.status === 429) {
  const retryAfter = response.headers['X-RateLimit-Retry-After'];
  // Wait and retry
  setTimeout(() => retryRequest(), retryAfter * 1000);
}
```

---

## 🔗 **Multi-Chain Support**

### **Supported Chains**
```javascript
const supportedChains = {
  ethereum: {
    chainId: 1,
    nativeToken: 'ETH',
    supportedTokens: ['USDC', 'DAI', 'BEZY'],
    capabilities: ['streaming', 'governance', 'nfts']
  },
  polygon: {
    chainId: 137,
    nativeToken: 'MATIC',
    supportedTokens: ['USDC', 'DAI', 'BEZY'],
    capabilities: ['streaming', 'fast-metadata', 'low-gas']
  },
  solana: {
    nativeToken: 'SOL',
    supportedTokens: ['USDC', 'BEZY'],
    capabilities: ['dynamic-metadata', 'high-throughput', 'nfts']
  }
};
```

### **Chain Selection**
The API automatically selects the optimal chain based on:
- **Operation type** (streaming → Polygon, metadata → Solana)
- **Gas optimization** (real-time cost analysis)
- **User preferences** (configurable in developer dashboard)
- **Connected wallets** (available chain options)

---

## 🎯 **API Endpoints**

### **🎵 Music Discovery & Streaming**

#### **Search Music**
```http
GET /music/search
```

**Parameters:**
```javascript
{
  q: string,              // Search query
  sources?: string[],     // ['spotify', 'youtube', 'audius', 'ugc']
  chains?: string[],      // ['ethereum', 'polygon', 'solana']
  limit?: number,         // Default: 20, Max: 100
  offset?: number,        // Pagination offset
  include_metadata?: boolean, // Include blockchain metadata
  quality?: string        // 'high' | 'medium' | 'low'
}
```

**Response:**
```json
{
  "results": [
    {
      "id": "unified_track_id",
      "title": "Song Title",
      "artist": "Artist Name",
      "album": "Album Name",
      "duration": 180,
      "sources": {
        "spotify": {
          "id": "spotify_track_id",
          "available": true,
          "preview_url": "https://..."
        },
        "ugc": {
          "nft_address": "0x...",
          "token_id": "123",
          "chain": "solana",
          "price_per_stream": "0.001",
          "metadata": {
            "schema_version": "2.1",
            "play_count": 1337,
            "like_count": 42
          }
        }
      },
      "streaming_options": [
        {
          "quality": "high",
          "format": "flac",
          "bitrate": "1411kbps",
          "price_per_second": "0.0001",
          "chain": "polygon"
        }
      ]
    }
  ],
  "pagination": {
    "total": 500,
    "page": 1,
    "per_page": 20,
    "has_next": true
  },
  "sources_queried": ["spotify", "audius", "ugc"],
  "query_time_ms": 145
}
```

#### **Start Music Stream**
```http
POST /music/stream/start
```

**Request:**
```json
{
  "track_id": "unified_track_id",
  "quality": "high",
  "payment": {
    "method": "crypto",
    "chain": "polygon",
    "wallet_address": "0x...",
    "max_cost": "1.0",
    "auto_approve": true
  },
  "preferences": {
    "download_for_offline": true,
    "queue_similar": false
  }
}
```

**Response:**
```json
{
  "session_id": "session_uuid",
  "streaming_url": "https://cdn.soundmoney.app/stream/secure/...",
  "payment_stream": {
    "id": "stream_id",
    "chain": "polygon",
    "flow_rate": "0.001",
    "estimated_total": "0.18",
    "transaction_hash": "0x..."
  },
  "expires_at": "2024-01-01T01:00:00Z",
  "offline_download": {
    "url": "https://r2.soundmoney.app/download/...",
    "expires_at": "2024-01-01T01:00:00Z"
  }
}
```

### **💰 Payment Streaming**

#### **Create Payment Stream**
```http
POST /payments/streams/create
```

**Request:**
```json
{
  "recipient": "0x... or base58...",
  "chain": "polygon",
  "token": "USDC",
  "flow_rate": "0.001",
  "duration": 3600,
  "metadata": {
    "content_id": "track_uuid",
    "stream_type": "music",
    "quality": "high"
  },
  "automation": {
    "auto_start": true,
    "auto_stop_at": "2024-01-01T01:00:00Z",
    "notifications": ["start", "stop", "low_balance"]
  }
}
```

**Response:**
```json
{
  "stream": {
    "id": "stream_uuid",
    "chain": "polygon",
    "status": "active",
    "sender": "0x...",
    "recipient": "0x...",
    "token": "USDC",
    "flow_rate": "0.001",
    "total_streamed": "0",
    "created_at": "2024-01-01T00:00:00Z",
    "transaction_hash": "0x...",
    "estimated_monthly_cost": "2.628"
  },
  "wallet_impact": {
    "balance_after": "997.372",
    "estimated_duration": "997372 seconds",
    "low_balance_warning": false
  }
}
```

#### **Get Active Streams**
```http
GET /payments/streams/active
```

**Response:**
```json
{
  "streams": [
    {
      "id": "stream_uuid",
      "chain": "polygon",
      "status": "active",
      "content": {
        "id": "track_uuid",
        "title": "Song Title",
        "artist": "Artist Name"
      },
      "flow_rate": "0.001",
      "total_streamed": "0.456",
      "time_remaining": 2144,
      "real_time_data": {
        "current_rate": "0.001",
        "last_update": "2024-01-01T00:30:00Z",
        "recipient_balance": "10.456"
      }
    }
  ],
  "summary": {
    "total_active": 3,
    "total_flow_rate": "0.003",
    "estimated_monthly_cost": "7.884"
  }
}
```

### **📊 Dynamic Metadata Management**

#### **Get NFT Metadata**
```http
GET /metadata/{metadata_id}
```

**Response:**
```json
{
  "metadata": {
    "id": "metadata_uuid",
    "chain": "solana",
    "entity_type": "music_nft",
    "schema_version": "2.1",
    "core_fields": {
      "title": "Song Title",
      "artist": "Artist Name",
      "created_at": "2024-01-01T00:00:00Z",
      "audio_hash": "sha256:...",
      "duration_ms": 180000
    },
    "dynamic_fields": {
      "play_count": {
        "value": 1337,
        "last_updated": "2024-01-01T00:30:00Z",
        "update_frequency": "real_time"
      },
      "like_count": {
        "value": 42,
        "last_updated": "2024-01-01T00:25:00Z"
      },
      "revenue": {
        "value": 15.67,
        "currency": "USDC",
        "last_updated": "2024-01-01T00:30:00Z"
      },
      "social_signals": {
        "twitter_mentions": 8,
        "playlist_adds": 23,
        "share_count": 15
      }
    },
    "permissions": [
      {
        "field": "play_count",
        "operations": ["read", "increment"],
        "authorized_keys": ["streaming_service"]
      }
    ],
    "update_history": [
      {
        "field": "play_count",
        "old_value": 1336,
        "new_value": 1337,
        "updated_by": "streaming_service",
        "timestamp": "2024-01-01T00:30:00Z",
        "transaction": "signature_or_hash"
      }
    ]
  },
  "cross_chain_references": {
    "ethereum": "0x.../123",
    "polygon": "0x.../456"
  }
}
```

#### **Update Metadata**
```http
PATCH /metadata/{metadata_id}
```

**Request:**
```json
{
  "updates": [
    {
      "field": "play_count",
      "operation": "increment",
      "value": 1,
      "reason": "stream_completed"
    },
    {
      "field": "social_signals.twitter_mentions",
      "operation": "set",
      "value": 9
    }
  ],
  "options": {
    "chain": "solana",
    "sync_cross_chain": true,
    "notification_webhook": "https://your-app.com/webhooks/metadata"
  }
}
```

**Response:**
```json
{
  "update_id": "update_uuid",
  "status": "completed",
  "applied_updates": 2,
  "failed_updates": 0,
  "transaction_hash": "base58_signature",
  "cross_chain_sync": {
    "ethereum": "pending",
    "polygon": "completed"
  },
  "new_values": {
    "play_count": 1338,
    "social_signals.twitter_mentions": 9
  },
  "estimated_cost": {
    "solana": "0.00025 SOL",
    "total_usd": "0.02"
  }
}
```

### **🎨 User-Generated Content**

#### **Upload Content**
```http
POST /ugc/upload
```

**Request (multipart/form-data):**
```javascript
const formData = new FormData();
formData.append('audio_file', audioFile);
formData.append('metadata', JSON.stringify({
  title: "My Original Track",
  artist: "Independent Artist",
  genre: "Electronic",
  description: "Original composition",
  tags: ["original", "electronic", "instrumental"],
  license: {
    type: "creative_commons",
    commercial_use: true,
    derivatives: true
  },
  monetization: {
    enabled: true,
    price_per_stream: "0.001",
    currency: "USDC",
    royalty_splits: [
      { address: "0x...", percentage: 70 },
      { address: "0x...", percentage: 30 }
    ]
  },
  blockchain: {
    primary_chain: "solana",
    metadata_storage: "arweave",
    enable_cross_chain: true
  }
}));
```

**Response:**
```json
{
  "upload": {
    "id": "upload_uuid",
    "status": "processing",
    "estimated_completion": "2024-01-01T00:05:00Z"
  },
  "blockchain_deployment": {
    "solana": {
      "status": "pending",
      "program_id": "meta_program_id",
      "estimated_cost": "0.01 SOL"
    }
  },
  "processing_pipeline": {
    "audio_analysis": "in_progress",
    "quality_encoding": "queued",
    "metadata_extraction": "completed",
    "ai_tagging": "queued",
    "blockchain_mint": "queued"
  },
  "webhooks": {
    "progress_url": "wss://api.soundmoney.app/v1/uploads/{upload_id}/progress",
    "completion_url": "https://your-app.com/webhooks/upload-complete"
  }
}
```

### **📈 Analytics & Insights**

#### **Get Usage Analytics**
```http
GET /analytics/usage
```

**Parameters:**
```javascript
{
  timeframe: '30d',      // '1h', '24h', '7d', '30d', '90d', '1y'
  chains?: string[],     // Filter by specific chains
  breakdown: 'daily',    // 'hourly', 'daily', 'weekly', 'monthly'
  metrics?: string[]     // ['streams', 'revenue', 'users', 'content']
}
```

**Response:**
```json
{
  "timeframe": {
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-01-31T23:59:59Z",
    "duration": "30d"
  },
  "overview": {
    "total_streams": 15000,
    "total_revenue": {
      "USDC": "450.75",
      "BEZY": "12000.00",
      "total_usd": "462.75"
    },
    "active_users": 1250,
    "content_uploaded": 89,
    "transactions": 3421
  },
  "by_chain": {
    "ethereum": {
      "transactions": 450,
      "volume_usd": "125.30",
      "avg_gas_cost": "8.50"
    },
    "polygon": {
      "transactions": 2500,
      "volume_usd": "275.45",
      "avg_gas_cost": "0.05"
    },
    "solana": {
      "transactions": 471,
      "volume_usd": "62.00",
      "avg_transaction_fee": "0.00025"
    }
  },
  "daily_breakdown": [
    {
      "date": "2024-01-01",
      "streams": 500,
      "revenue_usd": "15.25",
      "new_users": 23,
      "new_content": 3
    }
  ],
  "top_content": [
    {
      "id": "track_uuid",
      "title": "Popular Track",
      "plays": 234,
      "revenue_usd": "7.89"
    }
  ]
}
```

---

## 💻 **SDKs & Libraries**

### **JavaScript/TypeScript SDK**

#### **Installation**
```bash
npm install @soundmoney/api-client
# or
yarn add @soundmoney/api-client
```

#### **Basic Usage**
```javascript
import { SoundMoneyAPI } from '@soundmoney/api-client';

const client = new SoundMoneyAPI({
  apiKey: 'your-api-key',
  environment: 'production' // or 'staging'
});

// Search music across all platforms
const results = await client.music.search('electronic music', {
  sources: ['spotify', 'audius', 'ugc'],
  limit: 10
});

// Start streaming with crypto payment
const stream = await client.music.stream(results.results[0].id, {
  quality: 'high',
  payment: {
    chain: 'polygon',
    maxCost: '1.0'
  }
});

// Update metadata in real-time
await client.metadata.increment('metadata_id', 'play_count', 1);
```

### **React Hooks**
```javascript
import { useSoundMoney, useMusic, useStreaming } from '@soundmoney/react';

function MusicPlayer() {
  const { isConnected, connect } = useSoundMoney();
  const { search, results, loading } = useMusic();
  const { startStream, activeStreams } = useStreaming();

  const handlePlay = async (track) => {
    if (!isConnected) {
      await connect(['ethereum', 'polygon']);
    }

    await startStream(track.id, {
      quality: 'high',
      autoPayment: true
    });
  };

  return (
    <div>
      {results.map(track => (
        <div key={track.id}>
          <h3>{track.title} - {track.artist}</h3>
          <button onClick={() => handlePlay(track)}>
            Play (${track.pricePerStream} per second)
          </button>
        </div>
      ))}
    </div>
  );
}
```

### **Python SDK**
```bash
pip install soundmoney-api
```

```python
from soundmoney import SoundMoneyClient

client = SoundMoneyClient(api_key='your-api-key')

# Search and stream music
results = client.music.search('jazz music', sources=['spotify', 'ugc'])
stream = client.music.start_stream(results[0]['id'], chain='polygon')

# Upload content
upload = client.ugc.upload(
    audio_file='path/to/song.mp3',
    metadata={
        'title': 'My Song',
        'artist': 'My Name',
        'price_per_stream': '0.001'
    }
)

# Real-time metadata updates
client.metadata.increment('track_id', 'play_count', 1)
```

### **Rust SDK**
```toml
[dependencies]
soundmoney-api = "0.1.0"
```

```rust
use soundmoney_api::{SoundMoneyClient, SearchQuery};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let client = SoundMoneyClient::new("your-api-key");

    let results = client.music()
        .search(SearchQuery::new("ambient music")
            .sources(&["audius", "ugc"])
            .chain("solana"))
        .await?;

    let stream = client.streaming()
        .start_stream(&results[0].id, "high", "polygon")
        .await?;

    Ok(())
}
```

---

## 🎯 **Examples**

### **Build a Music Discovery App**
```javascript
import { SoundMoneyAPI } from '@soundmoney/api-client';

class MusicDiscoveryApp {
  constructor(apiKey) {
    this.client = new SoundMoneyAPI({ apiKey });
  }

  async searchAndPlay(query) {
    // Search across all platforms
    const results = await this.client.music.search(query, {
      sources: ['spotify', 'youtube', 'audius', 'ugc'],
      include_metadata: true
    });

    // Filter for best quality and price
    const bestTracks = results.results
      .filter(track => track.sources.ugc || track.sources.audius)
      .sort((a, b) =>
        parseFloat(a.streaming_options[0].price_per_second) -
        parseFloat(b.streaming_options[0].price_per_second)
      );

    // Start streaming the best option
    if (bestTracks.length > 0) {
      return await this.client.music.stream(bestTracks[0].id, {
        quality: 'high',
        payment: { chain: 'polygon', auto_approve: true }
      });
    }
  }

  async createPlaylist(tracks) {
    const streams = [];
    for (const track of tracks) {
      const stream = await this.client.music.stream(track.id, {
        queue: true, // Add to queue instead of playing immediately
        payment: { max_cost: '5.0' }
      });
      streams.push(stream);
    }
    return streams;
  }
}
```

### **Build a Creator Dashboard**
```javascript
class CreatorDashboard {
  constructor(apiKey) {
    this.client = new SoundMoneyAPI({ apiKey });
  }

  async getCreatorAnalytics(creatorAddress) {
    // Get all content by creator
    const content = await this.client.analytics.usage({
      creator: creatorAddress,
      timeframe: '30d',
      breakdown: 'daily'
    });

    // Get real-time streaming data
    const streams = await this.client.payments.streams.active({
      recipient: creatorAddress
    });

    // Calculate earnings
    const totalEarnings = streams.streams.reduce(
      (sum, stream) => sum + parseFloat(stream.total_streamed), 0
    );

    return {
      content,
      activeStreams: streams.streams.length,
      totalEarnings,
      monthlyTrend: this.calculateTrend(content.daily_breakdown)
    };
  }

  async updateContentMetadata(contentId, plays = 1) {
    // Update play count in real-time
    await this.client.metadata.increment(contentId, 'play_count', plays);

    // Update revenue if stream completed
    if (plays > 0) {
      await this.client.metadata.increment(contentId, 'revenue', 0.001);
    }
  }

  calculateTrend(dailyData) {
    const recent = dailyData.slice(-7).reduce((sum, day) => sum + day.streams, 0);
    const previous = dailyData.slice(-14, -7).reduce((sum, day) => sum + day.streams, 0);
    return ((recent - previous) / previous * 100).toFixed(1);
  }
}
```

### **Real-time Music Player with Payments**
```javascript
class BlockchainMusicPlayer {
  constructor(apiKey) {
    this.client = new SoundMoneyAPI({ apiKey });
    this.currentStream = null;
    this.paymentStream = null;
  }

  async play(trackId, options = {}) {
    // Stop current stream if playing
    if (this.currentStream) {
      await this.stop();
    }

    // Start new stream with payment
    this.currentStream = await this.client.music.stream(trackId, {
      quality: options.quality || 'high',
      payment: {
        chain: options.chain || 'polygon',
        auto_approve: true,
        max_cost: options.maxCost || '1.0'
      }
    });

    // Monitor payment stream
    this.paymentStream = this.currentStream.payment_stream;
    this.monitorPayments();

    return this.currentStream;
  }

  async stop() {
    if (this.paymentStream) {
      await this.client.payments.streams.stop(this.paymentStream.id);
    }
    this.currentStream = null;
    this.paymentStream = null;
  }

  monitorPayments() {
    const ws = new WebSocket(`wss://api.soundmoney.app/v1/streams/${this.paymentStream.id}/events`);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'flow_updated') {
        this.onPaymentUpdate(data.data);
      } else if (data.type === 'balance_low') {
        this.onLowBalance(data.data);
      }
    };
  }

  onPaymentUpdate(data) {
    console.log(`Streamed: ${data.total_streamed} USDC`);
    // Update UI with streaming cost
  }

  onLowBalance(data) {
    alert(`Low balance warning: ${data.remaining} USDC remaining`);
    // Prompt user to add funds
  }
}
```

---

## ⚠️ **Error Handling**

### **Error Response Format**
```json
{
  "error": {
    "code": "INSUFFICIENT_BALANCE",
    "message": "Insufficient token balance for streaming payment",
    "details": {
      "required": "1.50",
      "available": "0.75",
      "currency": "USDC",
      "chain": "polygon"
    },
    "suggestions": [
      "Add funds to your wallet",
      "Reduce stream quality to lower cost",
      "Switch to a different payment token"
    ],
    "documentation": "https://docs.soundmoney.app/errors/insufficient-balance"
  },
  "request_id": "req_12345",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### **Common Error Codes**

| Code | Description | HTTP Status |
|------|-------------|-------------|
| `INVALID_API_KEY` | Invalid or expired API key | 401 |
| `RATE_LIMIT_EXCEEDED` | Too many requests | 429 |
| `INSUFFICIENT_BALANCE` | Not enough tokens for payment | 402 |
| `CHAIN_NOT_SUPPORTED` | Blockchain not supported | 400 |
| `CONTENT_NOT_FOUND` | Music content not found | 404 |
| `METADATA_UPDATE_FAILED` | Blockchain update failed | 500 |
| `STREAM_CREATION_FAILED` | Payment stream creation failed | 500 |

### **Error Handling Best Practices**
```javascript
try {
  const stream = await client.music.stream(trackId);
} catch (error) {
  switch (error.code) {
    case 'INSUFFICIENT_BALANCE':
      // Redirect to wallet funding
      window.location.href = '/wallet/add-funds';
      break;

    case 'CHAIN_NOT_SUPPORTED':
      // Suggest alternative chain
      const suggested = error.details.suggested_chains[0];
      await client.music.stream(trackId, { chain: suggested });
      break;

    case 'RATE_LIMIT_EXCEEDED':
      // Wait and retry
      const retryAfter = error.details.retry_after;
      setTimeout(() => retryRequest(), retryAfter * 1000);
      break;

    default:
      console.error('Unexpected error:', error);
  }
}
```

---

## 🔔 **Webhooks**

### **Webhook Events**

#### **Stream Events**
```json
{
  "event": "stream.started",
  "data": {
    "stream_id": "stream_uuid",
    "track_id": "track_uuid",
    "user_id": "user_uuid",
    "chain": "polygon",
    "flow_rate": "0.001",
    "estimated_duration": 180
  },
  "timestamp": "2024-01-01T00:00:00Z"
}
```

#### **Payment Events**
```json
{
  "event": "payment.received",
  "data": {
    "payment_id": "payment_uuid",
    "stream_id": "stream_uuid",
    "amount": "0.180",
    "currency": "USDC",
    "chain": "polygon",
    "transaction_hash": "0x...",
    "recipient": "0x..."
  },
  "timestamp": "2024-01-01T00:03:00Z"
}
```

#### **Metadata Events**
```json
{
  "event": "metadata.updated",
  "data": {
    "metadata_id": "metadata_uuid",
    "field": "play_count",
    "old_value": 1336,
    "new_value": 1337,
    "chain": "solana",
    "transaction_signature": "base58..."
  },
  "timestamp": "2024-01-01T00:00:15Z"
}
```

### **Webhook Setup**
```javascript
// Configure webhook endpoint
await client.webhooks.create({
  url: 'https://your-app.com/webhooks/soundmoney',
  events: [
    'stream.started',
    'stream.completed',
    'payment.received',
    'metadata.updated',
    'ugc.uploaded'
  ],
  secret: 'your-webhook-secret' // For signature verification
});
```

### **Webhook Verification**
```javascript
const crypto = require('crypto');

function verifyWebhook(payload, signature, secret) {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  return signature === `sha256=${expectedSignature}`;
}

// Express.js webhook handler
app.post('/webhooks/soundmoney', (req, res) => {
  const signature = req.headers['x-soundmoney-signature'];
  const payload = JSON.stringify(req.body);

  if (!verifyWebhook(payload, signature, process.env.WEBHOOK_SECRET)) {
    return res.status(401).send('Invalid signature');
  }

  const event = req.body;
  switch (event.event) {
    case 'stream.started':
      handleStreamStarted(event.data);
      break;
    case 'payment.received':
      handlePaymentReceived(event.data);
      break;
    // Handle other events...
  }

  res.status(200).send('OK');
});
```

---

## 🚀 **Getting Started**

### **1. Quick Setup (5 minutes)**
```bash
# Install SDK
npm install @soundmoney/api-client

# Get API key
curl -X POST https://api.soundmoney.app/v1/auth/api-keys \
  -H "Authorization: Bearer YOUR_USER_TOKEN" \
  -d '{"name": "My Music App", "scopes": ["music:read", "music:stream"]}'

# Test connection
curl https://api.soundmoney.app/v1/music/search?q=jazz \
  -H "Authorization: Bearer YOUR_API_KEY"
```

### **2. Build Your First Integration**
```javascript
import { SoundMoneyAPI } from '@soundmoney/api-client';

const client = new SoundMoneyAPI({
  apiKey: process.env.SOUNDMONEY_API_KEY,
  environment: 'production'
});

async function playMusic() {
  // 1. Search for music
  const results = await client.music.search('electronic');

  // 2. Connect wallet for payments
  await client.auth.connectWallet('polygon');

  // 3. Start streaming with crypto payments
  const stream = await client.music.stream(results.results[0].id, {
    quality: 'high',
    payment: { auto_approve: true }
  });

  console.log(`Now playing: ${results.results[0].title}`);
  console.log(`Payment stream: ${stream.payment_stream.id}`);
}

playMusic();
```

### **3. Explore Advanced Features**
- **Real-time Metadata**: Update NFT metadata in real-time
- **Cross-chain Payments**: Route payments optimally across chains
- **UGC Platform**: Enable user uploads with blockchain ownership
- **Analytics Dashboard**: Track usage and revenue across chains

---

## 📊 **Changelog**

### **v1.2.0** (2024-01-15)
- ✅ **Added**: Solana dynamic metadata support
- ✅ **Added**: Cross-chain payment routing
- ✅ **Added**: Real-time webhook events
- ✅ **Improved**: Search performance by 40%
- ✅ **Fixed**: Race conditions in payment streams

### **v1.1.0** (2024-01-01)
- ✅ **Added**: Multi-chain support (Ethereum, Polygon, Solana)
- ✅ **Added**: User-generated content platform
- ✅ **Added**: Advanced metadata management
- ✅ **Improved**: Rate limiting algorithms
- ✅ **Fixed**: Memory leaks in WebSocket connections

### **v1.0.0** (2023-12-15)
- 🎉 **Initial Release**
- ✅ Music search across Spotify, YouTube Music, Audius
- ✅ Superfluid payment streaming on Polygon
- ✅ Basic NFT metadata management
- ✅ REST API with authentication

---

## 🤝 **Support & Community**

- **📚 Documentation**: [docs.soundmoney.app](https://docs.soundmoney.app)
- **💬 Discord**: [SoundMoney Developers](https://discord.gg/soundmoney-dev)
- **🐛 Bug Reports**: [GitHub Issues](https://github.com/soundmoneyprotocol/api/issues)
- **💡 Feature Requests**: [GitHub Discussions](https://github.com/soundmoneyprotocol/api/discussions)
- **📧 Email Support**: [developers@soundmoney.app](mailto:developers@soundmoney.app)

---

**🎵 Start building the future of music with SoundMoney API! 🚀**