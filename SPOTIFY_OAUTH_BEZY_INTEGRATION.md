# Spotify OAuth to BEZY Token Integration Guide

## Overview

This guide explains the complete integration of Spotify OAuth with BEZY token conversion. Users can now:

1. **Authenticate with Spotify** using OAuth
2. **Import Spotify tracks** (top tracks, saved tracks)
3. **Convert stream popularity to BEZY tokens**
4. **Track estimated earnings** based on track metrics
5. **Manage imported tracks** in their profile

## Architecture

### Services

#### 1. **spotifyOAuthService** (`src/services/spotifyOAuthService.ts`)
- Handles Spotify OAuth authentication
- Manages access tokens securely (stored in SecureStore)
- Provides authorization headers for API calls
- Verifies token validity and refreshes if needed

#### 2. **spotifyService** (`src/services/spotifyService.ts`)
- Enhanced to support authenticated API calls
- Fetches user's top tracks, saved tracks
- Retrieves audio features (energy, danceability, acousticness)
- Provides user profile information
- Converts Spotify tracks to app format

#### 3. **spotifyStreamConversionService** (`src/services/spotifyStreamConversionService.ts`)
- Converts Spotify track popularity to estimated streams
- Uses logarithmic distribution for realistic estimates
- Calculates audio feature bonuses
- Converts streams to BEZY tokens
- Supports configurable conversion rates

#### 4. **spotifyImportService** (`src/services/spotifyImportService.ts`)
- Imports tracks from Spotify to database
- Manages imported track records
- Calculates BEZY values for tracks
- Provides statistics and summaries

#### 5. **useSpotifyImport** Hook (`src/hooks/useSpotifyImport.ts`)
- React hook for managing Spotify imports
- Provides loading/error states
- Manages imported tracks in component state
- Calculates statistics

### Database

#### New Table: `spotify_imported_tracks`

```sql
CREATE TABLE spotify_imported_tracks (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    spotify_track_id TEXT NOT NULL,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    popularity INTEGER (0-100),
    energy DECIMAL (0.00-1.00),
    danceability DECIMAL (0.00-1.00),
    acousticness DECIMAL (0.00-1.00),
    album_art_url TEXT,
    spotify_url TEXT,
    popularity_stream_estimate BIGINT,
    bezy_conversion_rate DECIMAL,
    total_estimated_bezy DECIMAL,
    imported_at TIMESTAMP,
    last_synced_at TIMESTAMP,
    is_favorite BOOLEAN,
    notes TEXT,
    UNIQUE(user_id, spotify_track_id)
);
```

### Stream to BEZY Conversion Formula

#### 1. Estimate Streams from Popularity

Spotify popularity is on a 0-100 scale. We estimate streams using a logarithmic distribution:

```
estimatedStreams = exp(ln(maxStreams/minStreams) * (popularity/100) + ln(minStreams))
```

**Default Values:**
- Popularity 0 → ~1,000 streams
- Popularity 100 → ~50,000,000 streams

#### 2. Audio Feature Bonuses

Additional BEZY is earned for tracks with high-quality audio features:

- **High Energy** (>0.7): +10% BEZY bonus
- **High Danceability** (>0.7): +15% BEZY bonus
- **Acoustic** (>0.5): +5% BEZY bonus

#### 3. Convert Streams to BEZY

```
baseBezy = estimatedStreams * 0.000001  // 1 million streams = 1 BEZY
bonusBezy = baseBezy * (audioFeatureMultiplier - 1)
totalBezy = baseBezy + bonusBezy
```

**Example:**
- Track with popularity 75 → ~20 million estimated streams
- Base BEZY: 20,000,000 * 0.000001 = 20 BEZY
- If high energy + high danceability → multiplier 1.1 * 1.15 = 1.265
- Bonus BEZY: 20 * (1.265 - 1) = 5.3 BEZY
- **Total: 25.3 BEZY** (~$0.51 at $0.02/BEZY)

## Setup & Configuration

### 1. Database Migration

Apply the migration to create the `spotify_imported_tracks` table:

```bash
# Run in Supabase SQL editor or via migration tool
psql $DATABASE_URL < database/migrations/003_create_spotify_imported_tracks_table.sql
```

### 2. Spotify OAuth Configuration

Ensure these are set in your `.env`:

```env
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
SPOTIFY_REDIRECT_URI=soundmoneyapp://auth/spotify
# or for web: http://localhost:3000/auth/spotify/callback
```

### 3. Initialize Spotify OAuth Service

In your app initialization (e.g., `AuthContext.tsx`):

```typescript
import { spotifyOAuthService } from './services/spotifyOAuthService';

spotifyOAuthService.initialize({
  clientId: process.env.SPOTIFY_CLIENT_ID,
  clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
  redirectUri: process.env.SPOTIFY_REDIRECT_URI,
  scope: [
    'user-read-private',
    'user-read-email',
    'user-top-read',
    'user-library-read',
  ],
  backendUrl: process.env.BACKEND_URL,
});
```

### 4. Backend API Integration

Register the Spotify import routes in your Express server:

```typescript
import spotifyImportRouter from './routes/spotifyImport';

app.use('/api/spotify', spotifyImportRouter);
```

## Usage

### Basic Flow

1. **User Authentication**
   ```typescript
   const result = await spotifyOAuthService.initiateLogin();
   if (result.success) {
     // User authenticated
   }
   ```

2. **Check Authentication Status**
   ```typescript
   const isAuth = await spotifyOAuthService.isAuthenticated();
   ```

3. **Import Top Tracks**
   ```typescript
   const { importedCount, totalBezy } = await spotifyImportService.importUserTopTracks(
     userId,
     20,
     'medium_term'
   );
   ```

4. **Get Imported Tracks**
   ```typescript
   const { tracks } = await spotifyImportService.getUserImportedTracks(userId);
   ```

5. **Display in UI**
   ```typescript
   const SpotifyImportComponent = () => {
     const {
       importedTracks,
       stats,
       importTopTracks,
       loading,
     } = useSpotifyImport();

     return (
       <SpotifyImportScreen
         tracks={importedTracks}
         stats={stats}
         onImport={importTopTracks}
         loading={loading}
       />
     );
   };
   ```

### React Hook Usage

```typescript
import { useSpotifyImport } from '../hooks/useSpotifyImport';

function MyComponent() {
  const {
    importedTracks,
    stats,
    loading,
    error,
    loadImportedTracks,
    importTopTracks,
    importSavedTracks,
    deleteTrack,
  } = useSpotifyImport();

  useEffect(() => {
    loadImportedTracks();
  }, []);

  return (
    <>
      {stats && (
        <div>
          <p>Total BEZY: {stats.totalEstimatedBezy.toFixed(2)}</p>
          <p>USD Value: ${stats.totalUsdValue.toFixed(2)}</p>
        </div>
      )}

      <button onClick={() => importTopTracks(20, 'medium_term')}>
        Import Top Tracks
      </button>

      {importedTracks.map(track => (
        <div key={track.id}>
          <h3>{track.title}</h3>
          <p>{track.artist}</p>
          <p>BEZY: {track.totalEstimatedBezy.toFixed(2)}</p>
        </div>
      ))}
    </>
  );
}
```

## API Endpoints

### GET `/api/spotify/imported-tracks`
Get all imported tracks for authenticated user

**Response:**
```json
{
  "success": true,
  "count": 5,
  "tracks": [
    {
      "id": "uuid",
      "spotify_track_id": "...",
      "title": "Track Name",
      "artist": "Artist Name",
      "popularity": 75,
      "total_estimated_bezy": 25.30,
      ...
    }
  ]
}
```

### GET `/api/spotify/imported-tracks/:id`
Get a specific imported track

### GET `/api/spotify/import-stats`
Get statistics for all imported tracks

**Response:**
```json
{
  "success": true,
  "stats": {
    "totalTracks": 5,
    "totalEstimatedBezy": 126.50,
    "averagePopularity": 72,
    "topTrack": {
      "id": "uuid",
      "title": "...",
      "bezy": 25.30
    }
  }
}
```

### POST `/api/spotify/import-top-tracks`
Initiate import of top tracks

**Request Body:**
```json
{
  "limit": 20,
  "timeRange": "medium_term"
}
```

### POST `/api/spotify/import-saved-tracks`
Initiate import of saved tracks

**Request Body:**
```json
{
  "limit": 50
}
```

### DELETE `/api/spotify/imported-tracks/:id`
Delete an imported track

### PATCH `/api/spotify/imported-tracks/:id`
Update track metadata (favorite, notes)

**Request Body:**
```json
{
  "isFavorite": true,
  "notes": "My favorite song"
}
```

## Configuration & Customization

### Adjust Stream Conversion Rates

```typescript
import { spotifyStreamConversionService } from './services/spotifyStreamConversionService';

spotifyStreamConversionService.setConfig({
  minPopularityStreams: 500,      // Popularity 0
  maxPopularityStreams: 100000000, // Popularity 100
  bezyPerStream: 0.0000005,       // BEZY per stream
  energyBonus: 1.2,
  danceabilityBonus: 1.25,
});
```

### Fetch Price Updates

```typescript
import { priceConversionService } from './services/priceConversionService';

await priceConversionService.fetchPrices();
const prices = priceConversionService.getPrices();
```

## Security Considerations

1. **Token Storage**: Spotify OAuth tokens stored in SecureStore (encrypted)
2. **Authorization**: All API endpoints verify user ownership of data
3. **Scopes**: Minimal scopes requested (read-only access)
4. **Token Expiration**: Tokens validated before use
5. **CSRF Protection**: State parameter verified on OAuth callback

## Troubleshooting

### Issue: "Unauthorized" when importing tracks
**Solution**: Ensure Spotify OAuth is properly initialized and token is valid

```typescript
const isValid = await spotifyOAuthService.isTokenValid();
console.log('Token valid:', isValid);
```

### Issue: No tracks returned from Spotify
**Solution**: Check that user has authenticated with proper scopes:

```typescript
const scopes = ['user-top-read', 'user-library-read'];
spotifyOAuthService.initialize({ scope: scopes });
```

### Issue: BEZY values seem too high/low
**Solution**: Adjust conversion configuration

```typescript
spotifyStreamConversionService.setConfig({
  bezyPerStream: 0.000001, // 1 million streams = 1 BEZY
});
```

## Testing

### Manual Testing

1. **Import Top Tracks**
   ```typescript
   const result = await spotifyImportService.importUserTopTracks(userId, 5);
   console.log(`Imported ${result.importedCount} tracks`);
   console.log(`Total BEZY: ${result.totalBezy}`);
   ```

2. **Check Statistics**
   ```typescript
   const stats = await spotifyImportService.getImportedTracksStats(userId);
   console.log(stats.stats);
   ```

3. **Verify Database**
   ```sql
   SELECT COUNT(*), SUM(total_estimated_bezy)
   FROM spotify_imported_tracks
   WHERE user_id = 'your-user-id';
   ```

### Unit Tests

Example test case:
```typescript
describe('SpotifyStreamConversionService', () => {
  it('should convert popularity to streams correctly', () => {
    const streams = spotifyStreamConversionService.estimateStreamsByPopularity(50);
    expect(streams).toBeGreaterThan(100000);
    expect(streams).toBeLessThan(1000000000);
  });

  it('should apply audio feature bonuses', () => {
    const value1 = spotifyStreamConversionService.calculateTrackBezyValue(50);
    const value2 = spotifyStreamConversionService.calculateTrackBezyValue(50, {
      energy: 0.8,
      danceability: 0.8,
    });
    expect(value2.totalBezy).toBeGreaterThan(value1.totalBezy);
  });
});
```

## Performance Optimization

### Batch Operations

Import multiple tracks efficiently:

```typescript
const tracks = await spotifyService.getUserTopTracks(50);
const audioFeatures = await spotifyService.getAudioFeatures(
  tracks.map(t => t.id)
);
const result = await spotifyImportService.importTracks(
  userId,
  tracks,
  audioFeatures
);
```

### Caching

Cache frequently accessed data:

```typescript
const cachedTracks = await spotifyImportService.getUserImportedTracks(userId);
// Reuse instead of refetching
```

## Future Enhancements

1. **Real-time stream counting**: Integrate with Spotify's artist dashboard API
2. **Automatic syncing**: Scheduled job to update stream counts
3. **Historical tracking**: Track changes in stream counts over time
4. **Playlist imports**: Import entire playlists at once
5. **Earnings dashboard**: Show breakdown of BEZY earned per track
6. **Export functionality**: Export track data and earnings reports
7. **Playlist governance**: Vote on playlist additions based on BEZY holdings

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review Spotify API documentation: https://developer.spotify.com/documentation/web-api
3. Check logs in development tools
4. File an issue with detailed reproduction steps
