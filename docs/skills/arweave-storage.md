---
name: arweave-storage
version: 1.0
description: Permanent, immutable storage integration for SoundMoney on Arweave
homepage: https://www.arweave.org
metadata:
  sdk: arweave
  smartweave: smartweave
  gateway: arweave.net
  graphql: api.arweave.dev/graphql
---

# Arweave Storage Skill

Technical reference for integrating permanent, immutable storage into SoundMoney via Arweave. Arweave provides one-time payment permanent storage with complete data history and cryptographic verification.

## Overview

Arweave complements AWS S3 and Solana Mobile Publishing by providing:
- **Permanent Storage**: One-time fees, forever accessible
- **Immutable Records**: Complete history, no deletion or modification
- **SmartWeave Contracts**: On-chain logic for artist pools, payments, governance
- **GraphQL Indexing**: Queryable data across the network
- **Permaweb**: Decentralized app hosting as backup to centralized systems

## Installation

```sh
npm install arweave
npm install smartweave
npm install bundlr
```

## Service Implementation

**File**: `src/services/arweaveStorageService.ts`

### Initialize Service

```typescript
import { arweaveStorageService } from '@/services/arweaveStorageService'

arweaveStorageService.initialize({
  appName: 'SoundMoney',
  appVersion: '1.0.0',
  walletAddress: 'your-arweave-wallet-address',
  network: 'mainnet', // or 'testnet'
})
```

### Generate Storage Paths

```typescript
// Music track - permanent storage
const trackPath = arweaveStorageService.getTrackPath(
  'artist123',
  'track456',
  'song.mp3'
)
// → music/tracks/artist123/track456/song.mp3

// Track metadata
const metadataPath = arweaveStorageService.getTrackMetadataPath(
  'track456',
  'metadata.json'
)
// → music/metadata/track456/metadata.json

// Cover art
const coverPath = arweaveStorageService.getCoverArtPath(
  'track456',
  'cover.jpg'
)
// → music/covers/track456/cover.jpg

// User profile (immutable record)
const userPath = arweaveStorageService.getUserProfilePath(
  'user789',
  'profile.json'
)
// → users/profiles/user789/profile.json

// Listening history (immutable log)
const historyPath = arweaveStorageService.getUserListeningHistoryPath(
  'user789',
  '2026-02-23'
)
// → users/listening-history/user789/2026-02-23/history.json

// Payment record (immutable proof)
const paymentPath = arweaveStorageService.getPaymentRecordPath(
  'tx-hash-abc123'
)
// → transactions/payments/tx-hash-abc123.json

// Artist discography
const discographyPath = arweaveStorageService.getArtistDiscographyPath(
  'artist123',
  'discography.json'
)
// → artists/discography/artist123/discography.json

// SmartWeave contract
const contractPath = arweaveStorageService.getSmartWeavePath(
  'artist-pools',
  'contract-id-123',
  'contract.ts'
)
// → contracts/artist-pools/contract-id-123/contract.ts

// GraphQL database entry
const dbPath = arweaveStorageService.getDatabasePath('tracks', 'track-id-123')
// → database/tracks/track-id-123.json

// Permaweb app file
const permawebPath = arweaveStorageService.getPermawebPath(
  'app',
  'index.html'
)
// → permaweb/app/index.html
```

## Data Storage Implementation

### Upload Track to Arweave

```typescript
import Arweave from 'arweave'
import { JWKInterface } from 'arweave/node/lib/wallet'

const arweave = Arweave.init({
  host: 'arweave.net',
  port: 443,
  protocol: 'https',
})

async function uploadTrack(
  filePath: string,
  artistId: string,
  trackId: string,
  metadata: object
) {
  // Read file
  const fileData = fs.readFileSync(filePath)

  // Create transaction
  const transaction = await arweave.createTransaction({
    data: fileData,
  })

  // Tag for queryability
  transaction.addTag('Content-Type', 'audio/mpeg')
  transaction.addTag('App-Name', 'SoundMoney')
  transaction.addTag('Artist-ID', artistId)
  transaction.addTag('Track-ID', trackId)
  transaction.addTag('Metadata', JSON.stringify(metadata))

  // Sign with your wallet
  const jwk = JSON.parse(fs.readFileSync('arweave-keyfile.json', 'utf8'))
  await arweave.transactions.sign(transaction, jwk)

  // Post to network
  const response = await arweave.transactions.post(transaction)

  return {
    transactionId: transaction.id,
    permanentUrl: `https://arweave.net/${transaction.id}`,
    status: response.status,
  }
}
```

### Store Payment Record (Immutable Ledger)

```typescript
async function storePaymentRecord(
  fromAddress: string,
  toAddress: string,
  amount: string,
  reason: 'tip' | 'purchase' | 'stake',
  trackId: string,
  txHash: string
) {
  const paymentRecord = {
    type: 'payment',
    from: fromAddress,
    to: toAddress,
    amount: amount,
    token: 'BZY',
    reason: reason,
    trackId: trackId,
    timestamp: new Date().toISOString(),
    transactionHash: txHash,
    proof: {
      cryptographic: true,
      permanent: true,
      immutable: true,
    },
  }

  const transaction = await arweave.createTransaction({
    data: JSON.stringify(paymentRecord),
  })

  transaction.addTag('Content-Type', 'application/json')
  transaction.addTag('Record-Type', 'payment')
  transaction.addTag('From', fromAddress)
  transaction.addTag('To', toAddress)
  transaction.addTag('Reason', reason)

  const jwk = JSON.parse(fs.readFileSync('arweave-keyfile.json', 'utf8'))
  await arweave.transactions.sign(transaction, jwk)
  await arweave.transactions.post(transaction)

  return {
    arweaveId: transaction.id,
    permanentUrl: `https://arweave.net/${transaction.id}`,
    immutable: true,
  }
}
```

### Store Artist Profile (Immutable Identity)

```typescript
async function storeArtistProfile(
  artistId: string,
  profileData: {
    name: string
    handle: string
    bio: string
    walletAddress: string
    joinedAt: string
    discography: string[]
    statistics: object
  }
) {
  const profile = {
    id: artistId,
    ...profileData,
    proof: {
      profileCreatedAt: new Date().toISOString(),
      verificationRequired: false,
    },
  }

  const transaction = await arweave.createTransaction({
    data: JSON.stringify(profile),
  })

  transaction.addTag('Content-Type', 'application/json')
  transaction.addTag('Record-Type', 'artist-profile')
  transaction.addTag('Artist-ID', artistId)
  transaction.addTag('Handle', profileData.handle)

  const jwk = JSON.parse(fs.readFileSync('arweave-keyfile.json', 'utf8'))
  await arweave.transactions.sign(transaction, jwk)
  await arweave.transactions.post(transaction)

  return {
    arweaveId: transaction.id,
    permanentUrl: `https://arweave.net/${transaction.id}`,
    immutableProof: true,
  }
}
```

## Query with GraphQL

### Find All Tracks by Artist

```typescript
async function findArtistTracks(artistId: string) {
  const query = `
    query {
      transactions(
        tags: [
          { name: "App-Name", values: ["SoundMoney"] }
          { name: "Artist-ID", values: ["${artistId}"] }
        ]
        sort: HEIGHT_DESC
      ) {
        edges {
          node {
            id
            owner {
              address
            }
            tags {
              name
              value
            }
          }
        }
      }
    }
  `

  const response = await fetch('https://api.arweave.dev/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  })

  return response.json()
}
```

### Find Payment Records

```typescript
async function findPaymentRecords(toAddress: string) {
  const query = `
    query {
      transactions(
        tags: [
          { name: "Record-Type", values: ["payment"] }
          { name: "To", values: ["${toAddress}"] }
        ]
        sort: HEIGHT_DESC
        first: 100
      ) {
        edges {
          node {
            id
            timestamp
            owner {
              address
            }
          }
        }
      }
    }
  `

  const response = await fetch('https://api.arweave.dev/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  })

  return response.json()
}
```

## SmartWeave Contract Example

### Artist Pool Contract

```typescript
// contract.ts
export interface State {
  owner: string
  artistAddress: string
  totalStaked: number
  stakers: {
    [address: string]: number
  }
  distribution: {
    artistShare: number
    communityShare: number
    liquidityShare: number
    treasuryShare: number
    rewardsShare: number
  }
  paymentHistory: Array<{
    amount: number
    recipient: string
    timestamp: number
  }>
}

export interface Action {
  input: {
    function: string
    amount?: number
    recipient?: string
    staker?: string
  }
  caller: string
}

export async function handle(
  state: State,
  action: Action
): Promise<{ state: State }> {
  const { function: func, amount, recipient, staker } = action.input
  const caller = action.caller

  if (func === 'stake') {
    state.stakers[caller] = (state.stakers[caller] || 0) + amount!
    state.totalStaked += amount!
  }

  if (func === 'distributePayments') {
    const artistShare = amount! * (state.distribution.artistShare / 100)
    const rewardsShare = amount! * (state.distribution.rewardsShare / 100)

    state.paymentHistory.push({
      amount: artistShare,
      recipient: state.artistAddress,
      timestamp: Date.now(),
    })

    // Calculate rewards per staker
    for (const address in state.stakers) {
      const stakerShare = (state.stakers[address] / state.totalStaked) * rewardsShare
      state.paymentHistory.push({
        amount: stakerShare,
        recipient: address,
        timestamp: Date.now(),
      })
    }
  }

  return { state }
}
```

### Deploy Contract

```typescript
import { SmartWeaveNodeFactory, LoggerFactory } from 'smartweave'

async function deployArtistPoolContract(
  contractSource: string,
  initialState: object,
  wallet: JWKInterface
) {
  const smartweave = SmartWeaveNodeFactory.memCached()

  const contractId = await smartweave.createContract.deploy({
    wallet: wallet,
    initState: JSON.stringify(initialState),
    src: contractSource,
  })

  return contractId
}
```

## Path Prefix Reference

### Music & Content
```
music/tracks/{artistId}/{trackId}/          - Audio files (MP3, WAV)
music/metadata/{trackId}/                   - Track metadata (JSON)
music/covers/{trackId}/                     - Cover artwork
music/albums/{albumId}/                     - Album groupings
music/playlists/{playlistId}/               - Playlist definitions
```

### User & Artist Data
```
users/profiles/{userId}/                    - User profile records
users/identities/{userId}/                  - Identity verification
users/activity/{userId}/                    - Activity logs
users/listening-history/{userId}/{date}/    - Listening logs
users/earnings/{userId}/{period}/           - Earnings records
artists/profiles/{artistId}/                - Artist profiles
artists/discography/{artistId}/             - Complete discography
artists/analytics/{artistId}/               - Analytics data
artists/credentials/{artistId}/             - Verified credentials
```

### Transactions & Ledgers
```
transactions/payments/{txHash}/             - Payment records
transactions/streaming/{trackId}/{date}/    - Streaming logs
transactions/tips/{tipperId}/{artistId}/    - Tip history
transactions/purchases/{buyerId}/{trackId}/ - Purchase proof
transactions/stakes/{stakerId}/{poolId}/    - Staking records
transactions/tokens/{from}/{to}/{txHash}/   - Token transfers
```

### Smart Contracts
```
contracts/artist-pools/{contractId}/        - Artist pool contracts
contracts/tokens/{contractId}/              - Token contracts
contracts/governance/{contractId}/          - Governance contracts
contracts/payments/{contractId}/            - Payment distribution
```

### Storage & Database
```
database/tracks/{trackId}/                  - GraphQL-queryable tracks
database/users/{userId}/                    - User profiles
database/artists/{artistId}/                - Artist data
database/playlists/{playlistId}/            - Playlist metadata
database/transactions/{txId}/               - Transaction records
```

### Permaweb & Backups
```
permaweb/app/                               - Decentralized app
permaweb/assets/                            - App assets
permaweb/pages/                             - Static pages
archive/snapshots/                          - State snapshots
archive/history/                            - Historical data
```

## Pricing & Economics

Arweave uses a one-time payment model:
- **1 KB** ≈ $0.0000043 (as of early 2026)
- **1 MB** ≈ $0.0043
- **1 GB** ≈ $4,300
- Music track (5 MB) ≈ $0.02 one-time

Perfect for permanent, archival storage without ongoing costs.

## Best Practices

1. **Batch Uploads**: Use Bundlr for efficient batching
2. **Tagging**: Always tag transactions for GraphQL queryability
3. **Data Verification**: Store cryptographic hashes for proof
4. **Immutable Records**: Use for payment ledgers, artist profiles
5. **Backup Strategy**: Arweave as permanent backup to AWS S3
6. **GraphQL Queries**: Index frequently accessed data for quick retrieval
7. **Permaweb Fallback**: Host decentralized version as failsafe
8. **Contract Auditing**: Test SmartWeave contracts thoroughly before deployment

## Integration with SoundMoney

### Tier 1: Hot Storage (AWS S3)
- Real-time streaming
- Dynamic metadata
- Frequent updates

### Tier 2: Distribution (Solana Mobile)
- App releases
- Mobile builds
- Wallet integration

### Tier 3: Permanent Record (Arweave)
- Track archival (upload once, keep forever)
- Payment ledger (immutable proof)
- Artist profiles (permanent identity)
- Earnings records (cryptographic proof)
- Backup & recovery (99.9%+ availability)

## Links

| Resource              | URL                                              |
| --------------------- | ------------------------------------------------ |
| Arweave Website       | https://www.arweave.org                          |
| Docs                  | https://docs.arweave.org                         |
| Cookbook              | https://cookbook.arweave.dev                     |
| SmartWeave Docs       | https://docs.smartweave.io                       |
| GraphQL API           | https://api.arweave.dev/graphql                  |
| SDK (npm)             | https://www.npmjs.com/package/arweave            |
| SmartWeave (npm)      | https://www.npmjs.com/package/smartweave         |
| Bundlr                | https://bundlr.network                           |
| Gateway               | https://arweave.net                              |
| Discord               | https://discord.gg/arweave                       |
