# Playlist Governance API Documentation

## Overview
Backend API endpoints for Solana Realms-based playlist governance, enabling community voting on playlist creation, track inclusion/exclusion, and payola proposals.

**Base URL:** `/api/playlists/governance`
**Authentication:** Required (Bearer token) for all endpoints
**Response Format:** JSON

---

## Playlist Governance Proposals

### Create Playlist Proposal
Create a new governance proposal for a playlist.

```
POST /create-proposal
```

**Request Body:**
```json
{
  "playlistName": "String (required, 1-100 chars)",
  "description": "String (optional, max 500 chars)",
  "tokenRequirements": ["token_id_1", "token_id_2"],
  "minVoteThreshold": 5,
  "votingPeriodHours": 24,
  "payolaEnabled": true,
  "inclusionFee": 10,
  "curatorOverride": true,
  "autoRanking": true
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "proposal": {
      "id": "proposal_1708931200_abc123",
      "playlistName": "House Beats Weekly",
      "proposer": "user_123",
      "state": "Draft",
      "votingDeadline": 1708934800,
      "approveVotes": 0,
      "rejectVotes": 0
    }
  }
}
```

---

### Get Proposals
Fetch playlist governance proposals with optional filters.

```
GET /proposals?state=Voting&limit=20&proposer=user_123
```

**Query Parameters:**
- `state` (optional): Filter by proposal state (Draft, Voting, Approved, Rejected, Executed)
- `limit` (optional): Max results, default 20, max 100
- `proposer` (optional): Filter by proposer user ID

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "proposals": [
      {
        "id": "proposal_1708931200_abc123",
        "playlistName": "House Beats Weekly",
        "proposer": "user_123",
        "state": "Voting",
        "createdAt": 1708931200,
        "votingDeadline": 1708934800,
        "approveVotes": 150,
        "rejectVotes": 30,
        "totalVotes": 180
      }
    ]
  }
}
```

---

### Get Proposal Details
Fetch detailed information about a specific proposal.

```
GET /:proposalId
```

**Path Parameters:**
- `proposalId`: Proposal identifier

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "proposal": {
      "id": "proposal_1708931200_abc123",
      "config": {
        "playlistName": "House Beats Weekly",
        "description": "Weekly house music picks",
        "tokenRequirements": ["BEZY"],
        "votingPeriodHours": 24,
        "payolaEnabled": true,
        "inclusionFee": 10
      },
      "proposer": "user_123",
      "state": "Voting",
      "createdAt": 1708931200,
      "votingDeadline": 1708934800,
      "voting": {
        "approveVotes": 150,
        "rejectVotes": 30,
        "abstainVotes": 20,
        "totalVotes": 200
      },
      "stats": {
        "totalVotes": 50,
        "uniqueVoters": 48,
        "approvalPercentage": 83,
        "participationRate": 0.75,
        "votingPower": {
          "approve": 150,
          "reject": 30,
          "abstain": 20
        }
      }
    }
  }
}
```

---

### Submit Vote on Proposal
Vote on a playlist governance proposal.

```
POST /:proposalId/vote
```

**Path Parameters:**
- `proposalId`: Proposal identifier

**Request Body:**
```json
{
  "choice": "approve",
  "reasoning": "Great proposed playlist settings"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "vote": {
      "id": "vote_1708931500_def456",
      "choice": "approve",
      "votingPower": 1.5,
      "timestamp": 1708931500
    },
    "stats": {
      "totalVotes": 51,
      "uniqueVoters": 49,
      "approvalPercentage": 83,
      "participationRate": 0.75,
      "votingPower": {
        "approve": 151,
        "reject": 30,
        "abstain": 20
      }
    }
  }
}
```

**Error Responses:**
- `400 Bad Choice`: Invalid choice parameter
- `400 Proposal Not Found`: Proposal doesn't exist
- `400 Already Voted`: User has already voted on this proposal
- `400 Insufficient Voting Power`: User lacks required tokens/holdings
- `400 Voting Not Started`: Voting period hasn't begun yet
- `400 Voting Ended`: Voting period has concluded

---

### Get Proposal Stats
Retrieve voting statistics for a proposal.

```
GET /:proposalId/stats
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "stats": {
      "totalVotes": 200,
      "uniqueVoters": 195,
      "approvalPercentage": 83,
      "participationRate": 0.75,
      "votingPower": {
        "approve": 1500,
        "reject": 300,
        "abstain": 200
      }
    }
  }
}
```

---

## Track Voting

### Create Track Voting Proposal
Propose adding/removing a track from a playlist.

```
POST /:playlistId/tracks/vote
```

**Path Parameters:**
- `playlistId`: Playlist identifier

**Request Body:**
```json
{
  "trackId": "track_abc123",
  "voteType": "include"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "proposal": {
      "id": "track_vote_1708931200_ghi789",
      "playlistId": "playlist_123",
      "trackId": "track_abc123",
      "voteType": "include",
      "votingDeadline": 1708934800
    }
  }
}
```

---

### Submit Track Vote
Vote on track inclusion/exclusion.

```
POST /:playlistId/tracks/:trackId/vote
```

**Path Parameters:**
- `playlistId`: Playlist identifier
- `trackId`: Track identifier

**Request Body:**
```json
{
  "voteType": "include"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "vote": {
      "voter": "user_123",
      "playlistId": "playlist_123",
      "trackId": "track_abc123",
      "voteType": "include",
      "timestamp": 1708931500
    }
  }
}
```

---

### Get Pending Track Proposals
Fetch pending track voting proposals for a playlist.

```
GET /:playlistId/tracks/proposals
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "proposals": [
      {
        "id": "track_vote_1708931200_ghi789",
        "playlistId": "playlist_123",
        "trackId": "track_abc123",
        "voteType": "include",
        "proposer": "user_456",
        "votingDeadline": 1708934800,
        "includeVotes": 45,
        "excludeVotes": 5
      }
    ]
  }
}
```

---

## Payola Governance

### Create Payola Proposal
Propose paid track inclusion.

```
POST /:playlistId/payola/propose
```

**Path Parameters:**
- `playlistId`: Playlist identifier

**Request Body:**
```json
{
  "trackId": "track_abc123",
  "feeAmount": 50,
  "message": "Great track - would love to see it on the playlist!"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "proposal": {
      "id": "payola_1708931200_jkl012",
      "playlistId": "playlist_123",
      "trackId": "track_abc123",
      "feeAmount": 50,
      "escrowAccount": "escrow_1708931200_xyz789",
      "votingDeadline": 1708934800
    }
  }
}
```

---

### Vote on Payola Proposal
Vote to approve or reject payola payment.

```
POST /:playlistId/payola/:proposalId/vote
```

**Path Parameters:**
- `playlistId`: Playlist identifier
- `proposalId`: Payola proposal identifier

**Request Body:**
```json
{
  "choice": "approve"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "vote": {
      "proposalId": "payola_1708931200_jkl012",
      "choice": "approve",
      "voter": "user_123",
      "timestamp": 1708931500
    }
  }
}
```

---

### Get Payola Proposals
Fetch pending payola proposals for a playlist.

```
GET /:playlistId/payola/proposals
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "proposals": [
      {
        "id": "payola_1708931200_jkl012",
        "playlistId": "playlist_123",
        "trackId": "track_abc123",
        "proposer": "artist_789",
        "feeAmount": 50,
        "message": "Great track - would love to see it on the playlist!",
        "escrowAccount": "escrow_1708931200_xyz789",
        "escrowedAmount": 50,
        "votingDeadline": 1708934800,
        "approveVotes": 30,
        "rejectVotes": 10
      }
    ]
  }
}
```

---

## Voting Power

### Get User's Voting Power
Calculate voting power for a user on a specific playlist.

```
GET /:playlistId/voting-power
```

**Path Parameters:**
- `playlistId`: Playlist identifier

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "votingPower": {
      "baseVotes": 1,
      "tokenMultiplier": 2.5,
      "totalVotingPower": 2.5,
      "heldTokens": [
        {
          "tokenId": "BEZY",
          "amount": 5000,
          "weight": 1.5
        },
        {
          "tokenId": "creator_token_123",
          "amount": 1000,
          "weight": 1.0
        }
      ]
    }
  }
}
```

---

## Error Handling

### Error Response Format
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

### Common Errors

| Status | Code | Message |
|--------|------|---------|
| 400 | BAD_REQUEST | Invalid request parameters |
| 401 | UNAUTHORIZED | User not authenticated |
| 404 | NOT_FOUND | Resource not found |
| 422 | VALIDATION_ERROR | Validation failed |
| 500 | INTERNAL_ERROR | Server error |

---

## Rate Limiting

- **Per User:** 100 requests per minute
- **Per IP:** 1000 requests per hour
- **Proposal Creation:** 10 per user per day
- **Voting:** Unlimited (but one vote per proposal)

---

## Data Types

### Timestamps
All timestamps are UNIX epoch seconds (integer).

### Voting Power Calculation
```
totalVotingPower = baseVotes × (1 + Σ(tokenWeight))
baseVotes = 1 per holder
tokenWeight = min(holding × 0.01, 10) // Capped at 10x
```

### Vote States
- `Draft`: Proposal created, voting not started
- `Voting`: Active voting period
- `Approved`: Approval threshold reached
- `Rejected`: Rejection threshold reached
- `Executed`: Proposal executed on-chain

---

## Implementation Status

**Phase 1 Complete:**
- ✅ Playlist governance proposal creation
- ✅ Vote submission and tally
- ✅ Voting power calculation
- ✅ Track voting proposals
- ✅ Payola proposal management

**Phase 2 (In Progress):**
- 🔄 Realms integration
- 🔄 On-chain proposal execution
- 🔄 Snapshot voting

**Future Phases:**
- Delegation system
- Governance analytics
- Advanced voting mechanics
- DAO treasury management

---
