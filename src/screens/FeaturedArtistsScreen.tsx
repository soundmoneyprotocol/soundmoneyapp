import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../theme/colors';
import {
  featuredArtistsService,
  FeaturedArtist,
  ArtistTier
} from '../services/featuredArtistsService';

interface FeaturedArtistsScreenProps {
  navigation: any;
}

const { width } = Dimensions.get('window');

export const FeaturedArtistsScreen: React.FC<FeaturedArtistsScreenProps> = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState<'emerging' | 'established'>('emerging');
  const [emergingArtists, setEmergingArtists] = useState<FeaturedArtist[]>([]);
  const [establishedArtists, setEstablishedArtists] = useState<FeaturedArtist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadArtists();
  }, []);

  const loadArtists = async () => {
    try {
      setLoading(true);
      const emerging = await featuredArtistsService.getEmergingArtists();
      const established = await featuredArtistsService.getEstablishedArtists();
      setEmergingArtists(emerging);
      setEstablishedArtists(established);
    } catch (error) {
      console.error('Failed to load artists:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFollowArtist = async (artistId: string) => {
    try {
      const success = await featuredArtistsService.followArtist(artistId);
      if (success) {
        Alert.alert('Success', 'You are now following this artist!');
        await loadArtists();
      } else {
        Alert.alert('Error', 'Failed to follow artist');
      }
    } catch (error) {
      console.error('Failed to follow artist:', error);
      Alert.alert('Error', 'Something went wrong');
    }
  };

  const handlePlayContent = (artist: FeaturedArtist, contentId?: string) => {
    console.log(`Playing content from ${artist.name}`, contentId);
  };

  const renderEmergingArtist = (artist: FeaturedArtist) => (
    <View key={artist.id} style={styles.emergingArtistCard}>
      <View style={styles.artistHeader}>
        <Image
          source={{ uri: artist.avatar_url || 'https://via.placeholder.com/60' }}
          style={styles.emergingAvatarImage}
        />
        <View style={styles.artistInfo}>
          <Text style={styles.artistName}>{artist.name}</Text>
          <Text style={styles.artistGenre}>{artist.genre}</Text>
          <View style={styles.fanProgressContainer}>
            <View style={styles.fanProgressBar}>
              <View
                style={[
                  styles.fanProgressFill,
                  { width: `${Math.min((artist.fan_count / 1000) * 100, 100)}%` }
                ]}
              />
            </View>
            <Text style={styles.fanProgressText}>
              {artist.fan_count}/1000 fans
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.followButton}
          onPress={() => handleFollowArtist(artist.id)}
        >
          <Text style={styles.followButtonText}>Follow</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.artistStats}>
        <View style={styles.statItem}>
          <Ionicons name="musical-notes" size={16} color={colors.brand.accent} />
          <Text style={styles.statText}>{artist.track_count} songs</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="trending-up" size={16} color={colors.brand.primary} />
          <Text style={styles.statText}>Score: {artist.trending_score}</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="location" size={16} color={colors.text.secondary} />
          <Text style={styles.statText}>{artist.location}</Text>
        </View>
      </View>

      <View style={styles.latestSongContainer}>
        <View style={styles.songInfo}>
          <Text style={styles.songTitle}>Latest Release</Text>
          <Text style={styles.songStats}>
            {artist.track_count} tracks • {artist.latest_release_date ? new Date(artist.latest_release_date).toLocaleDateString() : 'No recent releases'}
          </Text>
        </View>
        <TouchableOpacity onPress={() => handlePlayContent(artist)}>
          <Ionicons name="play-circle" size={32} color={colors.brand.accent} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderEstablishedArtist = (artist: FeaturedArtist) => (
    <View key={artist.id} style={styles.establishedArtistCard}>
      <View style={styles.establishedHeader}>
        <Image
          source={{ uri: artist.avatar_url || 'https://via.placeholder.com/80' }}
          style={styles.establishedAvatarImage}
        />
        <View style={styles.establishedInfo}>
          <View style={styles.artistNameRow}>
            <Text style={styles.establishedArtistName}>{artist.name}</Text>
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
            </View>
          </View>
          <Text style={styles.establishedGenre}>{artist.genre}</Text>
          <Text style={styles.fanCount}>
            {artist.fan_count.toLocaleString()} fans
          </Text>
        </View>
        <TouchableOpacity
          style={styles.establishedFollowButton}
          onPress={() => handleFollowArtist(artist.id)}
        >
          <Text style={styles.establishedFollowButtonText}>Follow</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tokenizedContentSection}>
        <Text style={styles.tokenizedContentTitle}>💎 Tokenized Content</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.nftScrollView}>
          {artist.content_nfts?.map((nft) => {
            if (!nft || !nft.token_id) return null;
            return (
              <TouchableOpacity
                key={nft.token_id}
                style={styles.nftCard}
                onPress={() => handlePlayContent(artist, nft.token_id)}
              >
                <Image source={{ uri: nft.thumbnail_url || 'https://via.placeholder.com/140' }} style={styles.nftImage} />
                <View style={styles.nftInfo}>
                  <Text style={styles.nftTitle} numberOfLines={1}>{nft.title || 'Untitled'}</Text>
                  <View style={styles.nftStats}>
                    <Text style={styles.nftPrice}>{nft.price || '0'} {nft.currency || 'ETH'}</Text>
                    <View style={styles.chainBadge}>
                      <Text style={styles.chainText}>{nft.currency || 'ETH'}</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.establishedStats}>
        <View style={styles.establishedStatItem}>
          <Text style={styles.establishedStatValue}>{artist.track_count}</Text>
          <Text style={styles.establishedStatLabel}>Songs</Text>
        </View>
        <View style={styles.establishedStatItem}>
          <Text style={styles.establishedStatValue}>{artist.content_nfts?.length || 0}</Text>
          <Text style={styles.establishedStatLabel}>NFTs</Text>
        </View>
        <View style={styles.establishedStatItem}>
          <Text style={styles.establishedStatValue}>{Math.round(artist.trending_score)}</Text>
          <Text style={styles.establishedStatLabel}>Trending</Text>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading Featured Artists...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Featured Artists</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'emerging' && styles.activeTab]}
          onPress={() => setActiveTab('emerging')}
        >
          <Text style={[styles.tabText, activeTab === 'emerging' && styles.activeTabText]}>
            🚀 Rising Stars
          </Text>
          <Text style={styles.tabSubtext}>Under 1K fans</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'established' && styles.activeTab]}
          onPress={() => setActiveTab('established')}
        >
          <Text style={[styles.tabText, activeTab === 'established' && styles.activeTabText]}>
            💎 Established
          </Text>
          <Text style={styles.tabSubtext}>1K+ fans</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'emerging' ? (
          <View style={styles.artistsList}>
            <Text style={styles.sectionDescription}>
              Discover new artists on their way to 1000 fans. Follow them now and watch their journey!
            </Text>
            {emergingArtists.map(renderEmergingArtist)}
          </View>
        ) : (
          <View style={styles.artistsList}>
            <Text style={styles.sectionDescription}>
              Explore established artists with tokenized content. Stream, collect, and support!
            </Text>
            {establishedArtists.map(renderEstablishedArtist)}
          </View>
        )}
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
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.background.secondary,
  },
  backButton: {
    padding: spacing.sm,
    marginLeft: -spacing.sm,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '600',
    color: colors.text.primary,
  },
  headerSpacer: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.text.secondary,
    fontSize: 16,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    backgroundColor: colors.background.secondary,
    borderRadius: borderRadius.md,
    padding: spacing.xs,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  activeTab: {
    backgroundColor: colors.background.primary,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  activeTabText: {
    color: colors.text.primary,
  },
  tabSubtext: {
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: spacing.xs,
  },
  content: {
    flex: 1,
  },
  artistsList: {
    paddingHorizontal: spacing.lg,
  },
  sectionDescription: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 20,
  },

  // Emerging Artists Styles
  emergingArtistCard: {
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.background.tertiary,
  },
  artistHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  emergingAvatarImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: spacing.md,
  },
  artistInfo: {
    flex: 1,
  },
  artistName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  artistGenre: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  fanProgressContainer: {
    width: '100%',
  },
  fanProgressBar: {
    height: 6,
    backgroundColor: colors.background.tertiary,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  fanProgressFill: {
    height: '100%',
    backgroundColor: colors.brand.accent,
    borderRadius: 3,
  },
  fanProgressText: {
    fontSize: 12,
    color: colors.text.secondary,
  },
  followButton: {
    backgroundColor: colors.brand.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  followButtonText: {
    color: colors.background.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  artistStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    fontSize: 12,
    color: colors.text.secondary,
    marginLeft: spacing.xs,
  },
  latestSongContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  songCoverArt: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.sm,
    marginRight: spacing.md,
  },
  songInfo: {
    flex: 1,
  },
  songTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  songStats: {
    fontSize: 12,
    color: colors.text.secondary,
  },

  // Established Artists Styles
  establishedArtistCard: {
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 2,
    borderColor: colors.brand.accent,
  },
  establishedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  establishedAvatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: spacing.lg,
    borderWidth: 2,
    borderColor: colors.brand.accent,
  },
  establishedInfo: {
    flex: 1,
  },
  artistNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  establishedArtistName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    marginRight: spacing.sm,
  },
  verifiedBadge: {
    marginLeft: spacing.xs,
  },
  establishedGenre: {
    fontSize: 16,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  fanCount: {
    fontSize: 14,
    color: colors.brand.accent,
    fontWeight: '600',
  },
  establishedFollowButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  establishedFollowButtonText: {
    color: colors.background.primary,
    fontWeight: '700',
    fontSize: 16,
  },
  tokenizedContentSection: {
    marginBottom: spacing.lg,
  },
  tokenizedContentTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  nftScrollView: {
    marginBottom: spacing.md,
  },
  nftCard: {
    width: 140,
    backgroundColor: colors.background.secondary,
    borderRadius: borderRadius.md,
    marginRight: spacing.md,
    overflow: 'hidden',
  },
  nftImage: {
    width: 140,
    height: 140,
  },
  nftInfo: {
    padding: spacing.md,
  },
  nftTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  nftStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nftPrice: {
    fontSize: 12,
    color: colors.brand.yellow,
    fontWeight: '600',
  },
  chainBadge: {
    backgroundColor: colors.brand.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  chainText: {
    fontSize: 10,
    color: colors.background.primary,
    fontWeight: '600',
  },
  establishedStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.background.tertiary,
  },
  establishedStatItem: {
    alignItems: 'center',
  },
  establishedStatValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.brand.accent,
    marginBottom: spacing.xs,
  },
  establishedStatLabel: {
    fontSize: 12,
    color: colors.text.secondary,
  },
});