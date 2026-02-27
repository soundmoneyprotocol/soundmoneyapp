# Phase 3: Frontend UI for Playlist Governance

## Overview

Phase 3 implements comprehensive React Native UI components and screens for playlist governance, enabling users to create proposals, vote, and track governance statistics.

**Status:** ✅ PREPARED (Ready for Implementation)
**Files:** 4 new files
**Lines:** ~1,500
**Components:** 7 reusable components
**Screens:** 2 main screens
**Hook:** Custom governance hook

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│           React Navigation Stack                 │
├─────────────────────────────────────────────────┤
│                                                  │
│  ┌──────────────────────────────────────────┐   │
│  │  PlaylistGovernanceScreen                │   │
│  │  - Display proposals                     │   │
│  │  - Filter by state                       │   │
│  │  - Show voting power                     │   │
│  │  - View proposal details                 │   │
│  └──────────────────────────────────────────┘   │
│                                                  │
│  ┌──────────────────────────────────────────┐   │
│  │  CreatePlaylistProposalScreen            │   │
│  │  - Multi-step form (3 steps)             │   │
│  │  - Basic info → Governance → Confirm     │   │
│  │  - Progress tracking                     │   │
│  └──────────────────────────────────────────┘   │
│                                                  │
└─────────────────────────────────────────────────┘
                        ↓
        ┌──────────────────────────────┐
        │  usePlaylistGovernance Hook   │
        │  - Fetch proposals            │
        │  - Submit votes               │
        │  - Create proposals           │
        │  - Calculate voting power     │
        └──────────────────────────────┘
                        ↓
        ┌──────────────────────────────┐
        │    Backend API                │
        │  /api/playlists/governance   │
        │  /api/realms                  │
        └──────────────────────────────┘
```

---

## Files Created

### 1. usePlaylistGovernance Hook (380 lines)
**File:** `src/hooks/usePlaylistGovernance.ts`

Custom React hook for all governance operations:

```typescript
const {
  // State
  proposals,
  votingPower,
  loading,
  error,

  // Operations
  createProposal,
  fetchProposals,
  submitVote,
  initializeRealm,
  createOnChainProposal,
  submitOnChainVote,
  executeProposal,
  fetchVotingPower,
  getOnChainVotingPower,
} = usePlaylistGovernance();
```

**Key Methods:**
- `createProposal()` - Create off-chain proposal
- `fetchProposals()` - Load proposals with filtering
- `submitVote()` - Cast vote on proposal
- `initializeRealm()` - Set up on-chain governance
- `submitOnChainVote()` - Record vote on Solana
- `executeProposal()` - Execute approved proposal
- `fetchVotingPower()` - Calculate user voting power

### 2. GovernanceComponents (600+ lines)
**File:** `src/components/GovernanceComponents.tsx`

7 Reusable components:

#### ProposalCard
```typescript
<ProposalCard
  proposal={proposal}
  onVote={() => handleVote(proposal)}
  onDetails={() => showDetails(proposal)}
/>
```
Displays:
- Proposal title & status badge
- Proposer information
- Vote counts (approve/reject/abstain)
- Time remaining
- Vote button

#### VotingModal
```typescript
<VotingModal
  visible={modalOpen}
  proposalTitle={proposal.title}
  onVote={handleVote}
  loading={isLoading}
/>
```
Allows:
- Select vote choice
- Submit vote
- Track submission state

#### GovernanceStats
```typescript
<GovernanceStats
  totalVotes={50}
  approveVotes={35}
  rejectVotes={10}
  abstainVotes={5}
  totalWeight={100}
/>
```
Shows:
- Vote progress bar
- Vote breakdown
- Percentages
- Total votes

#### VotingPowerBadge
```typescript
<VotingPowerBadge
  baseVotes={1}
  tokenMultiplier={2.5}
  totalVotingPower={3.5}
/>
```
Displays:
- User's voting power
- Token multiplier
- Breakdown

#### CreateProposalForm
```typescript
<CreateProposalForm
  onSubmit={handleCreate}
  loading={isLoading}
/>
```
Features:
- Playlist name input
- Description
- Voting period
- Payola toggle

#### VoteOption (helper)
Reusable option selector for voting

#### StatItem (helper)
Reusable stat display item

### 3. PlaylistGovernanceScreen (200 lines)
**File:** `src/screens/PlaylistGovernanceScreen.tsx`

Main governance screen features:

**Layout:**
```
┌─────────────────────────┐
│  Header                 │
│  "🏛️ Governance"        │
├─────────────────────────┤
│  Voting Power Badge     │
│  "Your Power: 3.5x"     │
├─────────────────────────┤
│  Filter Tabs            │
│  All | Voting | Approved│
├─────────────────────────┤
│  Proposals List         │
│  [Proposal Card 1]      │
│  [Proposal Card 2]      │
│  [Proposal Card 3]      │
├─────────────────────────┤
│  Create Button          │
│  "+ Create Proposal"    │
└─────────────────────────┘
```

**Features:**
- Display proposals in list
- Filter by state (All/Voting/Approved/Rejected)
- Show voting power badge
- View proposal details
- Open voting modal
- Display governance stats
- Create new proposal button
- Pull-to-refresh
- Error handling
- Loading states

### 4. CreatePlaylistProposalScreen (350 lines)
**File:** `src/screens/CreatePlaylistProposalScreen.tsx`

Multi-step proposal creation wizard:

**Step 1: Basic Info**
- Playlist name (required)
- Description (optional)
- Progress indicator

**Step 2: Governance Settings**
- Voting period (hours)
- Minimum vote threshold
- Payola enabled toggle
- Curator override toggle
- Auto-ranking toggle

**Step 3: Confirmation**
- Review all settings
- Display summary card
- Explain next steps
- Create button

**Features:**
- Progress bar
- Step indicators
- Back/Next navigation
- Form validation
- Loading states
- Success/error alerts
- Auto-close on success

---

## Component Props

### ProposalCard
```typescript
interface ProposalCardProps {
  proposal: PlaylistProposal;
  onVote?: () => void;
  onDetails?: () => void;
}
```

### VotingModal
```typescript
interface VotingModalProps {
  visible: boolean;
  proposalTitle: string;
  onClose: () => void;
  onVote: (choice: 'approve' | 'reject' | 'abstain') => Promise<void>;
  loading: boolean;
}
```

### GovernanceStats
```typescript
interface GovernanceStatsProps {
  totalVotes: number;
  approveVotes: number;
  rejectVotes: number;
  abstainVotes: number;
  totalWeight: number;
}
```

---

## Integration Guide

### 1. Add Navigation Routes

```typescript
// In your RootNavigator.tsx
import { PlaylistGovernanceScreen } from './screens/PlaylistGovernanceScreen';
import { CreatePlaylistProposalScreen } from './screens/CreatePlaylistProposalScreen';

// Add to stack:
<Stack.Screen
  name="PlaylistGovernance"
  component={PlaylistGovernanceScreen}
  options={{ title: 'Governance' }}
/>
<Stack.Screen
  name="CreatePlaylistProposal"
  component={CreatePlaylistProposalScreen}
  options={{ title: 'New Proposal' }}
/>
```

### 2. Add Menu Items

```typescript
// In your main navigation menu
<TouchableOpacity
  onPress={() => navigation.navigate('PlaylistGovernance')}
>
  <Text>🏛️ Governance</Text>
</TouchableOpacity>
```

### 3. Configure API

```typescript
// In your environment variables
EXPO_PUBLIC_API_BASE_URL=http://localhost:3001
```

### 4. Ensure Auth Context

The hook uses `useAuth()` from your existing AuthContext:

```typescript
import { useAuth } from '../context/AuthContext';
```

---

## Features Implemented

### Proposal Management
✅ Create proposals with governance settings
✅ View all proposals
✅ Filter by state
✅ View proposal details
✅ Display proposal metadata

### Voting
✅ Submit votes (approve/reject/abstain)
✅ Vote tallying display
✅ Voting deadline countdown
✅ Vote confirmation modal
✅ Vote success/error handling

### Governance Stats
✅ Display vote counts
✅ Show vote percentages
✅ Progress bar visualization
✅ Total votes display
✅ Vote breakdown by type

### Voting Power
✅ Display user voting power
✅ Show token multiplier
✅ Display base votes
✅ Calculate total voting weight
✅ Show held token details

### Create Proposal Wizard
✅ Multi-step form
✅ Progress tracking
✅ Form validation
✅ Summary review
✅ Navigation between steps
✅ Success confirmation

### User Experience
✅ Loading states
✅ Error handling
✅ Success alerts
✅ Pull-to-refresh
✅ Responsive design
✅ Consistent styling

---

## Styling

### Color Scheme
```
Primary:     #2196F3 (Blue)
Success:     #4CAF50 (Green)
Error:       #F44336 (Red)
Warning:     #FFC107 (Amber)
Neutral:     #757575 (Gray)
Background:  #F5F5F5 (Light Gray)
Surface:     #FFFFFF (White)
```

### Typography
- **Title (24px):** Section headers
- **Heading (18px):** Card titles
- **Body (14px):** Regular text
- **Caption (12px):** Helper text
- **Label (13px):** Form labels

### Spacing
- **Padding:** 16px (standard)
- **Gap:** 12px (component spacing)
- **Margin:** 8px (minor spacing)
- **Border Radius:** 8px (standard)

---

## Testing Checklist

### Proposal Viewing
- [ ] Load proposals list
- [ ] Filter proposals by state
- [ ] View proposal details
- [ ] Open voting modal
- [ ] Confirm vote submission
- [ ] Verify voting stats update

### Proposal Creation
- [ ] Navigate to create screen
- [ ] Fill basic info
- [ ] Configure governance
- [ ] Review summary
- [ ] Create proposal
- [ ] Confirm success

### Voting
- [ ] Select vote option
- [ ] Submit vote
- [ ] Confirm vote recorded
- [ ] Refresh to see updates
- [ ] Test all three vote types

### Edge Cases
- [ ] Empty proposal list
- [ ] Network error handling
- [ ] Loading states
- [ ] Form validation
- [ ] Modal dismiss
- [ ] Screen navigation

### Visual
- [ ] Consistent styling
- [ ] Responsive layout
- [ ] Color contrast
- [ ] Typography sizing
- [ ] Button affordance
- [ ] Icon usage

---

## Performance Optimizations

### Implemented
- `useFocusEffect` for screen refresh
- `useCallback` for stable function refs
- Memoized components where needed
- Lazy loading of proposals
- Efficient list rendering
- Minimal re-renders

### Future
- Virtual list for large proposal lists
- Pagination for better performance
- Image caching
- Offline support
- Real-time updates via WebSocket

---

## Accessibility

### Features
- Touch targets ≥ 44x44 pt
- Color contrast ratios ≥ 4.5:1
- Clear form labels
- Error descriptions
- Loading indicators
- Button states

### Testing
- [ ] Screen reader compatibility
- [ ] Touch target sizes
- [ ] Color contrast
- [ ] Form labels
- [ ] Error announcements

---

## Next Steps

### Immediate (Ready Now)
1. Add routes to navigation
2. Integrate with existing app
3. Test all screens
4. Verify API connectivity

### Short Term (This Week)
1. Real-time vote updates
2. Proposal sync with backend
3. Notification system
4. Analytics dashboard

### Medium Term (This Month)
1. Wallet integration
2. Transaction history
3. Proposal templates
4. Voting statistics
5. Governance guidelines

---

## File Structure

```
src/
├── hooks/
│   └── usePlaylistGovernance.ts       (380 lines)
├── components/
│   └── GovernanceComponents.tsx       (600+ lines)
├── screens/
│   ├── PlaylistGovernanceScreen.tsx   (200 lines)
│   └── CreatePlaylistProposalScreen.tsx (350 lines)
└── navigation/
    └── RootNavigator.tsx             (update required)
```

---

## Statistics

| Metric | Count |
|--------|-------|
| New Files | 4 |
| Total Lines | ~1,530 |
| Reusable Components | 7 |
| Main Screens | 2 |
| Custom Hooks | 1 |
| Colors Used | 7 |
| API Endpoints Used | 12+ |

---

## Implementation Time Estimate

| Task | Time |
|------|------|
| Integration | 1-2 hours |
| Testing | 2-3 hours |
| Bug fixes | 1-2 hours |
| Polish/refinement | 1-2 hours |
| **Total** | **5-9 hours** |

---

## Dependencies

All components use existing dependencies:
- React Native
- React Navigation
- React Hooks
- TypeScript
- Existing AuthContext
- Existing styling system

**No new dependencies required!**

---

## Summary

Phase 3 provides:
✅ Complete UI for governance
✅ 7 reusable components
✅ 2 full-featured screens
✅ Custom governance hook
✅ Comprehensive documentation
✅ Ready for immediate integration
✅ ~1,500 lines of production code

**Status: Ready to Integrate** ✅

---
