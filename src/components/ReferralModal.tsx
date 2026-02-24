/**
 * Referral Modal
 * Allows users to generate, view, and share their referral link
 * Shows referral statistics and available offers
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Share,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useTorqueReferral } from '../hooks/useTorqueReferral';
import { useAuth } from '../context/AuthContext';

interface ReferralModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ReferralModal: React.FC<ReferralModalProps> = ({ visible, onClose }) => {
  const { user } = useAuth();
  const {
    referralLink,
    referralCode,
    totalReferrals,
    totalRewards,
    completedReferrals,
    pendingReferrals,
    isGeneratingLink,
    isLoadingStats,
    error,
    generateLink,
    loadStats,
    shareReferralLink,
  } = useTorqueReferral();

  const [linkCopied, setLinkCopied] = useState(false);

  /**
   * Initialize data when modal opens
   */
  useEffect(() => {
    if (visible && user?.id) {
      // Load stats
      loadStats(user.id);

      // Generate link if doesn't exist
      if (!referralLink) {
        generateLink(user.id);
      }
    }
  }, [visible, user?.id]); // Only depend on modal visibility and user ID

  /**
   * Handle copy to clipboard
   */
  const handleCopyLink = useCallback(async () => {
    if (!referralLink) return;

    try {
      // TODO: Implement clipboard functionality
      // await Clipboard.setStringAsync(referralLink);

      setLinkCopied(true);
      Alert.alert('Success', 'Referral link copied to clipboard!');

      setTimeout(() => {
        setLinkCopied(false);
      }, 2000);
    } catch (err) {
      Alert.alert('Error', 'Failed to copy link');
    }
  }, [referralLink]);

  /**
   * Handle share
   */
  const handleShare = useCallback(async () => {
    if (!referralLink) return;

    try {
      await Share.share({
        message: `🎵 Join me on SoundMoney! Earn BZY while streaming music from Audius & Spotify. Use my referral link to get bonus rewards!\n\n${referralLink}`,
        url: referralLink,
        title: 'Join SoundMoney with My Referral Link',
      });
    } catch (err) {
      console.error('Share failed:', err);
    }
  }, [referralLink]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Earn with Referrals</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Welcome Section */}
          <View style={styles.welcomeSection}>
            <View style={styles.welcomeIcon}>
              <Ionicons name="people" size={48} color={colors.brand.accent} />
            </View>
            <Text style={styles.welcomeTitle}>Invite Friends & Earn</Text>
            <Text style={styles.welcomeText}>
              Share your referral link with friends. When they join and complete their first stream, you both earn BZY rewards!
            </Text>
          </View>

          {/* Referral Link Section */}
          <View style={styles.linkSection}>
            <Text style={styles.sectionTitle}>Your Referral Link</Text>

            {isGeneratingLink ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.brand.accent} />
                <Text style={styles.loadingText}>Generating your link...</Text>
              </View>
            ) : referralLink ? (
              <>
                <View style={[styles.linkBox, { backgroundColor: colors.background.card }]}>
                  <View style={styles.linkContent}>
                    <Ionicons name="link" size={24} color={colors.brand.accent} />
                    <Text style={styles.linkText} numberOfLines={2}>
                      {referralLink}
                    </Text>
                  </View>
                </View>

                <View style={styles.linkActions}>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.copyButton]}
                    onPress={handleCopyLink}
                  >
                    <Ionicons
                      name={linkCopied ? 'checkmark' : 'copy'}
                      size={18}
                      color={colors.background.primary}
                    />
                    <Text style={styles.copyButtonText}>
                      {linkCopied ? 'Copied!' : 'Copy Link'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, styles.shareButton]}
                    onPress={handleShare}
                  >
                    <Ionicons name="share-social" size={18} color={colors.brand.accent} />
                    <Text style={styles.shareButtonText}>Share</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={32} color={colors.error} />
                <Text style={styles.errorText}>{error || 'Failed to generate link'}</Text>
              </View>
            )}
          </View>

          {/* Referral Stats Section */}
          <View style={styles.statsSection}>
            <Text style={styles.sectionTitle}>Your Referral Stats</Text>

            {isLoadingStats ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.brand.accent} />
              </View>
            ) : (
              <View style={styles.statsGrid}>
                {/* Total Referrals */}
                <View style={[styles.statCard, { backgroundColor: colors.background.card }]}>
                  <Ionicons name="person-add" size={28} color={colors.brand.primary} />
                  <Text style={styles.statValue}>{totalReferrals}</Text>
                  <Text style={styles.statLabel}>Total Referrals</Text>
                </View>

                {/* Completed Referrals */}
                <View style={[styles.statCard, { backgroundColor: colors.background.card }]}>
                  <Ionicons name="checkmark-circle" size={28} color={colors.brand.success} />
                  <Text style={styles.statValue}>{completedReferrals}</Text>
                  <Text style={styles.statLabel}>Completed</Text>
                </View>

                {/* Pending Referrals */}
                <View style={[styles.statCard, { backgroundColor: colors.background.card }]}>
                  <Ionicons name="hourglass" size={28} color={colors.brand.secondary} />
                  <Text style={styles.statValue}>{pendingReferrals}</Text>
                  <Text style={styles.statLabel}>Pending</Text>
                </View>

                {/* Total Rewards */}
                <View style={[styles.statCard, { backgroundColor: colors.background.card }]}>
                  <Ionicons name="trophy" size={28} color={colors.brand.accent} />
                  <Text style={[styles.statValue, { color: colors.brand.accent }]}>
                    {totalRewards.toFixed(3)}
                  </Text>
                  <Text style={styles.statLabel}>BZY Earned</Text>
                </View>
              </View>
            )}
          </View>

          {/* How It Works Section */}
          <View style={styles.howItWorksSection}>
            <Text style={styles.sectionTitle}>How It Works</Text>

            <View style={styles.stepContainer}>
              <View style={[styles.stepNumber, { backgroundColor: colors.brand.primary }]}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Share Your Link</Text>
                <Text style={styles.stepText}>Send your unique referral link to friends</Text>
              </View>
            </View>

            <View style={styles.stepContainer}>
              <View style={[styles.stepNumber, { backgroundColor: colors.brand.secondary }]}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>They Join SoundMoney</Text>
                <Text style={styles.stepText}>They use your link to create an account</Text>
              </View>
            </View>

            <View style={styles.stepContainer}>
              <View style={[styles.stepNumber, { backgroundColor: colors.brand.accent }]}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>First Stream Bonus</Text>
                <Text style={styles.stepText}>
                  When they complete their first stream, you both earn BZY rewards!
                </Text>
              </View>
            </View>
          </View>

          {/* Rewards Info */}
          <View style={[styles.infoCard, { backgroundColor: colors.background.card }]}>
            <View style={styles.infoHeader}>
              <Ionicons name="star" size={20} color={colors.brand.accent} />
              <Text style={styles.infoTitle}>Reward Details</Text>
            </View>
            <View style={styles.infoBullet}>
              <Text style={styles.infoBulletText}>🎁 </Text>
              <Text style={styles.infoText}>
                <Text style={styles.infoBold}>You earn: </Text>
                10% of your friend's first week streaming earnings
              </Text>
            </View>
            <View style={styles.infoBullet}>
              <Text style={styles.infoBulletText}>🎁 </Text>
              <Text style={styles.infoText}>
                <Text style={styles.infoBold}>They earn: </Text>
                10% bonus BZY on their first week of streaming
              </Text>
            </View>
            <View style={styles.infoBullet}>
              <Text style={styles.infoBulletText}>♾️ </Text>
              <Text style={styles.infoText}>
                <Text style={styles.infoBold}>Unlimited: </Text>
                Refer as many friends as you want!
              </Text>
            </View>
          </View>

          {/* CTA Button */}
          <TouchableOpacity style={styles.ctaButton} onPress={handleShare}>
            <Ionicons name="share-social" size={20} color={colors.background.primary} />
            <Text style={styles.ctaButtonText}>Share Referral Link</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  title: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
  },
  closeButton: {
    padding: spacing.sm,
  },

  // Content
  content: {
    flex: 1,
  },

  // Welcome Section
  welcomeSection: {
    alignItems: 'center',
    padding: spacing.lg,
    paddingVertical: spacing.xl,
  },
  welcomeIcon: {
    marginBottom: spacing.md,
  },
  welcomeTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  welcomeText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },

  // Link Section
  linkSection: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  linkBox: {
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  linkContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  linkText: {
    ...typography.caption,
    color: colors.text.primary,
    flex: 1,
  },
  linkActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 8,
    gap: spacing.sm,
  },
  copyButton: {
    backgroundColor: colors.brand.secondary,
  },
  copyButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.background.primary,
  },
  shareButton: {
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  shareButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.brand.accent,
  },

  // Stats Section
  statsSection: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  statCard: {
    width: '48%',
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
    marginVertical: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
  },

  // How It Works
  howItWorksSection: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  stepContainer: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  stepNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  stepNumberText: {
    ...typography.h3,
    color: colors.background.primary,
    fontWeight: '700',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  stepText: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 18,
  },

  // Info Card
  infoCard: {
    margin: spacing.lg,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  infoTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  infoBullet: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  infoBulletText: {
    fontSize: 16,
    marginTop: 2,
  },
  infoText: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 18,
    flex: 1,
  },
  infoBold: {
    fontWeight: '600',
    color: colors.text.primary,
  },

  // CTA Button
  ctaButton: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.brand.accent,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  ctaButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.background.primary,
  },

  // Loading & Error States
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.md,
  },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  errorText: {
    ...typography.body,
    color: colors.error,
    marginTop: spacing.md,
    textAlign: 'center',
  },
});
