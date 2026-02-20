import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useBezyPrice } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseService';
import { streamingHistoryService, StreamRecord } from '../services/streamingHistoryService';

interface StreamingEarning {
  id: string;
  user_id: string;
  artist_name: string;
  track_name: string;
  bzy_earned: number;
  usd_value: number;
  stream_duration_seconds: number;
  created_at: string;
  source: 'supabase' | 'local';
}

interface DashboardScreenProps {
  navigation: any;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({ navigation }) => {
  const { user } = useAuth();
  const { data: bezyPriceData } = useBezyPrice();
  const [earnings, setEarnings] = useState<StreamingEarning[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleBack = () => {
    navigation.goBack();
  };

  const convertStreamRecordToEarning = (record: StreamRecord): StreamingEarning => {
    return {
      id: record.id,
      user_id: record.userId,
      artist_name: record.artist,
      track_name: record.contentTitle,
      bzy_earned: parseFloat(record.amount),
      usd_value: parseFloat(record.amount) * 0.02, // Using fallback price
      stream_duration_seconds: record.duration,
      created_at: record.startTime,
      source: 'local',
    };
  };

  const fetchStreamingEarnings = async () => {
    if (!user?.id) {
      console.log('⚠️ Dashboard: No user ID available');
      setLoading(false);
      setError('No user logged in');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      console.log(`📊 Dashboard: Fetching earnings for user ID: ${user.id}`);

      const earningsData: StreamingEarning[] = [];

      // Fetch from Supabase
      try {
        console.log('📊 Dashboard: Fetching from Supabase streaming_earnings table...');
        const { data: supabaseData, error: supabaseError } = await supabase
          .from('streaming_earnings')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (supabaseError) {
          console.warn('⚠️ Dashboard: Supabase fetch error:', supabaseError);
        } else if (supabaseData) {
          console.log(`✅ Dashboard: Found ${supabaseData.length} records in Supabase`);
          earningsData.push(
            ...supabaseData.map(item => ({
              ...item,
              source: 'supabase' as const,
            }))
          );
        } else {
          console.log('ℹ️ Dashboard: No Supabase records found');
        }
      } catch (error) {
        console.error('❌ Dashboard: Error fetching from Supabase:', error);
      }

      // Fetch from local streaming history service
      try {
        console.log(`📊 Dashboard: Fetching from streamingHistoryService for user ${user.id}...`);
        const userStreams = await streamingHistoryService.getUserStreams(user.id);
        console.log(`✅ Dashboard: Retrieved ${userStreams.length} streams from service`);

        if (userStreams.length > 0) {
          console.log('📋 Stream details:', userStreams.map(s => ({
            id: s.id,
            title: s.contentTitle,
            artist: s.artist,
            amount: s.amount,
            duration: s.duration,
          })));
        }

        const localEarnings = userStreams
          .filter(record => record.status === 'completed')
          .map(convertStreamRecordToEarning);

        console.log(`📊 Dashboard: Converted ${localEarnings.length} completed streams`);
        earningsData.push(...localEarnings);
      } catch (error) {
        console.error('❌ Dashboard: Error fetching from streaming history service:', error);
      }

      // Sort by date descending and remove duplicates
      const uniqueEarnings = Array.from(
        new Map(earningsData.map(item => [item.id, item])).values()
      ).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      console.log(`📊 Dashboard: Total unique earnings: ${uniqueEarnings.length}`);
      setEarnings(uniqueEarnings);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('❌ Dashboard: Error:', error);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchStreamingEarnings();
    setRefreshing(false);
  };

  useEffect(() => {
    console.log('📊 Dashboard: Component mounted, user ID:', user?.id);
    if (user?.id) {
      fetchStreamingEarnings();
    }
  }, [user?.id]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (seconds: number) => {
    if (seconds < 60) {
      return `${seconds}s`;
    }
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  const calculateTotalBZY = () => {
    return earnings.reduce((total, earning) => total + earning.bzy_earned, 0);
  };

  const calculateTotalUSD = () => {
    if (bezyPriceData) {
      return calculateTotalBZY() * bezyPriceData.price_usd;
    }
    return earnings.reduce((total, earning) => total + earning.usd_value, 0);
  };

  const calculateTotalStreamTime = () => {
    return earnings.reduce((total, item) => total + item.stream_duration_seconds, 0);
  };

  const renderEarningItem = (item: StreamingEarning, index: number) => (
    <View key={item.id} style={styles.earningItem}>
      <View style={styles.earningContent}>
        <View style={styles.trackInfo}>
          <Text style={styles.trackName} numberOfLines={1}>
            {item.track_name}
          </Text>
          <Text style={styles.artistName} numberOfLines={1}>
            {item.artist_name}
          </Text>
          <View style={styles.metaInfo}>
            <Text style={styles.duration}>
              ⏱️ {formatDuration(item.stream_duration_seconds)}
            </Text>
            <Text style={styles.date}>{formatDate(item.created_at)}</Text>
            {item.source === 'local' && (
              <View style={styles.localBadge}>
                <Text style={styles.localBadgeText}>local</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.earningInfo}>
          <Text style={styles.bzyAmount}>
            +{item.bzy_earned.toFixed(4)} BZY
          </Text>
          <Text style={styles.usdAmount}>
            ${bezyPriceData
              ? (item.bzy_earned * bezyPriceData.price_usd).toFixed(4)
              : item.usd_value.toFixed(4)
            }
          </Text>
        </View>
      </View>

      <View style={styles.earningIcon}>
        <Ionicons
          name={item.source === 'local' ? 'phone' : 'cloud'}
          size={16}
          color={colors.brand.accent}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Streaming Dashboard</Text>

        <View style={styles.headerRight} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <View style={[styles.summaryCard, { backgroundColor: colors.brand.accent }]}>
            <View style={styles.summaryContent}>
              <Text style={styles.summaryLabel}>Total BZY Earned</Text>
              <Text style={styles.summaryValue}>
                {calculateTotalBZY().toFixed(4)}
              </Text>
            </View>
            <Ionicons name="trending-up" size={24} color={colors.background.primary} />
          </View>

          <View style={[styles.summaryCard, { backgroundColor: colors.brand.primary }]}>
            <View style={styles.summaryContent}>
              <Text style={styles.summaryLabel}>Total USD Value</Text>
              <Text style={styles.summaryValue}>
                ${calculateTotalUSD().toFixed(4)}
              </Text>
            </View>
            <Ionicons name="wallet" size={24} color={colors.background.primary} />
          </View>
        </View>

        {/* Current BZY Price */}
        {bezyPriceData && (
          <View style={styles.priceCard}>
            <Text style={styles.priceLabel}>Current BZY Price</Text>
            <Text style={styles.priceValue}>
              ${bezyPriceData.price_usd.toFixed(4)}
            </Text>
            <Text style={styles.priceUpdate}>
              Last updated: {formatDate(bezyPriceData.last_updated)}
            </Text>
          </View>
        )}

        {/* Earnings List */}
        <View style={styles.earningsSection}>
          <Text style={styles.sectionTitle}>Recent Streaming Activity</Text>

          {loading && earnings.length === 0 ? (
            <View style={styles.loadingContainer}>
              <Ionicons name="hourglass" size={32} color={colors.text.secondary} />
              <Text style={styles.loadingText}>Loading streaming history...</Text>
              <Text style={styles.loadingSubtext}>This may take a moment</Text>
            </View>
          ) : error && earnings.length === 0 ? (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={32} color={colors.error} />
              <Text style={styles.errorText}>Error: {error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : earnings.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="musical-notes-outline" size={48} color={colors.text.secondary} />
              <Text style={styles.emptyTitle}>No streaming history yet</Text>
              <Text style={styles.emptyMessage}>
                Start streaming music or live events to see your earnings appear here!
              </Text>
            </View>
          ) : (
            <View style={styles.earningsList}>
              {earnings.map(renderEarningItem)}
            </View>
          )}
        </View>

        {/* Stats Section */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Statistics</Text>

          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{earnings.length}</Text>
              <Text style={styles.statLabel}>Total Streams</Text>
            </View>

            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {calculateTotalStreamTime() > 0
                  ? `${Math.floor(calculateTotalStreamTime() / 60)}m`
                  : '0m'
                }
              </Text>
              <Text style={styles.statLabel}>Total Time</Text>
            </View>

            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {earnings.length > 0
                  ? (calculateTotalBZY() / earnings.length).toFixed(2)
                  : '0'
                }
              </Text>
              <Text style={styles.statLabel}>Avg BZY/Stream</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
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
  backButton: {
    padding: spacing.sm,
    marginLeft: -spacing.sm,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
  },
  headerRight: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  summaryContainer: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.md,
  },
  summaryCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderRadius: 16,
    shadowColor: colors.brand.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryContent: {
    flex: 1,
  },
  summaryLabel: {
    ...typography.caption,
    color: colors.background.primary,
    marginBottom: 4,
    opacity: 0.8,
  },
  summaryValue: {
    ...typography.h3,
    color: colors.background.primary,
    fontWeight: '700',
  },
  priceCard: {
    margin: spacing.lg,
    marginTop: 0,
    padding: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: 16,
    alignItems: 'center',
  },
  priceLabel: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: 4,
  },
  priceValue: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: 4,
  },
  priceUpdate: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  earningsSection: {
    padding: spacing.lg,
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.md,
  },
  loadingSubtext: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.sm,
  },
  errorContainer: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  errorText: {
    ...typography.body,
    color: colors.error,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.brand.accent,
    borderRadius: 8,
  },
  retryButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyTitle: {
    ...typography.h4,
    color: colors.text.primary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyMessage: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  earningsList: {
    gap: spacing.sm,
  },
  earningItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.xs,
  },
  earningContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trackInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  trackName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  artistName: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  metaInfo: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  duration: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '500',
  },
  date: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  localBadge: {
    backgroundColor: colors.brand.accent + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  localBadgeText: {
    ...typography.small,
    color: colors.brand.accent,
    fontWeight: '600',
    fontSize: 10,
  },
  earningInfo: {
    alignItems: 'flex-end',
  },
  bzyAmount: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '700',
    marginBottom: 2,
  },
  usdAmount: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  earningIcon: {
    marginLeft: spacing.sm,
  },
  statsSection: {
    padding: spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statItem: {
    flex: 1,
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.secondary,
  },
});
