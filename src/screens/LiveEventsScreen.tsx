import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ImageBackground,
  TextInput,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography } from '../theme/colors';

interface LiveEventsScreenProps {
  navigation?: any;
}

export const LiveEventsScreen: React.FC<LiveEventsScreenProps> = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState<'Recents' | 'Live' | 'Chat'>('Live');
  const [isFollowing, setIsFollowing] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingAmount, setStreamingAmount] = useState(0.00);

  const handleFollow = () => {
    setIsFollowing(!isFollowing);
  };

  const handlePlayPress = () => {
    setIsStreaming(!isStreaming);
  };

  // Simulate real-time streaming payments (Superfluid protocol concept)
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isStreaming) {
      interval = setInterval(() => {
        setStreamingAmount(prev => prev + 0.01); // $0.01 per second streaming rate
      }, 1000);
    } else {
      if (interval) {
        clearInterval(interval);
      }
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isStreaming]);

  const renderTabButton = (tab: 'Recents' | 'Live' | 'Chat') => (
    <TouchableOpacity
      key={tab}
      style={[
        styles.tabButton,
        activeTab === tab && styles.activeTabButton
      ]}
      onPress={() => setActiveTab(tab)}
    >
      <Text style={[
        styles.tabButtonText,
        activeTab === tab && styles.activeTabButtonText
      ]}>
        {tab}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Featured Live Stream */}
        <View style={styles.featuredStreamContainer}>
          <View style={styles.featuredStreamBackground}>
            <LinearGradient
              colors={['rgba(255,107,53,0.8)', 'rgba(255,0,255,0.6)']}
              style={styles.featuredStreamOverlay}
            >
              <View style={styles.featuredStreamHeader}>
                <View style={styles.liveIndicator}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>Started 8:00 PM</Text>
                  <Text style={styles.viewersText}>• 2,356 viewers</Text>
                </View>
                <TouchableOpacity style={styles.moreButton}>
                  <Text style={styles.moreButtonText}>⋯</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </View>

          {/* Stream Info */}
          <View style={styles.streamInfo}>
            <Text style={styles.streamTitle}>
              On the Rise: Live NFT Hip-Hop & R&B Session — Freestyle Cypher & Exclusive Track Drops by Rogue X
            </Text>
            <View style={styles.streamTags}>
              <Text style={styles.tagText}>Music</Text>
              <Text style={styles.tagSeparator}>|</Text>
              <Text style={styles.tagText}>NFT Streaming</Text>
              <Text style={styles.tagSeparator}>|</Text>
              <Text style={styles.tagText}>Hip-Hop/R&B</Text>
            </View>
            <TouchableOpacity style={styles.expandButton}>
              <Text style={styles.expandButtonText}>↗</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Artist Profile Section */}
        <View style={styles.artistSection}>
          <View style={styles.artistInfo}>
            <View style={styles.artistAvatar}>
              <Text style={styles.avatarText}>RX</Text>
            </View>
            <View style={styles.artistDetails}>
              <Text style={styles.artistName}>Rogue X</Text>
              <Text style={styles.followersText}>18,472 followers</Text>
            </View>
          </View>
          <View style={styles.artistActions}>
            <TouchableOpacity
              style={[
                styles.followButton,
                isFollowing && styles.followingButton
              ]}
              onPress={handleFollow}
            >
              <Text style={[
                styles.followButtonText,
                isFollowing && styles.followingButtonText
              ]}>
                {isFollowing ? 'Following' : 'Follow'}
              </Text>
            </TouchableOpacity>
            <View style={styles.liveNowBadge}>
              <Text style={styles.liveNowText}>live now</Text>
            </View>
          </View>
        </View>

        {/* Currently Playing */}
        <View style={styles.currentTrackSection}>
          <View style={styles.currentTrackIcon}>
            <Text style={styles.currentTrackEmoji}>🎵</Text>
          </View>
          <View style={styles.currentTrackInfo}>
            <Text style={styles.currentTrackTitle}>Midnight Vibes (NFT Exclusive)</Text>
            <Text style={styles.currentTrackArtist}>Rogue X</Text>
            {isStreaming && (
              <Text style={styles.streamingPaymentText}>
                💰 Streaming: ${streamingAmount.toFixed(2)}/sec
              </Text>
            )}
          </View>
          <View style={styles.playingIndicator}>
            <View style={[
              styles.playingDot,
              isStreaming && styles.activePlayingDot
            ]} />
          </View>
          <TouchableOpacity
            style={[
              styles.playButton,
              isStreaming && styles.activePlayButton
            ]}
            onPress={handlePlayPress}
          >
            <Text style={styles.playButtonText}>
              {isStreaming ? '⏸' : '▶'}
            </Text>
          </TouchableOpacity>

          {/* Streaming Payment Visualization Overlay */}
          {isStreaming && (
            <View style={styles.streamingOverlay}>
              <LinearGradient
                colors={['rgba(0,255,136,0.2)', 'rgba(0,217,255,0.2)']}
                style={styles.streamingGradient}
              >
                <Text style={styles.streamingText}>🔴 LIVE PAYMENT STREAM</Text>
                <Text style={styles.streamingAmountText}>
                  ${streamingAmount.toFixed(4)} USD
                </Text>
                <Text style={styles.streamingRateText}>
                  Rate: $0.01/sec via Superfluid Protocol
                </Text>
              </LinearGradient>
            </View>
          )}
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          {(['Recents', 'Live', 'Chat'] as const).map(renderTabButton)}
        </View>

        {/* Content based on active tab */}
        {activeTab === 'Recents' && (
          <View style={styles.recentsContent}>
            <TouchableOpacity style={styles.recentStreamItem}>
              <View style={styles.recentStreamThumbnail}>
                <View style={styles.placeholderThumbnail}>
                  <Text style={styles.placeholderText}>🎵</Text>
                </View>
                <View style={styles.timestampBadge}>
                  <Text style={styles.timestampText}>01:32:17</Text>
                </View>
              </View>
              <View style={styles.recentStreamInfo}>
                <Text style={styles.recentStreamTitle} numberOfLines={2}>
                  Chill Waves: Late Night Flow
                </Text>
                <Text style={styles.recentStreamArtist}>Rogue X</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.recentStreamItem}>
              <View style={styles.recentStreamThumbnail}>
                <View style={styles.placeholderThumbnail}>
                  <Text style={styles.placeholderText}>🎵</Text>
                </View>
                <View style={styles.timestampBadge}>
                  <Text style={styles.timestampText}>01:32:17</Text>
                </View>
              </View>
              <View style={styles.recentStreamInfo}>
                <Text style={styles.recentStreamTitle} numberOfLines={2}>
                  Vibe & Flow: NFT Cypher Session
                </Text>
                <Text style={styles.recentStreamArtist}>Rogue X</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.recentStreamItem}>
              <View style={styles.recentStreamThumbnail}>
                <View style={styles.placeholderThumbnail}>
                  <Text style={styles.placeholderText}>🎵</Text>
                </View>
                <View style={styles.timestampBadge}>
                  <Text style={styles.timestampText}>01:32:17</Text>
                </View>
              </View>
              <View style={styles.recentStreamInfo}>
                <Text style={styles.recentStreamTitle} numberOfLines={2}>
                  Raw Energy: Freestyle & Exclusive Beats
                </Text>
                <Text style={styles.recentStreamArtist}>Rogue X</Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'Live' && (
          <View style={styles.liveStreamsContent}>
            <TouchableOpacity style={styles.liveStreamItem}>
              <View style={styles.liveStreamAvatar}>
                <Text style={styles.liveStreamAvatarText}>RX</Text>
              </View>
              <View style={styles.liveStreamInfo}>
                <Text style={styles.liveStreamName}>Rogue X</Text>
                <Text style={styles.liveStreamStatus}>• 1.1K</Text>
              </View>
              <TouchableOpacity style={styles.liveFollowButton}>
                <Text style={styles.liveFollowButtonText}>Follow</Text>
              </TouchableOpacity>
            </TouchableOpacity>

            <TouchableOpacity style={styles.liveStreamItem}>
              <View style={[styles.liveStreamAvatar, { backgroundColor: colors.brand.purple }]}>
                <Text style={styles.liveStreamAvatarText}>CR</Text>
              </View>
              <View style={styles.liveStreamInfo}>
                <Text style={styles.liveStreamName}>ChartRhythm</Text>
                <Text style={styles.liveStreamStatus}>• 1.1K</Text>
              </View>
              <TouchableOpacity style={styles.liveFollowButton}>
                <Text style={styles.liveFollowButtonText}>Follow</Text>
              </TouchableOpacity>
            </TouchableOpacity>

            <TouchableOpacity style={styles.liveStreamItem}>
              <View style={[styles.liveStreamAvatar, { backgroundColor: colors.brand.pink }]}>
                <Text style={styles.liveStreamAvatarText}>VL</Text>
              </View>
              <View style={styles.liveStreamInfo}>
                <Text style={styles.liveStreamName}>VerseLab</Text>
                <Text style={styles.liveStreamStatus}>• 1.1K</Text>
              </View>
              <TouchableOpacity style={styles.liveFollowButton}>
                <Text style={styles.liveFollowButtonText}>Follow</Text>
              </TouchableOpacity>
            </TouchableOpacity>

            <TouchableOpacity style={styles.liveStreamItem}>
              <View style={[styles.liveStreamAvatar, { backgroundColor: colors.brand.orange }]}>
                <Text style={styles.liveStreamAvatarText}>RX</Text>
              </View>
              <View style={styles.liveStreamInfo}>
                <Text style={styles.liveStreamName}>Rogue X</Text>
                <Text style={styles.liveStreamStatus}>• 1.1K</Text>
              </View>
              <TouchableOpacity style={styles.liveFollowButton}>
                <Text style={styles.liveFollowButtonText}>Follow</Text>
              </TouchableOpacity>
            </TouchableOpacity>

            <TouchableOpacity style={styles.liveStreamItem}>
              <View style={[styles.liveStreamAvatar, { backgroundColor: colors.brand.yellow }]}>
                <Text style={styles.liveStreamAvatarText}>SM</Text>
              </View>
              <View style={styles.liveStreamInfo}>
                <Text style={styles.liveStreamName}>SoulMix</Text>
                <Text style={styles.liveStreamStatus}>• 1.1K</Text>
              </View>
              <TouchableOpacity style={styles.liveFollowButton}>
                <Text style={styles.liveFollowButtonText}>Follow</Text>
              </TouchableOpacity>
            </TouchableOpacity>

            <TouchableOpacity style={styles.liveStreamItem}>
              <View style={[styles.liveStreamAvatar, { backgroundColor: colors.brand.primary }]}>
                <Text style={styles.liveStreamAvatarText}>CR</Text>
              </View>
              <View style={styles.liveStreamInfo}>
                <Text style={styles.liveStreamName}>ChartRhythm</Text>
                <Text style={styles.liveStreamStatus}>• 1.1K</Text>
              </View>
              <TouchableOpacity style={styles.liveFollowButton}>
                <Text style={styles.liveFollowButtonText}>Follow</Text>
              </TouchableOpacity>
            </TouchableOpacity>

            <TouchableOpacity style={styles.liveStreamItem}>
              <View style={[styles.liveStreamAvatar, { backgroundColor: colors.brand.accent }]}>
                <Text style={styles.liveStreamAvatarText}>VL</Text>
              </View>
              <View style={styles.liveStreamInfo}>
                <Text style={styles.liveStreamName}>VerseLab</Text>
                <Text style={styles.liveStreamStatus}>• 1.1K</Text>
              </View>
              <TouchableOpacity style={styles.liveFollowButton}>
                <Text style={styles.liveFollowButtonText}>Follow</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'Chat' && (
          <View style={styles.chatContent}>
            <ScrollView style={styles.chatMessages} contentContainerStyle={styles.chatMessagesContent}>

              <View style={styles.chatMessage}>
                <View style={[styles.chatAvatar, { backgroundColor: colors.brand.accent }]}>
                  <Text style={styles.chatAvatarText}>RX</Text>
                </View>
                <View style={styles.chatMessageContent}>
                  <Text style={styles.chatUsername}>RogueX</Text>
                  <Text style={styles.chatText}>This beat is 🔥🔥</Text>
                </View>
              </View>

              <View style={styles.chatMessage}>
                <View style={[styles.chatAvatar, { backgroundColor: colors.brand.yellow }]}>
                  <Text style={styles.chatAvatarText}>SM</Text>
                </View>
                <View style={styles.chatMessageContent}>
                  <Text style={styles.chatUsername}>SoulMix</Text>
                  <Text style={styles.chatText}>Loving the vibe!</Text>
                </View>
              </View>

              <View style={styles.chatMessage}>
                <View style={[styles.chatAvatar, { backgroundColor: colors.brand.purple }]}>
                  <Text style={styles.chatAvatarText}>VW</Text>
                </View>
                <View style={styles.chatMessageContent}>
                  <Text style={styles.chatUsername}>VibeWave</Text>
                  <Text style={styles.chatText}>This track irresistible!</Text>
                </View>
              </View>

              <View style={styles.chatMessage}>
                <View style={[styles.chatAvatar, { backgroundColor: colors.brand.orange }]}>
                  <Text style={styles.chatAvatarText}>BS</Text>
                </View>
                <View style={styles.chatMessageContent}>
                  <Text style={styles.chatUsername}>BeatSeeker</Text>
                  <Text style={styles.chatText}>🎵🎵🎵 my new artist obsession becomes stronger!</Text>
                </View>
              </View>

              <View style={styles.chatMessage}>
                <View style={[styles.chatAvatar, { backgroundColor: colors.brand.pink }]}>
                  <Text style={styles.chatAvatarText}>RS</Text>
                </View>
                <View style={styles.chatMessageContent}>
                  <Text style={styles.chatUsername}>RhythSync</Text>
                  <Text style={styles.chatText}>Pure magic! Keep flowing! 💫</Text>
                </View>
              </View>

              <View style={styles.chatMessage}>
                <View style={[styles.chatAvatar, { backgroundColor: colors.brand.primary }]}>
                  <Text style={styles.chatAvatarText}>AS</Text>
                </View>
                <View style={styles.chatMessageContent}>
                  <Text style={styles.chatUsername}>AudioSeek</Text>
                  <Text style={styles.chatText}>When streaming music? 🔊 sounds incredible!</Text>
                </View>
              </View>

              <View style={styles.chatMessage}>
                <View style={[styles.chatAvatar, { backgroundColor: colors.brand.accent }]}>
                  <Text style={styles.chatAvatarText}>MT</Text>
                </View>
                <View style={styles.chatMessageContent}>
                  <Text style={styles.chatUsername}>MelodyTrap</Text>
                  <Text style={styles.chatText}>NFT drop anyone?</Text>
                </View>
              </View>

              <View style={styles.chatMessage}>
                <View style={[styles.chatAvatar, { backgroundColor: colors.brand.yellow }]}>
                  <Text style={styles.chatAvatarText}>DF</Text>
                </View>
                <View style={styles.chatMessageContent}>
                  <Text style={styles.chatUsername}>DropFresh</Text>
                  <Text style={styles.chatText}>Ready 🎧</Text>
                </View>
              </View>

              <View style={styles.chatMessage}>
                <View style={[styles.chatAvatar, { backgroundColor: colors.brand.purple }]}>
                  <Text style={styles.chatAvatarText}>SV</Text>
                </View>
                <View style={styles.chatMessageContent}>
                  <Text style={styles.chatUsername}>SoundVault</Text>
                  <Text style={styles.chatText}>This template ate of really! Shots views.</Text>
                </View>
              </View>

              <View style={styles.chatMessage}>
                <View style={[styles.chatAvatar, { backgroundColor: colors.brand.orange }]}>
                  <Text style={styles.chatAvatarText}>TK</Text>
                </View>
                <View style={styles.chatMessageContent}>
                  <Text style={styles.chatUsername}>TrackKing</Text>
                  <Text style={styles.chatText}>💰💰💰 now we earping on TikTok easy</Text>
                </View>
              </View>

              <View style={styles.chatMessage}>
                <View style={[styles.chatAvatar, { backgroundColor: colors.brand.pink }]}>
                  <Text style={styles.chatAvatarText}>SR</Text>
                </View>
                <View style={styles.chatMessageContent}>
                  <Text style={styles.chatUsername}>SonicRush</Text>
                  <Text style={styles.chatText}>SO hook with elements 4</Text>
                </View>
              </View>

            </ScrollView>

            {/* Chat Input */}
            <View style={styles.chatInputContainer}>
              <TextInput
                style={styles.chatInput}
                value={chatMessage}
                onChangeText={setChatMessage}
                placeholder="Type your message..."
                placeholderTextColor={colors.text.secondary}
                multiline
              />
              <TouchableOpacity style={styles.chatSendButton}>
                <Text style={styles.chatSendButtonText}>→</Text>
              </TouchableOpacity>
            </View>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  featuredStreamContainer: {
    margin: spacing.lg,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.background.card,
  },
  featuredStreamBackground: {
    height: 220,
    justifyContent: 'flex-end',
    backgroundColor: colors.background.tertiary,
  },
  featuredStreamOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  featuredStreamHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.error,
    marginRight: spacing.sm,
  },
  liveText: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '600',
  },
  viewersText: {
    ...typography.caption,
    color: colors.text.primary,
    marginLeft: spacing.xs,
  },
  moreButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreButtonText: {
    color: colors.text.primary,
    fontSize: 16,
  },
  streamInfo: {
    padding: spacing.lg,
    position: 'relative',
  },
  streamTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.sm,
    lineHeight: 24,
    paddingRight: 40,
  },
  streamTags: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagText: {
    ...typography.caption,
    color: colors.brand.orange,
    fontWeight: '600',
  },
  tagSeparator: {
    ...typography.caption,
    color: colors.brand.orange,
    marginHorizontal: spacing.xs,
  },
  expandButton: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandButtonText: {
    color: colors.text.primary,
    fontSize: 16,
  },
  artistSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  artistInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  artistAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
  },
  artistDetails: {
    flex: 1,
  },
  artistName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  followersText: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  artistActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  followButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.brand.accent,
  },
  followingButton: {
    backgroundColor: colors.background.tertiary,
  },
  followButtonText: {
    ...typography.caption,
    color: colors.background.primary,
    fontWeight: '600',
  },
  followingButtonText: {
    color: colors.text.primary,
  },
  liveNowBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: colors.error,
  },
  liveNowText: {
    ...typography.small,
    color: colors.text.primary,
    fontWeight: '600',
  },
  currentTrackSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    borderRadius: 12,
    padding: spacing.md,
    position: 'relative',
  },
  currentTrackIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: colors.brand.yellow,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  currentTrackEmoji: {
    fontSize: 18,
  },
  currentTrackInfo: {
    flex: 1,
  },
  currentTrackTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  currentTrackArtist: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  streamingPaymentText: {
    ...typography.small,
    color: colors.brand.accent,
    fontWeight: '600',
    marginTop: 2,
  },
  playingIndicator: {
    marginRight: spacing.md,
  },
  playingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.brand.orange,
  },
  activePlayingDot: {
    backgroundColor: colors.brand.accent,
  },
  playButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activePlayButton: {
    backgroundColor: colors.brand.accent,
  },
  playButtonText: {
    color: colors.text.primary,
    fontSize: 14,
  },
  streamingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
    overflow: 'hidden',
  },
  streamingGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  streamingText: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '700',
    marginBottom: 4,
  },
  streamingAmountText: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '800',
    marginBottom: 2,
  },
  streamingRateText: {
    ...typography.small,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  tabButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 20,
    backgroundColor: colors.background.card,
  },
  activeTabButton: {
    backgroundColor: colors.text.primary,
  },
  tabButtonText: {
    ...typography.body,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  activeTabButtonText: {
    color: colors.background.primary,
  },
  recentsContent: {
    paddingHorizontal: spacing.lg,
  },
  recentStreamItem: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
  },
  recentStreamThumbnail: {
    position: 'relative',
    marginRight: spacing.md,
  },
  placeholderThumbnail: {
    width: 80,
    height: 60,
    borderRadius: 8,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: 20,
  },
  timestampBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  timestampText: {
    ...typography.small,
    color: colors.text.primary,
    fontSize: 10,
  },
  recentStreamInfo: {
    flex: 1,
  },
  recentStreamTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
    lineHeight: 20,
  },
  recentStreamArtist: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  liveContent: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  liveContentText: {
    ...typography.body,
    color: colors.text.secondary,
  },
  chatContent: {
    flex: 1,
  },
  chatMessages: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  chatMessagesContent: {
    paddingBottom: spacing.lg,
  },
  chatMessage: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    alignItems: 'flex-start',
  },
  chatAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    marginTop: 2,
  },
  chatAvatarText: {
    ...typography.caption,
    color: colors.background.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  chatMessageContent: {
    flex: 1,
  },
  chatUsername: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  chatText: {
    ...typography.body,
    color: colors.text.primary,
    lineHeight: 20,
  },
  chatInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.background.card,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  chatInput: {
    flex: 1,
    backgroundColor: colors.background.tertiary,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    maxHeight: 80,
    color: colors.text.primary,
    ...typography.body,
  },
  chatSendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  chatSendButtonText: {
    color: colors.background.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  liveStreamsContent: {
    paddingHorizontal: spacing.lg,
  },
  liveStreamItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  liveStreamAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  liveStreamAvatarText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  liveStreamInfo: {
    flex: 1,
  },
  liveStreamName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  liveStreamStatus: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  liveFollowButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.brand.accent,
  },
  liveFollowButtonText: {
    ...typography.caption,
    color: colors.background.primary,
    fontWeight: '600',
  },
});