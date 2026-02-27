# Realms Integration for Playlist Governance - Devnet

## Overview

This document describes Phase 2 of the playlist governance implementation: on-chain Solana Realms integration for devnet.

**Status:** ✅ Phase 2 Complete
**Network:** Solana Devnet
**Base URL:** `/api/realms`
**Authentication:** Required (Bearer token)

---

## Architecture

### Components

```
┌─────────────────────────────────────────────────────────────┐
│                  Frontend (React Native)                     │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ↓
┌─────────────────────────────────────────────────────────────┐
│              Backend API (Express.js)                        │
├─────────────────────────────────────────────────────────────┤
│  PlaylistGovernanceService     RealmsIntegrationService     │
│  - Proposal management        - On-chain interaction        │
│  - Vote tallying              - Solana transactions         │
│  - Voting power calc          - Account initialization      │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ↓
┌─────────────────────────────────────────────────────────────┐
│              Solana Devnet                                   │
├─────────────────────────────────────────────────────────────┤
│  Realms Program (GovER5Ltp8kk5GEenMYYUqJ76zWLkMU54KPRm...) │
│  - Realm accounts                                            │
│  - Governance accounts                                       │
│  - Proposals                                                 │
│  - Voting records                                            │
│                                                              │
│  BEZY Token                                                  │
│  Mint: 846HrwHruEsGqQ23Uf8REPvhX9en2vByGadkJameQksV        │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **Create Proposal**
   - User submits proposal via `/api/playlists/governance/create-proposal`
   - Stored in PlaylistGovernanceService (off-chain)
   - On approval, synced to Realms via `/api/realms/proposals/create`
   - Creates on-chain Proposal account on Solana

2. **Vote Submission**
   - User votes via `/api/playlists/governance/:proposalId/vote`
   - Recorded in PlaylistGovernanceService
   - Synced to Realms via `/api/realms/vote`
   - Creates VoteRecord account on Solana

3. **Proposal Execution**
   - After voting deadline, execute via `/api/realms/execute`
   - Realms validates vote tallies on-chain
   - Creates execution transaction
   - Governance changes take effect

---

## Configuration

### Environment Variables

```bash
# Solana
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_CLUSTER=devnet

# BEZY Token
BEZY_SOLANA_MINT=846HrwHruEsGqQ23Uf8REPvhX9en2vByGadkJameQksV

# Deployer (for on-chain transactions)
DEPLOYER_KEYPAIR_PATH=../../keys/deployer.json
```

### Solana Devnet Settings

| Setting | Value |
|---------|-------|
| RPC Endpoint | https://api.devnet.solana.com |
| Cluster | devnet |
| Realms Program | GovER5Ltp8kk5GEenMYYUqJ76zWLkMU54KPRm06KX98F |
| BEZY Mint | 846HrwHruEsGqQ23Uf8REPvhX9en2vByGadkJameQksV |
| BEZY Decimals | 6 |

---

## API Endpoints

### Health & Connection

#### GET `/health`
Check Realms integration health and Solana connection.

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "network": {
      "cluster": "devnet",
      "rpcEndpoint": "https://api.devnet.solana.com",
      "connected": true,
      "bezyMint": "846HrwHruEsGqQ23Uf8REPvhX9en2vByGadkJameQksV",
      "realmsProgram": "GovER5Ltp8kk5GEenMYYUqJ76zWLkMU54KPRm06KX98F"
    },
    "timestamp": "2026-02-26T10:00:00Z"
  }
}
```

#### GET `/network-info`
Get network and configuration information.

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "network": {
      "cluster": "devnet",
      "rpcEndpoint": "https://api.devnet.solana.com",
      "connected": true,
      "bezyMint": "846HrwHruEsGqQ23Uf8REPvhX9en2vByGadkJameQksV",
      "realmsProgram": "GovER5Ltp8kk5GEenMYYUqJ76zWLkMU54KPRm06KX98F"
    }
  }
}
```

---

### Realm Initialization

#### POST `/initialize`
Initialize a Realms governance account for a playlist.

**Request Body:**
```json
{
  "playlistId": "playlist_123",
  "playlistName": "House Beats Weekly"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "realm": {
      "playlistId": "playlist_123",
      "playlistName": "House Beats Weekly",
      "realmAddress": "realm_account_address",
      "governanceAddress": "governance_account_address",
      "proposingMint": "846HrwHruEsGqQ23Uf8REPvhX9en2vByGadkJameQksV",
      "votingPeriod": 86400,
      "state": "Active"
    }
  }
}
```

---

### Proposal Management

#### POST `/proposals/create`
Create an on-chain proposal.

**Request Body:**
```json
{
  "governance": "governance_account_address",
  "proposalName": "Add House Tracks Q1",
  "description": "Proposal to add top house tracks from Q1 2026",
  "proposer": "user_address"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "proposal": {
      "address": "proposal_account_address",
      "name": "Add House Tracks Q1",
      "description": "Proposal to add top house tracks from Q1 2026",
      "governance": "governance_account_address",
      "proposer": "user_address",
      "state": "Draft",
      "startTime": 1708931200,
      "votingDeadline": 1709017600
    }
  }
}
```

#### GET `/proposals/:proposalAddress`
Get proposal details from on-chain.

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "proposal": {
      "address": "proposal_account_address",
      "name": "Add House Tracks Q1",
      "description": "Proposal to add top house tracks from Q1 2026",
      "state": "Voting",
      "governance": "governance_account_address",
      "proposer": "user_address",
      "startTime": 1708931200,
      "votingDeadline": 1709017600,
      "voting": {
        "yes": 1500,
        "no": 300,
        "abstain": 200,
        "totalWeight": 2000
      }
    }
  }
}
```

#### GET `/proposals?governance=...&limit=10`
List proposals for a governance account.

**Query Parameters:**
- `governance` (required): Governance account address
- `limit` (optional): Max results, default 10, max 50

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "proposals": [
      {
        "address": "proposal_1",
        "name": "Proposal Name",
        "state": "Voting",
        "startTime": 1708931200,
        "votingDeadline": 1709017600,
        "proposer": "user_address"
      }
    ]
  }
}
```

---

### Voting

#### POST `/vote`
Submit a vote on a proposal (on-chain).

**Request Body:**
```json
{
  "proposalAddress": "proposal_account_address",
  "choice": "yes"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "vote": {
      "address": "vote_record_address",
      "choice": "yes",
      "voterWeight": 2.5,
      "timestamp": 1708931500,
      "transactionSignature": "tx_signature"
    }
  }
}
```

#### GET `/proposals/:proposalAddress/votes`
Get vote tally for a proposal.

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "votes": {
      "yes": 1500,
      "no": 300,
      "abstain": 200,
      "totalWeight": 2000,
      "yesPercentage": 75
    }
  }
}
```

---

### Proposal Execution

#### POST `/execute`
Execute a proposal (must pass voting first).

**Request Body:**
```json
{
  "proposalAddress": "proposal_account_address"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "execution": {
      "proposalAddress": "proposal_account_address",
      "executedBy": "user_address",
      "transactionSignature": "tx_signature",
      "timestamp": 1709017800
    }
  }
}
```

---

### Voting Power

#### GET `/voting-power/:wallet`
Calculate voting power for a wallet.

**Query Parameters:**
- `mint` (optional): Token mint for weighting, defaults to BEZY

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "votingPower": {
      "wallet": "wallet_address",
      "baseWeight": 1,
      "tokenWeight": 2.5,
      "totalWeight": 3.5
    }
  }
}
```

---

## Voting Power Calculation

```
totalWeight = baseWeight × (1 + tokenWeight)

where:
- baseWeight = 1 (every holder gets 1 base vote)
- tokenWeight = min(holdingAmount / 1000, 10)
  - 1000 BEZY = 1.0x (1.0 additional weight)
  - 5000 BEZY = 1.5x (capped, would be 5.0 but max is 10)
  - 10000+ BEZY = 10.0x (capped at 10x to prevent whale control)
```

### Examples

| Holdings | Base | Token | Total | Power |
|----------|------|-------|-------|-------|
| 0 | 0 | 0 | 0 | None |
| 100 | 1 | 0.1 | 1 | 1.1x |
| 1000 | 1 | 1.0 | 2 | 2.0x |
| 5000 | 1 | 1.5 | 2.5 | 2.5x |
| 10000+ | 1 | 10.0 | 11 | 11.0x (capped) |

---

## Transaction Flow

### Create & Vote on Proposal

```
1. Create Proposal (Off-chain)
   POST /api/playlists/governance/create-proposal
   ↓
   Stored in PlaylistGovernanceService

2. Sync to Realms (On-chain)
   POST /api/realms/proposals/create
   ↓
   Creates ProposalAccount on Solana
   Creates VoteRecord PDA

3. Submit Votes
   POST /api/playlists/governance/:proposalId/vote (off-chain)
   ↓
   Synced to Realms:
   POST /api/realms/vote (on-chain)
   ↓
   Creates vote record in Proposal account

4. Check Results
   GET /api/realms/proposals/:proposalAddress/votes
   ↓
   Returns vote tally

5. Execute Proposal
   POST /api/realms/execute
   ↓
   Governance changes take effect
   Creates execution transaction
```

---

## Testing on Devnet

### 1. Check Health
```bash
curl http://localhost:3001/api/realms/health
```

### 2. Initialize Realm
```bash
curl -X POST http://localhost:3001/api/realms/initialize \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "playlistId": "playlist_test_1",
    "playlistName": "Test House Playlist"
  }'
```

### 3. Create Proposal
```bash
curl -X POST http://localhost:3001/api/realms/proposals/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "governance": "<governance_address>",
    "proposalName": "Test Proposal",
    "description": "Test proposal for voting",
    "proposer": "<user_address>"
  }'
```

### 4. Submit Vote
```bash
curl -X POST http://localhost:3001/api/realms/vote \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "proposalAddress": "<proposal_address>",
    "choice": "yes"
  }'
```

### 5. Check Votes
```bash
curl http://localhost:3001/api/realms/proposals/<proposal_address>/votes
```

### 6. Execute Proposal
```bash
curl -X POST http://localhost:3001/api/realms/execute \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "proposalAddress": "<proposal_address>"
  }'
```

---

## Devnet Faucet

To get devnet SOL for testing:

```bash
# Get SOL airdrop (max 2 SOL per 24 hours)
solana airdrop 2 <wallet_address> --url devnet

# Check balance
solana balance <wallet_address> --url devnet
```

---

## Monitoring & Debugging

### Check Proposal State
```bash
solana account <proposal_address> --url devnet
```

### Check Account Balance
```bash
solana balance <account_address> --url devnet
```

### View Transaction
```bash
# Via CLI
solana confirm <tx_signature> --url devnet

# Via Explorer
https://explorer.solana.com/tx/<tx_signature>?cluster=devnet
```

---

## Implementation Status

**Phase 2 Complete:**
- ✅ Realms service initialization
- ✅ Proposal creation on-chain
- ✅ Vote submission on-chain
- ✅ Vote tallying
- ✅ Proposal execution
- ✅ Voting power calculation
- ✅ Devnet configuration
- ✅ API endpoints
- ✅ Error handling

**Phase 3 (Next):**
- 🔄 Frontend UI components
- 🔄 Proposal sync mechanism
- 🔄 Real-time vote updates
- 🔄 Analytics dashboard

---

## Troubleshooting

### Connection Issues
- Verify RPC endpoint is accessible
- Check firewall/network settings
- Ensure SOLANA_RPC_URL is correct

### Insufficient Funds
- Use devnet faucet for SOL
- Ensure deployer account has balance
- Check transaction costs

### Proposal Creation Fails
- Verify governance address exists
- Check proposer address is valid
- Ensure BEZY_MINT is correct

### Vote Submission Fails
- Verify proposal address exists
- Check voter has BEZY tokens
- Ensure voting period is active

---

## Resources

- [Solana Realms Documentation](https://docs.realms.xyz/)
- [Solana Devnet Faucet](https://solfaucet.com/)
- [Solana Explorer - Devnet](https://explorer.solana.com/?cluster=devnet)
- [BEZY Token Contract](https://explorer.solana.com/address/846HrwHruEsGqQ23Uf8REPvhX9en2vByGadkJameQksV?cluster=devnet)

---
