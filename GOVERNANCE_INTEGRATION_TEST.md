# Phase 3 Integration Testing Guide

## Overview
This document provides step-by-step instructions for testing the integrated playlist governance system in the SoundMoneyApp.

**Status**: ✅ Integration Complete
**Date**: February 26, 2026
**Branch**: feature/playlist-governance-realms

---

## 📋 Pre-Testing Setup

### 1. Verify Environment Configuration
```bash
# Check .env file
grep EXPO_PUBLIC_API_BASE_URL .env
# Should output: EXPO_PUBLIC_API_BASE_URL=https://wet-stingray-38.loca.lt
```

### 2. Start Backend Server
```bash
# Backend must be running for API calls
cd backend
npm run dev
# Should see: ✅ API Server running on http://localhost:3001
```

### 3. Start Frontend Application
```bash
# In project root
expo start

# When prompted, select:
# - 'i' for iOS simulator, or
# - 'a' for Android emulator
```

### 4. Verify User Authentication
- Ensure you are logged in to the app
- Check that `useAuth()` hook has valid `user.token`

---

## 🧪 Manual Testing Procedures

### Test 1: Navigation to Governance Screen
**Objective**: Verify that governance screens are accessible from the menu

**Steps**:
1. Tap the "👤 Account" tab at bottom
2. Scroll to "GOVERNANCE" section
3. Tap "🏛️ Playlist Governance"

**Expected Result**: PlaylistGovernanceScreen loads with:
- Header: "🏛️ Governance"
- Subtitle: "Vote on playlist proposals"
- Filter tabs: All | Voting | Approved | Rejected
- Empty state message or list of proposals

**Issue**: If screen doesn't load, check:
- [ ] Network connectivity to backend
- [ ] `EXPO_PUBLIC_API_BASE_URL` is correct
- [ ] Backend server is running and API routes are registered

---

### Test 2: Load Proposals (Happy Path)
**Objective**: Verify proposal loading works correctly

**Prerequisites**:
- On PlaylistGovernanceScreen
- Backend must have sample proposals (or create one)

**Steps**:
1. Wait for proposals to load
2. Check loading state (spinner should appear briefly)
3. Verify proposals display in list

**Expected Result**:
- Loading indicator appears briefly
- Proposals list shows if data exists
- Each proposal card shows:
  - Proposal title
  - Proposer name
  - Vote counts (approve/reject/abstain)
  - Time remaining (if voting active)
  - Vote button

**Issue**: If proposals don't load:
- [ ] Check browser network tab for API call errors
- [ ] Verify `Authorization: Bearer ${token}` header is sent
- [ ] Check backend logs for 401/403 errors

---

### Test 3: Filter Proposals
**Objective**: Verify proposal filtering works

**Steps**:
1. Start on PlaylistGovernanceScreen
2. Tap "Voting" tab
3. Tap "Approved" tab
4. Tap "Rejected" tab
5. Tap "All" tab

**Expected Result**:
- Active tab highlights in blue (#2196F3)
- Proposals list updates for each filter
- Filter name changes tab appearance

---

### Test 4: View Proposal Details
**Objective**: Verify proposal detail panel opens

**Steps**:
1. Tap a proposal card
2. A bottom sheet should slide up
3. Verify proposal details display

**Expected Result**:
- Bottom panel shows:
  - Proposal title
  - Governance stats (vote visualization)
  - "Cast Your Vote" button
  - Close button (✕) at top

**Issue**: If details don't show:
- [ ] Check API call to `/api/playlists/governance/:proposalId`
- [ ] Verify response format matches expected structure

---

### Test 5: Vote on Proposal
**Objective**: Verify voting functionality

**Prerequisites**:
- Proposal details panel is open
- Backend must accept votes

**Steps**:
1. From proposal details, tap "Cast Your Vote"
2. Voting modal should appear
3. Select vote option (Approve/Reject/Abstain)
4. Tap "Submit Vote"

**Expected Result**:
- Voting modal shows with three options:
  - ✓ Approve
  - ✕ Reject
  - ⊝ Abstain
- After selection, option highlights
- "Submit Vote" button becomes active
- After submission:
  - Modal closes
  - Proposal list reloads
  - Vote count updates

**Issue**: If vote fails:
- [ ] Check API response status (should be 200)
- [ ] Verify user has voting power
- [ ] Check backend vote submission endpoint

---

### Test 6: Navigate to Create Proposal Screen
**Objective**: Verify create proposal navigation

**Steps**:
1. From PlaylistGovernanceScreen, tap "+ Create New Proposal" button
2. CreatePlaylistProposalScreen should open

**Expected Result**:
- Progress bar at top shows 33% (Step 1 of 3)
- Step indicator shows: 1(●)→2(○)→3(○)
- Form shows:
  - "Create New Playlist" title
  - Playlist Name input (required)
  - Description input (optional)
  - Next button

---

### Test 7: Multi-Step Form - Step 1 (Basic Info)
**Objective**: Test form validation and progression

**Steps**:
1. Leave Playlist Name empty
2. Tap "Next →"

**Expected Result**:
- Alert appears: "Error: Please enter a playlist name"
- Form remains on Step 1

**Proceed with Test**:
1. Enter: "Rock Classics Playlist"
2. Enter description: "Greatest rock hits of all time"
3. Tap "Next →"

**Expected Result**:
- Progress bar advances to 66%
- Form moves to Step 2 (Governance Settings)

---

### Test 8: Multi-Step Form - Step 2 (Governance Settings)
**Objective**: Test governance configuration

**Proceed from Test 7**:

**Steps**:
1. Verify fields show:
   - Voting Period (hours): 24
   - Minimum Vote Threshold: 5
   - Enable Payola (toggle): Off
   - Curator Override (toggle): On
   - Auto-Ranking (toggle): On

2. Update some values:
   - Set Voting Period to 48
   - Set Min Votes to 10
   - Enable Payola toggle

3. Tap "Next →"

**Expected Result**:
- Progress bar advances to 100%
- Form moves to Step 3 (Confirmation)
- All changes are preserved

---

### Test 9: Multi-Step Form - Step 3 (Confirmation)
**Objective**: Test proposal review and submission

**Proceed from Test 8**:

**Verify Summary**:
- Playlist Name: "Rock Classics Playlist"
- Description: "Greatest rock hits of all time"
- Voting Period: 48 hours
- Min Votes: 10
- Payola Enabled: Yes
- Curator Override: Yes
- Auto-Ranking: Yes

**Steps**:
1. Review all settings
2. Tap "✓ Create Proposal"
3. Wait for request to complete

**Expected Result**:
- Loading indicator appears on button
- After success:
  - Alert: "Success! Proposal created successfully!"
  - Screen automatically closes
  - Returns to PlaylistGovernanceScreen
  - New proposal appears in list

**Issue**: If creation fails:
- [ ] Check API response in network tab
- [ ] Verify required fields match backend schema
- [ ] Check for validation errors in response

---

### Test 10: Back Navigation
**Objective**: Test back button functionality

**Steps**:
1. On Step 2 (Governance Settings), tap "← Back"

**Expected Result**:
- Progress bar returns to 33%
- Form returns to Step 1
- All form data is preserved

---

### Test 11: Voting Power Display
**Objective**: Test voting power badge

**On PlaylistGovernanceScreen**:

**Expected Result**:
- VotingPowerBadge displays (if voting power calculated):
  - Base Votes: 1
  - Token Multiplier: 2.5 (example)
  - Total Voting Power: 3.5
  - Visual breakdown of components

**Issue**: If badge doesn't show:
- [ ] Check `fetchVotingPower` is called
- [ ] Verify response includes votingPower field
- [ ] Check if user has BEZY tokens

---

## 🔴 Error Handling Tests

### Test E1: Network Error
**Objective**: Verify error handling when network is unavailable

**Steps**:
1. Disconnect from internet (or throttle network)
2. Tap proposals tab to refresh
3. Try to create proposal

**Expected Result**:
- Error message displays in red box
- Retry ability preserved
- App doesn't crash

---

### Test E2: Unauthorized Error
**Objective**: Verify 401 handling

**Steps**:
1. Manually clear auth token (if possible)
2. Try to load proposals

**Expected Result**:
- Error message appears
- App should navigate to login screen

---

### Test E3: Server Error
**Objective**: Verify 500 error handling

**Steps**:
1. Stop backend server
2. Try to load proposals

**Expected Result**:
- Error message displays
- Graceful fallback (empty state or retry)
- App remains stable

---

## ✅ Accessibility Tests

### Test A1: Touch Targets
**Objective**: Verify button sizes are adequate

**Expected**: All buttons should be at least 44x44 points

**Steps**:
1. Try tapping filter tabs (should be easy)
2. Try tapping small buttons
3. Test on various screen sizes

---

### Test A2: Color Contrast
**Objective**: Verify text is readable

**Expected**: Text contrast ratio ≥ 4.5:1

**Steps**:
1. View text in different lighting
2. Check white text on colored backgrounds
3. Verify disabled states are still readable

---

## 📱 Device Tests

### iOS Testing
```bash
# Run on iOS simulator
expo start
# Press 'i'

# Test on:
# - iPhone 14 Pro (latest)
# - iPhone SE (smallest)
# - iPad (if available)
```

### Android Testing
```bash
# Run on Android emulator
expo start
# Press 'a'

# Test on:
# - Pixel 6 (standard)
# - Pixel 4a (smaller)
```

---

## 🐛 Debugging Tips

### Enable Network Logging
```typescript
// In usePlaylistGovernance hook
console.log('API URL:', API_BASE_URL);
console.log('Request:', { url, method, headers });
console.log('Response:', data);
```

### Check Authentication
```typescript
// In any screen
const { user } = useAuth();
console.log('User:', user);
console.log('Token:', user?.token);
```

### Monitor API Calls
**In browser DevTools**:
1. Open Network tab
2. Filter by "playlists/governance" or "realms"
3. Check request/response headers
4. Verify response status codes

---

## 📊 Test Results Checklist

| Test | Status | Notes | Date |
|------|--------|-------|------|
| Navigation | ☐ Pass / ☐ Fail |  |  |
| Load Proposals | ☐ Pass / ☐ Fail |  |  |
| Filter Proposals | ☐ Pass / ☐ Fail |  |  |
| View Details | ☐ Pass / ☐ Fail |  |  |
| Vote | ☐ Pass / ☐ Fail |  |  |
| Create Proposal | ☐ Pass / ☐ Fail |  |  |
| Form Validation | ☐ Pass / ☐ Fail |  |  |
| Error Handling | ☐ Pass / ☐ Fail |  |  |
| Accessibility | ☐ Pass / ☐ Fail |  |  |

---

## 🚀 Next Steps

After successful testing:

1. **Performance Optimization**
   - [ ] Profile app startup time
   - [ ] Check memory usage
   - [ ] Optimize list rendering

2. **Real Backend Integration**
   - [ ] Test against production backend
   - [ ] Verify all API endpoints work
   - [ ] Test with real user accounts

3. **Production Deployment**
   - [ ] Deploy backend to production
   - [ ] Update API_BASE_URL for production
   - [ ] Test in production environment

---

## 📞 Support

If you encounter issues:

1. **Check logs**: Look at console output and network tab
2. **Verify setup**: Ensure all services are running
3. **Review API**: Check backend routes are registered
4. **Read docs**: See PLAYLIST_GOVERNANCE_PHASE3_FRONTEND.md

---

**Document Version**: 1.0
**Last Updated**: February 26, 2026
**Maintainer**: Development Team
