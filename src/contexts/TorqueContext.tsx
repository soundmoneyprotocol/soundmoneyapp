/**
 * Torque Context
 * Provides referral functionality throughout the app
 */

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { torqueService, TorqueConfig, ReferralStats, ReferralOffer, ReferralLink } from '../services/torqueService';

/**
 * Torque context value interface
 */
interface TorqueContextValue {
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;

  // User referral data
  userStats: ReferralStats | null;
  referralLink: ReferralLink | null;

  // Available offers
  offers: ReferralOffer[];

  // Leaderboard
  leaderboard: any[];

  // Actions
  generateReferralLink: (userId: string) => Promise<void>;
  trackOfferCompletion: (referralCode: string, userId: string, action: string) => Promise<void>;
  fetchReferralStats: (userId: string) => Promise<void>;
  fetchOffers: () => Promise<void>;
  fetchLeaderboard: (limit?: number) => Promise<void>;
  verifyReferralCode: (code: string) => Promise<boolean>;
}

/**
 * Torque context
 */
const TorqueContext = createContext<TorqueContextValue | undefined>(undefined);

/**
 * Torque provider props
 */
interface TorqueProviderProps {
  children: ReactNode;
  config: TorqueConfig;
}

/**
 * Torque Provider Component
 * Wraps app to provide referral functionality
 */
export const TorqueProvider: React.FC<TorqueProviderProps> = ({ children, config }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [userStats, setUserStats] = useState<ReferralStats | null>(null);
  const [referralLink, setReferralLink] = useState<ReferralLink | null>(null);
  const [offers, setOffers] = useState<ReferralOffer[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);

  /**
   * Initialize Torque on mount
   */
  useEffect(() => {
    const initializeTorque = async () => {
      try {
        setIsLoading(true);
        console.log('🔗 Torque Provider: Initializing...');

        await torqueService.initialize(config);

        // Fetch initial data
        await torqueService.getOffers();
        await torqueService.getLeaderboard();

        setIsInitialized(true);
        console.log('✅ Torque Provider: Initialized');
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to initialize Torque';
        setError(errorMessage);
        console.error('❌ Torque Provider initialization error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeTorque();
  }, [config]);

  /**
   * Generate referral link for user
   */
  const generateReferralLink = async (userId: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const link = await torqueService.generateReferralLink(userId);
      setReferralLink(link);

      console.log('✅ Referral link generated');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate referral link';
      setError(errorMessage);
      console.error('❌ Error generating referral link:', err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Track offer completion
   */
  const trackOfferCompletion = async (referralCode: string, userId: string, action: string) => {
    try {
      setIsLoading(true);
      setError(null);

      await torqueService.trackOfferCompletion(referralCode, userId, action);

      console.log('✅ Offer completion tracked');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to track offer';
      setError(errorMessage);
      console.error('❌ Error tracking offer:', err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Fetch referral stats for user
   */
  const fetchReferralStats = async (userId: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const stats = await torqueService.getReferralStats(userId);
      setUserStats(stats);

      console.log('✅ Referral stats fetched');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch referral stats';
      setError(errorMessage);
      console.error('❌ Error fetching stats:', err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Fetch available offers
   */
  const fetchOffers = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const availableOffers = await torqueService.getOffers();
      setOffers(availableOffers);

      console.log('✅ Offers fetched');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch offers';
      setError(errorMessage);
      console.error('❌ Error fetching offers:', err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Fetch leaderboard
   */
  const fetchLeaderboard = async (limit: number = 10) => {
    try {
      setIsLoading(true);
      setError(null);

      const topReferrers = await torqueService.getLeaderboard(limit);
      setLeaderboard(topReferrers);

      console.log('✅ Leaderboard fetched');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch leaderboard';
      setError(errorMessage);
      console.error('❌ Error fetching leaderboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Verify referral code
   */
  const verifyReferralCode = async (code: string): Promise<boolean> => {
    try {
      setError(null);
      const isValid = await torqueService.verifyReferralCode(code);
      return isValid;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to verify referral code';
      setError(errorMessage);
      console.error('❌ Error verifying code:', err);
      return false;
    }
  };

  const value: TorqueContextValue = {
    isInitialized,
    isLoading,
    error,
    userStats,
    referralLink,
    offers,
    leaderboard,
    generateReferralLink,
    trackOfferCompletion,
    fetchReferralStats,
    fetchOffers,
    fetchLeaderboard,
    verifyReferralCode,
  };

  return (
    <TorqueContext.Provider value={value}>
      {children}
    </TorqueContext.Provider>
  );
};

/**
 * Hook to use Torque context
 */
export const useTorque = (): TorqueContextValue => {
  const context = useContext(TorqueContext);

  if (!context) {
    throw new Error('useTorque must be used within a TorqueProvider');
  }

  return context;
};
