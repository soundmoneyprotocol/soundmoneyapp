#!/bin/bash

# SoundMoneyApp - Commit multi-platform music discovery changes

cd "$(dirname "$0")"

echo "📦 Staging files..."

# Stage new services
git add src/services/spotifyService.ts
git add src/services/audiusService.ts
git add src/services/streamingHistoryService.ts

# Stage new component
git add src/components/TrackSearchModal.tsx

# Stage modified files
git add src/screens/MusicGenresScreen.tsx
git add src/screens/DashboardScreen.tsx
git add src/screens/LiveEventsScreen.tsx
git add src/screens/StreamingPaymentsScreen.tsx
git add src/services/apiService.ts
git add src/hooks/useApi.ts
git add .gitignore

echo "✅ Files staged"

echo ""
echo "📝 Creating commit..."

git commit -m "Add Spotify and Audius multi-platform music discovery with streaming payments

Major features:
- Spotify Web API integration (spotifyService.ts) for track search, artist top tracks, recommendations
- Audius API integration (audiusService.ts) for trending/genre-based music discovery
- TrackSearchModal component for searching and selecting tracks from multiple platforms
- Multi-track selection with checkbox interface and batch operations

Integrations:
- Updated MusicGenresScreen with search button and modal integration
- Updated DashboardScreen to display streaming history from Audius and Spotify sources
- Updated LiveEventsScreen to record stream activity with BZY earnings tracking
- Updated StreamingPaymentsScreen with dynamic network detection (localhost/devnet/testnet/mainnet)

Track discovery:
- Search across Audius/Spotify/Both simultaneously with real-time results
- Display track metadata: cover art, duration, artist, popularity score
- Batch select and add tracks to library
- Auto-record streams with BZY amounts and durations

Data persistence:
- Dual-source architecture: AsyncStorage (local) + Supabase (cloud)
- Persistent stream records with userId, contentId, artist, BZY amount, flowRate, duration
- Dashboard aggregates earnings from both sources

Configuration:
- Dynamic network detection for Solana RPC endpoints
- Commented out BZY price API (temporary - will re-enable on mainnet)
- Fallback pricing of \$0.02/BZY for development phase
- Genre mapping for Audius platform searches

Technical improvements:
- Unified track format compatible with both Audius and Spotify APIs
- Consistent metadata structure across platforms
- Source tracking (Audius vs Spotify vs Local imports)
- Real-time earning calculations with 1-second update intervals
"

echo ""
echo "✅ Commit created successfully!"
echo ""
echo "📊 Latest commit:"
git log --oneline -1

echo ""
echo "To push these changes, run: git push origin main"
