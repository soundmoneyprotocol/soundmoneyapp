---
name: solana-mobile
version: 1.0
description: Mobile-first dApps on Solana with native wallet integration and payments
homepage: https://solanamobile.com
---

# Solana Mobile

Build mobile-first decentralized apps on Solana with native wallet integration, SPL token support, and mobile-optimized UX. Solana Mobile Saga is the reference hardware; publish and distribute apps through the Solana Mobile ecosystem.

**For agents and developers:** Everything here is actionable guidance. Use maximal creativity—Solana Mobile is built to support diverse web3 use cases. Mobile apps on Solana enable fast, low-cost transactions and seamless user experiences.

## Purpose

Solana Mobile provides:
- **Hardware**: Solana Mobile Saga—Android device with secure enclave and native Solana wallet
- **SDK**: Mobile Solana SDK for React Native, Flutter, native Android/iOS
- **Wallet Integration**: Native wallet for SPL tokens, SOL, and custom programs
- **Publishing**: Distribution through Solana Mobile ecosystem and native app stores
- **Developer Tools**: Testing, debugging, and deployment utilities

If you want to build mobile apps that interact with Solana programs, manage wallets, stream tokens, or create audio/music dApps with on-chain payments, Solana Mobile is your platform.

## Quick Reference

| Resource                    | URL                                              |
| --------------------------- | ------------------------------------------------ |
| Website                     | https://solanamobile.com                         |
| Docs                        | https://docs.solanamobile.com                    |
| Developer Docs              | https://docs.solanamobile.com/developers         |
| Publishing Dashboard        | https://publish.solanamobile.com/dashboard       |
| Dashboard Settings          | https://publish.solanamobile.com/dashboard/settings/preferences |
| SDK Repository              | https://github.com/solana-mobile/solana-mobile-sdk |
| GitHub Organization         | https://github.com/solana-mobile                 |
| Saga Store                  | https://store.saga.so                            |
| Mobile Wallet Spec          | https://github.com/solana-mobile/mobile-wallet-adapter |

## Core Concepts

### Mobile Wallet Adapter

Standard interface for dApps to interact with mobile wallets. Enables:
- User authentication (sign in with wallet)
- Transaction signing
- Message signing
- Token transfers (SPL, SOL)
- Program interactions

Implemented across Saga native wallet, Phantom, Magic Eden, and other wallets.

[Mobile Wallet Adapter Spec](https://github.com/solana-mobile/mobile-wallet-adapter)

### Solana Mobile SDK

Available for:
- **React Native**: `@solana-mobile/react-native`
- **Native Android**: Java/Kotlin with Solana SDK
- **Native iOS**: Swift with Solana SDK
- **Flutter**: Community packages

### Saga Hardware

Solana Mobile Saga is the reference mobile device:
- Snapdragon 8 Gen 1 processor
- Secure enclave for wallet key storage
- Native Solana wallet integration
- Mobile-optimized OS
- Runs on Android with Solana enhancements

### SPL Tokens

Standard token implementation on Solana. Build on-chain payments, artist tokens, rewards systems, etc. Saga and all mobile wallets support SPL token transfers natively.

### Program Interaction

Call any Solana program from mobile dApps:
- Deploy to devnet, testnet, mainnet
- Sign transactions with mobile wallet
- Interact with smart contracts
- Handle program state and accounts

## Developer Paths

| Goal                                | Path                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------- |
| React Native dApp                   | Install `@solana-mobile/react-native`, use Mobile Wallet Adapter, publish to Saga Store / Play Store  |
| Native Android/iOS                  | Use native SDKs, implement Mobile Wallet Adapter, publish through app stores                           |
| Music/Audio dApp (SoundMoney style) | Combine audio with Solana payments, stream tokens, use Publishing Service for distribution             |
| Wallet Integration                  | Implement Mobile Wallet Adapter, support SPL tokens, handle transaction signing                        |
| Solana Program Interaction          | Deploy program, initialize accounts, sign transactions from mobile, handle state changes              |
| Publishing & Distribution           | Use `publish.solanamobile.com/dashboard`, configure settings, release to app stores                    |

## SoundMoney on Solana Mobile

SoundMoney integrates:

1. **Music Streaming**: Stream tracks from Audius via Solana Mobile
2. **Wallet Integration**: Connect Solana wallet, manage SOL and BZY tokens
3. **On-Chain Payments**: Tips, track purchases, artist stakes via SPL tokens
4. **Creator Monetization**: Direct fan-to-artist payments with instant settlement
5. **Publishing**: Distribute on Saga Store, Play Store, App Store via dashboard

## Publishing Workflow

### 1. Dashboard Configuration
- Set app metadata (icons, screenshots, descriptions)
- Configure wallet integration and RPC endpoints
- Setup payment processing and analytics

**URL**: https://publish.solanamobile.com/dashboard/settings/preferences

### 2. Build & Test
- Build Android APK or iOS IPA
- Test on Saga device or emulator
- Validate wallet integration and transactions

### 3. Release Staging
- Push to beta/alpha release channels
- Gather feedback and metrics
- Validate analytics and monitoring

### 4. Stable Release
- Promote to production/stable
- Publish to Saga Store, Play Store, App Store
- Monitor install metrics and user engagement

## Mobile Wallet Adapter Integration

Example React Native code:

```typescript
import {
  transact,
  Web3MobileWallet,
} from '@solana-mobile/react-native'
import { Transaction, SystemProgram } from '@solana/web3.js'

async function handleTransaction() {
  await transact(async (wallet: Web3MobileWallet) => {
    // Get user's public key
    const { publicKey } = await wallet.authorize()

    // Create transaction
    const tx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: publicKey,
        toPubkey: recipientAddress,
        lamports: 1000000, // 0.001 SOL
      })
    )

    // Sign and send
    const signedTxs = await wallet.signAndSendTransactions([tx])
    return signedTxs[0]
  })
}
```

## Path Prefixes for Publishing

All publishing assets organized under structured paths:

- **builds/**: Android, iOS, Web builds organized by version
- **releases/**: Stable, beta, alpha release channels
- **metadata/**: App icons, screenshots, descriptions, legal docs
- **wallet/**: Wallet integration configs and transaction logs
- **solana/**: Solana program deployments (devnet, testnet, mainnet)
- **content/**: Music tracks, cover art, metadata
- **payments/**: Transaction receipts, revenue reports, token transfers
- **analytics/**: Install metrics, usage data, crash reports, performance logs
- **distribution/**: PlayStore, AppStore, Saga Store listings

[Publishing Skill Reference](solana-mobile-publishing.md)

## Tutorials & Guides

| Resource               | URL                                                         |
| ---------------------- | ----------------------------------------------------------- |
| Getting Started        | https://docs.solanamobile.com/developers/getting-started    |
| React Native Setup     | https://docs.solanamobile.com/developers/react-native       |
| Mobile Wallet Adapter  | https://docs.solanamobile.com/developers/wallet-adapter     |
| Publishing Guide       | https://docs.solanamobile.com/developers/publishing         |
| SPL Tokens             | https://spl.solana.com                                      |
| Program Development    | https://docs.solana.com/developers/programs                |

## Reference

- **SDK (React Native)**: `@solana-mobile/react-native` on npm
- **Mobile Wallet Adapter**: [github.com/solana-mobile/mobile-wallet-adapter](https://github.com/solana-mobile/mobile-wallet-adapter)
- **Solana Web3.js**: [@solana/web3.js](https://www.npmjs.com/package/@solana/web3.js)
- **SPL Token**: [@solana/spl-token](https://www.npmjs.com/package/@solana/spl-token)

## All Links

| Resource                 | URL                                              |
| ------------------------ | ------------------------------------------------ |
| Website                  | https://solanamobile.com                         |
| Docs Home                | https://docs.solanamobile.com                    |
| Developer Docs           | https://docs.solanamobile.com/developers         |
| Publishing Dashboard     | https://publish.solanamobile.com/dashboard       |
| Dashboard Settings       | https://publish.solanamobile.com/dashboard/settings/preferences |
| SDK Repository           | https://github.com/solana-mobile/solana-mobile-sdk |
| Wallet Adapter Spec      | https://github.com/solana-mobile/mobile-wallet-adapter |
| GitHub Organization      | https://github.com/solana-mobile                 |
| Saga Store               | https://store.saga.so                            |
| Solana Docs              | https://docs.solana.com                          |
| Solana Programs          | https://docs.solana.com/developers/programs     |
| SPL Token Standard       | https://spl.solana.com                           |
| Web3.js (npm)            | https://www.npmjs.com/package/@solana/web3.js    |
| SPL Token (npm)          | https://www.npmjs.com/package/@solana/spl-token  |

## Skill File

For publishing service setup, path structures, and code examples: [solana-mobile-publishing.md](solana-mobile-publishing.md)

---

**Ready to build?** Start with the [Getting Started guide](https://docs.solanamobile.com/developers/getting-started) and use the [Publishing Skill](solana-mobile-publishing.md) for distribution.
