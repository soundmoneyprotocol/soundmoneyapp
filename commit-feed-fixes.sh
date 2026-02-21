#!/bin/bash

# SoundMoneyApp - Commit FeedScreen bug fixes

cd "$(dirname "$0")"

echo "📦 Staging FeedScreen fixes..."

# Stage fixed feed screen
git add src/screens/FeedScreen.tsx

echo "✅ Files staged"

echo ""
echo "📝 Creating commit..."

git commit -m "Fix FeedScreen data mapping and back navigation

Bug Fixes:
- Fix NaN USD display in Total Earnings stats
  * Map StreamRecord fields correctly: amount→bzyAmount, startTime→timestamp
  * Add NaN safety checks in earnings calculations
  * Ensure USD values display correctly with 4 decimal precision

- Fix back button navigation to Accounts
  * Implement handleGoBack() with navigation.canGoBack() check
  * Add fallback navigation to AccountMain if stack can't go back
  * Ensure users can properly return from Feed Screen to Account menu

Technical Changes:
- Updated field mapping in loadStreamingHistory() to match StreamRecord interface
- Added defensive programming with parseFloat() and isNaN() checks
- Enhanced back button logic to handle different navigation stack states
- Maintained proper data type conversions for BZY amounts and USD calculations"

echo ""
echo "✅ Commit created successfully!"
echo ""
echo "📊 Latest commit:"
git log --oneline -1

echo ""
echo "To push these changes, run: git push origin main"
