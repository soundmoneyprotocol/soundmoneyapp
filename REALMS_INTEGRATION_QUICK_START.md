# Realms Integration - Quick Start

## 5-Minute Setup

### 1. Initialize in App (Optional - API key not required)

In your `AuthContext.tsx` or app initialization:

```typescript
import { realmsGovernanceService } from './services/realmsGovernanceService';

// On app load
const realmsApiKey = process.env.EXPO_PUBLIC_REALMS_API_KEY;
if (realmsApiKey) {
  realmsGovernanceService.initialize(realmsApiKey);
  console.log('✅ Realms API initialized');
} else {
  console.log('⛓️ Using on-chain Realms queries (no API key)');
}
```

### 2. Add to .env (Optional)

```env
# If you have Realms API access
EXPO_PUBLIC_REALMS_API_KEY=your_api_key_here
```

### 3. Use in Your Governance Screens

Replace your mock data with real Realms data:

```typescript
import { useRealmsGovernance } from '../hooks/useRealmsGovernance';

export function PlaylistGovernanceScreen() {
  const { daos, proposals, fetchDAOs, fetchProposals, loading, error } = useRealmsGovernance();
  const [selectedRealmPk, setSelectedRealmPk] = useState<string | null>(null);

  // Fetch all available DAOs on load
  useEffect(() => {
    fetchDAOs({ limit: 50 });
  }, [fetchDAOs]);

  // Fetch proposals when a DAO is selected
  useEffect(() => {
    if (selectedRealmPk) {
      fetchProposals(selectedRealmPk, { state: 'Voting' });
    }
  }, [selectedRealmPk, fetchProposals]);

  return (
    <View style={styles.container}>
      {/* Display DAOs */}
      <ScrollView>
        {loading ? (
          <Text>Loading governance data...</Text>
        ) : error ? (
          <Text>Error: {error}</Text>
        ) : (
          <>
            {/* List of DAOs */}
            <FlatList
              data={daos}
              renderItem={({ item }) => (
                <TouchableOpacity onPress={() => setSelectedRealmPk(item.realmPk)}>
                  <View style={styles.daoCard}>
                    <Text style={styles.daoName}>{item.name}</Text>
                    {item.description && <Text>{item.description}</Text>}
                  </View>
                </TouchableOpacity>
              )}
              keyExtractor={item => item.realmPk}
            />

            {/* List of Proposals for selected DAO */}
            {selectedRealmPk && proposals.length > 0 && (
              <View style={styles.proposalsSection}>
                <Text style={styles.sectionTitle}>Active Proposals</Text>
                <FlatList
                  data={proposals}
                  renderItem={({ item }) => (
                    <View style={styles.proposalCard}>
                      <Text style={styles.proposalName}>{item.name}</Text>
                      <Text>State: {item.state}</Text>
                      <View style={styles.voteStats}>
                        <Text>Yes: {item.voteStats.yes}</Text>
                        <Text>No: {item.voteStats.no}</Text>
                        <Text>Abstain: {item.voteStats.abstain}</Text>
                      </View>
                      {item.timeRemaining > 0 && (
                        <Text>Time remaining: {formatTime(item.timeRemaining)}</Text>
                      )}
                    </View>
                  )}
                  keyExtractor={item => item.proposalPk}
                />
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
```

## Common Use Cases

### Fetch All Active Proposals

```typescript
const { proposals, fetchProposals } = useRealmsGovernance();

// Get all proposals for a DAO in Voting state
await fetchProposals(realmPk, {
  state: 'Voting',
  limit: 100
});
```

### Display User Governance Stats

```typescript
const { userStats, fetchUserStats } = useRealmsGovernance();

// Get user's governance participation
await fetchUserStats(walletAddress);

// Display stats
<View>
  <Text>Voting Power: {userStats?.votingPower}</Text>
  <Text>Proposals Created: {userStats?.proposalsCreated}</Text>
  <Text>Votes Cast: {userStats?.proposalsVotedOn}</Text>
</View>
```

### Search DAOs

```typescript
const { daos, fetchDAOs } = useRealmsGovernance();

// Search for specific DAOs
await fetchDAOs({
  search: 'Marinade',
  limit: 20
});
```

### Display Governance Leaderboard

```typescript
import { realmsGovernanceService } from '../services/realmsGovernanceService';

async function showLeaderboard() {
  const leaderboard = await realmsGovernanceService.getLeaderboard({
    limit: 50,
    sortBy: 'participation'
  });

  return leaderboard.map((entry, index) => (
    <View key={entry.walletAddress}>
      <Text>#{entry.rank} - {entry.score} points</Text>
      <Text>{entry.walletAddress.slice(0, 8)}...</Text>
    </View>
  ));
}
```

## Data Source Indicator

Show users which data source is being used:

```typescript
import { realmsGovernanceService } from '../services/realmsGovernanceService';

function DataSourceBadge() {
  const source = realmsGovernanceService.getDataSource();
  const isAPI = realmsGovernanceService.isAPIConfigured();

  return (
    <View style={styles.badge}>
      <Text>
        {isAPI ? '🌐 Using Realms API' : '⛓️ Using On-Chain Data'}
      </Text>
    </View>
  );
}
```

## Handling Errors

```typescript
const { error, proposals } = useRealmsGovernance();

if (error) {
  return (
    <View style={styles.errorContainer}>
      <Text style={styles.errorTitle}>Failed to load governance data</Text>
      <Text style={styles.errorText}>{error}</Text>
      <TouchableOpacity onPress={() => fetchProposals(realmPk)}>
        <Text>Retry</Text>
      </TouchableOpacity>
    </View>
  );
}
```

## Comparison: Mock Data vs Real Data

### Before (Mock Data)
```typescript
const mockProposals = [
  {
    id: '1',
    playlistName: 'Best of 2024',
    state: 'Voting',
    approveVotes: 100,
    rejectVotes: 20,
  },
  // ...
];
```

### After (Real Realms Data)
```typescript
const { proposals, fetchProposals } = useRealmsGovernance();

// Fetch real proposals from Realms
await fetchProposals(realmPk, { state: 'Voting' });

// proposals now contains real on-chain data:
// - Real DAO proposals
// - Actual vote counts
// - Real voting deadlines
// - Governance statistics
```

## Data Available from Realms

### Per Proposal
- `proposalPk` - Unique proposal identifier
- `realmPk` - DAO address
- `name` - Proposal title
- `description` - Full description
- `proposer` - Wallet who created it
- `state` - Current state (Voting, Succeeded, etc)
- `startTime` - When voting began
- `votingEndTime` - When voting ends
- `voteStats` - Yes/No/Abstain counts

### Per DAO
- `realmPk` - DAO address
- `name` - DAO name
- `authority` - Authority wallet
- `tokenMint` - Governance token
- `communityToken` - Community token address
- `logoUrl` - DAO logo
- `websiteUrl` - Official website

### Per User
- `votingPower` - Total voting power
- `proposalsCreated` - Number created
- `proposalsVotedOn` - Number voted on
- `delegatingTo` - Delegate wallet (if any)
- `delegatedTokens` - Tokens delegated

## Next Steps

1. ✅ Add to .env if you have API key
2. ✅ Initialize service in your app
3. ✅ Replace mock data with real proposals
4. ✅ Update screens to use `useRealmsGovernance` hook
5. ✅ Test with real DAOs and proposals

## Real DAOs to Test With

Some popular DAOs on Solana you can use for testing:

- **Marinade Finance** - DAO token governance
- **Serum** - DEX governance
- **Raydium** - AMM governance
- **Orca** - Liquidity pool governance

These have active proposals and governance data available through Realms API.

## Performance Tips

1. **Use pagination** - Fetch 50 DAOs at a time, not all
2. **Cache results** - Store DAO list locally, refresh periodically
3. **Lazy load proposals** - Only fetch when user selects a DAO
4. **Set reasonable timeouts** - API responses may take 1-2 seconds
5. **Implement error boundaries** - Gracefully handle API failures

## Debugging

Enable verbose logging:

```typescript
// Check which data source is being used
console.log('Data source:', realmsGovernanceService.getDataSource());

// Check if API is configured
console.log('API ready:', realmsGovernanceService.isAPIConfigured());

// Watch hook logs
const { ... } = useRealmsGovernance();
// Logs show: 📊 Fetching DAOs, ✅ DAOs fetched, etc.
```

## Support

- Documentation: https://docs.realms.today
- API Access: https://docs.realms.today/developer-resources/api
- SDK: https://github.com/Mythic-Project/governance-sdk
