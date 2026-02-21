/**
 * Feed Screen
 * Displays all songs and live streams the user has played
 * Shows streaming history with earnings information
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { streamingHistoryService } from '../services/streamingHistoryService';

interface FeedScreenProps {
  navigation?: any;
}

interface StreamItem {
  index: number;
  id: string;
  type: 'music' | 'live_event';
  title: string;
  artist: string;
  coverArt?: string;
  bzyAmount: string;
  duration: number; // seconds
  timestamp: string;
  status?: string;
}

export const FeedScreen: React.FC<FeedScreenProps> = ({ navigation }) => {
  const { user } = useAuth();
  const [streamItems, setStreamItems] = useState<StreamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'music' | 'live_event'>('all');

  useEffect(() => {
    loadStreamingHistory();
  }, [user?.id]);

  const loadStreamingHistory = async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const streams = await streamingHistoryService.getUserStreams(user.id);

      // Convert to feed items and sort by timestamp (newest first)
      const feedItems: StreamItem[] = streams
        .map((stream, idx) => ({
          index: idx,
          id: `stream-${idx}-${stream.contentId}-${Date.now()}`,
          type: stream.type,
          title: stream.contentTitle,
          artist: stream.artist,
          coverArt: undefined,
          bzyAmount: stream.amount, // Map 'amount' from StreamRecord to 'bzyAmount'
          duration: stream.duration,
          timestamp: stream.startTime, // Map 'startTime' to 'timestamp'
          status: stream.status,
        }))
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      setStreamItems(feedItems);
      console.log(`✅ Loaded ${feedItems.length} streaming history items`);
    } catch (error) {
      console.error('Error loading streaming history:', error);
      Alert.alert('Error', 'Failed to load streaming history');
    } finally {
      setLoading(false);
    }
  };

  const getFilteredItems = () => {
    if (filter === 'all') return streamItems;
    return streamItems.filter(item => item.type === filter);
  };

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const calculateUSDValue = (bzyAmount: string): string => {
    const bzy = parseFloat(bzyAmount || '0');
    if (isNaN(bzy)) return '0.0000';
    const usd = bzy * 0.02; // $0.02 per BZY
    return usd.toFixed(4);
  };

  const renderStreamItem = ({ item }: { item: StreamItem }) => {
    const isMusic = item.type === 'music';
    const emoji = isMusic ? '🎵' : '🎤';

    return (
      <View style={[styles.streamItem, { backgroundColor: colors.background.card }]}>
        {/* Cover Art / Icon */}
        <View style={styles.coverContainer}>
          {typeof item.coverArt === 'string' && item.coverArt.startsWith('http') ? (
            <Image
              source={{ uri: item.coverArt }}
              style={styles.coverImage}
              onError={() => {
                // Fallback handled
              }}
            />
          ) : (
            <View style={[styles.coverEmoji, { backgroundColor: colors.background.tertiary }]}>
              <Text style={styles.coverEmojiText}>{emoji}</Text>
            </View>
          )}
        </View>

        {/* Stream Info */}
        <View style={styles.infoContainer}>
          <Text style={[styles.streamTitle, { color: colors.text.primary }]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={[styles.streamArtist, { color: colors.text.secondary }]} numberOfLines={1}>
            {item.artist}
          </Text>

          {/* Meta Info */}
          <View style={styles.metaContainer}>
            <View style={styles.metaItem}>
              <Ionicons
                name={isMusic ? 'musical-notes' : 'radio'}
                size={12}
                color={colors.text.secondary}
                style={{ marginRight: 4 }}
              />
              <Text style={[styles.metaText, { color: colors.text.secondary }]}>
                {formatDuration(item.duration)}
              </Text>
            </View>

            <View style={styles.metaItem}>
              <Ionicons
                name="calendar"
                size={12}
                color={colors.text.secondary}
                style={{ marginRight: 4 }}
              />
              <Text style={[styles.metaText, { color: colors.text.secondary }]}>
                {formatDate(item.timestamp)}
              </Text>
            </View>

            <View style={[styles.typeTag, { backgroundColor: isMusic ? colors.brand.accent + '20' : colors.brand.orange + '20' }]}>
              <Text style={[styles.typeTagText, { color: isMusic ? colors.brand.accent : colors.brand.orange }]}>
                {isMusic ? 'Song' : 'Live'}
              </Text>
            </View>
          </View>
        </View>

        {/* Earnings */}
        <View style={styles.earningsContainer}>
          <Text style={[styles.bzyAmount, { color: colors.brand.accent }]}>
            {parseFloat(item.bzyAmount || '0').toFixed(4)}
          </Text>
          <Text style={[styles.bzyLabel, { color: colors.text.secondary }]}>BZY</Text>
          <Text style={[styles.usdValue, { color: colors.text.secondary }]}>
            ≈${calculateUSDValue(item.bzyAmount)}
          </Text>
        </View>
      </View>
    );
  };

  const filteredItems = getFilteredItems();
  const totalBZY = filteredItems.reduce((sum, item) => {
    const amount = parseFloat(item.bzyAmount || '0');
    return sum + (isNaN(amount) ? 0 : amount);
  }, 0);
  const totalUSD = totalBZY * 0.02;

  const handleGoBack = useCallback(() => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation?.navigate('More');
    }
  }, [navigation]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text.primary }]}>Listening History</Text>
        <TouchableOpacity
          onPress={loadStreamingHistory}
          style={styles.refreshButton}
          disabled={loading}
        >
          <Ionicons name="refresh" size={24} color={colors.brand.accent} />
        </TouchableOpacity>
      </View>

      {/* Stats Summary */}
      <View style={styles.statsContainer}>
        <View style={[styles.statCard, { backgroundColor: colors.background.card }]}>
          <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Total Earnings</Text>
          <Text style={[styles.statValue, { color: colors.brand.accent }]}>
            {isNaN(totalBZY) ? '0.0000' : totalBZY.toFixed(4)} BZY
          </Text>
          <Text style={[styles.statUSD, { color: colors.text.secondary }]}>
            ≈ ${isNaN(totalUSD) ? '0.0000' : totalUSD.toFixed(4)} USD
          </Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.background.card }]}>
          <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Total Streams</Text>
          <Text style={[styles.statValue, { color: colors.text.primary }]}>
            {filteredItems.length}
          </Text>
          <Text style={[styles.statUSD, { color: colors.text.secondary }]}>
            {filteredItems.length} {filteredItems.length === 1 ? 'stream' : 'streams'}
          </Text>
        </View>
      </View>

      {/* Filter Buttons */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === 'all' && styles.filterButtonActive,
            { backgroundColor: filter === 'all' ? colors.brand.accent : colors.background.card },
          ]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterButtonText, { color: filter === 'all' ? colors.background.primary : colors.text.primary }]}>
            All
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === 'music' && styles.filterButtonActive,
            { backgroundColor: filter === 'music' ? colors.brand.accent : colors.background.card },
          ]}
          onPress={() => setFilter('music')}
        >
          <Text style={[styles.filterButtonText, { color: filter === 'music' ? colors.background.primary : colors.text.primary }]}>
            🎵 Songs
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === 'live_event' && styles.filterButtonActive,
            { backgroundColor: filter === 'live_event' ? colors.brand.accent : colors.background.card },
          ]}
          onPress={() => setFilter('live_event')}
        >
          <Text style={[styles.filterButtonText, { color: filter === 'live_event' ? colors.background.primary : colors.text.primary }]}>
            🎤 Live
          </Text>
        </TouchableOpacity>
      </View>

      {/* Stream List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.brand.accent} />
          <Text style={[styles.loadingText, { color: colors.text.secondary }]}>Loading your history...</Text>
        </View>
      ) : filteredItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyEmoji]}>🎵</Text>
          <Text style={[styles.emptyTitle, { color: colors.text.primary }]}>No Streams Yet</Text>
          <Text style={[styles.emptyText, { color: colors.text.secondary }]}>
            {filter === 'all' ? 'Start listening to music and live events to build your history!' : `No ${filter === 'music' ? 'songs' : 'live events'} yet`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          renderItem={renderStreamItem}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          contentContainerStyle={styles.listContent}
          scrollEnabled={true}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    ...typography.h2,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
    marginLeft: -spacing.lg,
  },
  refreshButton: {
    padding: spacing.sm,
    marginRight: -spacing.sm,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  statLabel: {
    ...typography.caption,
    fontWeight: '600',
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  statValue: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  statUSD: {
    ...typography.small,
    textAlign: 'center',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  filterButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonActive: {
    // Styling handled inline
  },
  filterButtonText: {
    ...typography.caption,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...typography.body,
    marginTop: spacing.md,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  emptyText: {
    ...typography.body,
    textAlign: 'center',
    lineHeight: 22,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  streamItem: {
    flexDirection: 'row',
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.xs,
    alignItems: 'center',
  },
  coverContainer: {
    marginRight: spacing.md,
  },
  coverImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
  },
  coverEmoji: {
    width: 50,
    height: 50,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverEmojiText: {
    fontSize: 24,
  },
  infoContainer: {
    flex: 1,
  },
  streamTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: 2,
  },
  streamArtist: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  metaContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    ...typography.caption,
    fontSize: 11,
  },
  typeTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeTagText: {
    ...typography.small,
    fontSize: 10,
    fontWeight: '600',
  },
  earningsContainer: {
    alignItems: 'flex-end',
    marginLeft: spacing.md,
  },
  bzyAmount: {
    ...typography.body,
    fontWeight: '700',
  },
  bzyLabel: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '600',
  },
  usdValue: {
    ...typography.small,
    fontSize: 10,
    marginTop: 2,
  },
});
