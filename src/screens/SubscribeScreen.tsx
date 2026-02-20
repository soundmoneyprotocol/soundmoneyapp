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
import { EnrollmentApplication } from '../services/earningsEnrollmentService';

const { width } = Dimensions.get('window');

export const SubscribeScreen = () => {
  const [activeSeason, setActiveSeason] = useState('Season4');
  const [enrollmentModalVisible, setEnrollmentModalVisible] = useState(false);

  const seasons = ['Season4', 'Season3', 'Season2'];

  const leaderboardData = [
    { name: '@MULTAN', rank: '#1', score: '658365', avatar: 'M' },
    { name: '@CREZZANG', rank: '#2', score: '336691', avatar: 'C' },
    { name: '@EIRRAN.ETH', rank: '#3', score: '422300', avatar: 'E' },
    { name: '@DEGENFANS', rank: '#4', score: '522506', avatar: 'D' },
    { name: '@HANIASAH', rank: '#5', score: '997057', avatar: 'H' },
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
        Leaderboard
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

  const renderLeaderboardItem = (item: any, index: number) => (
    <View key={index} style={[styles.leaderboardItem, { backgroundColor: colors.background.card }]}>
      <View style={styles.rankContainer}>
        <Text style={[styles.rank, { color: colors.brand.accent }]}>
          {item.rank}
        </Text>
      </View>

      <View style={[styles.avatar, { backgroundColor: colors.brand.primary }]}>
        <Text style={[styles.avatarText, { color: colors.background.primary }]}>
          {item.avatar}
        </Text>
      </View>

      <View style={styles.userInfo}>
        <Text style={[styles.userName, { color: colors.text.primary }]}>
          {item.name}
        </Text>
      </View>

      <View style={styles.scoreContainer}>
        <Text style={[styles.score, { color: colors.text.primary }]}>
          {item.score}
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

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={[styles.searchBox, { backgroundColor: colors.background.card }]}>
            <Ionicons name="search" size={20} color={colors.text.secondary} />
            <TextInput
              placeholder="Search creators..."
              placeholderTextColor={colors.text.secondary}
              style={[styles.searchInput, { color: colors.text.primary }]}
            />
          </View>
        </View>

        {/* Leaderboard */}
        <View style={styles.leaderboard}>
          {leaderboardData.map(renderLeaderboardItem)}
        </View>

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
  leaderboard: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: 16,
    gap: spacing.md,
  },
  rankContainer: {
    width: 32,
  },
  rank: {
    ...typography.h4,
    fontWeight: '700',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.h4,
    fontWeight: '700',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    ...typography.body,
    fontWeight: '600',
  },
  scoreContainer: {
    alignItems: 'flex-end',
  },
  score: {
    ...typography.body,
    fontWeight: '700',
  },
  onboardingSection: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.h2,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    fontWeight: '600',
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
