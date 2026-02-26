# Playlist Governance via Realms Proposals

## 🎯 Overview
Integrate Solana Realms governance with token-curated playlists to make playlist creation and management fully community-governed on-chain proposals.

## 📋 Current System State

### Existing Infrastructure
✅ **tokenCuratedPlaylistService.ts** (822 lines)
- Full playlist CRUD operations
- Track voting system (include/exclude/rank_up/rank_down)
- Payola proposal system
- Token-weighted voting power
- Engagement metrics & ranking
- Revenue sharing model

✅ **feature/realms-governance** branch
- realmsGovernanceService.ts (frontend API wrapper)
- Governance account management
- Proposal creation & voting
- Backend API integration

### Playlist Types (Current)
```
1. Personal - Creator only
2. Token Curated - Curator decides, but tracked with tokens
3. Community Governed - Voting enabled
4. Payola Enabled - Pay for inclusion
```

---

## 🏛️ Proposed Playlist Proposal System

### Three-Tier Governance Model

#### Tier 1: Playlist Creation Proposal
When someone creates a playlist, it becomes a governance proposal.

**Parameters:**
```
- Playlist Name
- Description
- Initial Governance Settings:
  - Token Requirements (which tokens required to vote)
  - Voting Period (24-72 hours typical)
  - Quorum Required (% of token holders to participate)
  - Payola Enabled (yes/no)
  - Inclusion Fee (BEZY amount)
  - Curator Override (can curator override votes?)
```

**Vote Options:**
- ✅ **Approve** - Create playlist with these settings
- ❌ **Reject** - Don't create this playlist
- 💬 **Abstain** - No opinion

**Execution:** If approved, playlist is created on-chain with governance account

---

#### Tier 2: Track Inclusion Voting
Once playlist exists, adding tracks requires voting (if voting enabled).

**Vote Types:**
```
1. Include Track - Add to playlist
2. Exclude Track - Remove from playlist
3. Rank Up - Move track up in ranking
4. Rank Down - Move track down in ranking
```

**Voting Power:**
- Base: 1 vote per token holder
- Multiplier: Token holdings (e.g., 1000 BEZY = 1.1x voting power)
- Weight Cap: Prevent whales from controlling (e.g., max 10x)

**Voting Deadline:** Controlled by governance settings

---

#### Tier 3: Payola Proposals
If payola enabled, proposals to pay for inclusion.

**Parameters:**
- Track ID
- Proposed Fee (BEZY amount)
- Message to voters
- Escrow account (holds payment until approval)

**Vote:**
- ✅ Approve - Accept payment, add track
- ❌ Reject - Return payment, don't add track

---

## 🔗 Integration Points

### Backend Endpoints Needed

```typescript
// Playlist Governance Endpoints
POST /api/playlists/governance/create-proposal
  - Input: playlistConfig
  - Output: proposalAddress, transaction

POST /api/playlists/governance/{playlistId}/vote
  - Input: voteType, choice, votingPower
  - Output: voteConfirmation

POST /api/playlists/governance/{playlistId}/proposals
  - Output: Active proposals for playlist

GET /api/playlists/governance/{playlistId}/stats
  - Output: Voting participation, health score

// Track Inclusion Voting
POST /api/playlists/{playlistId}/tracks/vote
  - Input: trackId, voteType, reasoning
  - Output: voteResult

POST /api/playlists/{playlistId}/tracks/proposals
  - Output: Pending track proposals

// Payola Governance
POST /api/playlists/{playlistId}/payola/propose
  - Input: trackId, feeAmount, message
  - Output: payolaProposalAddress

POST /api/playlists/{playlistId}/payola/vote
  - Input: proposalId, approve/reject
  - Output: voteConfirmation
```

---

## 🗳️ Data Model Changes

### New Entities

```typescript
// PlaylistGovernanceProposal
interface PlaylistGovernanceProposal {
  id: string;
  playlistConfigHash: string; // Hash of proposed config
  proposer: string;
  realm: string;
  governance: string;
  proposalState: 'Draft' | 'Voting' | 'Approved' | 'Rejected';
  startTime: number;
  votingDeadline: number;
  approvalThreshold: number;

  // Tally
  approveVotes: number;
  rejectVotes: number;
  abstainVotes: number;

  // Config
  playlistName: string;
  playlistDescription: string;
  governanceSettings: PlaylistGovernance;

  // Execution
  executionTime?: number;
  transactionSignature?: string;
}

// TrackVotingProposal
interface TrackVotingProposal {
  id: string;
  playlistId: string;
  trackId: string;
  voteType: 'include' | 'exclude' | 'rank_up' | 'rank_down';
  proposer: string;
  startTime: number;
  votingDeadline: number;

  // Voting
  includeVotes: number;
  excludeVotes: number;
  votesByVoter: Map<string, PlaylistVote>;

  // Result
  approved: boolean;
  newPosition?: number;
}

// PayolaVotingProposal
interface PayolaVotingProposal {
  id: string;
  playlistId: string;
  trackId: string;
  proposer: string;
  feeAmount: number;
  message?: string;

  // Escrow
  escrowAccount: string;
  escrowedAmount: number;

  // Voting
  approveVotes: number;
  rejectVotes: number;
  votingDeadline: number;

  // Result
  approved: boolean;
  escrowReleaseTime?: number;
}
```

---

## 🔐 Security Considerations

### Vote Manipulation Prevention
- ✅ **One vote per wallet per proposal**
- ✅ **Vote weight based on historical token holdings** (snapshot at vote start)
- ✅ **Time lock between token acquisition and voting** (e.g., 1 hour)
- ✅ **Duplicate vote detection** (no revoting)

### Treasury Protection
- ✅ **Escrow for payola payments** (held until approval)
- ✅ **Multi-sig approval** for large payola amounts (>1000 BEZY)
- ✅ **Rate limiting** on proposals (e.g., max 5 per playlist per day)

### Governance Health
- ✅ **Minimum participation requirement** (e.g., 20% of tokens must vote)
- ✅ **Veto power** for Realms council (emergency pause)
- ✅ **Appeal mechanism** for rejected proposals (can resubmit after cooldown)

---

## 📊 UI Components Needed

### New Screens
1. **PlaylistProposalsScreen**
   - List of active playlist creation proposals
   - Vote buttons for each
   - Voting stats (participation, vote split)

2. **PlaylistDetailScreen** (enhanced)
   - Track voting section
   - Pending track proposals
   - Vote on track inclusion/exclusion/ranking
   - Show voting power for current user

3. **PayolaProposalsScreen**
   - View open payola proposals
   - See escrow amounts
   - Vote to approve/reject

4. **GovernanceAnalyticsScreen**
   - Playlist governance health
   - Voter participation trends
   - Revenue analytics
   - Ranking volatility

### Updated Components
- **PlaylistVotingWidget** - Display voting power, submit vote
- **ProposalCard** - Show proposal status, voting progress
- **VotingPowerBadge** - Show user's voting power
- **GovernanceStats** - Display participation metrics

---

## 🚀 Implementation Roadmap

### Phase 1: Backend Setup (1-2 weeks)
- [ ] Create `/api/playlists/governance/*` endpoints
- [ ] Integrate with realmsGovernanceService
- [ ] Implement proposal creation logic
- [ ] Set up Realms account initialization

### Phase 2: Voting Infrastructure (1 week)
- [ ] Implement vote submission endpoints
- [ ] Vote tally calculation
- [ ] Snapshot voting power at proposal start
- [ ] Vote duplicate detection

### Phase 3: Frontend UI (1-2 weeks)
- [ ] Create playlist proposal screens
- [ ] Implement voting components
- [ ] Add governance analytics
- [ ] Display voting power

### Phase 4: Payola Integration (1 week)
- [ ] Payola proposal creation
- [ ] Escrow account management
- [ ] Payment distribution on approval
- [ ] Tax/fee handling

### Phase 5: Testing & Launch (1 week)
- [ ] End-to-end testing
- [ ] Devnet deployment
- [ ] Mainnet preparation
- [ ] Documentation

---

## 💡 Additional Governance Features (Future)

### Delegation System
- Token holders can delegate voting power to representatives
- Liquid democracy approach
- Delegation history & transparency

### Governance Incentives
- Reward voters with governance tokens
- Participation tracking
- Leaderboards for active governors

### Advanced Voting
- Quadratic voting (voting power = sqrt(tokens))
- Conviction voting (longer lock = more weight)
- Time-weighted voting (early voters get bonus)

### DAO Treasury
- Manage payola revenue pool
- Fund playlist promotions
- Distribute to community members

---

## 📝 Summary

**Proposed Architecture:**
```
User proposes Playlist
    ↓
Realms Governance Proposal Created
    ↓
Community votes on playlist settings
    ↓
IF APPROVED:
  - Playlist created on-chain
  - Governance account initialized
  - Track voting begins
    ↓
    Users propose adding tracks
    ↓
    Community votes (include/exclude/rank)
    ↓
    Ranking updates auto-execute
    ↓
    IF PAYOLA ENABLED:
      Users pay to accelerate/promote tracks
      Community votes on payola requests
      Funds held in escrow until approval
```

**Key Benefits:**
- ✅ Full on-chain transparency
- ✅ Community ownership & engagement
- ✅ Algorithmic + human curation balance
- ✅ Revenue alignment (voters, curators, creators)
- ✅ Immutable voting history
- ✅ Protection against manipulation

---
