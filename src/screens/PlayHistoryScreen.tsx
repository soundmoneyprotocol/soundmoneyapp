import React, { useState, useEffect, useFocusEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { PlayHistoryService, PlaySession, PlayStats } from '../services/playHistoryService';

interface PlayHistoryScreenProps {
  navigation?: any;
  route?: any;
}

export const PlayHistoryScreen: React.FC<PlayHistoryScreenProps> = ({
  navigation,
  route,
}) => {
  const [stats, setStats] = useState<PlayStats>({
    totalTracks: 0,
    totalPlayTime: 0,
    totalEarnings: 0,
    averagePlayDuration: 0,
    topTracksToday: [],
    recentPlays: [],
  });
  const [todayEarnings, setTodayEarnings] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch stats when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      loadStats();
    }, [])
  );

  const loadStats = async () => {
    try {
      setLoading(true);
      const [playStats, today] = await Promise.all([
        PlayHistoryService.getPlayStats(),
        PlayHistoryService.getTodayEarnings(),
      ]);
      setStats(playStats);
      setTodayEarnings(today);
    } catch (error) {
      console.error('❌ Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Play History?',
      'Are you sure you want to delete all play history? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await PlayHistoryService.clearHistory();
            await loadStats();
            Alert.alert('✅ Cleared', 'Play history has been cleared');
          },
        },
      ]
    );
  };

  const renderPlayItem = ({ item }: { item: PlaySession }) => {
    const playDate = new Date(item.startTime);
    const timeString = playDate.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const dateString = playDate.toLocaleDateString();

    return (
      <View style={styles.playItem}>
        <View style={styles.playIcon}>
          <Text style={styles.playIconEmoji}>🎵</Text>
        </View>

        <View style={styles.playInfo}>
          <Text style={styles.playTitle}>{item.trackTitle}</Text>
          <Text style={styles.playArtist}>{item.artist}</Text>
          <View style={styles.playMeta}>
            <Text style={styles.playTime}>
              {timeString}
            </Text>
            <Text style={styles.playDuration}>
              • {PlayHistoryService.formatDuration(item.duration)}
            </Text>
            <Text style={styles.playCompletion}>
              • {item.completionPercentage}%
            </Text>
          </View>
        </View>

        <View style={styles.playEarnings}>
          <Text style={styles.earningsBZY}>{item.earningsInBZY.toFixed(2)}</Text>
          <Text style={styles.earningsLabel}>BZY</Text>
          <Text style={styles.earningsUSD}>${item.earningsInUSD.toFixed(2)}</Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={[colors.background.primary, colors.background.secondary]}
          style={styles.gradient}
        >
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.brand.accent} />
            <Text style={styles.loadingText}>Loading play history...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[colors.background.primary, colors.background.secondary]}
        style={styles.gradient}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation?.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>📊 Play History</Text>
          <TouchableOpacity
            onPress={handleClearHistory}
            style={styles.clearButton}
          >
            <Ionicons name="trash-outline" size={20} color={colors.text.secondary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Today's Earnings Card */}
          <View style={styles.earningsCard}>
            <LinearGradient
              colors={[colors.brand.accent, colors.brand.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.earningsGradient}
            >
              <View>
                <Text style={styles.earningsCardLabel}>Today's Earnings</Text>
                <Text style={styles.earningsCardValue}>{todayEarnings.toFixed(2)} BZY</Text>
                <Text style={styles.earningsCardUSD}>
                  ${(todayEarnings * 0.50).toFixed(2)} USD
                </Text>
              </View>
              <Text style={styles.earningsCardIcon}>💰</Text>
            </LinearGradient>
          </View>

          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>🎵</Text>
              <Text style={styles.statValue}>{stats.totalTracks}</Text>
              <Text style={styles.statLabel}>Total Plays</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statIcon}>⏱️</Text>
              <Text style={styles.statValue}>
                {PlayHistoryService.formatDuration(stats.totalPlayTime)}
              </Text>
              <Text style={styles.statLabel}>Total Time</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statIcon}>💎</Text>
              <Text style={styles.statValue}>{stats.totalEarnings.toFixed(1)}</Text>
              <Text style={styles.statLabel}>All Time BZY</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statIcon}>📈</Text>
              <Text style={styles.statValue}>
                {PlayHistoryService.formatDuration(stats.averagePlayDuration)}
              </Text>
              <Text style={styles.statLabel}>Avg Duration</Text>
            </View>
          </View>

          {/* Top Tracks Today */}
          {stats.topTracksToday.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🔥 Top Tracks Today</Text>
              <View style={styles.topTracksContainer}>
                {stats.topTracksToday.map((track, index) => (
                  <View key={track.id} style={styles.topTrackItem}>
                    <View style={styles.rankBadge}>
                      <Text style={styles.rankNumber}>#{index + 1}</Text>
                    </View>
                    <View style={styles.topTrackInfo}>
                      <Text style={styles.topTrackTitle}>{track.trackTitle}</Text>
                      <Text style={styles.topTrackArtist}>{track.artist}</Text>
                    </View>
                    <Text style={styles.topTrackEarnings}>{track.earningsInBZY.toFixed(2)} BZY</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Recent Plays */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📜 Recent Plays</Text>
            {stats.recentPlays.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>🎵</Text>
                <Text style={styles.emptyTitle}>No plays yet</Text>
                <Text style={styles.emptyDescription}>
                  Start playing music to see your history and earnings!
                </Text>
              </View>
            ) : (
              <FlatList
                data={stats.recentPlays}
                renderItem={renderPlayItem}
                keyExtractor={item => item.id}
                scrollEnabled={false}
                contentContainerStyle={styles.playsList}
              />
            )}
          </View>

          {/* Info Card */}
          <View style={styles.infoCard}>
            <Ionicons name="information-circle" size={20} color={colors.brand.accent} />
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>How Earnings Work</Text>
              <Text style={styles.infoText}>
                You earn $0.01 USD per second of listening. Each song logged to your history contributes to both your personal earnings and supports the creators.
              </Text>
            </View>
          </View>
        </ScrollView>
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
    marginLeft: -spacing.sm,
  },
  headerTitle: {
    ...typography.h2,
    fontWeight: '700',
    color: colors.text.primary,
  },
  clearButton: {
    padding: spacing.sm,
    marginRight: -spacing.sm,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.lg,
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
  },
  earningsCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    borderRadius: 16,
    overflow: 'hidden',
  },
  earningsGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xl,
  },
  earningsCardLabel: {
    ...typography.small,
    color: colors.background.primary + 'B0',
    marginBottom: spacing.xs,
  },
  earningsCardValue: {
    ...typography.h1,
    fontWeight: '700',
    color: colors.background.primary,
    marginBottom: spacing.xs,
  },
  earningsCardUSD: {
    ...typography.body,
    color: colors.background.primary + 'D0',
  },
  earningsCardIcon: {
    fontSize: 48,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
    gap: spacing.sm,
  },
  statIcon: {
    fontSize: 24,
  },
  statValue: {
    ...typography.body,
    fontWeight: '700',
    color: colors.brand.accent,
  },
  statLabel: {
    ...typography.small,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  section: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  topTracksContainer: {
    gap: spacing.md,
  },
  topTrackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
    gap: spacing.md,
  },
  rankBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brand.accent + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNumber: {
    ...typography.body,
    fontWeight: '700',
    color: colors.brand.accent,
  },
  topTrackInfo: {
    flex: 1,
  },
  topTrackTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  topTrackArtist: {
    ...typography.small,
    color: colors.text.secondary,
  },
  topTrackEarnings: {
    ...typography.body,
    fontWeight: '600',
    color: colors.brand.accent,
  },
  playsList: {
    gap: spacing.md,
  },
  playItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
    gap: spacing.md,
  },
  playIcon: {
    width: 45,
    height: 45,
    borderRadius: 8,
    backgroundColor: colors.brand.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIconEmoji: {
    fontSize: 20,
  },
  playInfo: {
    flex: 1,
  },
  playTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  playArtist: {
    ...typography.small,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  playMeta: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  playTime: {
    ...typography.small,
    color: colors.brand.accent,
    fontSize: 11,
  },
  playDuration: {
    ...typography.small,
    color: colors.text.secondary,
    fontSize: 11,
  },
  playCompletion: {
    ...typography.small,
    color: colors.text.secondary,
    fontSize: 11,
  },
  playEarnings: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  earningsBZY: {
    ...typography.body,
    fontWeight: '700',
    color: colors.brand.accent,
  },
  earningsLabel: {
    ...typography.small,
    color: colors.text.secondary,
    fontSize: 10,
  },
  earningsUSD: {
    ...typography.small,
    color: colors.text.secondary,
    fontSize: 10,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  emptyDescription: {
    ...typography.small,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    backgroundColor: colors.brand.accent + '10',
    borderRadius: 12,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    gap: spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  infoText: {
    ...typography.small,
    color: colors.text.secondary,
  },
});
