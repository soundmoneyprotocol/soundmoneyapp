/**
 * Artist Coins Marketplace Component
 * Displays trending coins, new coins, and leaderboard
 * Integrated into BezyScreen with tabs for different views
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useArtistCoinMarketplace, useSearchCoins } from '../hooks/useArtistCoins';
import { ArtistCoin, LeaderboardEntry } from '../services/artistCoinsService';

interface ArtistCoinsMarketplaceProps {
  navigation?: any;
  onCoinSelect?: (coin: ArtistCoin) => void;
}

export const ArtistCoinsMarketplace: React.FC<ArtistCoinsMarketplaceProps> = ({
  navigation,
  onCoinSelect,
}) => {
  const [activeTab, setActiveTab] = useState<'trending' | 'new' | 'leaderboard'>('trending');
  const [leaderboardSort, setLeaderboardSort] = useState<
    'volume' | 'market_cap' | 'holders' | 'price_change' | 'time'
  >('volume');

  const marketplace = useArtistCoinMarketplace({
    autoFetch: true,
    refreshInterval: 30000,
    leaderboardSortBy: leaderboardSort,
    coinsLimit: 50,
  });

  const { results: searchResults, search, clearSearch, loading: searchLoading } = useSearchCoins();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length >= 2) {
      await search(query, 50);
    } else {
      clearSearch();
    }
  };

  const handleCoinPress = (coin: ArtistCoin) => {
    marketplace.selectCoin(coin);
    onCoinSelect?.(coin);
  };

  const renderCoinCard = ({ item }: { item: ArtistCoin | LeaderboardEntry }) => (
    <TouchableOpacity style={styles.coinCard} onPress={() => handleCoinPress(item as ArtistCoin)}>
      {/* Rank Badge */}
      <View style={styles.rankBadge}>
        <Text style={styles.rankText}>#{item.rank}</Text>
      </View>

      {/* Coin Header */}
      <View style={styles.coinHeader}>
        {item.logo_url ? (
          <Image
            source={{ uri: item.logo_url }}
            style={styles.coinLogo}
            defaultSource={require('../../assets/placeholder.png')}
          />
        ) : (
          <View style={[styles.coinLogo, { backgroundColor: colors.background.tertiary }]}>
            <Text style={styles.coinLogoPlaceholder}>
              {item.symbol.substring(0, 2)}
            </Text>
          </View>
        )}

        <View style={styles.coinInfo}>
          <Text style={styles.coinName} numberOfLines={1}>
            {item.symbol}
          </Text>
          <Text style={styles.artistName} numberOfLines={1}>
            {item.artist_name}
          </Text>
        </View>

        <View style={styles.priceContainer}>
          <Text style={styles.price}>${item.price_usd.toFixed(4)}</Text>
          <Text
            style={[
              styles.priceChange,
              { color: item.price_change_24h >= 0 ? colors.brand.success : colors.error },
            ]}
          >
            {item.price_change_24h >= 0 ? '▲' : '▼'} {Math.abs(item.price_change_24h).toFixed(2)}%
          </Text>
        </View>
      </View>

      {/* Coin Stats */}
      <View style={styles.coinStats}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Market Cap</Text>
          <Text style={styles.statValue}>${(item.market_cap / 1000000).toFixed(2)}M</Text>
        </View>

        <View style={styles.statItem}>
          <Text style={styles.statLabel}>24h Volume</Text>
          <Text style={styles.statValue}>${(item.trading_volume_24h / 1000).toFixed(1)}K</Text>
        </View>

        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Holders</Text>
          <Text style={styles.statValue}>{(item.holders_count / 1000).toFixed(1)}K</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const getDisplayCoins = () => {
    if (searchQuery && searchResults.length > 0) {
      return searchResults;
    }

    switch (activeTab) {
      case 'new':
        return marketplace.newCoins;
      case 'leaderboard':
        return marketplace.leaderboard;
      case 'trending':
      default:
        return marketplace.trendingCoins;
    }
  };

  const displayCoins = getDisplayCoins();

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.text.secondary} />
          <Text
            style={styles.searchInput}
            onPress={() => {
              // Open search input
            }}
          >
            {searchQuery || 'Search coins...'}
          </Text>
        </View>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'trending' && styles.activeTab]}
          onPress={() => {
            setActiveTab('trending');
            clearSearch();
            setSearchQuery('');
          }}
        >
          <Ionicons
            name="trending-up"
            size={16}
            color={activeTab === 'trending' ? colors.brand.accent : colors.text.secondary}
            style={{ marginRight: spacing.xs }}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === 'trending' && styles.activeTabText,
            ]}
          >
            Trending
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'new' && styles.activeTab]}
          onPress={() => {
            setActiveTab('new');
            clearSearch();
            setSearchQuery('');
          }}
        >
          <Ionicons
            name="star"
            size={16}
            color={activeTab === 'new' ? colors.brand.accent : colors.text.secondary}
            style={{ marginRight: spacing.xs }}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === 'new' && styles.activeTabText,
            ]}
          >
            New
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'leaderboard' && styles.activeTab]}
          onPress={() => {
            setActiveTab('leaderboard');
            clearSearch();
            setSearchQuery('');
          }}
        >
          <Ionicons
            name="trophy"
            size={16}
            color={activeTab === 'leaderboard' ? colors.brand.accent : colors.text.secondary}
            style={{ marginRight: spacing.xs }}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === 'leaderboard' && styles.activeTabText,
            ]}
          >
            Top
          </Text>
        </TouchableOpacity>
      </View>

      {/* Leaderboard Sort Options */}
      {activeTab === 'leaderboard' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.sortContainer}
        >
          {(['volume', 'market_cap', 'holders', 'price_change'] as const).map((sort) => (
            <TouchableOpacity
              key={sort}
              style={[
                styles.sortButton,
                leaderboardSort === sort && styles.sortButtonActive,
              ]}
              onPress={() => setLeaderboardSort(sort)}
            >
              <Text
                style={[
                  styles.sortButtonText,
                  leaderboardSort === sort && styles.sortButtonTextActive,
                ]}
              >
                {sort === 'volume'
                  ? '📊 Volume'
                  : sort === 'market_cap'
                  ? '💰 Market Cap'
                  : sort === 'holders'
                  ? '👥 Holders'
                  : '📈 Price'}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Coins List */}
      {marketplace.loading && displayCoins.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.brand.accent} />
          <Text style={styles.loadingText}>Loading coins...</Text>
        </View>
      ) : displayCoins.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🎵</Text>
          <Text style={styles.emptyTitle}>No Coins Found</Text>
          <Text style={styles.emptyText}>
            {searchQuery ? 'Try a different search' : 'Check back later for new artist coins!'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={displayCoins}
          renderItem={renderCoinCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={marketplace.refreshing}
              onRefresh={marketplace.refresh}
              tintColor={colors.brand.accent}
            />
          }
          scrollEnabled={false}
        />
      )}

      {/* Selected Coin Details */}
      {marketplace.selectedCoin && (
        <View style={styles.selectedCoinDetail}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => marketplace.selectCoin(null)}
          >
            <Ionicons name="close" size={20} color={colors.text.primary} />
          </TouchableOpacity>

          <View style={styles.detailHeader}>
            {marketplace.selectedCoin.logo_url ? (
              <Image
                source={{ uri: marketplace.selectedCoin.logo_url }}
                style={styles.detailLogo}
              />
            ) : (
              <View style={styles.detailLogo}>
                <Text style={styles.detailLogoText}>
                  {marketplace.selectedCoin.symbol.substring(0, 2)}
                </Text>
              </View>
            )}
            <View style={styles.detailInfo}>
              <Text style={styles.detailSymbol}>{marketplace.selectedCoin.symbol}</Text>
              <Text style={styles.detailArtist}>{marketplace.selectedCoin.artist_name}</Text>
            </View>
          </View>

          <View style={styles.detailStats}>
            <View style={styles.detailStatItem}>
              <Text style={styles.detailStatLabel}>Price</Text>
              <Text style={styles.detailStatValue}>
                ${marketplace.selectedCoin.price_usd.toFixed(4)}
              </Text>
            </View>
            <View style={styles.detailStatItem}>
              <Text style={styles.detailStatLabel}>Market Cap</Text>
              <Text style={styles.detailStatValue}>
                ${(marketplace.selectedCoin.market_cap / 1000000).toFixed(2)}M
              </Text>
            </View>
            <View style={styles.detailStatItem}>
              <Text style={styles.detailStatLabel}>Supply</Text>
              <Text style={styles.detailStatValue}>
                {(marketplace.selectedCoin.supply / 1000000).toFixed(2)}M
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.tradeButton}>
            <Ionicons name="swap-horizontal" size={18} color={colors.background.primary} />
            <Text style={styles.tradeButtonText}>Trade Now</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  searchContainer: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.text.secondary,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.background.card,
  },
  activeTab: {
    backgroundColor: colors.brand.accent,
  },
  tabText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  activeTabText: {
    color: colors.background.primary,
  },
  sortContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  sortButton: {
    backgroundColor: colors.background.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    marginRight: spacing.sm,
  },
  sortButtonActive: {
    backgroundColor: colors.brand.accent,
  },
  sortButtonText: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '600',
    fontSize: 12,
  },
  sortButtonTextActive: {
    color: colors.background.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  emptyText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  coinCard: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  rankBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  rankText: {
    ...typography.caption,
    color: colors.background.primary,
    fontWeight: '700',
    fontSize: 10,
  },
  coinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  coinLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinLogoPlaceholder: {
    ...typography.h3,
    color: colors.text.secondary,
    fontWeight: '700',
  },
  coinInfo: {
    flex: 1,
  },
  coinName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  artistName: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  price: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  priceChange: {
    ...typography.caption,
    fontWeight: '600',
  },
  coinStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
    fontSize: 11,
  },
  statValue: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    fontSize: 12,
  },
  selectedCoinDetail: {
    backgroundColor: colors.background.card,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  closeButton: {
    alignSelf: 'flex-end',
    marginBottom: spacing.md,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  detailLogo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailLogoText: {
    ...typography.h2,
    color: colors.text.secondary,
    fontWeight: '700',
  },
  detailInfo: {
    flex: 1,
  },
  detailSymbol: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  detailArtist: {
    ...typography.body,
    color: colors.text.secondary,
  },
  detailStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: colors.background.primary,
    paddingVertical: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.lg,
  },
  detailStatItem: {
    alignItems: 'center',
  },
  detailStatLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  detailStatValue: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '700',
  },
  tradeButton: {
    backgroundColor: colors.brand.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 8,
    gap: spacing.sm,
  },
  tradeButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
  },
});
