import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  FlatList,
  ScrollView,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Image,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { feedDiscoveryService, Track, FeedFilter, BoostTier } from '../services/feedDiscoveryService';

interface FeedModalProps {
  visible: boolean;
  onClose: () => void;
}

type TabType = 'curated' | 'all_uploads' | 'trending' | 'boost_shop';
type FilterType = 'new' | 'trending' | 'electronic' | 'indie' | 'all';

const { width } = Dimensions.get('window');

export const FeedModal: React.FC<FeedModalProps> = ({
  visible,
  onClose,
}) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('curated');
  const [activeFilter, setActiveFilter] = useState<FilterType>('trending');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Feed data
  const [curatedFeed, setCuratedFeed] = useState<Track[]>([]);
  const [allUploadsFeed, setAllUploadsFeed] = useState<Track[]>([]);
  const [trendingFeed, setTrendingFeed] = useState<Track[]>([]);

  // Boost shop
  const [boostTiers, setBoostTiers] = useState<BoostTier[]>([]);
  const [selectedTrackForBoost, setSelectedTrackForBoost] = useState<string | null>(null);

  // Pagination
  const [hasMoreData, setHasMoreData] = useState(true);
  const [currentOffset, setCurrentOffset] = useState(0);

  useEffect(() => {
    if (visible && user) {
      loadFeedData();
      setBoostTiers(feedDiscoveryService.getBoostTiers());
    }
  }, [visible, user, activeTab]);

  const loadFeedData = async (refresh = false) => {
    if (!user) return;

    setLoading(!refresh);
    if (refresh) setRefreshing(true);

    try {
      const offset = refresh ? 0 : currentOffset;

      switch (activeTab) {
        case 'curated':
          const curatedFilter: FeedFilter = {
            type: 'curated',
            genre: activeFilter !== 'all' ? activeFilter : undefined,
          };
          const curated = await feedDiscoveryService.getFeed(user.id, curatedFilter, 20, offset);
          setCuratedFeed(refresh ? curated : [...curatedFeed, ...curated]);
          break;

        case 'all_uploads':
          const allFilter: FeedFilter = {
            type: 'all_uploads',
            time_range: 'week'
          };
          const allUploads = await feedDiscoveryService.getFeed(user.id, allFilter, 20, offset);
          setAllUploadsFeed(refresh ? allUploads : [...allUploadsFeed, ...allUploads]);
          break;

        case 'trending':
          const trendingFilter: FeedFilter = {
            type: 'trending',
            time_range: 'day'
          };
          const trending = await feedDiscoveryService.getFeed(user.id, trendingFilter, 20, offset);
          setTrendingFeed(refresh ? trending : [...trendingFeed, ...trending]);
          break;
      }

      setCurrentOffset(refresh ? 20 : offset + 20);
      setHasMoreData(true); // In production, check if we received fewer items than requested
    } catch (error) {
      console.error('Error loading feed data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setCurrentOffset(0);
    loadFeedData(true);
  };

  const handleLoadMore = () => {
    if (!loading && hasMoreData) {
      loadFeedData(false);
    }
  };

  const handlePlayTrack = (track: Track) => {
    console.log('Playing track:', track.title);
    // TODO: Integrate with audio player
  };

  const handleLikeTrack = (trackId: string) => {
    console.log('Liked track:', trackId);
    // TODO: Update like count and user preferences
  };

  const handleShareTrack = (track: Track) => {
    console.log('Sharing track:', track.title);
    // TODO: Implement share functionality
  };

  const handlePurchaseBoost = async (trackId: string, boostTierId: string) => {
    if (!user) return;

    const tier = boostTiers.find(t => t.id === boostTierId);
    if (!tier) return;

    Alert.alert(
      'Purchase Boost',
      `Purchase ${tier.name} for ${tier.price_bezy} BEZY?\n\nThis will promote your track for ${tier.duration_hours} hours with ${tier.guaranteed_impressions.toLocaleString()} guaranteed impressions.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Purchase',
          onPress: async () => {
            try {
              const result = await feedDiscoveryService.purchaseBoost(trackId, user.id, boostTierId);

              if (result.success) {
                Alert.alert('Success', 'Boost purchased successfully! Your track will start receiving enhanced promotion.');
                handleRefresh(); // Refresh feed to show boosted track
              } else {
                Alert.alert('Error', result.error || 'Failed to purchase boost');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to process boost purchase');
            }
          }
        }
      ]
    );
  };

  const renderTrackItem = ({ item: track }: { item: Track }) => (
    <View style={styles.trackItem}>
      {/* Track Header */}
      <View style={styles.trackHeader}>
        <View style={styles.artistInfo}>
          <View style={styles.artistAvatar}>
            <Text style={styles.artistAvatarText}>
              {track.artist_name.charAt(0)}
            </Text>
          </View>
          <View>
            <Text style={styles.artistName}>{track.artist_name}</Text>
            <View style={styles.artistStats}>
              <Text style={styles.followerCount}>
                {track.artist_follower_count.toLocaleString()} followers
              </Text>
              {track.artist_follower_count < 1000 && (
                <View style={styles.emergingBadge}>
                  <Text style={styles.emergingText}>Emerging</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {track.boost_active && (
          <View style={[styles.boostBadge, { backgroundColor: colors.brand.accent }]}>
            <Ionicons name="rocket" size={12} color={colors.background.primary} />
            <Text style={styles.boostText}>BOOSTED</Text>
          </View>
        )}
      </View>

      {/* Track Cover and Info */}
      <View style={styles.trackContent}>
        <TouchableOpacity
          style={styles.trackCover}
          onPress={() => handlePlayTrack(track)}
        >
          {track.cover_image_url ? (
            <Image source={{ uri: track.cover_image_url }} style={styles.coverImage} />
          ) : (
            <View style={styles.placeholderCover}>
              <Ionicons name="musical-notes" size={32} color={colors.text.secondary} />
            </View>
          )}
          <View style={styles.playOverlay}>
            <Ionicons name="play-circle" size={40} color={colors.background.primary} />
          </View>
        </TouchableOpacity>

        <View style={styles.trackInfo}>
          <Text style={styles.trackTitle}>{track.title}</Text>
          <Text style={styles.trackGenre}>{track.genre}</Text>

          <View style={styles.trackMetrics}>
            <View style={styles.metric}>
              <Ionicons name="play" size={14} color={colors.text.secondary} />
              <Text style={styles.metricText}>{track.play_count}</Text>
            </View>
            <View style={styles.metric}>
              <Ionicons name="heart" size={14} color={colors.text.secondary} />
              <Text style={styles.metricText}>{track.like_count}</Text>
            </View>
            <View style={styles.metric}>
              <Ionicons name="share" size={14} color={colors.text.secondary} />
              <Text style={styles.metricText}>{track.share_count}</Text>
            </View>
          </View>

          {/* Algorithm Insights */}
          <View style={styles.algorithmInsights}>
            <View style={styles.scoreBar}>
              <Text style={styles.scoreLabel}>Trending Score</Text>
              <View style={styles.scoreBarContainer}>
                <View
                  style={[
                    styles.scoreBarFill,
                    { width: `${track.trending_score * 100}%` }
                  ]}
                />
              </View>
              <Text style={styles.scoreValue}>{Math.round(track.trending_score * 100)}%</Text>
            </View>

            {track.discovery_potential > 0.7 && (
              <View style={styles.potentialBadge}>
                <Ionicons name="trending-up" size={12} color={colors.brand.accent} />
                <Text style={styles.potentialText}>High Discovery Potential</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.trackActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleLikeTrack(track.id)}
        >
          <Ionicons name="heart-outline" size={20} color={colors.text.primary} />
          <Text style={styles.actionButtonText}>Like</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleShareTrack(track)}
        >
          <Ionicons name="share-outline" size={20} color={colors.text.primary} />
          <Text style={styles.actionButtonText}>Share</Text>
        </TouchableOpacity>

        {/* Boost button for user's own tracks */}
        {track.artist_id === user?.id && !track.boost_active && (
          <TouchableOpacity
            style={[styles.actionButton, styles.boostButton]}
            onPress={() => setSelectedTrackForBoost(track.id)}
          >
            <Ionicons name="rocket-outline" size={20} color={colors.brand.accent} />
            <Text style={[styles.actionButtonText, styles.boostButtonText]}>Boost</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderBoostShop = () => (
    <ScrollView style={styles.boostShop}>
      <View style={styles.boostShopHeader}>
        <Text style={styles.boostShopTitle}>BEZY Boost Shop</Text>
        <Text style={styles.boostShopSubtitle}>
          Promote your tracks to reach 1000+ followers and unlock token creation
        </Text>
      </View>

      {boostTiers.map((tier) => (
        <View key={tier.id} style={styles.boostTierCard}>
          <View style={styles.boostTierHeader}>
            <Text style={styles.boostTierName}>{tier.name}</Text>
            <View style={styles.boostTierPrice}>
              <Text style={styles.priceAmount}>{tier.price_bezy}</Text>
              <Text style={styles.priceCurrency}>BEZY</Text>
            </View>
          </View>

          <View style={styles.boostTierDetails}>
            <View style={styles.guaranteeRow}>
              <Ionicons name="eye" size={16} color={colors.brand.accent} />
              <Text style={styles.guaranteeText}>
                {tier.guaranteed_impressions.toLocaleString()} guaranteed impressions
              </Text>
            </View>

            <View style={styles.guaranteeRow}>
              <Ionicons name="time" size={16} color={colors.brand.accent} />
              <Text style={styles.guaranteeText}>
                {tier.duration_hours} hour duration
              </Text>
            </View>

            <View style={styles.guaranteeRow}>
              <Ionicons name="trending-up" size={16} color={colors.brand.accent} />
              <Text style={styles.guaranteeText}>
                {tier.promotion_multiplier}x promotion multiplier
              </Text>
            </View>
          </View>

          <View style={styles.boostFeatures}>
            {Object.entries(tier.features).map(([feature, enabled]) => (
              enabled && (
                <View key={feature} style={styles.featureRow}>
                  <Ionicons name="checkmark-circle" size={14} color={colors.brand.accent} />
                  <Text style={styles.featureText}>
                    {feature.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </Text>
                </View>
              )
            ))}
          </View>

          <TouchableOpacity
            style={styles.purchaseBoostButton}
            onPress={() => selectedTrackForBoost && handlePurchaseBoost(selectedTrackForBoost, tier.id)}
            disabled={!selectedTrackForBoost}
          >
            <Text style={styles.purchaseBoostText}>
              {selectedTrackForBoost ? 'Purchase Boost' : 'Select a Track First'}
            </Text>
          </TouchableOpacity>
        </View>
      ))}

      <View style={styles.algorithmExplanation}>
        <Text style={styles.algorithmTitle}>How Our Algorithm Helps You Reach 1000 Followers</Text>
        <Text style={styles.algorithmText}>
          Our smart promotion system analyzes engagement patterns, user preferences, and trending topics
          to maximize your track's discovery potential. Boosted tracks receive:
        </Text>
        <View style={styles.algorithmBenefits}>
          <Text style={styles.benefitText}>• Priority placement in curated feeds</Text>
          <Text style={styles.benefitText}>• Cross-genre exposure to new audiences</Text>
          <Text style={styles.benefitText}>• Enhanced visibility during peak listening hours</Text>
          <Text style={styles.benefitText}>• Smart targeting based on user discovery preferences</Text>
        </View>
      </View>
    </ScrollView>
  );

  const renderFilterTabs = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.filterTabs}
      contentContainerStyle={styles.filterTabsContent}
    >
      {['trending', 'new', 'electronic', 'indie', 'all'].map((filter) => (
        <TouchableOpacity
          key={filter}
          style={[
            styles.filterTab,
            activeFilter === filter && styles.activeFilterTab
          ]}
          onPress={() => {
            setActiveFilter(filter as FilterType);
            handleRefresh();
          }}
        >
          <Text style={[
            styles.filterTabText,
            activeFilter === filter && styles.activeFilterTabText
          ]}>
            {filter.charAt(0).toUpperCase() + filter.slice(1)}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const getCurrentFeed = () => {
    switch (activeTab) {
      case 'curated':
        return curatedFeed;
      case 'all_uploads':
        return allUploadsFeed;
      case 'trending':
        return trendingFeed;
      default:
        return [];
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Music Feed</Text>
          <View style={styles.headerRight}>
            <Ionicons name="musical-notes" size={24} color={colors.brand.accent} />
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'curated' && styles.activeTab]}
            onPress={() => setActiveTab('curated')}
          >
            <Text style={[styles.tabText, activeTab === 'curated' && styles.activeTabText]}>
              Curated
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'all_uploads' && styles.activeTab]}
            onPress={() => setActiveTab('all_uploads')}
          >
            <Text style={[styles.tabText, activeTab === 'all_uploads' && styles.activeTabText]}>
              All Uploads
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'trending' && styles.activeTab]}
            onPress={() => setActiveTab('trending')}
          >
            <Text style={[styles.tabText, activeTab === 'trending' && styles.activeTabText]}>
              Trending
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'boost_shop' && styles.activeTab]}
            onPress={() => setActiveTab('boost_shop')}
          >
            <Text style={[styles.tabText, activeTab === 'boost_shop' && styles.activeTabText]}>
              Boost Shop
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        {activeTab !== 'boost_shop' && (
          <>
            {renderFilterTabs()}

            <FlatList
              data={getCurrentFeed()}
              keyExtractor={(item) => item.id}
              renderItem={renderTrackItem}
              style={styles.feedList}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  tintColor={colors.brand.accent}
                />
              }
              onEndReached={handleLoadMore}
              onEndReachedThreshold={0.1}
              ListFooterComponent={
                loading ? (
                  <View style={styles.loadingFooter}>
                    <ActivityIndicator size="small" color={colors.brand.accent} />
                  </View>
                ) : null
              }
              ListEmptyComponent={
                !loading ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="musical-notes-outline" size={48} color={colors.text.secondary} />
                    <Text style={styles.emptyStateText}>No tracks found</Text>
                    <Text style={styles.emptyStateSubtext}>Try adjusting your filters or check back later</Text>
                  </View>
                ) : null
              }
            />
          </>
        )}

        {activeTab === 'boost_shop' && renderBoostShop()}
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
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  closeButton: {
    padding: spacing.sm,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  headerRight: {
    width: 40,
    alignItems: 'center',
  },

  // Tabs
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.background.secondary,
    paddingHorizontal: spacing.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: colors.brand.accent,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.secondary,
  },
  activeTabText: {
    color: colors.brand.accent,
  },

  // Filter tabs
  filterTabs: {
    backgroundColor: colors.background.secondary,
    maxHeight: 50,
  },
  filterTabsContent: {
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  filterTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    borderRadius: 16,
    backgroundColor: colors.background.primary,
  },
  activeFilterTab: {
    backgroundColor: colors.brand.accent,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.text.secondary,
  },
  activeFilterTabText: {
    color: colors.background.primary,
  },

  // Feed list
  feedList: {
    flex: 1,
  },
  trackItem: {
    backgroundColor: colors.background.primary,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },

  // Track header
  trackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  artistInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  artistAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  artistAvatarText: {
    color: colors.background.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  artistName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
  },
  artistStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  followerCount: {
    fontSize: 12,
    color: colors.text.secondary,
  },
  emergingBadge: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: spacing.sm,
  },
  emergingText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.background.primary,
  },
  boostBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  boostText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.background.primary,
    marginLeft: spacing.xs,
  },

  // Track content
  trackContent: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  trackCover: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: spacing.md,
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  placeholderCover: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
    backgroundColor: colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 8,
  },
  trackInfo: {
    flex: 1,
  },
  trackTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  trackGenre: {
    fontSize: 12,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  trackMetrics: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  metric: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  metricText: {
    fontSize: 12,
    color: colors.text.secondary,
    marginLeft: spacing.xs,
  },

  // Algorithm insights
  algorithmInsights: {
    marginTop: spacing.sm,
  },
  scoreBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  scoreLabel: {
    fontSize: 10,
    color: colors.text.secondary,
    marginRight: spacing.sm,
    width: 60,
  },
  scoreBarContainer: {
    flex: 1,
    height: 4,
    backgroundColor: colors.background.secondary,
    borderRadius: 2,
    marginRight: spacing.sm,
  },
  scoreBarFill: {
    height: '100%',
    backgroundColor: colors.brand.accent,
    borderRadius: 2,
  },
  scoreValue: {
    fontSize: 10,
    color: colors.text.secondary,
    width: 30,
    textAlign: 'right',
  },
  potentialBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  potentialText: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.brand.accent,
    marginLeft: spacing.xs,
  },

  // Actions
  trackActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  actionButtonText: {
    fontSize: 14,
    color: colors.text.primary,
    marginLeft: spacing.xs,
  },
  boostButton: {
    backgroundColor: colors.brand.accent + '20',
    borderRadius: 16,
  },
  boostButtonText: {
    color: colors.brand.accent,
    fontWeight: '600',
  },

  // Boost shop
  boostShop: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  boostShopHeader: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  boostShopTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  boostShopSubtitle: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  boostTierCard: {
    backgroundColor: colors.background.secondary,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  boostTierHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  boostTierName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  boostTierPrice: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  priceAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.brand.accent,
  },
  priceCurrency: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.brand.accent,
    marginLeft: spacing.xs,
  },
  boostTierDetails: {
    marginBottom: spacing.md,
  },
  guaranteeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  guaranteeText: {
    fontSize: 14,
    color: colors.text.primary,
    marginLeft: spacing.sm,
  },
  boostFeatures: {
    marginBottom: spacing.lg,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  featureText: {
    fontSize: 12,
    color: colors.text.secondary,
    marginLeft: spacing.sm,
  },
  purchaseBoostButton: {
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  purchaseBoostText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.background.primary,
  },

  // Algorithm explanation
  algorithmExplanation: {
    backgroundColor: colors.background.secondary,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  algorithmTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  algorithmText: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  algorithmBenefits: {
    marginLeft: spacing.sm,
  },
  benefitText: {
    fontSize: 12,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
    lineHeight: 18,
  },

  // States
  loadingFooter: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  emptyState: {
    paddingVertical: spacing.xl * 2,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.secondary,
    marginTop: spacing.md,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});