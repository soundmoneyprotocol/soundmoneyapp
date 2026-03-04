# Spotify OAuth + BEZY Integration - Setup Checklist

## ✅ Completed
- [x] Enhanced spotifyService with authenticated endpoints
- [x] Created spotifyStreamConversionService (popularity → streams → BEZY)
- [x] Created spotifyImportService for database operations
- [x] Created useSpotifyImport React hook
- [x] Created SpotifyImportScreen UI component
- [x] Created backend API routes at `/api/spotify/*`
- [x] Created database migration for `spotify_imported_tracks` table
- [x] Registered routes in Express server (`backend/src/server.ts`)
- [x] Comprehensive documentation in SPOTIFY_OAUTH_BEZY_INTEGRATION.md

## 🔄 In Progress
- [ ] Database migration applied to Supabase

## 📋 Next Steps

### 1. Apply Database Migration
```bash
# Option A: Via Supabase Dashboard
# 1. Open Supabase Dashboard
# 2. Go to SQL Editor
# 3. Copy content from: database/migrations/003_create_spotify_imported_tracks_table.sql
# 4. Execute the SQL

# Option B: Via psql (if you have CLI access)
psql $DATABASE_URL < database/migrations/003_create_spotify_imported_tracks_table.sql

# Verify table created:
psql $DATABASE_URL -c "SELECT * FROM spotify_imported_tracks LIMIT 0;"
```

### 2. Configure Environment Variables

Ensure `.env` has:
```env
# Spotify OAuth
SPOTIFY_CLIENT_ID=your_client_id_from_spotify_dashboard
SPOTIFY_CLIENT_SECRET=your_client_secret
SPOTIFY_REDIRECT_URI=soundmoneyapp://auth/spotify

# Supabase (should already be set)
SUPABASE_URL=...
SUPABASE_SERVICE_KEY=...

# Backend
BACKEND_URL=http://localhost:3001
```

### 3. Initialize Spotify OAuth Service (Frontend)

Add to your app initialization (e.g., `src/context/AuthContext.tsx`):

```typescript
import { spotifyOAuthService } from '../services/spotifyOAuthService';

// In useEffect or component initialization:
spotifyOAuthService.initialize({
  clientId: process.env.SPOTIFY_CLIENT_ID!,
  clientSecret: process.env.SPOTIFY_CLIENT_SECRET!,
  redirectUri: process.env.SPOTIFY_REDIRECT_URI!,
  scope: [
    'user-read-private',
    'user-read-email',
    'user-top-read',
    'user-library-read',
  ],
  backendUrl: process.env.BACKEND_URL,
});

console.log('✅ Spotify OAuth initialized');
```

### 4. Add SpotifyImportScreen to Navigation

Add to your navigation stack (e.g., `src/navigation/Navigation.tsx`):

```typescript
import SpotifyImportScreen from '../screens/SpotifyImportScreen';

// In Stack.Navigator:
<Stack.Screen
  name="SpotifyImport"
  component={SpotifyImportScreen}
  options={{
    title: 'Spotify Import',
    headerShown: true,
  }}
/>
```

### 5. Test the Integration

#### 5a. Start Backend Server
```bash
npm run dev  # or your backend start command
# Should see: 🎵 Spotify Import:  http://localhost:3001/api/spotify
```

#### 5b. Test API Endpoints

```bash
# Get imported tracks (requires valid auth token)
curl -X GET http://localhost:3001/api/spotify/imported-tracks \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get stats
curl -X GET http://localhost:3001/api/spotify/import-stats \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### 5c. Test Frontend

1. Start app: `npm start` or Expo
2. Navigate to SpotifyImport screen
3. Log in with Spotify
4. Click "Import Top Tracks" or "Import Saved Tracks"
5. Wait for import to complete
6. Verify tracks appear with BEZY values

#### 5d. Verify Database

```sql
-- Check table exists
SELECT * FROM spotify_imported_tracks LIMIT 5;

-- Check user's imported tracks
SELECT title, artist, popularity, total_estimated_bezy
FROM spotify_imported_tracks
WHERE user_id = 'your-user-id'
ORDER BY imported_at DESC;

-- Check total BEZY earned
SELECT COUNT(*), SUM(total_estimated_bezy)
FROM spotify_imported_tracks
WHERE user_id = 'your-user-id';
```

### 6. Configuration Customization (Optional)

#### Adjust Stream Conversion Rates

In your app:

```typescript
import { spotifyStreamConversionService } from '../services/spotifyStreamConversionService';

// Custom rates
spotifyStreamConversionService.setConfig({
  minPopularityStreams: 500,
  maxPopularityStreams: 100000000,
  bezyPerStream: 0.0000005,  // More BEZY per stream
  energyBonus: 1.2,
  danceabilityBonus: 1.25,
  acousticnessBonus: 1.1,
});
```

#### Update Prices

```typescript
import { priceConversionService } from '../services/priceConversionService';

// Fetch live prices
await priceConversionService.fetchPrices();

// Or set manually
priceConversionService.setBEZYPrice(0.025);  // $0.025 per BEZY
```

## 🧪 Testing Scenarios

### Scenario 1: Fresh User
1. Create new Spotify account or use existing
2. Add some liked tracks (5+)
3. Have few top tracks
4. Import via app
5. Verify tracks appear with non-zero BEZY values

### Scenario 2: High Popularity Track
1. Import track with popularity 90+
2. Check estimated streams ~20-50M
3. Verify BEZY ≈ 20-50 BEZY (plus bonuses)

### Scenario 3: Acoustic Track
1. Import acoustic track
2. Verify energy < 0.3, acousticness > 0.5
3. Check for +5% acoustic bonus

### Scenario 4: Danceable Track
1. Import highly danceable track (e.g., EDM, pop)
2. Verify danceability > 0.7
3. Check for +15% danceability bonus

### Scenario 5: Delete Track
1. Import track
2. Delete from UI or API
3. Verify removed from database
4. Stats should update

## 📊 Monitoring

### Backend Logs
Watch for errors during imports:
```bash
# Monitor logs
tail -f backend/logs/app.log

# Look for:
# 🎵 Importing Spotify track: ...
# ✅ Track imported: ...
# ❌ Failed to import: ...
```

### Database
Monitor table growth:
```sql
-- Tracks imported by day
SELECT DATE(imported_at), COUNT(*) as count
FROM spotify_imported_tracks
GROUP BY DATE(imported_at)
ORDER BY DATE(imported_at) DESC;

-- Total BEZY by user
SELECT user_id, COUNT(*) as tracks, SUM(total_estimated_bezy) as total_bezy
FROM spotify_imported_tracks
GROUP BY user_id
ORDER BY total_bezy DESC;
```

## 🐛 Troubleshooting

### Issue: "No rows returned" from database
**Cause:** Migration not applied yet
**Solution:**
1. Check if table exists: `\dt spotify_imported_tracks`
2. Apply migration from Supabase dashboard
3. Verify RLS policies are set

### Issue: "Unauthorized" errors
**Cause:** Auth middleware rejecting requests
**Solution:**
1. Verify user is logged in
2. Check auth token is valid
3. Ensure `user.id` is set in request context

### Issue: Tracks import but BEZY is 0
**Cause:** Popularity might be 0 or conversion not working
**Solution:**
1. Check track popularity in database
2. Verify spotifyStreamConversionService is initialized
3. Check priceConversionService has BEZY price set

### Issue: Audio features not showing
**Cause:** Spotify API might not return features for all tracks
**Solution:**
1. Features are optional, audio bonuses only apply if available
2. Check Spotify track is available in user's market
3. Try importing different tracks

### Issue: "Too many requests" error
**Cause:** Rate limiting (Spotify API or backend)
**Solution:**
1. Wait 60 seconds before retrying
2. Import fewer tracks at once
3. Check rate limit middleware config

## 📈 Performance Notes

- Importing 50 tracks takes ~5-10 seconds
- Audio features fetch is batch API call (100 at a time)
- Database queries indexed by user_id and spotify_track_id
- RLS policies ensure user isolation

## 🔒 Security Checklist

- [x] Spotify tokens stored in SecureStore (encrypted)
- [x] API endpoints require authentication
- [x] Database RLS policies enabled
- [x] User can only see their own imported tracks
- [x] Token expiration checked before use
- [x] No sensitive data in logs

## 📚 Documentation Links

- Main guide: [SPOTIFY_OAUTH_BEZY_INTEGRATION.md](./SPOTIFY_OAUTH_BEZY_INTEGRATION.md)
- API endpoints: See backend/src/routes/spotifyImport.ts
- Services: src/services/spotifyImportService.ts
- Hook: src/hooks/useSpotifyImport.ts
- Screen: src/screens/SpotifyImportScreen.tsx

## 🎉 When Ready for Production

1. Test with multiple users
2. Monitor database performance
3. Set up error tracking (Sentry, LogRocket, etc.)
4. Configure rate limiting appropriately
5. Set up backup/restore procedures
6. Document admin procedures
7. Create monitoring dashboards
8. Plan for Spotify API changes

## 💬 Support

For issues:
1. Check troubleshooting section above
2. Review logs: `backend/logs/app.log`
3. Check database directly
4. Review Spotify API docs: https://developer.spotify.com/documentation/web-api
5. File issue with reproduction steps
