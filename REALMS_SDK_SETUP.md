# Realms SDK (governance-idl-sdk) Setup

## ✅ SDK Installed

The `governance-idl-sdk` is now installed and integrated into your app.

## 🚀 How It Works

The integration uses **on-chain direct queries** to Solana:

```
Your App
    ↓
RealmsGovernanceService (high-level interface)
    ↓
RealmsSDKService (uses governance-idl-sdk)
    ↓
Solana RPC
    ↓
SPL Governance Program Data
```

## 📋 Requirements

Your `.env` already has:
```env
EXPO_PUBLIC_SOLANA_RPC=http://fra.rpc.orbitflare.com
```

This is automatically used by the SDK. No additional setup needed!

## 📚 Usage Examples

### Fetch All DAOs/Realms

```typescript
import { useRealmsGovernance } from '../hooks/useRealmsGovernance';

function GovernanceScreen() {
  const { daos, fetchDAOs, loading } = useRealmsGovernance();

  useEffect(() => {
    // Fetch all realms from on-chain
    fetchDAOs();
  }, [fetchDAOs]);

  return (
    <View>
      {loading && <Text>Loading DAOs...</Text>}
      {daos.map(dao => (
        <View key={dao.realmPk}>
          <Text>{dao.name}</Text>
          <Text>Voting Proposals: {dao.votingProposalCount}</Text>
        </View>
      ))}
    </View>
  );
}
```

### Get Specific DAO

```typescript
const { getDAO } = useRealmsGovernance();

// Query specific Realm by address
const dao = await getDAO('realmPublicKeyHere');
console.log(dao.name, dao.authority);
```

### Fetch Proposals for a DAO

```typescript
const { proposals, fetchProposals } = useRealmsGovernance();

useEffect(() => {
  // Get all proposals for a specific realm
  fetchProposals(realmAddress);
}, [realmAddress, fetchProposals]);

return proposals.map(proposal => (
  <View key={proposal.proposalPk}>
    <Text>{proposal.name}</Text>
    <Text>State: {proposal.state}</Text>
    <Text>Yes: {proposal.voteStats.yes} No: {proposal.voteStats.no}</Text>
  </View>
));
```

### Get Single Proposal

```typescript
const { getProposal } = useRealmsGovernance();

const proposal = await getProposal(proposalPk, realmPk);
if (proposal) {
  console.log(proposal.name, proposal.state);
}
```

## 🔄 Data Source Priority

The system automatically uses this priority:

1. **SDK (governance-idl-sdk)** ← Active now! ✅
   - Direct Solana blockchain queries
   - No authentication needed
   - Real-time on-chain data
   - Decentralized

2. **Realms API** (fallback if SDK not available)
   - Indexed data
   - Faster queries
   - Requires API key

```typescript
// Check which source is active
const source = realmsGovernanceService.getDataSource();
console.log(source); // 'sdk' | 'api' | 'none'
```

## 🎯 Key SDK Features

### Available Methods

```typescript
// Query Realms (DAOs)
const realms = await realmsSDKService.getAllRealms();
const realm = await realmsSDKService.getRealm(realmAddress);

// Query Proposals
const proposal = await realmsSDKService.getProposalByPubkey(proposalAddress);

// Governance Accounts
const governances = await realmsSDKService.getAllGovernances(realmAddress);

// Voting
const votePower = await realmsSDKService.getVotingPower(
  realmAddress,
  walletAddress,
  tokenMintAddress
);

// Delegation
const delegation = await realmsSDKService.getDelegation(
  realmAddress,
  walletAddress
);

// Cast Votes
const voteIx = await realmsSDKService.castVote(
  proposalAddress,
  walletAddress,
  'yes', // 'yes' | 'no' | 'abstain'
  1      // weight
);
```

### Access Low-Level SDK

For advanced usage, get the SDK directly:

```typescript
import { realmsSDKService } from '../services/realmsSDKService';

// Get the SplGovernance instance
const splGovernance = realmsSDKService.getSplGovernance();

// Get the Solana connection
const connection = realmsSDKService.getConnection();

// Now you have full access to the SDK
const customRealms = await splGovernance.getAllRealms();
```

## 📊 Real DAOs to Test With

These are all real DAOs on Solana mainnet with active governance:

1. **Marinade Finance** - Liquid staking governance
2. **Serum** - DEX governance
3. **Raydium** - AMM governance
4. **Orca** - Liquidity pool governance
5. **Mango Markets** - Derivatives governance

You can query any of these DAOs using their public key addresses.

## 🔗 SDK Links

- **NPM**: https://www.npmjs.com/package/governance-idl-sdk
- **GitHub**: https://github.com/Mythic-Project/governance-sdk
- **Documentation**: In `node_modules/governance-idl-sdk/README.md`

## ⚙️ Configuration

### Environment Variables

Your `.env` has:
```env
# Used automatically by SDK
EXPO_PUBLIC_SOLANA_RPC=http://fra.rpc.orbitflare.com

# Optional: Custom governance program ID
# EXPO_PUBLIC_REALMS_PROGRAM_ID=custom_program_id

# Optional: API key fallback
# EXPO_PUBLIC_REALMS_API_KEY=your_api_key
```

## 🔧 Under the Hood

When your app starts:

1. `RootNavigator` initializes `realmsGovernanceService`
2. Service tries to initialize SDK with your RPC URL
3. If RPC works → SDK is active ✅
4. If SDK fails → Falls back to API (if key available)
5. If no API → Still works, just no data source

## 📱 Component Integration

Replace your mock data with real on-chain data:

### Before (Mock Data)
```typescript
const mockProposals = [
  { id: '1', name: 'Mock Proposal', votes: 100 },
];
```

### After (Real On-Chain Data)
```typescript
const { proposals, fetchProposals } = useRealmsGovernance();

useEffect(() => {
  fetchProposals(realmPk); // Fetches from Solana
}, [realmPk, fetchProposals]);
```

## 🚀 What's Next

1. ✅ SDK is installed
2. ✅ Service is initialized on app start
3. ✅ RPC URL is configured
4. 🎯 Update your screens to use `useRealmsGovernance` hook
5. 🎯 Fetch real DAO and proposal data

## ✨ Benefits of Using SDK

- **No API key needed** - Direct blockchain queries
- **Real-time data** - Latest on-chain state
- **Decentralized** - No third-party API dependency
- **Full control** - Access low-level SDK methods
- **Gas-efficient** - Read-only queries
- **Self-hosted** - Uses your Solana RPC

## 🆘 Troubleshooting

### "No governance data source configured"
- Make sure `EXPO_PUBLIC_SOLANA_RPC` is set in .env
- Check that RPC URL is accessible

### "RPC connection failed"
- Verify the RPC URL is correct
- Check internet connection
- Try a different RPC endpoint

### "Proposal not found"
- Make sure you're using the correct proposal public key
- Some older proposals may not be available

## 📖 Full SDK Documentation

The complete SDK docs are in:
```
node_modules/governance-idl-sdk/README.md
```

Or on GitHub:
https://github.com/Mythic-Project/governance-sdk
