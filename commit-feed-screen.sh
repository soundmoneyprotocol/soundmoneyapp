#!/bin/bash

# SoundMoneyApp - Commit listening history feed screen

cd "$(dirname "$0")"

echo "📦 Staging feed screen files..."

# Stage new feed screen
git add src/screens/FeedScreen.tsx

# Stage updated navigation
git add src/navigation/AppNavigator.tsx

# Stage updated more screen
git add src/screens/MoreScreen.tsx

echo "✅ Files staged"

echo ""
echo "📝 Creating commit..."

git commit -m "Add Listening History Feed Screen to Accounts section

New Feed Screen (FeedScreen.tsx):
- Displays all songs and live streams the user has played
- Shows complete streaming history with metadata
- Organized by type (Songs, Live Events, All)
- Real-time earnings summary (BZY and USD values)

Features:
- Stream list with track/event metadata
  * Title and artist name
  * Stream type (Song or Live Event) badge
  * Duration in human-readable format (e.g., \"2m 34s\")
  * Date/time (Today, Yesterday, or date)
  * BZY earned and USD equivalent
  * Emoji indicator for music vs live events

- Statistics summary cards
  * Total earnings in BZY and USD
  * Total number of streams by type

- Filter buttons
  * All - Shows all streams
  * 🎵 Songs - Shows only music tracks
  * 🎤 Live - Shows only live events

- Refresh functionality
  * Pull-to-refresh button in header
  * Real-time data loading from streamingHistoryService

- Empty state
  * Friendly message when no streams exist
  * Different message based on selected filter

- Performance optimized
  * Efficient data sorting (newest first)
  * Proper list rendering with FlatList
  * Loading state indicators

Integration:
- Added FeedScreen to AccountStack in AppNavigator
- Added \"Listening History\" menu item in MoreScreen
  * Located in Account section after Profile Settings
  * Shows subtitle \"View your songs and live streams\"
  * 🎵 emoji for quick recognition
  * Navigates to Feed screen on tap

User Experience:
- Users can now track their complete listening history
- See total earnings from all streams
- Filter streams by type (music vs live events)
- View detailed metadata for each stream
- Understand streaming patterns and earnings over time

Data Source:
- Pulls from streamingHistoryService.getUserStreams()
- Displays all recorded streams with timestamps
- Calculates USD values using \$0.02 per BZY
- Sorts chronologically (newest first)
"

echo ""
echo "✅ Commit created successfully!"
echo ""
echo "📊 Latest commit:"
git log --oneline -1

echo ""
echo "To push these changes, run: git push origin main"
