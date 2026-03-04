/**
 * Universal Tipping Service
 * Chain-agnostic tipping system for streamers
 * Supports ETH, SOL, USDC, and other native tokens across all chains
 * No bridging required - payments flow directly to streamer's unified account
 */

export interface TipToken {
  chain: 'solana' | 'ethereum' | 'polygon' | 'optimism' | 'arbitrum' | 'base';
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  nativeToken: boolean; // ETH, SOL, MATIC, etc.
  logoURI?: string;
  exchangeRate: number; // To USD
}

export interface TipAmount {
  currency: 'usd' | 'token';
  amount: number;
  token?: TipToken;
}

export interface Tip {
  id: string;
  tipper: {
    address: string;
    chain: string;
    displayName?: string;
  };
  streamer: {
    address: string;
    displayName: string;
  };
  amount: {
    token: TipToken;
    quantity: number;
    usdValue: number;
  };
  message?: string;
  timestamp: number;
  transactionHash?: string;
  status: 'pending' | 'confirmed' | 'failed';
  streamEventId?: string; // Link to live event
}

export interface TipperProfile {
  address: string;
  chain: string;
  displayName: string;
  avatar?: string;
  totalTipped: number;
  totalTipsCount: number;
  favoriteStreamers: string[];
}

export interface StreamerTippingStats {
  address: string;
  displayName: string;
  totalTipsReceived: number;
  totalUSDValue: number;
  tipCount: number;
  avgTipAmount: number;
  topTippers: Array<{
    address: string;
    displayName: string;
    totalTipped: number;
  }>;
  tokenBreakdown: Array<{
    token: TipToken;
    totalReceived: number;
    usdValue: number;
    tipCount: number;
  }>;
}

export interface SubscriptionTier {
  id: string;
  name: string;
  price: number;
  currency: 'usd' | 'token';
  token?: TipToken;
  features: string[];
  billingPeriod: 'monthly' | 'yearly';
  description: string;
}

export interface Subscription {
  id: string;
  subscriber: string;
  streamer: string;
  tier: SubscriptionTier;
  startDate: number;
  renewalDate: number;
  status: 'active' | 'cancelled' | 'expired';
  chain: string;
}

class UniversalTippingService {
  private supportedTokens: Map<string, TipToken[]> = new Map();
  private tipHistory: Tip[] = [];
  private streamerStats: Map<string, StreamerTippingStats> = new Map();
  private subscriptions: Subscription[] = [];
  private webhookListeners: Map<string, Function[]> = new Map();

  constructor() {
    this.initializeSupportedTokens();
    console.log('✅ Universal Tipping Service initialized');
  }

  /**
   * Initialize supported tokens across chains
   */
  private initializeSupportedTokens(): void {
    // Solana tokens
    const solanaTokens: TipToken[] = [
      {
        chain: 'solana',
        symbol: 'SOL',
        name: 'Solana',
        address: 'So11111111111111111111111111111111111111112',
        decimals: 9,
        nativeToken: true,
        exchangeRate: 140, // Example price
      },
      {
        chain: 'solana',
        symbol: 'USDC',
        name: 'USD Coin',
        address: 'EPjFWaFsfzccjV3DDL69PruGvsumP9ifqduynEW8v2D',
        decimals: 6,
        nativeToken: false,
        exchangeRate: 1,
      },
    ];

    // Ethereum tokens
    const ethereumTokens: TipToken[] = [
      {
        chain: 'ethereum',
        symbol: 'ETH',
        name: 'Ethereum',
        address: '0x0000000000000000000000000000000000000000',
        decimals: 18,
        nativeToken: true,
        exchangeRate: 2500,
      },
      {
        chain: 'ethereum',
        symbol: 'USDC',
        name: 'USD Coin',
        address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
        decimals: 6,
        nativeToken: false,
        exchangeRate: 1,
      },
    ];

    // Polygon tokens
    const polygonTokens: TipToken[] = [
      {
        chain: 'polygon',
        symbol: 'MATIC',
        name: 'Polygon',
        address: '0x0000000000000000000000000000000000000000',
        decimals: 18,
        nativeToken: true,
        exchangeRate: 0.85,
      },
      {
        chain: 'polygon',
        symbol: 'USDC',
        name: 'USD Coin',
        address: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
        decimals: 6,
        nativeToken: false,
        exchangeRate: 1,
      },
    ];

    this.supportedTokens.set('solana', solanaTokens);
    this.supportedTokens.set('ethereum', ethereumTokens);
    this.supportedTokens.set('polygon', polygonTokens);

    console.log('📦 Supported tokens configured');
  }

  /**
   * Get supported tokens for a chain
   */
  getSupportedTokens(chain: string): TipToken[] {
    return this.supportedTokens.get(chain) || [];
  }

  /**
   * Get all supported tokens across all chains
   */
  getAllSupportedTokens(): TipToken[] {
    const allTokens: TipToken[] = [];
    this.supportedTokens.forEach((tokens) => {
      allTokens.push(...tokens);
    });
    return allTokens;
  }

  /**
   * Send a tip from tipper to streamer
   */
  async sendTip(
    tipper: {
      address: string;
      chain: string;
      displayName?: string;
    },
    streamer: {
      address: string;
      displayName: string;
    },
    token: TipToken,
    quantity: number,
    message?: string,
    streamEventId?: string
  ): Promise<Tip> {
    try {
      console.log(`💝 Processing tip: ${quantity} ${token.symbol} → ${streamer.displayName}`);

      const tip: Tip = {
        id: `tip-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        tipper,
        streamer,
        amount: {
          token,
          quantity,
          usdValue: quantity * token.exchangeRate,
        },
        message,
        timestamp: Date.now(),
        status: 'pending',
        streamEventId,
      };

      // Add to history
      this.tipHistory.push(tip);

      // Update streamer stats
      this.updateStreamerStats(streamer.address, tip);

      // Notify listeners
      this.notifyWebhookListeners('tip_received', tip);

      console.log('✅ Tip recorded:', tip.id);

      return tip;
    } catch (error) {
      console.error('❌ Error sending tip:', error);
      throw error;
    }
  }

  /**
   * Confirm tip transaction on-chain
   */
  async confirmTip(
    tipId: string,
    transactionHash: string,
    chain: string
  ): Promise<Tip | null> {
    try {
      const tip = this.tipHistory.find((t) => t.id === tipId);

      if (!tip) {
        console.error('❌ Tip not found:', tipId);
        return null;
      }

      tip.transactionHash = transactionHash;
      tip.status = 'confirmed';

      console.log(`✅ Tip confirmed: ${transactionHash}`);

      // Notify listeners
      this.notifyWebhookListeners('tip_confirmed', tip);

      return tip;
    } catch (error) {
      console.error('❌ Error confirming tip:', error);
      throw error;
    }
  }

  /**
   * Get tips for a streamer
   */
  getStreamerTips(streamerAddress: string, limit: number = 50): Tip[] {
    return this.tipHistory
      .filter((t) => t.streamer.address.toLowerCase() === streamerAddress.toLowerCase())
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  /**
   * Get tips from a tipper
   */
  getTipperHistory(tipperAddress: string, limit: number = 50): Tip[] {
    return this.tipHistory
      .filter((t) => t.tipper.address.toLowerCase() === tipperAddress.toLowerCase())
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  /**
   * Get tips for a specific stream event
   */
  getStreamEventTips(streamEventId: string): Tip[] {
    return this.tipHistory.filter((t) => t.streamEventId === streamEventId);
  }

  /**
   * Update streamer statistics
   */
  private updateStreamerStats(streamerAddress: string, tip: Tip): void {
    const address = streamerAddress.toLowerCase();

    let stats = this.streamerStats.get(address);

    if (!stats) {
      stats = {
        address: streamerAddress,
        displayName: tip.streamer.displayName,
        totalTipsReceived: 0,
        totalUSDValue: 0,
        tipCount: 0,
        avgTipAmount: 0,
        topTippers: [],
        tokenBreakdown: [],
      };
    }

    // Update totals
    stats.totalTipsReceived += tip.amount.quantity;
    stats.totalUSDValue += tip.amount.usdValue;
    stats.tipCount += 1;
    stats.avgTipAmount = stats.totalUSDValue / stats.tipCount;

    // Update top tippers
    const topTipper = stats.topTippers.find(
      (t) => t.address.toLowerCase() === tip.tipper.address.toLowerCase()
    );

    if (topTipper) {
      topTipper.totalTipped += tip.amount.usdValue;
    } else {
      stats.topTippers.push({
        address: tip.tipper.address,
        displayName: tip.tipper.displayName || tip.tipper.address.slice(0, 6),
        totalTipped: tip.amount.usdValue,
      });
    }

    // Sort top tippers
    stats.topTippers.sort((a, b) => b.totalTipped - a.totalTipped);

    // Update token breakdown
    const tokenBredown = stats.tokenBreakdown.find(
      (t) => t.token.address === tip.amount.token.address
    );

    if (tokenBredown) {
      tokenBredown.totalReceived += tip.amount.quantity;
      tokenBredown.usdValue += tip.amount.usdValue;
      tokenBredown.tipCount += 1;
    } else {
      stats.tokenBreakdown.push({
        token: tip.amount.token,
        totalReceived: tip.amount.quantity,
        usdValue: tip.amount.usdValue,
        tipCount: 1,
      });
    }

    this.streamerStats.set(address, stats);
  }

  /**
   * Get streamer statistics
   */
  getStreamerStats(streamerAddress: string): StreamerTippingStats | null {
    return this.streamerStats.get(streamerAddress.toLowerCase()) || null;
  }

  /**
   * Create subscription tier
   */
  createSubscriptionTier(
    streamerId: string,
    tier: Omit<SubscriptionTier, 'id'>
  ): SubscriptionTier {
    const subscriptionTier: SubscriptionTier = {
      id: `tier-${Date.now()}`,
      ...tier,
    };

    console.log(`✅ Subscription tier created: ${subscriptionTier.name}`);

    return subscriptionTier;
  }

  /**
   * Subscribe to tier
   */
  async subscribeToTier(
    subscriber: string,
    streamer: string,
    tier: SubscriptionTier,
    chain: string
  ): Promise<Subscription> {
    try {
      console.log(`📅 Processing subscription: ${subscriber} → ${streamer}`);

      const now = Date.now();
      const renewalDate =
        tier.billingPeriod === 'monthly'
          ? now + 30 * 24 * 60 * 60 * 1000
          : now + 365 * 24 * 60 * 60 * 1000;

      const subscription: Subscription = {
        id: `sub-${Date.now()}`,
        subscriber,
        streamer,
        tier,
        startDate: now,
        renewalDate,
        status: 'active',
        chain,
      };

      this.subscriptions.push(subscription);

      console.log('✅ Subscription created:', subscription.id);

      // Notify listeners
      this.notifyWebhookListeners('subscription_started', subscription);

      return subscription;
    } catch (error) {
      console.error('❌ Error creating subscription:', error);
      throw error;
    }
  }

  /**
   * Cancel subscription
   */
  cancelSubscription(subscriptionId: string): boolean {
    const subscription = this.subscriptions.find((s) => s.id === subscriptionId);

    if (!subscription) {
      return false;
    }

    subscription.status = 'cancelled';

    console.log('✅ Subscription cancelled:', subscriptionId);

    // Notify listeners
    this.notifyWebhookListeners('subscription_cancelled', subscription);

    return true;
  }

  /**
   * Get active subscriptions for streamer
   */
  getStreamerSubscriptions(streamerAddress: string): Subscription[] {
    return this.subscriptions.filter(
      (s) =>
        s.streamer.toLowerCase() === streamerAddress.toLowerCase() &&
        s.status === 'active'
    );
  }

  /**
   * Get subscriber's subscriptions
   */
  getSubscriberSubscriptions(subscriberAddress: string): Subscription[] {
    return this.subscriptions.filter(
      (s) =>
        s.subscriber.toLowerCase() === subscriberAddress.toLowerCase() &&
        s.status === 'active'
    );
  }

  /**
   * Calculate streamer earnings by token
   */
  calculateEarningsByToken(
    streamerAddress: string
  ): Array<{
    token: TipToken;
    quantity: number;
    usdValue: number;
  }> {
    const stats = this.getStreamerStats(streamerAddress);

    if (!stats) {
      return [];
    }

    return stats.tokenBreakdown;
  }

  /**
   * Get unified account earnings (all chains)
   */
  getUnifiedEarnings(streamerAddress: string): {
    totalUSD: number;
    byChain: Array<{
      chain: string;
      usdValue: number;
      tokens: Array<{
        symbol: string;
        quantity: number;
        usdValue: number;
      }>;
    }>;
  } {
    const tips = this.getStreamerTips(streamerAddress, 10000);

    const byChain = new Map<
      string,
      Map<string, { quantity: number; usdValue: number }>
    >();

    let totalUSD = 0;

    tips.forEach((tip) => {
      if (!byChain.has(tip.tipper.chain)) {
        byChain.set(tip.tipper.chain, new Map());
      }

      const chainTokens = byChain.get(tip.tipper.chain)!;
      const tokenKey = tip.amount.token.symbol;

      const current = chainTokens.get(tokenKey) || {
        quantity: 0,
        usdValue: 0,
      };

      current.quantity += tip.amount.quantity;
      current.usdValue += tip.amount.usdValue;

      chainTokens.set(tokenKey, current);
      totalUSD += tip.amount.usdValue;
    });

    const result = Array.from(byChain.entries()).map(([chain, tokens]) => ({
      chain,
      usdValue: Array.from(tokens.values()).reduce((sum, t) => sum + t.usdValue, 0),
      tokens: Array.from(tokens.entries()).map(([symbol, data]) => ({
        symbol,
        quantity: data.quantity,
        usdValue: data.usdValue,
      })),
    }));

    return {
      totalUSD,
      byChain: result,
    };
  }

  /**
   * Register webhook listener
   */
  onWebhook(event: string, callback: Function): string {
    const listenerId = `listener-${Date.now()}`;

    if (!this.webhookListeners.has(event)) {
      this.webhookListeners.set(event, []);
    }

    this.webhookListeners.get(event)!.push(callback);

    return listenerId;
  }

  /**
   * Remove webhook listener
   */
  removeWebhookListener(event: string, listenerId: string): void {
    const listeners = this.webhookListeners.get(event);

    if (listeners) {
      const index = listeners.findIndex((l) => l.toString().includes(listenerId));

      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * Notify webhook listeners
   */
  private notifyWebhookListeners(event: string, data: any): void {
    const listeners = this.webhookListeners.get(event) || [];

    listeners.forEach((callback) => {
      try {
        callback(data);
      } catch (error) {
        console.error(`❌ Error in webhook listener for ${event}:`, error);
      }
    });
  }

  /**
   * Get tip statistics for display
   */
  getTipStatistics(streamerAddress: string): {
    totalEarnings: number;
    totalTips: number;
    avgTipSize: number;
    topToken: { symbol: string; amount: number } | null;
    topTipper: { name: string; amount: number } | null;
  } {
    const stats = this.getStreamerStats(streamerAddress);

    if (!stats) {
      return {
        totalEarnings: 0,
        totalTips: 0,
        avgTipSize: 0,
        topToken: null,
        topTipper: null,
      };
    }

    const topToken =
      stats.tokenBreakdown.length > 0
        ? {
            symbol: stats.tokenBreakdown[0].token.symbol,
            amount: stats.tokenBreakdown[0].usdValue,
          }
        : null;

    const topTipper =
      stats.topTippers.length > 0
        ? {
            name: stats.topTippers[0].displayName,
            amount: stats.topTippers[0].totalTipped,
          }
        : null;

    return {
      totalEarnings: stats.totalUSDValue,
      totalTips: stats.tipCount,
      avgTipSize: stats.avgTipAmount,
      topToken,
      topTipper,
    };
  }
}

export default new UniversalTippingService();
