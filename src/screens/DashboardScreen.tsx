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
import { useCurrentUser, useBezyPrice } from '../hooks/useApi';
import { supabase } from '../services/supabaseService';

interface StreamingEarning {
  id: string;
  user_id: string;
  artist_name: string;
  track_name: string;
  bzy_earned: number;
  usd_value: number;
  stream_duration_seconds: number;
  created_at: string;
}

interface DashboardScreenProps {
  navigation: any;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({ navigation }) => {
  const { user } = useCurrentUser();
  const { data: bezyPriceData } = useBezyPrice();
  const [earnings, setEarnings] = useState<StreamingEarning[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const handleBack = () => {
    navigation.goBack();
  };

  const fetchStreamingEarnings = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('streaming_earnings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching streaming earnings:', error);
      } else {
        setEarnings(data || []);
      }
    } catch (error) {
      console.error('Error:', error);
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
    fetchStreamingEarnings();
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
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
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
              {formatDuration(item.stream_duration_seconds)}
            </Text>
            <Text style={styles.date}>{formatDate(item.created_at)}</Text>
          </View>
        </View>

        <View style={styles.earningInfo}>
          <Text style={styles.bzyAmount}>
            +{item.bzy_earned.toFixed(2)} BZY
          </Text>
          <Text style={styles.usdAmount}>
            ${bezyPriceData
              ? (item.bzy_earned * bezyPriceData.price_usd).toFixed(2)
              : item.usd_value.toFixed(2)
            }
          </Text>
        </View>
      </View>

      <View style={styles.earningIcon}>
        <Ionicons name="musical-notes" size={16} color={colors.brand.accent} />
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
                {calculateTotalBZY().toFixed(2)}
              </Text>
            </View>
            <Ionicons name="trending-up" size={24} color={colors.background.primary} />
          </View>

          <View style={[styles.summaryCard, { backgroundColor: colors.brand.primary }]}>
            <View style={styles.summaryContent}>
              <Text style={styles.summaryLabel}>Total USD Value</Text>
              <Text style={styles.summaryValue}>
                ${calculateTotalUSD().toFixed(2)}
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
              <Text style={styles.loadingText}>Loading earnings...</Text>
            </View>
          ) : earnings.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="musical-notes-outline" size={48} color={colors.text.secondary} />
              <Text style={styles.emptyTitle}>No streaming earnings yet</Text>
              <Text style={styles.emptyMessage}>
                Start streaming music to see your earnings appear here!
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
              <Text style={styles.statLabel}>Total Sessions</Text>
            </View>

            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {earnings.reduce((total, item) => total + item.stream_duration_seconds, 0) > 0
                  ? formatDuration(earnings.reduce((total, item) => total + item.stream_duration_seconds, 0))
                  : '0:00'
                }
              </Text>
              <Text style={styles.statLabel}>Total Time</Text>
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
