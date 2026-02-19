# 📡 SoundMoney API Documentation

## Base URL

```
Production: https://api.soundmoney.app/v1
Development: http://localhost:8000/api/v1
```

## Authentication

All authenticated endpoints require a Bearer token in the Authorization header:

```bash
curl -H "Authorization: Bearer your_access_token" \
     https://api.soundmoney.app/v1/user/library/
```

## Rate Limits

| Endpoint Type | Free Tier | Premium Tier |
|---------------|-----------|--------------|
| Search | 100/hour | 1000/hour |
| Upload | 10/hour | 100/hour |
| Download | 1000/day | 10000/day |
| Streaming | Unlimited | Unlimited |

---

## 🎵 Music Endpoints

### Unified Music Search

Search across all integrated platforms (Spotify, YouTube Music, Audius).

**Endpoint:** `GET /music/search/unified/`

**Parameters:**
- `q` (string, required): Search query
- `limit` (integer, optional): Max results (default: 20, max: 100)
- `platforms` (string, optional): Comma-separated platforms (`spotify,youtube_music,audius` or `all`)

**Example Request:**
```bash
curl "https://api.soundmoney.app/v1/music/search/unified/?q=imagine%20dragons&limit=50&platforms=all"
```

**Example Response:**
```json
{
  "query": "imagine dragons",
  "total_results": 47,
  "results": {
    "spotify": [
      {
        "spotify_id": "4f5b3da4a9e2a1f7c8d9e0f1",
        "title": "Radioactive",
        "artist": "Imagine Dragons",
        "album": "Night Visions",
        "duration_ms": 186000,
        "external_url": "https://open.spotify.com/track/...",
        "popularity": 85
      }
    ],
    "youtube_music": [
      {
        "youtube_video_id": "ktvTqknDobU",
        "title": "Radioactive",
        "artist": "Imagine Dragons",
        "duration_ms": 186000,
        "thumbnail_url": "https://i.ytimg.com/vi/ktvTqknDobU/maxresdefault.jpg",
        "youtube_music_url": "https://music.youtube.com/watch?v=ktvTqknDobU"
      }
    ],
    "audius": [
      {
        "audius_id": "ABC123",
        "title": "Radioactive (Remix)",
        "artist": "Imagine Dragons",
        "duration_ms": 198000,
        "permalink": "/imagine-dragons/radioactive-remix"
      }
    ],
    "aggregated": [
      {
        "id": "unified_track_001",
        "title": "Radioactive",
        "artist": "Imagine Dragons",
        "duration_ms": 186000,
        "platform_availability": ["spotify", "youtube_music"],
        "spotify_id": "4f5b3da4a9e2a1f7c8d9e0f1",
        "youtube_video_id": "ktvTqknDobU",
        "thumbnail_url": "https://i.ytimg.com/vi/ktvTqknDobU/maxresdefault.jpg"
      }
    ]
  }
}
```

### Platform-Specific Search

**Spotify:** `GET /music/spotify/search/`
**YouTube Music:** `GET /music/youtube/search/`
**Audius:** `GET /music/audius/search/`

---

## 🎧 User Library Management

### Get User Library

**Endpoint:** `GET /user/library/`

**Parameters:**
- `page` (integer, optional): Page number for pagination
- `limit` (integer, optional): Items per page (default: 20, max: 100)
- `filter` (string, optional): Filter by `owned`, `purchased`, `offline`

**Example Response:**
```json
{
  "count": 156,
  "next": "https://api.soundmoney.app/v1/user/library/?page=2",
  "previous": null,
  "results": [
    {
      "id": "track_001",
      "title": "Bohemian Rhapsody",
      "artist": "Queen",
      "album": "A Night at the Opera",
      "duration_ms": 354000,
      "audio_url": "https://cdn.soundmoney.app/audio/track_001.mp3",
      "cover_art_url": "https://cdn.soundmoney.app/covers/album_001.jpg",
      "offline_available": true,
      "download_enabled": true,
      "purchased_at": "2024-01-15T10:30:00Z",
      "bezy_price": "1.50",
      "play_count": 23
    }
  ]
}
```

### Purchase Track

**Endpoint:** `POST /user/library/purchase/`

**Request Body:**
```json
{
  "track_id": "track_001",
  "payment_method": "bezy_tokens",
  "amount": "1.50"
}
```

**Response:**
```json
{
  "success": true,
  "transaction_id": "txn_ABC123",
  "track_id": "track_001",
  "amount_paid": "1.50",
  "new_balance": "48.50"
}
```

---

## 📤 Content Upload

### Upload Track

**Endpoint:** `POST /content/upload/track/`

**Content-Type:** `multipart/form-data`

**Form Fields:**
- `audio_file` (file, required): MP3/WAV/FLAC audio file
- `title` (string, required): Track title
- `description` (string, optional): Track description
- `genre` (string, optional): Music genre
- `album_id` (uuid, optional): Associated album ID
- `cover_art` (file, optional): Cover art image
- `bezy_price` (decimal, optional): Price in BEZY tokens

**Example Request:**
```bash
curl -X POST \
  -H "Authorization: Bearer your_token" \
  -F "audio_file=@song.mp3" \
  -F "title=My New Song" \
  -F "genre=Electronic" \
  -F "bezy_price=2.00" \
  https://api.soundmoney.app/v1/content/upload/track/
```

**Response:**
```json
{
  "track_id": "track_new_001",
  "status": "processing",
  "estimated_completion": "2024-01-15T11:45:00Z",
  "cdn_url": "https://cdn.soundmoney.app/audio/track_new_001.mp3"
}
```

### Upload Status

**Endpoint:** `GET /content/upload/status/{upload_id}/`

**Response:**
```json
{
  "upload_id": "upload_001",
  "status": "completed",
  "progress": 100,
  "processed_qualities": ["low", "medium", "high"],
  "metadata": {
    "duration_ms": 245000,
    "bitrate": 320,
    "sample_rate": 44100,
    "file_size_bytes": 9856000
  }
}
```

---

## 💾 Offline Sync

### Request Offline Download

**Endpoint:** `POST /offline/sync/`

**Request Body:**
```json
{
  "track_ids": ["track_001", "track_002", "track_003"],
  "quality": "high"
}
```

**Response:**
```json
{
  "downloads": [
    {
      "track_id": "track_001",
      "download_url": "https://cdn.soundmoney.app/audio/high/track_001.mp3?token=xyz",
      "file_size_bytes": 9856000,
      "quality": "high",
      "expires_at": "2024-01-15T13:30:00Z"
    }
  ]
}
```

### Offline Library Status

**Endpoint:** `GET /offline/status/`

**Response:**
```json
{
  "total_tracks": 156,
  "offline_tracks": 89,
  "storage_used_bytes": 2456789012,
  "storage_limit_bytes": 5368709120,
  "last_sync": "2024-01-15T10:30:00Z"
}
```

---

## 🎵 Playlist Management

### Import YouTube Playlist

**Endpoint:** `POST /playlists/youtube/import/`

**Request Body:**
```json
{
  "playlist_url": "https://music.youtube.com/playlist?list=PLrAHYpWNk_PL...",
  "import_tracks": true
}
```

**Response:**
```json
{
  "playlist_id": "playlist_001",
  "title": "My Favorite Songs",
  "track_count": 45,
  "status": "importing",
  "estimated_completion": "2024-01-15T11:00:00Z"
}
```

### Create Custom Playlist

**Endpoint:** `POST /playlists/`

**Request Body:**
```json
{
  "title": "Workout Mix",
  "description": "High energy songs for the gym",
  "track_ids": ["track_001", "track_002"],
  "is_public": false
}
```

### Get User Playlists

**Endpoint:** `GET /playlists/`

**Response:**
```json
{
  "results": [
    {
      "id": "playlist_001",
      "title": "Workout Mix",
      "description": "High energy songs for the gym",
      "track_count": 12,
      "duration_ms": 2847000,
      "is_public": false,
      "created_at": "2024-01-10T15:20:00Z",
      "updated_at": "2024-01-15T09:45:00Z"
    }
  ]
}
```

---

## 🎨 Artist & Content Creator APIs

### Artist Profile

**Endpoint:** `GET /artists/{artist_id}/`

**Response:**
```json
{
  "id": "artist_001",
  "name": "John Doe Music",
  "bio": "Electronic music producer and DJ",
  "avatar_url": "https://cdn.soundmoney.app/avatars/artist_001.jpg",
  "verified": true,
  "follower_count": 15420,
  "track_count": 23,
  "total_plays": 1247895,
  "platform_links": {
    "spotify_id": "4f5b3da4a9e2a1f7c8d9e0f1",
    "youtube_channel_id": "UCAbCdEfGhIjKlMnOpQrStUv",
    "audius_id": "ABC123"
  }
}
```

### Artist Analytics

**Endpoint:** `GET /artists/analytics/`

**Response:**
```json
{
  "total_plays": 1247895,
  "monthly_plays": 45623,
  "total_earnings": "1247.89",
  "monthly_earnings": "156.78",
  "top_tracks": [
    {
      "track_id": "track_001",
      "title": "Summer Vibes",
      "play_count": 89234,
      "earnings": "267.89"
    }
  ],
  "audience_demographics": {
    "age_groups": {
      "18-24": 35,
      "25-34": 42,
      "35-44": 18,
      "45+": 5
    },
    "top_countries": ["US", "UK", "DE", "CA", "AU"]
  }
}
```

---

## 💰 Payment & Token Management

### BEZY Token Balance

**Endpoint:** `GET /tokens/balance/`

**Response:**
```json
{
  "bezy_balance": "127.45",
  "usd_value": "12.75",
  "pending_earnings": "23.67",
  "total_earned": "890.12",
  "total_spent": "762.67"
}
```

### Token Transaction History

**Endpoint:** `GET /tokens/transactions/`

**Response:**
```json
{
  "results": [
    {
      "id": "txn_001",
      "type": "purchase",
      "amount": "-1.50",
      "description": "Purchased: Radioactive by Imagine Dragons",
      "timestamp": "2024-01-15T10:30:00Z",
      "balance_after": "125.95"
    }
  ]
}
```

### Purchase BEZY Tokens

**Endpoint:** `POST /tokens/purchase/`

**Request Body:**
```json
{
  "amount_usd": "50.00",
  "payment_method_id": "pm_stripe_123"
}
```

**Response:**
```json
{
  "success": true,
  "transaction_id": "txn_purchase_001",
  "bezy_tokens": "500.00",
  "amount_paid_usd": "50.00",
  "new_balance": "625.95"
}
```

---

## 🔄 Platform Sync

### Sync Track Across Platforms

**Endpoint:** `POST /sync/track/`

**Request Body:**
```json
{
  "track_id": "track_001",
  "target_platforms": ["spotify", "youtube_music"]
}
```

**Response:**
```json
{
  "track_id": "track_001",
  "sync_status": "queued",
  "target_platforms": ["spotify", "youtube_music"],
  "estimated_completion": "2024-01-15T11:15:00Z"
}
```

### Platform Integration Status

**Endpoint:** `GET /integrations/`

**Response:**
```json
{
  "integrations": [
    {
      "platform": "spotify",
      "connected": true,
      "connected_at": "2024-01-01T12:00:00Z",
      "user_id": "spotify_user_123",
      "permissions": ["read-private", "read-email"]
    },
    {
      "platform": "youtube",
      "connected": false,
      "last_attempt": "2024-01-10T15:30:00Z",
      "error": "Token expired"
    }
  ]
}
```

---

## 📊 Analytics & Monitoring

### Track Analytics

**Endpoint:** `GET /analytics/track/{track_id}/`

**Response:**
```json
{
  "track_id": "track_001",
  "total_plays": 15420,
  "unique_listeners": 8934,
  "completion_rate": 0.87,
  "geographic_breakdown": {
    "US": 45,
    "UK": 18,
    "DE": 12,
    "CA": 10,
    "other": 15
  },
  "platform_breakdown": {
    "mobile": 78,
    "web": 22
  },
  "plays_over_time": [
    {
      "date": "2024-01-01",
      "plays": 234
    }
  ]
}
```

### User Activity

**Endpoint:** `GET /analytics/user/activity/`

**Response:**
```json
{
  "listening_time_minutes": 1247,
  "tracks_played": 89,
  "favorite_genres": ["Electronic", "Pop", "Rock"],
  "most_active_hours": [19, 20, 21, 22],
  "discovery_sources": {
    "search": 45,
    "recommendations": 32,
    "playlists": 23
  }
}
```

---

## ⚠️ Error Responses

### Standard Error Format

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The request is missing required parameters",
    "details": {
      "missing_fields": ["title", "audio_file"]
    },
    "request_id": "req_123abc"
  }
}
```

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `INVALID_REQUEST` | 400 | Missing or invalid parameters |
| `UNAUTHORIZED` | 401 | Invalid or missing authentication |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `RATE_LIMITED` | 429 | Rate limit exceeded |
| `INTERNAL_ERROR` | 500 | Server error |

---

## 🔧 SDKs & Libraries

### JavaScript/TypeScript

```bash
npm install @soundmoney/api-client
```

```typescript
import { SoundMoneyAPI } from '@soundmoney/api-client';

const api = new SoundMoneyAPI({
  apiKey: 'your_api_key',
  baseURL: 'https://api.soundmoney.app/v1'
});

const results = await api.search.unified('imagine dragons', {
  platforms: ['spotify', 'youtube_music'],
  limit: 20
});
```

### Python

```bash
pip install soundmoney-api
```

```python
from soundmoney import SoundMoneyAPI

api = SoundMoneyAPI(api_key='your_api_key')
results = api.search.unified('imagine dragons', platforms=['spotify', 'youtube_music'])
```