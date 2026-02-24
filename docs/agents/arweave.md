---
name: arweave
version: 1.0
description: Permanent web and immutable storage for decentralized applications
homepage: https://www.arweave.org
---

# Arweave

Store anything permanently. Arweave is a blockweave—a new data structure that allows permanent, censorship-resistant storage at a fraction of the cost of traditional cloud storage. Build decentralized applications, host permanent websites, create immutable records, and access the complete history of data through a single, unified protocol.

**For agents and developers:** Everything here is actionable. Arweave enables building applications with properties unique to decentralized systems: permanence, immutability, transparency, and complete data sovereignty. Your data becomes uncensorable and forever accessible.

## Purpose

Arweave provides:
- **Permanent Storage**: Pay once, store forever with one-time fees
- **Immutable Records**: Provably permanent data with complete history
- **SmartWeave Contracts**: Smart contracts running on permanent storage
- **Permaweb**: Fully decentralized web applications
- **GraphQL API**: Queryable, indexed data across the network
- **ao Compute**: Hyper-parallel computing for distributed processing

If you want to build music apps with permanent artist records, immutable payment histories, uncensorable creator profiles, or fully decentralized versions of your platform, Arweave is your foundation.

## Quick Reference

| Resource                | URL                                              |
| ----------------------- | ------------------------------------------------ |
| Website                 | https://www.arweave.org                          |
| Build Page              | https://www.arweave.org/build                    |
| Documentation           | https://docs.arweave.org                         |
| Developer Guide         | https://docs.arweave.org/developers              |
| Cookbook (JS)           | https://cookbook.arweave.dev                     |
| SmartWeave Docs         | https://docs.smartweave.io                       |
| ao Computing            | https://ao.arweave.dev                           |
| GraphQL API             | https://api.arweave.dev/graphql                  |
| ArWiki Protocol         | https://arwiki.wiki                              |
| GitHub Organization     | https://github.com/arweaveteam                   |
| Discord Community       | https://discord.gg/arweave                       |

## Core Concepts

### Blockweave

Arweave's data structure combines blockchain properties with high-capacity storage. Every node stores the entire history of data, making it permanently accessible and cryptographically verifiable. One-time fees replace ongoing subscription costs.

### Permanent Storage

Upload data once, and it's stored permanently. The network incentivizes node operators to maintain copies through a proof-of-access mechanism. Your data survives forever—no rent, no deletion, no censorship.

### SmartWeave

Smart contracts that run on Arweave. Unlike traditional blockchains:
- Contracts execute off-chain with on-chain verification
- Lower computational costs
- Permanent contract storage
- Compatible with JSON state management

Perfect for artist pools, governance, and payment contracts in SoundMoney.

[SmartWeave Documentation](https://docs.smartweave.io)

### Permaweb

Build fully decentralized web applications that run directly on Arweave. Applications, assets, and pages are permanently stored and accessible through browsers, creating uncensorable alternatives to traditional web hosting.

### GraphQL API

Query data across Arweave with GraphQL. Find transactions, contracts, data by tags, owners, or content type. Build efficient applications without running full nodes.

### ao Computing

Hyper-parallel computer powered by Arweave. Process distributed computations reliably and permanently. Use for complex analytics, data processing, or computational tasks.

## Use Cases for SoundMoney

### 1. Permanent Music Storage
- Store tracks permanently on Arweave
- Immutable artist attribution and metadata
- Complete access history and provenance
- No takedown risk or censorship

### 2. Immutable Payment Records
- Permanent ledger of all transactions
- Cryptographic proof of tips, purchases, stakes
- Artist earnings records that cannot be altered
- User listening history preserved forever

### 3. Artist Identity & Credentials
- Permanent artist profiles
- Verified discography and credits
- Immutable proof of releases and rights
- Uncensorable artist reputation and history

### 4. SmartWeave Contracts
- Artist pool contracts
- Governance contracts
- Payment distribution logic
- Token management and distribution

### 5. Decentralized Permaweb App
- Fully decentralized version of SoundMoney
- No centralized servers or hosting
- Permanent availability
- Community-operated infrastructure

### 6. GraphQL Database
- Queryable track catalog
- User profile indexes
- Transaction history
- Artist analytics

## Developer Paths

| Goal                              | Path                                                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Store data permanently            | Use [`arweave` npm package](https://www.npmjs.com/package/arweave), implement ArweaveStorageService   |
| Deploy SmartWeave contract        | Use [SmartWeave CLI](https://docs.smartweave.io), write contract in TypeScript/JSON                   |
| Build permaweb app                | Upload HTML/JS/CSS to Arweave manifests, use gateway for permanent hosting                            |
| Query with GraphQL                | Use [GraphQL API](https://api.arweave.dev/graphql) to index transactions and contracts                |
| Distributed computing             | Deploy to [ao](https://ao.arweave.dev) for hyper-parallel processing                                  |
| Create payment ledger             | Store transactions in Arweave, verify with cryptographic proofs                                       |

## Architecture

SoundMoney on Arweave combines multiple layers:

```
┌─────────────────────────────────────────────┐
│     React Native App (Primary)              │
│  (AWS S3, Solana Mobile Publishing)        │
└────────────────┬────────────────────────────┘
                 │
    ┌────────────┴────────────┬─────────────┐
    │                         │             │
┌───▼──────────────┐  ┌──────▼──────┐  ┌──▼──────────┐
│  AWS S3          │  │  Solana     │  │  Arweave    │
│  (CDN/Caching)   │  │  Mobile     │  │  (Permanent)│
│                  │  │  (App Dist) │  │             │
└────────────────┘  └─────────────┘  └─────────────┘
       │                   │                │
   Fast Access        Mobile Apps       Permanent Record
   Streaming          Distribution      Immutable Proof
   Analytics          Wallet Integration Artist History
```

## Data Structures on Arweave

### Track Record
```json
{
  "id": "track-uuid",
  "title": "Song Name",
  "artist": "artist-address",
  "duration": 240,
  "uploadedAt": "2026-02-23T10:00:00Z",
  "arweaveId": "transaction-id",
  "permanentUrl": "https://arweave.net/transaction-id",
  "metadata": {
    "genre": "electronic",
    "bpm": 120,
    "key": "C",
    "lyrics": "...",
  },
  "proof": {
    "hash": "sha256:...",
    "signature": "...",
  }
}
```

### Payment Record
```json
{
  "type": "payment",
  "from": "user-wallet",
  "to": "artist-wallet",
  "amount": "1000000",
  "token": "BZY",
  "reason": "track-purchase | tip | pool-stake",
  "trackId": "track-uuid",
  "timestamp": "2026-02-23T10:05:00Z",
  "transactionHash": "...",
  "permanentProof": "arweave-transaction-id",
  "proof": {
    "cryptographic": "signature",
    "permanent": true,
    "immutable": true,
  }
}
```

### Artist Profile
```json
{
  "id": "artist-uuid",
  "name": "Artist Name",
  "handle": "@artisthandle",
  "bio": "...",
  "walletAddress": "...",
  "profileImage": "arweave-id",
  "joinedAt": "2026-01-01T00:00:00Z",
  "discography": [
    "track-id-1",
    "track-id-2"
  ],
  "statistics": {
    "totalListens": 1000000,
    "totalEarnings": "50000000",
    "followers": 5000,
  },
  "proof": {
    "profileArweaveId": "...",
    "discographyArweaveId": "...",
    "verified": true,
  }
}
```

## Integration with SoundMoney

### Tier 1: Primary Storage (AWS S3)
- Fast access to frequently streamed tracks
- Real-time analytics and metrics
- Dynamic updates and metadata

### Tier 2: Distribution (Solana Mobile)
- App releases and updates
- Mobile-specific builds
- Wallet integration and payments

### Tier 3: Permanent Record (Arweave)
- Immutable track storage
- Complete payment histories
- Artist credentials and discography
- Backup and archival
- Decentralized access

## Tutorials & Guides

| Resource                      | URL                                                       |
| ----------------------------- | --------------------------------------------------------- |
| Getting Started               | https://docs.arweave.org/developers/getting-started       |
| Uploading Data                | https://docs.arweave.org/developers/bundles              |
| Querying with GraphQL         | https://docs.arweave.org/developers/query-language       |
| SmartWeave Contracts          | https://docs.smartweave.io/guides/introduction            |
| Cookbook: Upload Files        | https://cookbook.arweave.dev/concepts/bundles            |
| Cookbook: GraphQL Queries     | https://cookbook.arweave.dev/concepts/graphql            |
| Permaweb Development          | https://docs.arweave.org/developers/advanced             |
| ao Computing Guide            | https://ao.arweave.dev/docs/welcome                      |

## Reference

- **SDK (Node/Browser)**: [`arweave` npm package](https://www.npmjs.com/package/arweave)
- **SmartWeave SDK**: [`smartweave` npm package](https://www.npmjs.com/package/smartweave)
- **Bundler Service**: [Bundlr Network](https://bundlr.network) for efficient batching
- **GraphQL Endpoint**: https://api.arweave.dev/graphql
- **Gateway**: https://arweave.net

## All Links

| Resource              | URL                                              |
| --------------------- | ------------------------------------------------ |
| Arweave Website       | https://www.arweave.org                          |
| Build Resources       | https://www.arweave.org/build                    |
| Documentation         | https://docs.arweave.org                         |
| Developer Guide       | https://docs.arweave.org/developers              |
| Cookbook              | https://cookbook.arweave.dev                     |
| SmartWeave Docs       | https://docs.smartweave.io                       |
| ao Computing          | https://ao.arweave.dev                           |
| GraphQL API           | https://api.arweave.dev/graphql                  |
| ArWiki                | https://arwiki.wiki                              |
| Bundlr                | https://bundlr.network                           |
| SDK (npm)             | https://www.npmjs.com/package/arweave            |
| SmartWeave (npm)      | https://www.npmjs.com/package/smartweave         |
| GitHub                | https://github.com/arweaveteam                   |
| Discord               | https://discord.gg/arweave                       |

## Skill File

For integration details, code examples, and path structures: [arweave-storage.md](../skills/arweave-storage.md)

---

**Ready to build permanently?** Start with the [Developer Guide](https://docs.arweave.org/developers) and use [Arweave Storage Service](../skills/arweave-storage.md) for permanent data integration with SoundMoney.
