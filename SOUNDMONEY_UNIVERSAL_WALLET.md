# SoundMoney Universal Wallet Architecture

## Overview

This document outlines the SoundMoney Universal Wallet implementation using Wormhole for cross-chain functionality and Particle Network for universal accounts and social authentication. The wallet serves as a social SSO portal displaying streaming token balances across Bitcoin L2s and Solana, with comprehensive SDK and plugin architecture for multichain ecosystem integration.

---

## I. Architecture Overview

### 1. Core Technology Stack

```typescript
// Core Infrastructure
├── Wormhole Protocol/          // Cross-chain messaging and token bridging
├── Particle Network/           // Universal accounts & social authentication
├── BTC Connect/               // Bitcoin L2 integration
├── Solana Web3.js/            // Solana blockchain interaction
├── React Native/              // Mobile wallet application
├── TypeScript SDK/            // Developer integration toolkit
└── Plugin Architecture/       // Extensible third-party integrations

// Authentication Layer
├── Social OAuth/              // Google, Apple, Twitter, Discord
├── Web3 Authentication/       // Traditional wallet connect
├── Biometric Auth/           // Face ID, Touch ID, fingerprint
├── Multi-Signature/          // Enterprise security features
└── Session Management/       // Persistent login state

// Blockchain Integration
├── Bitcoin L2 Networks/      // Lightning, Liquid, Stacks, RSK
├── Solana Programs/          // SPL tokens, Anchor programs
├── EVM Compatibility/        // Ethereum, Polygon, Arbitrum
├── Cross-Chain Messaging/    // Wormhole VAA handling
└── Token Standards/          // Multi-chain token support
```

### 2. Universal Account Architecture

```typescript
interface UniversalAccount {
  // Particle Network Universal Account
  particleUuid: string;                    // Unique cross-chain identifier
  socialProfile: SocialProfile;           // Linked social accounts

  // Multi-Chain Wallet Addresses
  addresses: {
    solana: string;                        // Solana public key
    bitcoin: string;                       // Bitcoin address (P2WPKH/P2TR)
    ethereum: string;                      // Ethereum address
    lightning: string;                     // Lightning Network node ID
    stacks: string;                        // Stacks (Bitcoin L2) address
    liquid: string;                        // Liquid Network address
  };

  // SoundMoney Protocol Integration
  soundmoneyProfile: {
    membershipNftMint: string;             // SoundMoney membership NFT
    bezyBalance: TokenBalance[];           // $BEZY across chains
    socialTokens: SocialTokenHolding[];    // Creator social tokens
    cloutScore: CloutScore;                // Engagement reputation
    streamingBalances: StreamingBalance[]; // Real-time token streams
    curatedPlaylists: PlaylistSubscription[]; // TCR playlist subscriptions
  };

  // Security & Recovery
  recoveryMethods: RecoveryMethod[];       // Social recovery options
  securitySettings: SecuritySettings;     // Biometrics, 2FA, etc.
}

interface SocialProfile {
  email?: string;
  googleId?: string;
  appleId?: string;
  twitterHandle?: string;
  discordId?: string;
  spotifyId?: string;
  twitchId?: string;
  youtubeId?: string;
  profileImage: string;
  displayName: string;
  verificationLevel: VerificationLevel;
}

interface StreamingBalance {
  tokenMint: string;                       // Token contract address
  streamRate: number;                      // Tokens per second
  totalStreamed: number;                   // Cumulative amount
  streamSource: StreamSource;              // Where tokens come from
  startTime: number;                       // Stream start timestamp
  endTime?: number;                        // Stream end (if finite)
  isActive: boolean;                       // Current streaming status
}

interface StreamSource {
  type: 'creator_tips' | 'playlist_rewards' | 'engagement_mining' | 'staking_yield';
  sourceId: string;                        // Creator, playlist, or pool ID
  platform?: string;                      // Twitch, Spotify, etc.
  metadata: Record<string, any>;          // Additional context
}
```

---

## II. Wormhole Cross-Chain Integration

### 1. Cross-Chain Token Bridging

```typescript
import {
  getEmitterAddressEth,
  parseSequenceFromLogEth,
  getSignedVAAWithRetry,
  redeemOnSolana
} from '@certusone/wormhole-sdk';

export class WormholeBridge {
  private wormholeConfig: WormholeConfig;
  private connections: ChainConnections;

  constructor(config: WormholeConfig) {
    this.wormholeConfig = config;
    this.connections = {
      solana: new Connection(config.solanaRpc),
      ethereum: new ethers.providers.JsonRpcProvider(config.ethereumRpc),
      // Additional chain connections
    };
  }

  // Bridge $BEZY tokens from Ethereum to Solana
  async bridgeBezyToSolana(
    amount: number,
    recipientAddress: string,
    senderWallet: WalletAdapter
  ): Promise<BridgeTransaction> {
    try {
      // Step 1: Initiate transfer on source chain (Ethereum)
      const transferTx = await this.initiateEthereumTransfer({
        tokenAddress: this.wormholeConfig.bezyTokenEth,
        amount,
        recipientChain: CHAIN_ID_SOLANA,
        recipientAddress: Buffer.from(recipientAddress, 'hex'),
      });

      // Step 2: Wait for VAA (Verifiable Action Approval)
      const sequence = parseSequenceFromLogEth(transferTx, this.wormholeConfig.bridgeEth);
      const emitterAddress = getEmitterAddressEth(this.wormholeConfig.tokenBridgeEth);

      const { vaaBytes } = await getSignedVAAWithRetry(
        this.wormholeConfig.guardianRpc,
        CHAIN_ID_ETH,
        emitterAddress,
        sequence,
        { transport: NodeHttpTransport() }
      );

      // Step 3: Redeem on Solana
      const redeemTx = await redeemOnSolana(
        this.connections.solana,
        this.wormholeConfig.tokenBridgeSolana,
        this.wormholeConfig.coreBridgeSolana,
        senderWallet,
        vaaBytes
      );

      return {
        sourceChain: 'ethereum',
        targetChain: 'solana',
        sourceTxHash: transferTx.transactionHash,
        targetTxHash: redeemTx,
        amount,
        tokenSymbol: 'BEZY',
        status: 'completed',
        timestamp: Date.now(),
      };

    } catch (error) {
      console.error('Bridge transfer failed:', error);
      throw new BridgeError(`Failed to bridge BEZY tokens: ${error.message}`);
    }
  }

  // Bridge social tokens between chains
  async bridgeSocialToken(
    socialTokenMint: string,
    amount: number,
    sourceChain: ChainId,
    targetChain: ChainId,
    recipientAddress: string
  ): Promise<BridgeTransaction> {
    // Implementation for bridging creator social tokens
    // Handles custom token metadata and creator-specific rules

    const bridgeConfig = await this.getSocialTokenBridgeConfig(socialTokenMint);

    if (!bridgeConfig.isBridgeable) {
      throw new Error('Social token is not configured for cross-chain bridging');
    }

    return await this.executeCrossChainTransfer({
      tokenAddress: socialTokenMint,
      amount,
      sourceChain,
      targetChain,
      recipientAddress,
      customMetadata: bridgeConfig.metadata,
    });
  }

  // Listen for cross-chain events and update wallet state
  async subscribeToWormholeEvents(
    userAddress: string,
    callback: (event: WormholeEvent) => void
  ): Promise<EventSubscription> {
    const subscription = new WormholeEventListener({
      chains: [CHAIN_ID_SOLANA, CHAIN_ID_ETH, CHAIN_ID_BSC],
      userAddress,
      eventTypes: ['TokenTransfer', 'Message'],
      onEvent: callback,
    });

    await subscription.start();
    return subscription;
  }
}

interface BridgeTransaction {
  sourceChain: string;
  targetChain: string;
  sourceTxHash: string;
  targetTxHash: string;
  amount: number;
  tokenSymbol: string;
  status: 'pending' | 'completed' | 'failed';
  timestamp: number;
}
```

### 2. Cross-Chain Messaging for Social Features

```typescript
export class SoundMoneyCrossChainMessenger {
  private wormhole: WormholeBridge;
  private messageProcessor: MessageProcessor;

  // Send cross-chain engagement data
  async sendEngagementUpdate(
    engagement: EngagementEvent,
    targetChains: ChainId[]
  ): Promise<void> {
    const message = {
      type: 'engagement_update',
      data: {
        user: engagement.user,
        creator: engagement.creator,
        platform: engagement.platform,
        engagementType: engagement.type,
        timestamp: engagement.timestamp,
        cloutValue: engagement.cloutValue,
      },
      signature: await this.signMessage(engagement),
    };

    for (const chainId of targetChains) {
      await this.wormhole.sendMessage(message, chainId);
    }
  }

  // Sync playlist subscriptions across chains
  async syncPlaylistSubscription(
    subscription: PlaylistSubscription,
    targetChain: ChainId
  ): Promise<void> {
    const syncMessage = {
      type: 'playlist_sync',
      data: {
        playlistId: subscription.playlistId,
        subscriber: subscription.subscriber,
        subscriptionType: subscription.type,
        tokensStaked: subscription.tokensStaked,
        chainOrigin: subscription.chainId,
      },
    };

    await this.wormhole.sendMessage(syncMessage, targetChain);
  }

  // Handle incoming cross-chain messages
  async processIncomingMessage(
    vaa: Buffer,
    sourceChain: ChainId
  ): Promise<void> {
    const parsedMessage = await this.messageProcessor.parseVAA(vaa);

    switch (parsedMessage.type) {
      case 'engagement_update':
        await this.handleEngagementSync(parsedMessage.data);
        break;
      case 'playlist_sync':
        await this.handlePlaylistSync(parsedMessage.data);
        break;
      case 'reward_distribution':
        await this.handleRewardSync(parsedMessage.data);
        break;
      default:
        console.warn('Unknown message type:', parsedMessage.type);
    }
  }
}
```

---

## III. Particle Network Integration

### 1. Social Authentication & Account Abstraction

```typescript
import {
  ParticleNetwork,
  WalletEntryPosition,
  SupportAuthType,
  ParticleInfo
} from '@particle-network/rn-auth';

export class ParticleAuthManager {
  private particleAuth: ParticleNetwork;
  private accountAbstraction: AccountAbstraction;

  constructor(config: ParticleConfig) {
    this.particleAuth = new ParticleNetwork();
    this.initializeParticle(config);
  }

  private async initializeParticle(config: ParticleConfig) {
    this.particleAuth.init({
      projectId: config.projectId,
      clientKey: config.clientKey,
      appId: config.appId,
      chainName: 'solana', // Primary chain
      chainId: 101, // Solana mainnet
      env: config.environment, // 'production' | 'staging' | 'dev'
    });

    // Configure account abstraction
    this.accountAbstraction = new AccountAbstraction({
      particleAuth: this.particleAuth,
      chains: [
        { name: 'solana', id: 101 },
        { name: 'ethereum', id: 1 },
        { name: 'polygon', id: 137 },
        { name: 'bsc', id: 56 },
      ],
    });
  }

  // Social login with multiple providers
  async socialLogin(
    provider: 'google' | 'apple' | 'twitter' | 'discord' | 'github'
  ): Promise<UniversalAccount> {
    try {
      const userInfo = await this.particleAuth.login({
        preferredAuthType: this.mapProviderToAuthType(provider),
        account: '', // Let user choose account
        supportAuthTypes: [
          SupportAuthType.Email,
          SupportAuthType.Phone,
          SupportAuthType.Google,
          SupportAuthType.Apple,
          SupportAuthType.Twitter,
          SupportAuthType.Discord,
        ],
        socialLoginPrompt: 'select_account',
      });

      // Generate universal account with cross-chain addresses
      const universalAccount = await this.createUniversalAccount(userInfo);

      // Initialize SoundMoney profile
      await this.initializeSoundMoneyProfile(universalAccount);

      return universalAccount;

    } catch (error) {
      console.error('Social login failed:', error);
      throw new AuthError(`Authentication failed: ${error.message}`);
    }
  }

  // Create universal account with cross-chain addresses
  private async createUniversalAccount(
    userInfo: ParticleInfo
  ): Promise<UniversalAccount> {
    const addresses = await this.generateCrossChainAddresses(userInfo);

    return {
      particleUuid: userInfo.uuid,
      socialProfile: {
        email: userInfo.email,
        googleId: userInfo.googleEmail,
        twitterHandle: userInfo.twitterScreenName,
        profileImage: userInfo.avatar,
        displayName: userInfo.name,
        verificationLevel: this.calculateVerificationLevel(userInfo),
      },
      addresses,
      soundmoneyProfile: {
        membershipNftMint: '', // To be initialized
        bezyBalance: [],
        socialTokens: [],
        cloutScore: { total_clout: 0, weekly_clout: 0, daily_clout: 0 },
        streamingBalances: [],
        curatedPlaylists: [],
      },
      recoveryMethods: await this.setupSocialRecovery(userInfo),
      securitySettings: this.getDefaultSecuritySettings(),
    };
  }

  // Generate addresses for all supported chains
  private async generateCrossChainAddresses(
    userInfo: ParticleInfo
  ): Promise<UniversalAccount['addresses']> {
    const solanaAddress = await this.particleAuth.solana.getAddress();
    const evmAddress = await this.particleAuth.evm.getAddress();

    // Generate Bitcoin addresses using deterministic derivation
    const bitcoinAddresses = await this.generateBitcoinAddresses(userInfo.uuid);

    return {
      solana: solanaAddress,
      bitcoin: bitcoinAddresses.taproot, // P2TR address
      ethereum: evmAddress,
      lightning: await this.generateLightningNodeId(userInfo.uuid),
      stacks: await this.generateStacksAddress(evmAddress),
      liquid: bitcoinAddresses.liquid,
    };
  }

  // Social recovery setup
  private async setupSocialRecovery(
    userInfo: ParticleInfo
  ): Promise<RecoveryMethod[]> {
    return [
      {
        type: 'social_oauth',
        provider: 'google',
        identifier: userInfo.googleEmail,
        enabled: !!userInfo.googleEmail,
      },
      {
        type: 'social_oauth',
        provider: 'apple',
        identifier: userInfo.appleEmail,
        enabled: !!userInfo.appleEmail,
      },
      {
        type: 'guardian_network',
        guardians: [], // To be configured by user
        threshold: 2,
        enabled: false,
      },
    ];
  }
}
```

### 2. Account Abstraction for Gasless Transactions

```typescript
export class SoundMoneyAccountAbstraction {
  private particleAA: AccountAbstraction;
  private paymaster: PaymasterService;

  // Execute gasless transactions for social features
  async executeGaslessTransaction(
    transaction: Transaction,
    userAccount: UniversalAccount
  ): Promise<TransactionResult> {
    try {
      // Determine if transaction qualifies for gasless execution
      const isGaslessEligible = await this.checkGaslessEligibility(
        transaction,
        userAccount
      );

      if (isGaslessEligible) {
        // Use paymaster for gas sponsorship
        const sponsoredTx = await this.paymaster.sponsorTransaction({
          transaction,
          userAddress: userAccount.addresses.solana,
          reason: 'social_engagement', // Free gas for social actions
        });

        return await this.particleAA.sendTransaction(sponsoredTx);
      } else {
        // User pays gas normally
        return await this.particleAA.sendTransaction(transaction);
      }

    } catch (error) {
      console.error('Gasless transaction failed:', error);
      throw new TransactionError(`Transaction failed: ${error.message}`);
    }
  }

  // Check if transaction qualifies for gasless execution
  private async checkGaslessEligibility(
    transaction: Transaction,
    userAccount: UniversalAccount
  ): Promise<boolean> {
    const gaslessActions = [
      'engagement_vote',      // Voting on content curation
      'playlist_interaction', // Liking/sharing playlists
      'social_tip_small',     // Tips under $1 equivalent
      'membership_verification', // Verifying social accounts
    ];

    // Check if transaction type is gasless-eligible
    const txType = this.identifyTransactionType(transaction);
    if (!gaslessActions.includes(txType)) {
      return false;
    }

    // Check user's eligibility (membership level, CLOUT score)
    const hasValidMembership = userAccount.soundmoneyProfile.membershipNftMint !== '';
    const hasMinimumClout = userAccount.soundmoneyProfile.cloutScore.total_clout > 100;

    return hasValidMembership && hasMinimumClout;
  }

  // Batch multiple social actions into single transaction
  async batchSocialActions(
    actions: SocialAction[],
    userAccount: UniversalAccount
  ): Promise<TransactionResult> {
    const batchedTransaction = await this.buildBatchTransaction(actions);

    return await this.executeGaslessTransaction(batchedTransaction, userAccount);
  }
}

interface SocialAction {
  type: 'like' | 'share' | 'tip' | 'vote' | 'subscribe';
  target: string;          // Content ID, creator address, etc.
  amount?: number;         // For tips
  metadata?: any;          // Additional action data
}
```

---

## IV. React Native Wallet Implementation

### 1. Main Wallet Component

```tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity
} from 'react-native';
import { useParticleAuth } from './hooks/useParticleAuth';
import { useWormholeBridge } from './hooks/useWormholeBridge';
import { useStreamingBalances } from './hooks/useStreamingBalances';

export const SoundMoneyWallet: React.FC = () => {
  const { account, login, logout, isAuthenticated } = useParticleAuth();
  const { bridgeHistory, initiateBridge } = useWormholeBridge();
  const { streamingBalances, refreshStreams } = useStreamingBalances(account?.addresses.solana);

  const [activeTab, setActiveTab] = useState<'balances' | 'streams' | 'social'>('balances');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refreshStreams(),
      // Refresh other data
    ]);
    setRefreshing(false);
  };

  if (!isAuthenticated) {
    return <AuthenticationFlow onLogin={login} />;
  }

  return (
    <View style={styles.container}>
      {/* Header with Universal Account Info */}
      <WalletHeader account={account} />

      {/* Tab Navigation */}
      <TabNavigation
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {activeTab === 'balances' && (
          <BalancesView
            account={account}
            bridgeHistory={bridgeHistory}
            onBridge={initiateBridge}
          />
        )}

        {activeTab === 'streams' && (
          <StreamingView
            streamingBalances={streamingBalances}
            account={account}
          />
        )}

        {activeTab === 'social' && (
          <SocialProfileView account={account} />
        )}
      </ScrollView>
    </View>
  );
};

// Streaming Balances Component
const StreamingView: React.FC<{
  streamingBalances: StreamingBalance[];
  account: UniversalAccount;
}> = ({ streamingBalances, account }) => {
  return (
    <View style={styles.streamingContainer}>
      <Text style={styles.sectionTitle}>Active Token Streams</Text>

      {streamingBalances.map((stream, index) => (
        <StreamCard key={index} stream={stream} />
      ))}

      <CLOUTScoreCard cloutScore={account.soundmoneyProfile.cloutScore} />

      <PlaylistRewardsSection
        playlists={account.soundmoneyProfile.curatedPlaylists}
      />
    </View>
  );
};

// Individual Stream Card with Real-time Updates
const StreamCard: React.FC<{ stream: StreamingBalance }> = ({ stream }) => {
  const [currentBalance, setCurrentBalance] = useState(stream.totalStreamed);

  useEffect(() => {
    if (!stream.isActive) return;

    const interval = setInterval(() => {
      const elapsed = (Date.now() - stream.startTime) / 1000;
      const newBalance = stream.totalStreamed + (stream.streamRate * elapsed);
      setCurrentBalance(newBalance);
    }, 100); // Update every 100ms for smooth animation

    return () => clearInterval(interval);
  }, [stream]);

  return (
    <View style={styles.streamCard}>
      <View style={styles.streamHeader}>
        <Text style={styles.streamSource}>{stream.streamSource.type}</Text>
        <View style={[
          styles.statusIndicator,
          { backgroundColor: stream.isActive ? '#4CAF50' : '#FF9800' }
        ]} />
      </View>

      <Text style={styles.streamBalance}>
        {currentBalance.toFixed(4)} {getTokenSymbol(stream.tokenMint)}
      </Text>

      <Text style={styles.streamRate}>
        +{stream.streamRate.toFixed(6)}/sec from {stream.streamSource.sourceId}
      </Text>

      {stream.streamSource.platform && (
        <Text style={styles.platformLabel}>{stream.streamSource.platform}</Text>
      )}
    </View>
  );
};
```

### 2. Cross-Chain Balance Management

```tsx
import { useQuery, useSubscription } from '@apollo/client';

// Hook for managing cross-chain balances
export const useMultiChainBalances = (account: UniversalAccount) => {
  const [balances, setBalances] = useState<MultiChainBalances>({});
  const [loading, setLoading] = useState(true);

  // Query balances across all chains
  const { data: solanaBalances } = useQuery(GET_SOLANA_BALANCES, {
    variables: { address: account.addresses.solana },
    pollInterval: 30000, // Poll every 30 seconds
  });

  const { data: ethereumBalances } = useQuery(GET_ETHEREUM_BALANCES, {
    variables: { address: account.addresses.ethereum },
    pollInterval: 30000,
  });

  const { data: bitcoinBalances } = useQuery(GET_BITCOIN_BALANCES, {
    variables: { address: account.addresses.bitcoin },
    pollInterval: 60000, // Bitcoin blocks are slower
  });

  // Real-time subscription for streaming balances
  const { data: streamingData } = useSubscription(STREAMING_BALANCES_SUBSCRIPTION, {
    variables: { userId: account.particleUuid },
  });

  useEffect(() => {
    const aggregatedBalances = {
      solana: processSolanaBalances(solanaBalances),
      ethereum: processEthereumBalances(ethereumBalances),
      bitcoin: processBitcoinBalances(bitcoinBalances),
      streaming: processStreamingBalances(streamingData),
    };

    setBalances(aggregatedBalances);
    setLoading(false);
  }, [solanaBalances, ethereumBalances, bitcoinBalances, streamingData]);

  return { balances, loading, refresh: refetchAllBalances };
};

// Balance display component with cross-chain aggregation
const BalancesView: React.FC<{
  account: UniversalAccount;
  bridgeHistory: BridgeTransaction[];
  onBridge: (params: BridgeParams) => void;
}> = ({ account, bridgeHistory, onBridge }) => {
  const { balances, loading } = useMultiChainBalances(account);
  const [selectedChain, setSelectedChain] = useState('all');

  const totalPortfolioValue = useMemo(() => {
    return Object.values(balances).reduce((total, chainBalances) => {
      return total + chainBalances.reduce((chainTotal, balance) => {
        return chainTotal + (balance.amount * balance.usdPrice);
      }, 0);
    }, 0);
  }, [balances]);

  return (
    <View style={styles.balancesContainer}>
      {/* Portfolio Overview */}
      <PortfolioSummary
        totalValue={totalPortfolioValue}
        change24h={calculatePortfolioChange(balances)}
        bezyBalance={getTotalBezyBalance(balances)}
      />

      {/* Chain Filter */}
      <ChainFilter
        chains={['all', 'solana', 'ethereum', 'bitcoin', 'lightning']}
        selected={selectedChain}
        onSelect={setSelectedChain}
      />

      {/* Balance List */}
      {selectedChain === 'all' ? (
        <AllChainsView balances={balances} />
      ) : (
        <SingleChainView
          chainBalances={balances[selectedChain]}
          chainName={selectedChain}
        />
      )}

      {/* Cross-Chain Actions */}
      <CrossChainActions
        account={account}
        onBridge={onBridge}
        bridgeHistory={bridgeHistory}
      />

      {/* Social Token Holdings */}
      <SocialTokensSection
        socialTokens={account.soundmoneyProfile.socialTokens}
        onViewCreator={(creatorId) => navigateToCreator(creatorId)}
      />
    </View>
  );
};
```

### 3. Social Features Integration

```tsx
// Social profile and engagement features
const SocialProfileView: React.FC<{ account: UniversalAccount }> = ({ account }) => {
  const { engagementHistory, submitEngagement } = useEngagementTracking();
  const { socialConnections, connectPlatform } = useSocialConnections();

  return (
    <ScrollView style={styles.socialContainer}>
      {/* Profile Header */}
      <ProfileHeader
        profile={account.socialProfile}
        cloutScore={account.soundmoneyProfile.cloutScore}
      />

      {/* Platform Connections */}
      <PlatformConnectionsCard
        connections={socialConnections}
        onConnect={connectPlatform}
        supportedPlatforms={['spotify', 'twitch', 'youtube', 'twitter', 'instagram']}
      />

      {/* CLOUT Score Breakdown */}
      <CLOUTAnalytics
        cloutScore={account.soundmoneyProfile.cloutScore}
        engagementHistory={engagementHistory}
      />

      {/* Creator Social Tokens */}
      <CreatorTokensGrid
        socialTokens={account.soundmoneyProfile.socialTokens}
        onTokenAction={(action, tokenId) => handleTokenAction(action, tokenId)}
      />

      {/* Curated Playlists */}
      <CuratedPlaylistsSection
        playlists={account.soundmoneyProfile.curatedPlaylists}
        onPlaylistAction={(action, playlistId) => handlePlaylistAction(action, playlistId)}
      />

      {/* Recent Activity Feed */}
      <ActivityFeed
        activities={engagementHistory}
        onEngagementAction={submitEngagement}
      />
    </ScrollView>
  );
};

// Platform connection component
const PlatformConnectionsCard: React.FC<{
  connections: SocialConnection[];
  onConnect: (platform: string) => Promise<void>;
  supportedPlatforms: string[];
}> = ({ connections, onConnect, supportedPlatforms }) => {
  return (
    <View style={styles.connectionsCard}>
      <Text style={styles.cardTitle}>Connected Platforms</Text>

      {supportedPlatforms.map(platform => {
        const connection = connections.find(c => c.platform === platform);
        const isConnected = !!connection;

        return (
          <PlatformRow
            key={platform}
            platform={platform}
            isConnected={isConnected}
            connection={connection}
            onConnect={() => onConnect(platform)}
            onDisconnect={() => disconnectPlatform(platform)}
          />
        );
      })}
    </View>
  );
};

// Real-time CLOUT score display
const CLOUTScoreCard: React.FC<{ cloutScore: CloutScore }> = ({ cloutScore }) => {
  const [animatedScore, setAnimatedScore] = useState(cloutScore.total_clout);

  useEffect(() => {
    // Animate score changes
    const animation = Animated.timing(
      new Animated.Value(animatedScore),
      {
        toValue: cloutScore.total_clout,
        duration: 1000,
        useNativeDriver: false,
      }
    );

    animation.start();
  }, [cloutScore.total_clout]);

  return (
    <View style={styles.cloutCard}>
      <Text style={styles.cloutTitle}>CLOUT Score</Text>

      <View style={styles.cloutScoreContainer}>
        <Text style={styles.totalClout}>{cloutScore.total_clout.toLocaleString()}</Text>
        <Text style={styles.cloutLabel}>Total</Text>
      </View>

      <View style={styles.cloutBreakdown}>
        <CloutMetric
          label="Daily"
          value={cloutScore.daily_clout}
          color="#4CAF50"
        />
        <CloutMetric
          label="Weekly"
          value={cloutScore.weekly_clout}
          color="#2196F3"
        />
      </View>

      <CLOUTTrendChart
        historicalData={cloutScore.history}
        timeframe="week"
      />
    </View>
  );
};
```

---

## V. SDK and Plugin Architecture

### 1. SoundMoney SDK Core

```typescript
// Main SDK class
export class SoundMoneySDK {
  private particleAuth: ParticleAuthManager;
  private wormholeBridge: WormholeBridge;
  private solanaConnection: Connection;
  private walletAdapter: WalletAdapter;

  constructor(config: SoundMoneyConfig) {
    this.particleAuth = new ParticleAuthManager(config.particle);
    this.wormholeBridge = new WormholeBridge(config.wormhole);
    this.solanaConnection = new Connection(config.solanaRpc);
  }

  // Authentication methods
  async authenticateUser(method: AuthMethod): Promise<UniversalAccount> {
    return await this.particleAuth.socialLogin(method.provider);
  }

  // Balance management
  async getMultiChainBalances(account: UniversalAccount): Promise<MultiChainBalances> {
    const balances = await Promise.all([
      this.getSolanaBalances(account.addresses.solana),
      this.getEthereumBalances(account.addresses.ethereum),
      this.getBitcoinBalances(account.addresses.bitcoin),
    ]);

    return this.aggregateBalances(balances);
  }

  // Streaming balance tracking
  async subscribeToStreams(
    userAddress: string,
    callback: (update: StreamingUpdate) => void
  ): Promise<StreamSubscription> {
    const subscription = new StreamingSubscription({
      userAddress,
      callback,
      chains: ['solana', 'ethereum'],
    });

    await subscription.connect();
    return subscription;
  }

  // Cross-chain operations
  async bridgeTokens(params: BridgeParams): Promise<BridgeTransaction> {
    return await this.wormholeBridge.bridgeBezyToSolana(
      params.amount,
      params.recipientAddress,
      this.walletAdapter
    );
  }

  // Social features
  async submitEngagement(
    engagement: EngagementEvent,
    account: UniversalAccount
  ): Promise<TransactionResult> {
    const transaction = await this.buildEngagementTransaction(engagement);
    return await this.executeTransaction(transaction, account);
  }

  // Plugin management
  async loadPlugin(pluginConfig: PluginConfig): Promise<SoundMoneyPlugin> {
    const plugin = await this.pluginLoader.load(pluginConfig);
    await plugin.initialize(this);
    return plugin;
  }
}

// Plugin interface
export interface SoundMoneyPlugin {
  name: string;
  version: string;
  author: string;

  initialize(sdk: SoundMoneySDK): Promise<void>;
  onAccountChanged?(account: UniversalAccount): Promise<void>;
  onBalanceUpdate?(balances: MultiChainBalances): Promise<void>;
  onStreamingUpdate?(streams: StreamingBalance[]): Promise<void>;

  // Plugin-specific methods
  getCustomActions?(): PluginAction[];
  processCustomTransaction?(tx: CustomTransaction): Promise<TransactionResult>;
}

// Example plugin implementation
export class SpotifyIntegrationPlugin implements SoundMoneyPlugin {
  name = 'Spotify Integration';
  version = '1.0.0';
  author = 'SoundMoney Labs';

  private sdk: SoundMoneySDK;
  private spotifyApi: SpotifyApi;

  async initialize(sdk: SoundMoneySDK): Promise<void> {
    this.sdk = sdk;
    this.spotifyApi = new SpotifyApi({
      clientId: process.env.SPOTIFY_CLIENT_ID,
      redirectUri: 'soundmoney://spotify-auth',
    });
  }

  async onAccountChanged(account: UniversalAccount): Promise<void> {
    if (account.socialProfile.spotifyId) {
      await this.syncSpotifyData(account.socialProfile.spotifyId);
    }
  }

  getCustomActions(): PluginAction[] {
    return [
      {
        id: 'sync-spotify-playlists',
        label: 'Sync Spotify Playlists',
        description: 'Import your Spotify playlists into SoundMoney TCR',
        handler: this.syncPlaylists.bind(this),
      },
      {
        id: 'track-listening-habits',
        label: 'Track Listening Habits',
        description: 'Monitor your listening for CLOUT score calculation',
        handler: this.enableListeningTracking.bind(this),
      },
    ];
  }

  private async syncPlaylists(account: UniversalAccount): Promise<void> {
    const playlists = await this.spotifyApi.getUserPlaylists();

    for (const playlist of playlists) {
      await this.sdk.submitPlaylistToTCR({
        name: playlist.name,
        tracks: playlist.tracks,
        source: 'spotify',
        curatorAddress: account.addresses.solana,
      });
    }
  }
}
```

### 2. Plugin Marketplace

```typescript
// Plugin marketplace and discovery
export class PluginMarketplace {
  private registry: PluginRegistry;
  private installer: PluginInstaller;

  async discoverPlugins(category?: PluginCategory): Promise<PluginListing[]> {
    return await this.registry.search({
      category,
      verified: true,
      minRating: 4.0,
    });
  }

  async installPlugin(
    pluginId: string,
    version: string,
    sdk: SoundMoneySDK
  ): Promise<SoundMoneyPlugin> {
    // Security verification
    await this.verifyPlugin(pluginId, version);

    // Download and initialize
    const plugin = await this.installer.install(pluginId, version);
    await plugin.initialize(sdk);

    return plugin;
  }

  async verifyPlugin(pluginId: string, version: string): Promise<boolean> {
    // Code signing verification
    const signature = await this.registry.getPluginSignature(pluginId, version);
    const isValidSignature = await this.verifyCryptographicSignature(signature);

    // Security audit status
    const auditStatus = await this.registry.getAuditStatus(pluginId, version);
    const isAudited = auditStatus.status === 'passed';

    return isValidSignature && isAudited;
  }
}

// Available plugin categories
export enum PluginCategory {
  SOCIAL_PLATFORMS = 'social-platforms',
  MUSIC_SERVICES = 'music-services',
  DeFi_PROTOCOLS = 'defi-protocols',
  NFT_MARKETPLACES = 'nft-marketplaces',
  ANALYTICS = 'analytics',
  GAMING = 'gaming',
  CREATOR_TOOLS = 'creator-tools',
}

// Plugin listings with metadata
interface PluginListing {
  id: string;
  name: string;
  description: string;
  category: PluginCategory;
  author: string;
  version: string;
  rating: number;
  downloads: number;
  screenshots: string[];
  permissions: Permission[];
  price: TokenAmount;
  isVerified: boolean;
  auditReport?: AuditReport;
}
```

---

## VI. Bitcoin L2 Integration with BTC Connect

### 1. Bitcoin L2 Network Support

```typescript
import { BTCConnect } from '@particle-network/btc-connect';

export class BitcoinL2Manager {
  private btcConnect: BTCConnect;
  private supportedNetworks: BitcoinL2Network[];

  constructor(config: BitcoinConfig) {
    this.btcConnect = new BTCConnect({
      projectId: config.projectId,
      clientKey: config.clientKey,
      network: config.network, // mainnet | testnet
      walletOptions: {
        visible: true,
      },
    });

    this.supportedNetworks = [
      {
        name: 'Lightning Network',
        chainId: 'lightning-mainnet',
        rpcUrl: config.lightningRpc,
        explorer: 'https://1ml.com',
        nativeToken: 'BTC',
        features: ['instant-payments', 'micro-transactions'],
      },
      {
        name: 'Liquid Network',
        chainId: 'liquid-mainnet',
        rpcUrl: config.liquidRpc,
        explorer: 'https://blockstream.info/liquid',
        nativeToken: 'L-BTC',
        features: ['confidential-transactions', 'faster-settlement'],
      },
      {
        name: 'Stacks',
        chainId: 'stacks-mainnet',
        rpcUrl: config.stacksRpc,
        explorer: 'https://explorer.stacks.co',
        nativeToken: 'STX',
        features: ['smart-contracts', 'defi-protocols'],
      },
      {
        name: 'RSK',
        chainId: 'rsk-mainnet',
        rpcUrl: config.rskRpc,
        explorer: 'https://explorer.rsk.co',
        nativeToken: 'RBTC',
        features: ['evm-compatibility', 'merged-mining'],
      },
    ];
  }

  // Connect to Bitcoin L2 networks
  async connectToBitcoinL2(
    networkName: string,
    userAccount: UniversalAccount
  ): Promise<L2Connection> {
    const network = this.supportedNetworks.find(n => n.name === networkName);
    if (!network) {
      throw new Error(`Unsupported Bitcoin L2 network: ${networkName}`);
    }

    const connection = await this.btcConnect.connect({
      chain: network.chainId,
      userAddress: userAccount.addresses.bitcoin,
    });

    return {
      network,
      connection,
      address: await this.generateL2Address(userAccount.addresses.bitcoin, network),
      isConnected: true,
    };
  }

  // Lightning Network integration for micro-payments
  async enableLightningPayments(
    userAccount: UniversalAccount
  ): Promise<LightningWallet> {
    const lightningWallet = await this.btcConnect.lightning.createWallet({
      userAddress: userAccount.addresses.bitcoin,
      capacity: 1000000, // 0.01 BTC capacity
    });

    // Open channel with SoundMoney Lightning node
    await lightningWallet.openChannel({
      nodeId: process.env.SOUNDMONEY_LIGHTNING_NODE,
      amount: 500000, // 0.005 BTC
    });

    return lightningWallet;
  }

  // Stacks smart contract interactions
  async deployStacksContract(
    contractCode: string,
    contractName: string,
    userAccount: UniversalAccount
  ): Promise<ContractDeployment> {
    const stacksConnection = await this.connectToBitcoinL2('Stacks', userAccount);

    const deployment = await stacksConnection.connection.deployContract({
      contractName,
      codeBody: contractCode,
      senderAddress: stacksConnection.address,
    });

    return deployment;
  }
}

// Lightning Network micro-payment implementation
export class LightningMicroPayments {
  private lightningWallet: LightningWallet;
  private paymentChannels: Map<string, PaymentChannel>;

  // Send micro-tip to creator
  async sendMicroTip(
    recipientId: string,
    amount: number, // satoshis
    message?: string
  ): Promise<LightningPayment> {
    const channel = this.paymentChannels.get(recipientId);

    if (!channel) {
      // Open new payment channel
      const newChannel = await this.openPaymentChannel(recipientId, amount * 100);
      this.paymentChannels.set(recipientId, newChannel);
    }

    const payment = await this.lightningWallet.sendPayment({
      destination: recipientId,
      amount,
      memo: message,
    });

    // Update SoundMoney protocol with Lightning payment
    await this.updateSoundMoneyBalance(recipientId, amount, 'lightning_tip');

    return payment;
  }

  // Streaming payments over Lightning
  async startStreamingPayment(
    recipientId: string,
    ratePerSecond: number,
    duration: number
  ): Promise<StreamingPayment> {
    const totalAmount = ratePerSecond * duration;

    const streamingPayment = await this.lightningWallet.createStreamingPayment({
      destination: recipientId,
      ratePerSecond,
      duration,
      totalAmount,
    });

    // Set up periodic updates to SoundMoney protocol
    const updateInterval = setInterval(async () => {
      const currentAmount = await streamingPayment.getCurrentAmount();
      await this.updateSoundMoneyBalance(recipientId, currentAmount, 'lightning_stream');
    }, 1000); // Update every second

    streamingPayment.onComplete(() => {
      clearInterval(updateInterval);
    });

    return streamingPayment;
  }
}
```

### 2. Cross-Layer Liquidity Management

```typescript
// Liquidity management across Bitcoin layers
export class CrossLayerLiquidityManager {
  private lightningPool: LiquidityPool;
  private liquidPool: LiquidityPool;
  private stacksPool: LiquidityPool;
  private wormholeBridge: WormholeBridge;

  // Optimize liquidity across Bitcoin layers
  async optimizeLiquidity(
    userBalances: BitcoinL2Balances,
    targetDistribution: LiquidityDistribution
  ): Promise<LiquidityOptimization> {
    const currentDistribution = this.analyzeLiquidityDistribution(userBalances);
    const rebalancingPlan = this.calculateRebalancing(currentDistribution, targetDistribution);

    const transactions: RebalancingTransaction[] = [];

    for (const move of rebalancingPlan.moves) {
      switch (move.type) {
        case 'lightning-to-mainnet':
          const lightningClose = await this.closeLightningChannel(move.amount);
          transactions.push(lightningClose);
          break;

        case 'mainnet-to-liquid':
          const liquidPeg = await this.pegIntoLiquid(move.amount);
          transactions.push(liquidPeg);
          break;

        case 'stacks-to-solana':
          const crossChainBridge = await this.bridgeStacksToSolana(move.amount);
          transactions.push(crossChainBridge);
          break;
      }
    }

    return {
      plan: rebalancingPlan,
      transactions,
      estimatedCost: this.calculateRebalancingCost(transactions),
      estimatedTime: this.calculateRebalancingTime(transactions),
    };
  }

  // Automatic yield farming across Bitcoin L2s
  async enableCrossLayerYieldFarming(
    userAccount: UniversalAccount,
    strategy: YieldStrategy
  ): Promise<YieldFarmingSetup> {
    const opportunities = await this.scanYieldOpportunities();
    const optimalPools = this.selectOptimalYieldPools(opportunities, strategy);

    const farmingSetup: YieldFarmingSetup = {
      pools: [],
      totalApy: 0,
      riskScore: 0,
    };

    for (const pool of optimalPools) {
      const allocation = await this.calculateOptimalAllocation(pool, userAccount);

      if (allocation.amount > 0) {
        await this.enterYieldPool(pool, allocation.amount, userAccount);
        farmingSetup.pools.push({
          poolId: pool.id,
          network: pool.network,
          allocation: allocation.amount,
          apy: pool.apy,
          risk: pool.riskLevel,
        });
      }
    }

    farmingSetup.totalApy = this.calculateWeightedApy(farmingSetup.pools);
    farmingSetup.riskScore = this.calculatePortfolioRisk(farmingSetup.pools);

    return farmingSetup;
  }

  // Emergency exit strategy for cross-layer positions
  async executeCrossLayerExit(
    userAccount: UniversalAccount,
    exitStrategy: ExitStrategy = 'conservative'
  ): Promise<ExitExecution> {
    const allPositions = await this.getAllUserPositions(userAccount);
    const exitPlan = this.createExitPlan(allPositions, exitStrategy);

    const exitTransactions: ExitTransaction[] = [];

    // Prioritize liquid positions first
    const sortedPositions = exitPlan.positions.sort((a, b) => a.liquidityRank - b.liquidityRank);

    for (const position of sortedPositions) {
      try {
        const exitTx = await this.exitPosition(position, userAccount);
        exitTransactions.push(exitTx);

        if (exitStrategy === 'fast' && exitTransactions.length > 3) {
          // For fast exits, process first few positions in parallel
          break;
        }
      } catch (error) {
        console.error(`Failed to exit position ${position.id}:`, error);
        // Continue with other positions
      }
    }

    return {
      exitPlan,
      transactions: exitTransactions,
      totalRecovered: exitTransactions.reduce((sum, tx) => sum + tx.amount, 0),
      timeToComplete: this.estimateExitTime(exitTransactions),
    };
  }
}
```

---

## VII. Implementation Roadmap

### Phase 1: Core Infrastructure (Weeks 1-6)
1. **Particle Network Integration**
   - Social authentication setup
   - Universal account creation
   - Cross-chain address generation
   - Account abstraction implementation

2. **Wormhole Bridge Integration**
   - Cross-chain token bridging
   - VAA handling and verification
   - Cross-chain message passing
   - Bridge transaction monitoring

### Phase 2: Wallet Development (Weeks 7-12)
1. **React Native App**
   - Authentication flow
   - Multi-chain balance display
   - Streaming balance visualization
   - Social profile integration

2. **Core Features**
   - Real-time balance updates
   - Cross-chain transaction history
   - Social platform connections
   - CLOUT score tracking

### Phase 3: SDK & Plugin System (Weeks 13-18)
1. **SDK Development**
   - Core SDK architecture
   - Plugin interface design
   - Marketplace integration
   - Security verification system

2. **Initial Plugins**
   - Spotify integration
   - Twitch streaming plugin
   - YouTube analytics plugin
   - Discord community plugin

### Phase 4: Bitcoin L2 Integration (Weeks 19-24)
1. **BTC Connect Implementation**
   - Lightning Network integration
   - Liquid Network support
   - Stacks smart contracts
   - RSK compatibility

2. **Cross-Layer Features**
   - Liquidity optimization
   - Yield farming automation
   - Emergency exit strategies
   - Risk management tools

### Phase 5: Advanced Features (Weeks 25-30)
1. **AI-Enhanced Features**
   - Predictive liquidity management
   - Automated rebalancing
   - Smart contract interactions
   - Risk assessment algorithms

2. **Enterprise Features**
   - Multi-signature support
   - Institutional custody
   - Compliance reporting
   - Advanced analytics

---

## VIII. Key Benefits & Innovations

1. **Universal Identity**: Single account across all chains and platforms
2. **Gasless Social Actions**: Account abstraction enables free micro-interactions
3. **Real-Time Streaming**: Live token balance updates for creator economy
4. **Cross-Chain Liquidity**: Seamless value transfer between Bitcoin L2s and Solana
5. **Social Recovery**: Multiple recovery methods using social connections
6. **Plugin Ecosystem**: Extensible architecture for third-party integrations
7. **AI-Enhanced UX**: Smart recommendations and automated optimizations

This comprehensive wallet architecture creates a unified experience for users across the entire SoundMoney ecosystem, bridging traditional social platforms with cutting-edge blockchain technology through intuitive mobile interfaces and powerful developer tools.