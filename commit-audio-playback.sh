#!/bin/bash

# SoundMoneyApp - Commit audio playback integration

cd "$(dirname "$0")"

echo "📦 Staging audio playback files..."

# Stage new services and hooks
git add src/services/audioService.ts
git add src/hooks/useAudioPlayback.ts

# Stage updated services
git add src/services/audiusService.ts
git add src/services/spotifyService.ts

# Stage updated screens
git add src/screens/MusicGenresScreen.tsx
git add src/screens/LiveEventsScreen.tsx

echo "✅ Files staged"

echo ""
echo "📝 Creating commit..."

git commit -m "Add real audio playback to music streaming and live events

Audio Services:
- audioService.ts: Complete audio playback system using expo-av
  * Play, pause, resume, stop, and seek functionality
  * Real-time playback status updates via callback system
  * Status: isLoaded, isPlaying, isBuffering, currentPosition, duration
  * Graceful error handling and resource cleanup
  * Audio mode configuration for background playback

- useAudioPlayback.ts: React hook for managing audio playback
  * Subscription to audio service updates
  * Control methods: playTrack, pausePlayback, resumePlayback, stopPlayback, togglePlayback, seek
  * Utility methods: formatTime (MM:SS), getProgress (0-100%)
  * Real-time state: isPlaying, currentPosition, currentDuration, error

Enhanced Services:
- audiusService.ts: Added audio URL support
  * getStreamUrl() method for stream endpoint construction
  * convertToAppTrack() now includes: audioUrl, durationMs
  * Allows tracks to be played directly from Audius platform

- spotifyService.ts: Added preview playback support
  * convertToAppTrack() now includes: audioUrl (preview URL), durationMs
  * Enables playback of Spotify preview clips

Music Playback Integration (MusicGenresScreen):
- Full audio playback synchronized with BZY payment streaming
- Real-time progress bar showing track position
- Current time / Total duration display (MM:SS format)
- Play/pause button controls both audio and payment stream
- Audio stops when stream ends or user navigates away
- Tracks with audio URLs play automatically when selected
- Fallback: payment stream continues even if audio unavailable
- Automatic audio cleanup on screen unmount

Live Event Playback Integration (LiveEventsScreen):
- Audio playback for live event streams
- \"Midnight Vibes (NFT Exclusive)\" by Rogue X configured as demo
- Same progress bar and playback controls as music tracks
- Audio synchronized with live BZY payment streaming
- Real-time earnings display while listening
- Stream history records both audio duration and BZY earned
- Celebration modal on stream completion shows total earnings

Features:
- Audio plays in background while BZY payments stream
- Progress bar updates in real-time as audio plays
- Playback duration tracked for accurate BZY calculations
- All streams recorded to dashboard with audio metadata
- Supports up to 2 hour continuous streams (configurable)
- Graceful handling of missing/unavailable audio URLs

Technical Details:
- Uses expo-av for cross-platform audio support
- Callback-based status system for real-time UI updates
- Proper resource cleanup on unmount
- Error handling for load failures
- Audio mode: silent mode playback + background continuation
"

echo ""
echo "✅ Commit created successfully!"
echo ""
echo "📊 Latest commit:"
git log --oneline -1

echo ""
echo "To push these changes, run: git push origin main"
