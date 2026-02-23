import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';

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

const { width } = Dimensions.get('window');

interface LeaderboardScreenProps {
  navigation?: any;
  route?: any;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  navigation,
  route,
}) => {
  const [leaderboardData, setLeaderboardData] = useState<StreamingReward[]>([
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
    {
      id: '6',
      rank: 6,
      artistName: 'Jazz Collective',
      artistHandle: '@jazz_collective',
      trackName: 'Blue Note',
      totalStreams: 8923,
      artistEarned: 1287.45,
      listenersEarned: 987.34,
      listenerCount: 1876,
      dailyGrowth: 5.4,
      icon: '🎷',
    },
  ]);

  const [filterTab, setFilterTab] = useState<'artists' | 'listeners'>('artists');

  useEffect(() => {
    console.log('🏆 Leaderboard Screen loaded');
    console.log('   From:', route?.params?.from || 'unknown');
  }, []);

  const handleBack = () => {
    console.log('◀️ Going back from Leaderboard');
    // Go back to DataMonetization
    if (route?.params?.from === 'data-monetization') {
      navigation?.navigate('Account', {
        screen: 'DataMonetization',
      });
    } else {
      navigation?.goBack();
    }
  };

  const handleExploreMore = () => {
    console.log('📊 Viewing all leaderboards');
    // Navigate to Subscribe screen (full leaderboards)
    navigation?.navigate('Home', {
      screen: 'Subscribe',
    });
  };

  const handleGoHome = () => {
    console.log('🏠 Going to home');
    navigation?.navigate('Home');
  };

  const renderLeaderboardItem = ({ item }: { item: StreamingReward }) => (
    <View style={styles.leaderboardItem}>
      {/* Rank Badge */}
      <View style={styles.rankBadge}>
        <Text style={styles.rankIcon}>
          {item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : item.rank === 3 ? '🥉' : `#${item.rank}`}
        </Text>
      </View>

      {/* Main Content */}
      <View style={styles.itemContent}>
        {/* Artist Info */}
        <View style={styles.artistInfo}>
          <Text style={styles.artistIcon}>{item.icon}</Text>
          <View style={styles.artistDetails}>
            <Text style={styles.artistName}>{item.artistName}</Text>
            <Text style={styles.trackName}>{item.trackName}</Text>
            <Text style={styles.artistHandle}>{item.artistHandle}</Text>
          </View>
        </View>

        {/* Streaming Stats */}
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Streams</Text>
            <Text style={styles.statValue}>{item.totalStreams.toLocaleString()}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Listeners</Text>
            <Text style={styles.statValue}>{item.listenerCount.toLocaleString()}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Growth</Text>
            <Text style={[styles.statValue, { color: colors.brand.success }]}>
              +{item.dailyGrowth}%
            </Text>
          </View>
        </View>

        {/* Earnings Breakdown */}
        <View style={styles.earningsContainer}>
          <View style={styles.earningBox}>
            <Text style={styles.earningLabel}>Artist Earned</Text>
            <Text style={styles.earningValue}>{item.artistEarned.toFixed(2)} BZY</Text>
            <Text style={styles.earningSubtext}>($0.01/sec)</Text>
          </View>
          <View style={[styles.earningBox, styles.listenerEarningBox]}>
            <Text style={styles.earningLabel}>Listeners Earned</Text>
            <Text style={styles.earningValue}>{item.listenersEarned.toFixed(2)} BZY</Text>
            <Text style={styles.earningSubtext}>
              Avg: {(item.listenersEarned / item.listenerCount).toFixed(2)} BZY/listener
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[colors.background.primary, colors.background.secondary]}
        style={styles.gradient}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🏆 Streaming Leaderboard</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Progress Indicator - Final Step */}
        <View style={styles.progressContainer}>
          <View style={styles.progressStep}>
            <View style={[styles.stepCircle, styles.stepCircleComplete]}>
              <Ionicons name="checkmark" size={20} color={colors.background.primary} />
            </View>
            <Text style={[styles.stepLabel, styles.stepLabelComplete]}>Data Setup</Text>
          </View>
          <View style={styles.progressLine} />
          <View style={styles.progressStep}>
            <View style={[styles.stepCircle, styles.stepCircleActive]}>
              <Text style={styles.stepNumber}>2</Text>
            </View>
            <Text style={[styles.stepLabel, styles.stepLabelActive]}>Leaderboard</Text>
          </View>
        </View>

        {/* Completion Badge */}
        <View style={styles.completionBadge}>
          <Ionicons name="checkmark-circle" size={24} color={colors.brand.success} />
          <View style={styles.completionText}>
            <Text style={styles.completionTitle}>Setup Complete! 🎉</Text>
            <Text style={styles.completionSubtext}>
              You're all set to start earning from streaming rewards
            </Text>
          </View>
        </View>

        {/* Filter Tabs */}
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[styles.filterTab, filterTab === 'artists' && styles.filterTabActive]}
            onPress={() => setFilterTab('artists')}
          >
            <Text style={[styles.filterTabText, filterTab === 'artists' && styles.filterTabTextActive]}>
              🎤 Top Artists
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, filterTab === 'listeners' && styles.filterTabActive]}
            onPress={() => setFilterTab('listeners')}
          >
            <Text
              style={[styles.filterTabText, filterTab === 'listeners' && styles.filterTabTextActive]}
            >
              👥 Top Listeners
            </Text>
          </TouchableOpacity>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={20} color={colors.brand.accent} />
          <Text style={styles.infoText}>
            Artists earn $0.01 per second their tracks are streamed. Listeners earn based on artist pricing and listening time.
          </Text>
        </View>

        {/* Leaderboard List */}
        <FlatList
          data={leaderboardData}
          renderItem={renderLeaderboardItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={true}
        />

        {/* Action Buttons */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity
            style={styles.secondaryActionButton}
            onPress={handleExploreMore}
          >
            <Ionicons name="open-outline" size={20} color={colors.text.primary} />
            <Text style={styles.secondaryActionButtonText}>View All Leaderboards</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.primaryActionButton}
            onPress={handleGoHome}
          >
            <Ionicons name="home" size={20} color={colors.background.primary} />
            <Text style={styles.primaryActionButtonText}>Start Earning</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpacing} />
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  backButton: {
    padding: spacing.sm,
  },
  headerTitle: {
    ...typography.heading,
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
  },
  headerSpacer: {
    width: 32,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  progressStep: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  stepCircleComplete: {
    backgroundColor: colors.brand.success + '20',
    borderColor: colors.brand.success,
  },
  stepCircleActive: {
    backgroundColor: colors.brand.accent + '20',
    borderColor: colors.brand.accent,
  },
  stepNumber: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
  },
  stepLabel: {
    ...typography.small,
    fontWeight: '600',
  },
  stepLabelComplete: {
    color: colors.brand.success,
  },
  stepLabelActive: {
    color: colors.brand.accent,
  },
  progressLine: {
    width: 40,
    height: 2,
    backgroundColor: colors.border.primary,
  },
  completionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.brand.success + '15',
    borderRadius: 12,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.brand.success + '30',
  },
  completionText: {
    flex: 1,
  },
  completionTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  completionSubtext: {
    ...typography.small,
    color: colors.text.secondary,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  filterTab: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
    alignItems: 'center',
  },
  filterTabActive: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  filterTabText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  filterTabTextActive: {
    color: colors.background.primary,
  },
  infoCard: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.brand.accent + '15',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  infoText: {
    ...typography.small,
    color: colors.text.secondary,
    flex: 1,
    paddingTop: spacing.xs,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  leaderboardItem: {
    borderRadius: 12,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
    overflow: 'hidden',
  },
  rankBadge: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.brand.accent + '20',
    alignItems: 'center',
  },
  rankIcon: {
    fontSize: 18,
    fontWeight: '700',
  },
  itemContent: {
    padding: spacing.md,
  },
  artistInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  artistIcon: {
    fontSize: 40,
  },
  artistDetails: {
    flex: 1,
  },
  artistName: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
  },
  trackName: {
    ...typography.small,
    color: colors.text.secondary,
    fontStyle: 'italic',
  },
  artistHandle: {
    ...typography.small,
    color: colors.brand.accent,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  stat: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.background.primary,
    alignItems: 'center',
  },
  statLabel: {
    ...typography.small,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  statValue: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
  },
  earningsContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  earningBox: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.brand.accent + '10',
    borderLeftWidth: 3,
    borderLeftColor: colors.brand.accent,
  },
  listenerEarningBox: {
    backgroundColor: colors.brand.secondary + '10',
    borderLeftColor: colors.brand.secondary,
  },
  earningLabel: {
    ...typography.small,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  earningValue: {
    ...typography.body,
    fontWeight: '700',
    color: colors.brand.accent,
    marginBottom: spacing.xs,
  },
  earningSubtext: {
    ...typography.small,
    color: colors.text.secondary,
    fontSize: 10,
  },
  actionButtonsContainer: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  primaryActionButton: {
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  primaryActionButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.background.primary,
  },
  secondaryActionButton: {
    backgroundColor: colors.background.card,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  secondaryActionButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
  },
  bottomSpacing: {
    height: spacing.xl,
  },
});
