import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  SafeAreaView,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { TipArtistModal } from './TipArtistModal';
import { TrackPurchaseModal } from './TrackPurchaseModal';
import { ArtistPoolContributionModal } from './ArtistPoolContributionModal';

interface CreatorMonetizationCardProps {
  navigation?: any;
}

// Sample artist data - would come from backend in production
const sampleArtist = {
  name: 'Luna Dreams',
  handle: '@luna_dreams',
  poolAddress: 'STpnqMT6D8fhSZ2bi3LjiCr11bDAy7Kd',
  poolSize: 2450,
  targetPoolSize: 5000,
  tracks: [
    { id: '1', title: 'Midnight Echo', price: 0.99, duration: '3:45', icon: '🌙' },
    { id: '2', title: 'Ethereal Dreams', price: 0.99, duration: '4:12', icon: '✨' },
    { id: '3', title: 'Lunar Dance', price: 1.29, duration: '5:08', icon: '💫' },
    { id: '4', title: 'Echo of Stars', price: 0.99, duration: '3:32', icon: '⭐' },
  ],
  stats: {
    fans: 847,
    streams: 125400,
    earnings: 8540,
  },
};

export const CreatorMonetizationCard: React.FC<CreatorMonetizationCardProps> = ({
  navigation,
}) => {
  const [showTipModal, setShowTipModal] = useState(false);
  const [showTrackModal, setShowTrackModal] = useState(false);
  const [showPoolModal, setShowPoolModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const handleTipSubmit = (amount: number) => {
    console.log(`💖 Tipped $${amount}`);
  };

  const handleTrackPurchase = (trackId: string, amount: number) => {
    console.log(`🎵 Purchased track ${trackId} for $${amount}`);
    // Close track modal after successful purchase
    setShowTrackModal(false);
    // Navigate to Downloads screen after a brief delay
    setTimeout(() => {
      navigation?.navigate('Account', {
        screen: 'Downloads',
        params: { trackId },
      });
    }, 500);
  };


  const handlePoolContribution = (amount: number) => {
    console.log(`💎 Contributed ${amount} BZY to pool`);
  };

  return (
    <>
      {/* Creator Monetization Card - Featured */}
      <TouchableOpacity
        style={styles.mainCard}
        onPress={() => setShowDetailModal(true)}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={[colors.brand.secondary, colors.brand.accent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientBackground}
        >
          <View style={styles.cardContent}>
            {/* Header */}
            <View style={styles.cardHeader}>
              <Text style={styles.cardIcon}>💳</Text>
              <Text style={styles.cardTitle}>Creator Monetization</Text>
            </View>

            {/* Artist Info Preview */}
            <View style={styles.artistPreview}>
              <View style={styles.artistAvatarSmall}>
                <Text style={styles.avatarEmoji}>🎤</Text>
              </View>
              <View style={styles.artistPreviewInfo}>
                <Text style={styles.artistNameSmall}>{sampleArtist.name}</Text>
                <Text style={styles.artistHandleSmall}>{sampleArtist.handle}</Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={colors.background.primary}
              />
            </View>

            {/* Quick Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statIcon}>👥</Text>
                <Text style={styles.statLabel}>Fans</Text>
                <Text style={styles.statValue}>{sampleArtist.stats.fans}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statIcon}>🎵</Text>
                <Text style={styles.statLabel}>Streams</Text>
                <Text style={styles.statValue}>
                  {(sampleArtist.stats.streams / 1000).toFixed(0)}K
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statIcon}>💰</Text>
                <Text style={styles.statLabel}>Earnings</Text>
                <Text style={styles.statValue}>
                  ${(sampleArtist.stats.earnings / 1000).toFixed(1)}K
                </Text>
              </View>
            </View>

            {/* Quick Action Buttons */}
            <View style={styles.quickActionsRow}>
              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => setShowTipModal(true)}
              >
                <Ionicons name="heart" size={16} color={colors.background.primary} />
                <Text style={styles.quickActionText}>Tip</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => setShowTrackModal(true)}
              >
                <Ionicons name="download" size={16} color={colors.background.primary} />
                <Text style={styles.quickActionText}>Buy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => setShowPoolModal(true)}
              >
                <Ionicons name="add-circle" size={16} color={colors.background.primary} />
                <Text style={styles.quickActionText}>Stake</Text>
              </TouchableOpacity>
            </View>

            {/* CTA */}
            <View style={styles.ctaRow}>
              <Text style={styles.ctaText}>Support creators. Earn rewards. Build community.</Text>
              <Ionicons
                name="arrow-forward"
                size={16}
                color={colors.background.primary}
              />
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>

      {/* Detail Modal */}
      <Modal
        visible={showDetailModal}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setShowDetailModal(false)}
      >
        <SafeAreaView style={styles.detailContainer}>
          <LinearGradient
            colors={[colors.background.primary, colors.background.secondary]}
            style={styles.detailGradient}
          >
            <ScrollView
              style={styles.detailScrollView}
              contentContainerStyle={styles.detailContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Header */}
              <View style={styles.detailHeader}>
                <Text style={styles.detailTitle}>Creator Monetization</Text>
                <TouchableOpacity
                  onPress={() => setShowDetailModal(false)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="close" size={24} color={colors.text.primary} />
                </TouchableOpacity>
              </View>

              {/* Featured Artist */}
              <View style={styles.featuredArtist}>
                <View style={styles.featuredAvatar}>
                  <Text style={styles.featuredAvatarEmoji}>🎤</Text>
                </View>
                <View style={styles.featuredInfo}>
                  <Text style={styles.featuredName}>{sampleArtist.name}</Text>
                  <Text style={styles.featuredHandle}>{sampleArtist.handle}</Text>
                  <Text style={styles.featuredBio}>
                    Award-winning composer & producer
                  </Text>
                </View>
              </View>

              {/* Pool Progress */}
              <View style={styles.poolSection}>
                <Text style={styles.sectionHeader}>🎯 Streaming Pool Status</Text>
                <View style={styles.poolCard}>
                  <View style={styles.progressBarContainer}>
                    <Text style={styles.progressLabel}>
                      {sampleArtist.poolSize} / {sampleArtist.targetPoolSize} BZY
                    </Text>
                    <View style={styles.progressBar}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${
                              (sampleArtist.poolSize / sampleArtist.targetPoolSize) *
                              100
                            }%`,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.progressPercent}>
                      {(
                        (sampleArtist.poolSize / sampleArtist.targetPoolSize) *
                        100
                      ).toFixed(1)}
                      % until launch
                    </Text>
                  </View>
                </View>
              </View>

              {/* Monetization Options */}
              <View style={styles.optionsSection}>
                <Text style={styles.sectionHeader}>💡 Ways to Support</Text>

                {/* Tip Option */}
                <TouchableOpacity
                  style={styles.optionCard}
                  onPress={() => {
                    setShowDetailModal(false);
                    setShowTipModal(true);
                  }}
                >
                  <View style={[styles.optionIcon, { backgroundColor: colors.brand.accent + '20' }]}>
                    <Ionicons name="heart" size={24} color={colors.brand.accent} />
                  </View>
                  <View style={styles.optionInfo}>
                    <Text style={styles.optionTitle}>💖 Direct Tips</Text>
                    <Text style={styles.optionDescription}>
                      Send direct support with custom or preset amounts
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />
                </TouchableOpacity>

                {/* Buy Tracks Option */}
                <TouchableOpacity
                  style={styles.optionCard}
                  onPress={() => {
                    setShowDetailModal(false);
                    setShowTrackModal(true);
                  }}
                >
                  <View style={[styles.optionIcon, { backgroundColor: colors.brand.secondary + '20' }]}>
                    <Ionicons name="download" size={24} color={colors.brand.secondary} />
                  </View>
                  <View style={styles.optionInfo}>
                    <Text style={styles.optionTitle}>🎵 Buy Tracks</Text>
                    <Text style={styles.optionDescription}>
                      Purchase individual tracks or albums for download
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />
                </TouchableOpacity>

                {/* Pool Contribution Option */}
                <TouchableOpacity
                  style={styles.optionCard}
                  onPress={() => {
                    setShowDetailModal(false);
                    setShowPoolModal(true);
                  }}
                >
                  <View style={[styles.optionIcon, { backgroundColor: colors.brand.orange + '20' }]}>
                    <Ionicons name="add-circle" size={24} color={colors.brand.orange} />
                  </View>
                  <View style={styles.optionInfo}>
                    <Text style={styles.optionTitle}>💎 Stake in Pool</Text>
                    <Text style={styles.optionDescription}>
                      Contribute BZY to artist pool and earn revenue shares
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />
                </TouchableOpacity>
              </View>

              {/* How It Works */}
              <View style={styles.howItWorksSection}>
                <Text style={styles.sectionHeader}>⚙️ How It Works</Text>

                <View style={styles.stepCard}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>1️⃣</Text>
                  </View>
                  <View style={styles.stepInfo}>
                    <Text style={styles.stepTitle}>Choose a Creator</Text>
                    <Text style={styles.stepDescription}>
                      Select an artist you want to support
                    </Text>
                  </View>
                </View>

                <View style={styles.stepCard}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>2️⃣</Text>
                  </View>
                  <View style={styles.stepInfo}>
                    <Text style={styles.stepTitle}>Select Support Type</Text>
                    <Text style={styles.stepDescription}>
                      Tip, buy tracks, or contribute to pool
                    </Text>
                  </View>
                </View>

                <View style={styles.stepCard}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>3️⃣</Text>
                  </View>
                  <View style={styles.stepInfo}>
                    <Text style={styles.stepTitle}>Earn Rewards</Text>
                    <Text style={styles.stepDescription}>
                      Earn revenue share if you staked in the pool
                    </Text>
                  </View>
                </View>
              </View>

              {/* Benefits */}
              <View style={styles.benefitsSection}>
                <Text style={styles.sectionHeader}>🎁 Creator & Fan Benefits</Text>
                <View style={styles.benefitsList}>
                  <View style={styles.benefitRow}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.brand.success} />
                    <Text style={styles.benefitText}>Direct payments to creators</Text>
                  </View>
                  <View style={styles.benefitRow}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.brand.success} />
                    <Text style={styles.benefitText}>Earn rewards for staking</Text>
                  </View>
                  <View style={styles.benefitRow}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.brand.success} />
                    <Text style={styles.benefitText}>Own a piece of artist success</Text>
                  </View>
                  <View style={styles.benefitRow}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.brand.success} />
                    <Text style={styles.benefitText}>Support independent music</Text>
                  </View>
                </View>
              </View>
            </ScrollView>
          </LinearGradient>
        </SafeAreaView>
      </Modal>

      {/* Modals */}
      <TipArtistModal
        visible={showTipModal}
        onClose={() => setShowTipModal(false)}
        artistName={sampleArtist.name}
        artistHandle={sampleArtist.handle}
        onTipSubmit={handleTipSubmit}
      />

      <TrackPurchaseModal
        visible={showTrackModal}
        onClose={() => setShowTrackModal(false)}
        artistName={sampleArtist.name}
        artistHandle={sampleArtist.handle}
        tracks={sampleArtist.tracks}
        onPurchase={handleTrackPurchase}
      />

      <ArtistPoolContributionModal
        visible={showPoolModal}
        onClose={() => setShowPoolModal(false)}
        artistName={sampleArtist.name}
        artistHandle={sampleArtist.handle}
        poolAddress={sampleArtist.poolAddress}
        currentPoolSize={sampleArtist.poolSize}
        targetPoolSize={sampleArtist.targetPoolSize}
        onContribute={handlePoolContribution}
      />
    </>
  );
};

const styles = StyleSheet.create({
  // Main Card Styles
  mainCard: {
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    borderRadius: 16,
    overflow: 'hidden',
  },
  gradientBackground: {
    padding: spacing.lg,
  },
  cardContent: {
    gap: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cardIcon: {
    fontSize: 28,
  },
  cardTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.background.primary,
  },
  artistPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background.primary + '30',
    borderRadius: 12,
  },
  artistAvatarSmall: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.background.primary + '40',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 20,
  },
  artistPreviewInfo: {
    flex: 1,
  },
  artistNameSmall: {
    ...typography.body,
    fontWeight: '700',
    color: colors.background.primary,
    marginBottom: spacing.xs,
  },
  artistHandleSmall: {
    ...typography.small,
    color: colors.background.primary + '80',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    backgroundColor: colors.background.primary + '20',
    borderRadius: 8,
    gap: spacing.xs,
  },
  statIcon: {
    fontSize: 18,
  },
  statLabel: {
    ...typography.caption,
    color: colors.background.primary + '70',
  },
  statValue: {
    ...typography.body,
    fontWeight: '700',
    color: colors.background.primary,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    backgroundColor: colors.background.primary + '25',
    borderRadius: 8,
    gap: spacing.xs,
  },
  quickActionText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.background.primary,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  ctaText: {
    ...typography.small,
    fontWeight: '600',
    color: colors.background.primary + '90',
    flex: 1,
  },

  // Detail Modal Styles
  detailContainer: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  detailGradient: {
    flex: 1,
  },
  detailScrollView: {
    flex: 1,
  },
  detailContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  detailTitle: {
    ...typography.h2,
    fontWeight: '700',
    color: colors.text.primary,
  },
  featuredArtist: {
    flexDirection: 'row',
    gap: spacing.lg,
    padding: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  featuredAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.brand.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredAvatarEmoji: {
    fontSize: 40,
  },
  featuredInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  featuredName: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  featuredHandle: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  featuredBio: {
    ...typography.small,
    color: colors.brand.accent,
  },
  poolSection: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  poolCard: {
    padding: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  progressBarContainer: {
    gap: spacing.md,
  },
  progressLabel: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
  },
  progressBar: {
    height: 8,
    backgroundColor: colors.background.primary,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.brand.accent,
  },
  progressPercent: {
    ...typography.small,
    color: colors.text.secondary,
  },
  optionsSection: {
    marginBottom: spacing.lg,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
    gap: spacing.md,
  },
  optionIcon: {
    width: 50,
    height: 50,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionInfo: {
    flex: 1,
  },
  optionTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  optionDescription: {
    ...typography.small,
    color: colors.text.secondary,
  },
  howItWorksSection: {
    marginBottom: spacing.lg,
  },
  stepCard: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
    alignItems: 'flex-start',
  },
  stepNumber: {
    fontSize: 20,
    width: 40,
  },
  stepNumberText: {
    fontSize: 20,
  },
  stepInfo: {
    flex: 1,
  },
  stepTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  stepDescription: {
    ...typography.small,
    color: colors.text.secondary,
  },
  benefitsSection: {
    marginBottom: spacing.lg,
  },
  benefitsList: {
    gap: spacing.md,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  benefitText: {
    ...typography.body,
    color: colors.text.primary,
    flex: 1,
  },
});
