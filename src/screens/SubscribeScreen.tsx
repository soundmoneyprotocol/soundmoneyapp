import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Dimensions,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { EarningsEnrollmentModal } from '../components/EarningsEnrollmentModal';
import { KydLabsTicketingDisplay } from '../components/KydLabsTicketingDisplay';
import { EnrollmentApplication } from '../services/earningsEnrollmentService';

const { width } = Dimensions.get('window');

interface StreamingReward {
  id: string;
  rank: number;
  artistName: string;
  artistHandle: string;
  trackName: string;
  totalStreams: number;
  artistEarned: number; // BZY
  listenersEarned: number; // BZY
  listenerCount: number;
  dailyGrowth: number; // percentage
  icon: string;
}

export const SubscribeScreen = () => {
  const [activeSeason, setActiveSeason] = useState('Season4');
  const [enrollmentModalVisible, setEnrollmentModalVisible] = useState(false);

  const seasons = ['Season4', 'Season3', 'Season2'];

  // Dynamic streaming rewards data
  const streamingRewardsData: StreamingReward[] = [
    {
      id: '1',
      rank: 1,
      artistName: 'Luna Dreams',
      artistHandle: '@luna_dreams',
      trackName: 'Midnight Echo',
      totalStreams: 15847,
      artistEarned: 2847.55, // $0.01 * 284,755 seconds
      listenersEarned: 1895.32,
      listenerCount: 3456,
      dailyGrowth: 12.5,
      icon: '🌙',
    },
    {
      id: '2',
      rank: 2,
      artistName: 'Sonic Waves',
      artistHandle: '@sonic_waves',
      trackName: 'Electric Pulse',
      totalStreams: 13204,
      artistEarned: 2156.78,
      listenersEarned: 1654.23,
      listenerCount: 2987,
      dailyGrowth: 9.8,
      icon: '⚡',
    },
    {
      id: '3',
      rank: 3,
      artistName: 'Vinyl Groove',
      artistHandle: '@vinyl_groove',
      trackName: 'Retro Vibes',
      totalStreams: 11956,
      artistEarned: 1847.34,
      listenersEarned: 1456.78,
      listenerCount: 2654,
      dailyGrowth: 8.3,
      icon: '💿',
    },
    {
      id: '4',
      rank: 4,
      artistName: 'Urban Soul',
      artistHandle: '@urban_soul',
      trackName: 'City Lights',
      totalStreams: 10832,
      artistEarned: 1654.87,
      listenersEarned: 1287.45,
      listenerCount: 2341,
      dailyGrowth: 7.2,
      icon: '🌃',
    },
    {
      id: '5',
      rank: 5,
      artistName: 'Crystal Synth',
      artistHandle: '@crystal_synth',
      trackName: 'Digital Dreams',
      totalStreams: 9745,
      artistEarned: 1456.78,
      listenersEarned: 1123.56,
      listenerCount: 2087,
      dailyGrowth: 6.9,
      icon: '🔮',
    },
  ];

  const onboardingCards = [
    {
      id: '01',
      title: 'LEADERBOARD',
      description: 'It is a social subscriptions app that helps content creators connect with their fans and get paid every second.',
      color: colors.brand.secondary, // Magenta
      borderColor: '#B604DE',
      shadowColor: 'rgba(206,33,207,0.24)',
    },
    {
      id: '02',
      title: 'WHO IS IT FOR?',
      description: 'Pay with real-time subscription streams to access exclusive creators and content',
      color: colors.brand.primary, // Cyan
      borderColor: '#B604DE',
      shadowColor: 'rgba(78,240,255,0.24)',
    },
    {
      id: '03',
      title: 'CREATORS',
      description: 'Monetize your following and earn every second through subscription streams for sharing alpha, exclusive drops, or behind-the-scenes content in gated chats.',
      color: colors.brand.yellow,
      borderColor: '#F5E600',
      shadowColor: 'rgba(245,230,0,0.24)',
    },
    {
      id: '04',
      title: 'HOW IT WORKS?',
      description: 'Streaming subscriptions and cashback revenue share are paid and distributed every second, powered by SoundMoney Protocol.\nEvery day is payday.',
      color: colors.brand.accent, // Green
      borderColor: '#4EFF57',
      shadowColor: 'rgba(78,255,87,0.24)',
    },
  ];

  const howItWorksCards = [
    {
      title: 'Content Creators',
      subtitle: 'Creators',
      description: 'Monetize your following and earn every second through subscription streams for sharing alpha, exclusive drops, or behind-the-scenes content in gated chats.',
      iconName: 'person-circle' as keyof typeof Ionicons.glyphMap,
    },
    {
      title: 'Subscribers',
      subtitle: 'Subscribers',
      description: 'Pay with real-time subscription streams to access exclusive creators and content, and earn $BZY every second you\'re subscribed.',
      iconName: 'people-circle' as keyof typeof Ionicons.glyphMap,
    },
    {
      title: 'Stakeholders',
      subtitle: 'Stakeholders',
      description: 'Stake $BZY on your favorite creators to earn a revenue share of their subscription income.',
      iconName: 'diamond' as keyof typeof Ionicons.glyphMap,
    },
  ];

  const handleStartEarning = () => {
    setEnrollmentModalVisible(true);
  };

  const handleEnrollmentSuccess = (enrollment: EnrollmentApplication) => {
    setEnrollmentModalVisible(false);
    Alert.alert(
      'Enrollment Submitted!',
      `Thank you ${enrollment.full_name}! Your earnings enrollment application has been submitted successfully. You'll receive an email confirmation shortly.`,
      [{ text: 'OK' }]
    );
  };

  const renderLeaderboardHeader = () => (
    <View style={styles.leaderboardHeader}>
      <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
        🏆 Streaming Rewards
      </Text>
      <View style={styles.seasonSelector}>
        {seasons.map((season) => (
          <TouchableOpacity
            key={season}
            style={[
              styles.seasonButton,
              {
                backgroundColor: activeSeason === season ? colors.brand.accent : colors.background.tertiary,
              }
            ]}
            onPress={() => setActiveSeason(season)}
          >
            <Text
              style={[
                styles.seasonText,
                {
                  color: activeSeason === season ? colors.background.primary : colors.text.secondary,
                }
              ]}
            >
              {season}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStreamingRewardItem = (item: StreamingReward) => (
    <View key={item.id} style={[styles.rewardItem, { backgroundColor: colors.background.card }]}>
      {/* Rank Badge */}
      <View style={styles.rankBadge}>
        <Text style={styles.rankIcon}>
          {item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : item.rank === 3 ? '🥉' : `#${item.rank}`}
        </Text>
      </View>

      {/* Artist Info */}
      <View style={styles.artistInfo}>
        <Text style={styles.artistIcon}>{item.icon}</Text>
        <View style={styles.artistDetails}>
          <Text style={[styles.artistName, { color: colors.text.primary }]}>
            {item.artistName}
          </Text>
          <Text style={[styles.trackName, { color: colors.text.secondary }]}>
            {item.trackName}
          </Text>
          <Text style={[styles.artistHandle, { color: colors.brand.accent }]}>
            {item.artistHandle}
          </Text>
        </View>
      </View>

      {/* Growth Indicator */}
      <View style={styles.growthContainer}>
        <Text style={[styles.growthText, { color: colors.brand.success }]}>
          +{item.dailyGrowth}%
        </Text>
      </View>
    </View>
  );

  const renderOnboardingCard = (card: any, index: number) => (
    <View
      key={card.id}
      style={[
        styles.onboardingCard,
        {
          backgroundColor: colors.background.card,
          borderColor: card.borderColor,
          shadowColor: card.shadowColor,
        }
      ]}
    >
      <View style={[styles.cardNumber, { backgroundColor: card.color }]}>
        <Text style={[styles.cardNumberText, { color: colors.background.primary }]}>
          {card.id}
        </Text>
      </View>

      <Text style={[styles.cardTitle, { color: colors.text.primary }]}>
        {card.title}
      </Text>

      <Text style={[styles.cardDescription, { color: colors.text.secondary }]}>
        {card.description}
      </Text>
    </View>
  );

  const renderHowItWorksCard = (card: any, index: number) => (
    <View
      key={index}
      style={[styles.howItWorksCard, { backgroundColor: colors.background.card }]}
    >
      <View style={[styles.cardIcon, { backgroundColor: colors.brand.accent }]}>
        <Ionicons name={card.iconName} size={24} color={colors.background.primary} />
      </View>

      <Text style={[styles.howItWorksTitle, { color: colors.text.primary }]}>
        {card.title}
      </Text>

      <Text style={[styles.howItWorksDescription, { color: colors.text.secondary }]}>
        {card.description}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>

        {/* Header */}
        {renderLeaderboardHeader()}

        {/* Info Card */}
        <View style={[styles.infoCard, { backgroundColor: colors.brand.accent + '15' }]}>
          <Ionicons name="information-circle" size={20} color={colors.brand.accent} />
          <Text style={[styles.infoText, { color: colors.text.secondary }]}>
            Artists earn $0.01 per second their tracks are streamed. Listeners earn based on artist pricing and listening time.
          </Text>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={[styles.searchBox, { backgroundColor: colors.background.card }]}>
            <Ionicons name="search" size={20} color={colors.text.secondary} />
            <TextInput
              placeholder="Search artists..."
              placeholderTextColor={colors.text.secondary}
              style={[styles.searchInput, { color: colors.text.primary }]}
            />
          </View>
        </View>

        {/* Streaming Rewards List */}
        <View style={styles.rewardsList}>
          {streamingRewardsData.map(renderStreamingRewardItem)}
        </View>

        {/* Earnings Breakdown Section */}
        <View style={styles.earningsSection}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            💰 Top Earning Tracks
          </Text>
          {streamingRewardsData.slice(0, 3).map((item) => (
            <View key={item.id} style={[styles.earningsCard, { backgroundColor: colors.background.card }]}>
              <View style={styles.earningsHeader}>
                <View>
                  <Text style={[styles.earningsTrackName, { color: colors.text.primary }]}>
                    {item.trackName}
                  </Text>
                  <Text style={[styles.earningsArtist, { color: colors.text.secondary }]}>
                    by {item.artistName}
                  </Text>
                </View>
                <Text style={[styles.streamsCount, { color: colors.brand.accent }]}>
                  {item.totalStreams.toLocaleString()} plays
                </Text>
              </View>
              <View style={styles.earningsBreakdown}>
                <View style={styles.earningItem}>
                  <Text style={[styles.earningLabel, { color: colors.text.secondary }]}>
                    Artist Earned
                  </Text>
                  <Text style={[styles.earningValue, { color: colors.brand.accent }]}>
                    {item.artistEarned.toFixed(2)} BZY
                  </Text>
                  <Text style={[styles.earningSubtext, { color: colors.text.secondary }]}>
                    ($0.01/sec)
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.earningItem}>
                  <Text style={[styles.earningLabel, { color: colors.text.secondary }]}>
                    Listeners Earned
                  </Text>
                  <Text style={[styles.earningValue, { color: colors.brand.secondary }]}>
                    {item.listenersEarned.toFixed(2)} BZY
                  </Text>
                  <Text style={[styles.earningSubtext, { color: colors.text.secondary }]}>
                    {item.listenerCount} listeners
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* KydLabs Ticketing Events */}
        <KydLabsTicketingDisplay limit={6} />
        {/* Onboarding Cards */}
        <View style={styles.onboardingSection}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            How SoundMoney Works
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalScroll}
          >
            {onboardingCards.map(renderOnboardingCard)}
          </ScrollView>
        </View>

        {/* How It Works */}
        <View style={styles.howItWorksSection}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            For Everyone
          </Text>
          {howItWorksCards.map(renderHowItWorksCard)}
        </View>

        {/* Call to Action */}
        <View style={styles.ctaSection}>
          <TouchableOpacity
            style={[styles.ctaButton, { backgroundColor: colors.brand.accent }]}
            onPress={handleStartEarning}
          >
            <Text style={[styles.ctaButtonText, { color: colors.background.primary }]}>
              Start Earning Now
            </Text>
          </TouchableOpacity>
        </View>

      </ScrollView>

      <EarningsEnrollmentModal
        visible={enrollmentModalVisible}
        onClose={() => setEnrollmentModalVisible(false)}
        onSuccess={handleEnrollmentSuccess}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  leaderboardHeader: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h1,
    marginBottom: spacing.lg,
    fontWeight: '700',
  },
  seasonSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  seasonButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
  },
  seasonText: {
    ...typography.body,
    fontWeight: '600',
  },
  infoCard: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  infoText: {
    ...typography.small,
    flex: 1,
    paddingTop: spacing.xs,
  },
  searchContainer: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 12,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
  },
  rewardsList: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  rewardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 12,
    gap: spacing.md,
  },
  rankBadge: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.brand.accent + '20',
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 40,
  },
  rankIcon: {
    fontSize: 16,
    fontWeight: '700',
  },
  artistInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  artistIcon: {
    fontSize: 32,
  },
  artistDetails: {
    flex: 1,
  },
  artistName: {
    ...typography.body,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  trackName: {
    ...typography.small,
    fontStyle: 'italic',
    marginBottom: spacing.xs,
  },
  artistHandle: {
    ...typography.small,
    fontWeight: '600',
  },
  growthContainer: {
    alignItems: 'flex-end',
  },
  growthText: {
    ...typography.body,
    fontWeight: '700',
  },
  earningsSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.h2,
    paddingHorizontal: 0,
    marginBottom: spacing.lg,
    fontWeight: '600',
  },
  earningsCard: {
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  earningsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  earningsTrackName: {
    ...typography.body,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  earningsArtist: {
    ...typography.small,
  },
  streamsCount: {
    ...typography.body,
    fontWeight: '600',
  },
  earningsBreakdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  earningItem: {
    flex: 1,
  },
  divider: {
    width: 1,
    height: 60,
    backgroundColor: colors.border.primary,
  },
  earningLabel: {
    ...typography.small,
    marginBottom: spacing.xs,
  },
  earningValue: {
    ...typography.body,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  earningSubtext: {
    ...typography.small,
    fontSize: 10,
  },
  onboardingSection: {
    marginBottom: spacing.xl,
  },
  horizontalScroll: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  onboardingCard: {
    width: 280,
    padding: spacing.lg,
    borderRadius: 20,
    borderWidth: 2,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 12,
  },
  cardNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  cardNumberText: {
    ...typography.body,
    fontWeight: '700',
  },
  cardTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  cardDescription: {
    ...typography.body,
    lineHeight: 22,
  },
  howItWorksSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  howItWorksCard: {
    padding: spacing.lg,
    borderRadius: 16,
    marginBottom: spacing.md,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  howItWorksTitle: {
    ...typography.h3,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  howItWorksDescription: {
    ...typography.body,
    lineHeight: 22,
  },
  ctaSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  ctaButton: {
    paddingVertical: spacing.lg,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaButtonText: {
    ...typography.h3,
    fontWeight: '700',
  },
});
