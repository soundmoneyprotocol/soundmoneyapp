/**
 * useT orqueReferral Hook
 * Simplified hook for common referral operations
 */

import { useCallback } from 'react';
import { useTorque } from '../contexts/TorqueContext';

interface UseTorqueReferralReturn {
  // User data
  referralLink: string | null;
  referralCode: string | null;
  totalReferrals: number;
  totalRewards: number;
  completedReferrals: number;
  pendingReferrals: number;

  // Loading states
  isGeneratingLink: boolean;
  isLoadingStats: boolean;

  // Actions
  generateLink: (userId: string) => Promise<void>;
  trackFirstStream: (referralCode: string, userId: string) => Promise<void>;
  loadStats: (userId: string) => Promise<void>;
  shareReferralLink: (link: string | null) => void;

  // Error
  error: string | null;
}

/**
 * Hook for managing referral operations
 */
export const useTorqueReferral = (): UseTorqueReferralReturn => {
  const torque = useTorque();

  /**
   * Generate referral link for user
   */
  const generateLink = useCallback(
    async (userId: string) => {
      try {
        console.log('📝 Generating referral link...');
        await torque.generateReferralLink(userId);
        console.log('✅ Referral link generated');
      } catch (error) {
        console.error('❌ Failed to generate link:', error);
      }
    },
    [torque]
  );

  /**
   * Track first stream completion (offer trigger)
   */
  const trackFirstStream = useCallback(
    async (referralCode: string, userId: string) => {
      try {
        console.log('📊 Tracking first stream completion...');
        await torque.trackOfferCompletion(referralCode, userId, 'first_stream');
        console.log('✅ First stream tracked - referral reward triggered');
      } catch (error) {
        console.error('❌ Failed to track first stream:', error);
      }
    },
    [torque]
  );

  /**
   * Load user's referral statistics
   */
  const loadStats = useCallback(
    async (userId: string) => {
      try {
        console.log('📊 Loading referral statistics...');
        await torque.fetchReferralStats(userId);
        console.log('✅ Referral statistics loaded');
      } catch (error) {
        console.error('❌ Failed to load stats:', error);
      }
    },
    [torque]
  );

  /**
   * Share referral link (native share)
   */
  const shareReferralLink = useCallback((link: string | null) => {
    if (!link) {
      console.warn('⚠️ No referral link to share');
      return;
    }

    try {
      console.log('📤 Preparing to share referral link...');
      // TODO: Use React Native Share API
      // Share.share({
      //   message: `Join me on SoundMoney! Earn BZY while streaming music. ${link}`,
      //   url: link,
      //   title: 'Join SoundMoney',
      // });

      console.log('📤 Share dialog would open with link:', link);
    } catch (error) {
      console.error('❌ Failed to share link:', error);
    }
  }, []);

  return {
    // User data
    referralLink: torque.referralLink?.url || null,
    referralCode: torque.referralLink?.code || null,
    totalReferrals: torque.userStats?.totalReferrals || 0,
    totalRewards: torque.userStats?.totalRewards || 0,
    completedReferrals: torque.userStats?.completedReferrals || 0,
    pendingReferrals: torque.userStats?.pendingReferrals || 0,

    // Loading states
    isGeneratingLink: torque.isLoading,
    isLoadingStats: torque.isLoading,

    // Actions
    generateLink,
    trackFirstStream,
    loadStats,
    shareReferralLink,

    // Error
    error: torque.error,
  };
};
