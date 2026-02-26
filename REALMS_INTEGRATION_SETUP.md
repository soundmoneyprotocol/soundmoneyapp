# Realms Integration Setup Guide

## Overview

This integration enables your playlist governance system to fetch real on-chain DAO and proposal data from the Realms (SPL Governance) ecosystem.

## Architecture

The integration consists of three layers:

```
┌─────────────────────────────────────────┐
│   useRealmsGovernance Hook              │  React component usage
├─────────────────────────────────────────┤
│   realmsGovernanceService               │  High-level interface
│   (intelligent fallback logic)          │
├─────────────────────────────────────────┤
│   realmsAPIService    realmsSDKService  │  Data sources
│   (Gated API)         (On-chain queries)│
└─────────────────────────────────────────┘
```

## Services

### 1. Realms API Service (`realmsAPIService.ts`)

**What it does:** Fetches DAO and proposal data from the Realms API (gated access)

**Methods:**
- `initialize(apiKey, baseUrl)` - Initialize with API key
- `listDAOs(options)` - Get all DAOs
- `getDAO(realmPk)` - Get specific DAO
- `getDAOProposals(realmPk, options)` - Get proposals
- `getUserGovernanceInfo(walletPk)` - Get user stats
- `getLeaderboard(options)` - Get governance leaderboard
- `createDAO(config)` - Create new DAO

**Requirements:**
- API key from Realms (gated access)
- Access to API endpoints

### 2. Realms SDK Service (`realmsSDKService.ts`)

**What it does:** Direct on-chain queries to Solana blockchain for SPL Governance data

**Methods:**
- `getRealm(realmAddress)` - Get Realm on-chain
- `getAllGovernances(realmAddress)` - Get governance accounts
- `getAllProposals(governanceAddress)` - Get proposals
- `getVotingPower(realmAddress, walletAddress)` - User voting power
- `getDelegation(realmAddress, walletAddress)` - Delegation info
- `castVote(proposalAddress, walletAddress, choice, weight)` - Cast vote

**Requirements:**
- Solana RPC connection
- IDL SPL Governance SDK (to be installed)

### 3. Realms Governance Service (`realmsGovernanceService.ts`)

**What it does:** High-level interface that intelligently switches between API and SDK

**Key Features:**
- Automatic fallback from API to on-chain queries
- Unified interface regardless of data source
- Proper data transformation and formatting
- Error handling and logging

**Usage:**
```typescript
// Initialize (optional API key for better performance)
realmsGovernanceService.initialize(apiKey);

// Or use on-chain fallback
realmsGovernanceService.initialize();

// Use the service
const daos = await realmsGovernanceService.getDAOs();
const proposals = await realmsGovernanceService.getProposals(realmPk);
const stats = await realmsGovernanceService.getUserStats(walletAddress);
```

## Getting Started

### Step 1: Get Realms API Key (Optional but Recommended)

1. Visit: https://docs.realms.today/developer-resources/api
2. Request API key access (gated access)
3. Get your API key and base URL

### Step 2: Initialize in Your App

```typescript
import { realmsGovernanceService } from './services/realmsGovernanceService';

// In your app initialization
const apiKey = process.env.EXPO_PUBLIC_REALMS_API_KEY;
const apiBaseUrl = process.env.EXPO_PUBLIC_REALMS_API_BASE_URL;

realmsGovernanceService.initialize(apiKey, apiBaseUrl);
```

### Step 3: Add to .env

```env
# Realms API (optional)
EXPO_PUBLIC_REALMS_API_KEY=your_api_key_here
EXPO_PUBLIC_REALMS_API_BASE_URL=https://api.realms.today
```

### Step 4: Use in Components

```typescript
import { useRealmsGovernance } from './hooks/useRealmsGovernance';

function GovernanceScreen() {
  const { daos, proposals, fetchDAOs, fetchProposals, loading } = useRealmsGovernance();

  useEffect(() => {
    fetchDAOs();
  }, [fetchDAOs]);

  return (
    // Your component...
  );
}
```

## Data Source Priority

The service uses this priority order:

1. **Realms API** (fastest, requires API key)
   - Indexed data
   - Fast pagination
   - User participation tracking
   - Leaderboards

2. **On-Chain SDK** (decentralized, free)
   - Direct Solana blockchain queries
   - No authentication needed
   - Slightly slower
   - Complete governance data

If API is not configured or fails, automatically falls back to on-chain queries.

## Example Usage

### Fetch All DAOs

```typescript
const { daos, loading, error, fetchDAOs } = useRealmsGovernance();

useEffect(() => {
  fetchDAOs({ limit: 50 });
}, [fetchDAOs]);

return (
  <View>
    {loading && <Text>Loading DAOs...</Text>}
    {daos.map(dao => (
      <Text key={dao.realmPk}>{dao.name}</Text>
    ))}
  </View>
);
```

### Fetch Proposals for a DAO

```typescript
const { proposals, loading, fetchProposals } = useRealmsGovernance();

useEffect(() => {
  fetchProposals(realmPk, { state: 'Voting', limit: 20 });
}, [realmPk, fetchProposals]);

return (
  <View>
    {proposals.map(proposal => (
      <View key={proposal.proposalPk}>
        <Text>{proposal.name}</Text>
        <Text>State: {proposal.state}</Text>
        <Text>Votes: Yes {proposal.voteStats.yes} No {proposal.voteStats.no}</Text>
      </View>
    ))}
  </View>
);
```

### Get User Governance Stats

```typescript
const { userStats, fetchUserStats } = useRealmsGovernance();

useEffect(() => {
  fetchUserStats(walletAddress);
}, [walletAddress, fetchUserStats]);

return (
  <View>
    <Text>Voting Power: {userStats?.votingPower}</Text>
    <Text>Proposals Voted: {userStats?.proposalsVotedOn}</Text>
  </View>
);
```

## API Endpoints

### List DAOs
```
GET /api/v1/daos?limit=50&offset=0&search=example
```

**Response:**
```json
{
  "daos": [
    {
      "realmPk": "...",
      "name": "Marinade Finance",
      "authority": "...",
      "tokenMintAddress": "...",
      "communityTokenAddress": "...",
      "shortDescription": "...",
      "logoUrl": "...",
      "websiteUrl": "..."
    }
  ],
  "total": 100,
  "hasMore": true
}
```

### Get DAO Proposals
```
GET /api/v1/daos/:realmPk/proposals?state=Voting&limit=20&offset=0
```

**Response:**
```json
{
  "proposals": [
    {
      "proposalPk": "...",
      "realmPk": "...",
      "name": "Proposal Title",
      "description": "...",
      "proposer": "...",
      "state": "Voting",
      "startTime": 1234567890,
      "votingEndTime": 1234567890,
      "voteData": {
        "yesVotes": 100,
        "noVotes": 20,
        "abstainVotes": 5,
        "totalVotes": 125
      }
    }
  ],
  "total": 50,
  "hasMore": false
}
```

### Get User Governance Info
```
GET /api/v1/user/:walletPk
Authorization: Bearer YOUR_API_KEY
```

**Response:**
```json
{
  "walletPk": "...",
  "delegatingTo": null,
  "delegatedTokens": 1000,
  "governanceParticipation": {
    "proposalsCreated": 5,
    "proposalsVotedOn": 23,
    "voteWeight": 1500
  },
  "votingHistory": [...]
}
```

## Integration Points

### With Existing Governance Hook

You can now replace mock data in your existing `usePlaylistGovernance` hook with real Realms data:

```typescript
// In usePlaylistGovernance or similar
const realmsGovernance = useRealmsGovernance();

const fetchProposals = async (realmPk) => {
  const realProposals = await realmsGovernance.fetchProposals(realmPk);
  // Transform and use real data
};
```

### With Screens

Update your governance screens to use real data:

```typescript
// PlaylistGovernanceScreen.tsx
const { daos, proposals, fetchDAOs, fetchProposals } = useRealmsGovernance();

useEffect(() => {
  fetchDAOs();
}, [fetchDAOs]);

// Display daos and proposals
```

## Environment Setup

### Required Environment Variables

```env
# Optional: Realms API access (for faster, indexed data)
EXPO_PUBLIC_REALMS_API_KEY=your_api_key
EXPO_PUBLIC_REALMS_API_BASE_URL=https://api.realms.today

# Solana RPC (for on-chain queries)
EXPO_PUBLIC_SOLANA_RPC=https://api.mainnet-beta.solana.com
```

## Next Steps

1. **Request API Access**: https://docs.realms.today/developer-resources/api
2. **Install SDK**: `npm install @govplace/governance-sdk`
3. **Add to .env**: Include API key if approved
4. **Initialize Service**: Call `realmsGovernanceService.initialize(apiKey)`
5. **Use Hook**: Import `useRealmsGovernance` in your components
6. **Test**: Fetch real DAO and proposal data

## Troubleshooting

### "No API key provided"
This is normal - the service will use on-chain queries instead. This is still fully functional.

### "Realms API error: 401"
Your API key is invalid or expired. Request a new one.

### "Failed to get DAOs"
- Check your internet connection
- Verify the Realms API is accessible
- Check that your API key is correct

### "On-chain queries not yet implemented"
Some on-chain methods are stubs for now. Complete SDK integration is needed for full functionality.

## Architecture Decisions

1. **Dual-source design**: Works with or without API key
2. **Service-layer abstraction**: Easy to swap implementations
3. **Hook-based usage**: React best practices
4. **Type safety**: Full TypeScript interfaces
5. **Error boundaries**: Graceful fallbacks

## Performance Considerations

- **API**: Fast, indexed, best for read-heavy workloads
- **On-chain**: Decentralized, free, slightly slower
- **Caching**: Consider implementing caching layer for frequently accessed data
- **Pagination**: Use limit/offset for large datasets

## Security

- API keys should be stored in environment variables
- Never commit real API keys
- Use gated API access when available
- On-chain queries are public, no authentication needed
