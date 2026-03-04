/**
 * useUniversalTipping Hook
 * React state management for cross-chain tipping system
 * Handles token selection, tip sending, and earnings tracking
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import universalTippingService, {
  TipToken,
  Tip,
  StreamerTippingStats,
  SubscriptionTier,
  Subscription,
} from '../services/universalTippingService';

export interface UniversalTippingState {
  // Token management
  supportedTokens: TipToken[];
  selectedToken: TipToken | null;
  selectedChain: 'solana' | 'ethereum' | 'polygon' | 'optimism' | 'arbitrum' | 'base' | null;

  // Tip amounts and preview
  tipAmount: string;
  tipAmountUSD: number;
  tipMessage: string;

  // Tip history
  streamerTips: Tip[];
  tipperHistory: Tip[];
  streamEventTips: Tip[];

  // Streamer stats
  streamerStats: StreamerTippingStats | null;
  unifiedEarnings: Map<string, number>; // Chain => USD amount

  // Subscriptions
  subscriptionTiers: SubscriptionTier[];
  activeSubscriptions: Subscription[];

  // UI state
  loading: boolean;
  error: string | null;
  success: string | null;
  isSending: boolean;
  lastTipId?: string;

  // Validation
  isValidTip: boolean;
  estimatedFee: number; // In USD
}

export interface UniversalTippingActions {
  // Setup
  initializeService: () => void;
  setSelectedChain: (chain: 'solana' | 'ethereum' | 'polygon' | 'optimism' | 'arbitrum' | 'base') => void;
  setSelectedToken: (token: TipToken) => void;

  // Tip management
  setTipAmount: (amount: string) => void;
  setTipMessage: (message: string) => void;
  validateTip: () => boolean;

  // Send tip
  sendTip: (streamerAddress: string, streamEventId?: string) => Promise<Tip | null>;
  confirmTip: (tipId: string, transactionHash: string, chain: string) => Promise<Tip | null>;

  // Fetch data
  fetchStreamerTips: (streamerAddress: string) => Promise<void>;
  fetchTipperHistory: (tipperAddress: string) => Promise<void>;
  fetchStreamEventTips: (streamEventId: string) => Promise<void>;
  fetchStreamerStats: (streamerAddress: string) => Promise<void>;
  fetchUnifiedEarnings: (streamerAddress: string) => Promise<void>;

  // Subscriptions
  fetchSubscriptionTiers: (streamerAddress: string) => Promise<void>;
  createSubscriptionTier: (streamerId: string, tier: SubscriptionTier) => Promise<void>;
  subscribeToTier: (subscriber: string, streamer: string, tier: SubscriptionTier, chain: string) => Promise<Subscription | null>;

  // Utilities
  clearError: () => void;
  clearSuccess: () => void;
  reset: () => void;

  // Webhook listeners
  onTipReceived: (callback: (tip: Tip) => void) => string;
  onTipConfirmed: (callback: (tip: Tip) => void) => string;
  onSubscriptionStarted: (callback: (sub: Subscription) => void) => string;
}

export function useUniversalTipping(userAddress?: string): [UniversalTippingState, UniversalTippingActions] {
  // Token management
  const [supportedTokens, setSupportedTokens] = useState<TipToken[]>([]);
  const [selectedToken, setSelectedToken] = useState<TipToken | null>(null);
  const [selectedChain, setSelectedChain] = useState<'solana' | 'ethereum' | 'polygon' | 'optimism' | 'arbitrum' | 'base' | null>('solana');

  // Tip amounts
  const [tipAmount, setTipAmount] = useState<string>('');
  const [tipAmountUSD, setTipAmountUSD] = useState<number>(0);
  const [tipMessage, setTipMessage] = useState<string>('');

  // Tip history
  const [streamerTips, setStreamerTips] = useState<Tip[]>([]);
  const [tipperHistory, setTipperHistory] = useState<Tip[]>([]);
  const [streamEventTips, setStreamEventTips] = useState<Tip[]>([]);

  // Streamer stats
  const [streamerStats, setStreamerStats] = useState<StreamerTippingStats | null>(null);
  const [unifiedEarnings, setUnifiedEarnings] = useState<Map<string, number>>(new Map());

  // Subscriptions
  const [subscriptionTiers, setSubscriptionTiers] = useState<SubscriptionTier[]>([]);
  const [activeSubscriptions, setActiveSubscriptions] = useState<Subscription[]>([]);

  // UI state
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [lastTipId, setLastTipId] = useState<string>();

  // Validation
  const [isValidTip, setIsValidTip] = useState<boolean>(false);
  const [estimatedFee, setEstimatedFee] = useState<number>(0);

  // Refs for intervals and webhooks
  const priceUpdateIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const webhookListenersRef = useRef<Map<string, (data: any) => void>>(new Map());

  /**
   * Initialize service and load supported tokens
   */
  const initializeService = useCallback(() => {
    try {
      universalTippingService.initializeTokens();
      const tokens = universalTippingService.getSupportedTokens();
      setSupportedTokens(tokens);

      // Set default token (SOL)
      const solToken = tokens.find(t => t.symbol === 'SOL' && t.chain === 'solana');
      if (solToken) {
        setSelectedToken(solToken);
      }

      console.log('✅ Universal tipping service initialized');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to initialize';
      setError(errorMessage);
    }
  }, []);

  /**
   * Set selected chain
   */
  const handleSetSelectedChain = useCallback((chain: 'solana' | 'ethereum' | 'polygon' | 'optimism' | 'arbitrum' | 'base') => {
    setSelectedChain(chain);
    setError(null);

    // Auto-select a token from this chain
    const chainTokens = supportedTokens.filter(t => t.chain === chain);
    if (chainTokens.length > 0) {
      setSelectedToken(chainTokens[0]);
    }
  }, [supportedTokens]);

  /**
   * Set selected token
   */
  const handleSetSelectedToken = useCallback((token: TipToken) => {
    setSelectedToken(token);
    setSelectedChain(token.chain);
    setError(null);
  }, []);

  /**
   * Set tip amount and calculate USD value
   */
  const handleSetTipAmount = useCallback((amount: string) => {
    setTipAmount(amount);

    if (selectedToken && amount) {
      const numAmount = parseFloat(amount);
      if (!isNaN(numAmount)) {
        const usdValue = numAmount * selectedToken.exchangeRate;
        setTipAmountUSD(usdValue);

        // Estimate fee (0.5% transaction fee)
        const fee = usdValue * 0.005;
        setEstimatedFee(fee);
      }
    } else {
      setTipAmountUSD(0);
      setEstimatedFee(0);
    }
  }, [selectedToken]);

  /**
   * Set tip message
   */
  const handleSetTipMessage = useCallback((message: string) => {
    setTipMessage(message.slice(0, 280)); // Limit to 280 chars
  }, []);

  /**
   * Validate tip before sending
   */
  const validateTip = useCallback((): boolean => {
    if (!selectedToken) {
      setError('Please select a token');
      setIsValidTip(false);
      return false;
    }

    if (!tipAmount || parseFloat(tipAmount) <= 0) {
      setError('Please enter a valid tip amount');
      setIsValidTip(false);
      return false;
    }

    const minTip = 1; // $1 minimum
    if (tipAmountUSD < minTip) {
      setError(`Minimum tip is $${minTip}`);
      setIsValidTip(false);
      return false;
    }

    setError(null);
    setIsValidTip(true);
    return true;
  }, [selectedToken, tipAmount, tipAmountUSD]);

  /**
   * Send tip to streamer
   */
  const handleSendTip = useCallback(
    async (streamerAddress: string, streamEventId?: string): Promise<Tip | null> => {
      if (!validateTip() || !selectedToken) {
        return null;
      }

      if (!userAddress) {
        setError('Please connect your wallet');
        return null;
      }

      try {
        setIsSending(true);
        setError(null);

        const tip = await universalTippingService.sendTip(
          userAddress,
          streamerAddress,
          selectedToken,
          parseFloat(tipAmount),
          tipMessage || undefined,
          streamEventId
        );

        setLastTipId(tip.id);
        setSuccess(`Tip sent! Waiting for confirmation...`);

        // Reset form
        setTipAmount('');
        setTipMessage('');
        setTipAmountUSD(0);

        return tip;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to send tip';
        setError(errorMessage);
        return null;
      } finally {
        setIsSending(false);
      }
    },
    [validateTip, selectedToken, userAddress, tipAmount, tipMessage]
  );

  /**
   * Confirm tip after transaction
   */
  const handleConfirmTip = useCallback(
    async (tipId: string, transactionHash: string, chain: string): Promise<Tip | null> => {
      try {
        const confirmedTip = await universalTippingService.confirmTip(tipId, transactionHash, chain);
        setSuccess('Tip confirmed!');
        return confirmedTip;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to confirm tip';
        setError(errorMessage);
        return null;
      }
    },
    []
  );

  /**
   * Fetch streamer tips
   */
  const handleFetchStreamerTips = useCallback(async (streamerAddress: string) => {
    try {
      setLoading(true);
      const tips = universalTippingService.getStreamerTips(streamerAddress, 50);
      setStreamerTips(tips);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch tips';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch tipper history
   */
  const handleFetchTipperHistory = useCallback(async (tipperAddress: string) => {
    try {
      setLoading(true);
      const history = universalTippingService.getTipperHistory(tipperAddress, 50);
      setTipperHistory(history);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch history';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch stream event tips
   */
  const handleFetchStreamEventTips = useCallback(async (streamEventId: string) => {
    try {
      const tips = universalTippingService.getStreamEventTips(streamEventId);
      setStreamEventTips(tips);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch event tips';
      setError(errorMessage);
    }
  }, []);

  /**
   * Fetch streamer statistics
   */
  const handleFetchStreamerStats = useCallback(async (streamerAddress: string) => {
    try {
      setLoading(true);
      const stats = universalTippingService.getTipStatistics(streamerAddress);
      setStreamerStats(stats);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch stats';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch unified earnings
   */
  const handleFetchUnifiedEarnings = useCallback(async (streamerAddress: string) => {
    try {
      const earnings = universalTippingService.getUnifiedEarnings(streamerAddress);
      setUnifiedEarnings(earnings);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch earnings';
      setError(errorMessage);
    }
  }, []);

  /**
   * Fetch subscription tiers
   */
  const handleFetchSubscriptionTiers = useCallback(async (streamerAddress: string) => {
    try {
      const tiers = universalTippingService.getSubscriptionTiers(streamerAddress);
      setSubscriptionTiers(tiers);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch tiers';
      setError(errorMessage);
    }
  }, []);

  /**
   * Create subscription tier
   */
  const handleCreateSubscriptionTier = useCallback(
    async (streamerId: string, tier: SubscriptionTier) => {
      try {
        setLoading(true);
        universalTippingService.createSubscriptionTier(streamerId, tier);
        const tiers = universalTippingService.getSubscriptionTiers(streamerId);
        setSubscriptionTiers(tiers);
        setSuccess('Subscription tier created!');
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to create tier';
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  /**
   * Subscribe to tier
   */
  const handleSubscribeToTier = useCallback(
    async (subscriber: string, streamer: string, tier: SubscriptionTier, chain: string): Promise<Subscription | null> => {
      try {
        setLoading(true);
        const subscription = await universalTippingService.subscribeToTier(subscriber, streamer, tier, chain);
        setSuccess('Subscription activated!');
        return subscription;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to subscribe';
        setError(errorMessage);
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Clear success
   */
  const clearSuccess = useCallback(() => {
    setSuccess(null);
  }, []);

  /**
   * Reset state
   */
  const reset = useCallback(() => {
    setTipAmount('');
    setTipMessage('');
    setTipAmountUSD(0);
    setEstimatedFee(0);
    setError(null);
    setSuccess(null);
    setIsValidTip(false);
  }, []);

  /**
   * Register webhook listener
   */
  const handleOnTipReceived = useCallback((callback: (tip: Tip) => void): string => {
    const listenerId = universalTippingService.onWebhook('tip_received', callback);
    webhookListenersRef.current?.set(listenerId, callback);
    return listenerId;
  }, []);

  /**
   * Register tip confirmed listener
   */
  const handleOnTipConfirmed = useCallback((callback: (tip: Tip) => void): string => {
    const listenerId = universalTippingService.onWebhook('tip_confirmed', callback);
    webhookListenersRef.current?.set(listenerId, callback);
    return listenerId;
  }, []);

  /**
   * Register subscription started listener
   */
  const handleOnSubscriptionStarted = useCallback((callback: (sub: Subscription) => void): string => {
    const listenerId = universalTippingService.onWebhook('subscription_started', callback);
    webhookListenersRef.current?.set(listenerId, callback);
    return listenerId;
  }, []);

  /**
   * Initialize on mount
   */
  useEffect(() => {
    initializeService();
  }, [initializeService]);

  /**
   * Update prices every 60 seconds
   */
  useEffect(() => {
    if (priceUpdateIntervalRef.current) {
      clearInterval(priceUpdateIntervalRef.current);
    }

    priceUpdateIntervalRef.current = setInterval(() => {
      const tokens = universalTippingService.getSupportedTokens();
      setSupportedTokens(tokens);

      // Recalculate USD value with new rates
      if (selectedToken && tipAmount) {
        const updated = tokens.find(t => t.address === selectedToken.address);
        if (updated) {
          setSelectedToken(updated);
          const numAmount = parseFloat(tipAmount);
          const usdValue = numAmount * updated.exchangeRate;
          setTipAmountUSD(usdValue);
        }
      }
    }, 60000); // Update every 60 seconds

    return () => {
      if (priceUpdateIntervalRef.current) {
        clearInterval(priceUpdateIntervalRef.current);
      }
    };
  }, [selectedToken, tipAmount]);

  const state: UniversalTippingState = {
    supportedTokens,
    selectedToken,
    selectedChain,
    tipAmount,
    tipAmountUSD,
    tipMessage,
    streamerTips,
    tipperHistory,
    streamEventTips,
    streamerStats,
    unifiedEarnings,
    subscriptionTiers,
    activeSubscriptions,
    loading,
    error,
    success,
    isSending,
    lastTipId,
    isValidTip,
    estimatedFee,
  };

  const actions: UniversalTippingActions = {
    initializeService,
    setSelectedChain: handleSetSelectedChain,
    setSelectedToken: handleSetSelectedToken,
    setTipAmount: handleSetTipAmount,
    setTipMessage: handleSetTipMessage,
    validateTip,
    sendTip: handleSendTip,
    confirmTip: handleConfirmTip,
    fetchStreamerTips: handleFetchStreamerTips,
    fetchTipperHistory: handleFetchTipperHistory,
    fetchStreamEventTips: handleFetchStreamEventTips,
    fetchStreamerStats: handleFetchStreamerStats,
    fetchUnifiedEarnings: handleFetchUnifiedEarnings,
    fetchSubscriptionTiers: handleFetchSubscriptionTiers,
    createSubscriptionTier: handleCreateSubscriptionTier,
    subscribeToTier: handleSubscribeToTier,
    clearError,
    clearSuccess,
    reset,
    onTipReceived: handleOnTipReceived,
    onTipConfirmed: handleOnTipConfirmed,
    onSubscriptionStarted: handleOnSubscriptionStarted,
  };

  return [state, actions];
}
