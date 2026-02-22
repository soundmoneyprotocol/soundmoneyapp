import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ImageBackground,
  TextInput,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography } from '../theme/colors';
import { useBezyPrice, useCurrentUser } from '../hooks/useApi';
import { useAudioPlayback } from '../hooks/useAudioPlayback';
import { supabase } from '../services/supabaseService';
import { audioService } from '../services/audioService';
import { streamingHistoryService } from '../services/streamingHistoryService';

interface LiveEventsScreenProps {
  navigation?: any;
}

// Live event stream configuration
const LIVE_EVENT = {
  id: 'live_event_midnight_vibes',
  title: 'Midnight Vibes (NFT Exclusive)',
  artist: 'Rogue X',
  streamUrl: 'https://sample-stream-url.com/midnight-vibes.m3u8', // Would be replaced with real stream
  duration: 7200000, // 2 hours in milliseconds
  emoji: '🎵',
};

export const LiveEventsScreen: React.FC<LiveEventsScreenProps> = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState<'Recents' | 'Live' | 'Chat'>('Live');
  const [isFollowing, setIsFollowing] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingBZYAmount, setStreamingBZYAmount] = useState(0.00);
  const [streamStartTime, setStreamStartTime] = useState<number | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isAudioPaused, setIsAudioPaused] = useState(false);
  const [sessionEarnings, setSessionEarnings] = useState<{bzy: number, usd: number} | null>(null);
  const animatedValue = useRef(new Animated.Value(0)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const celebrationScale = useRef(new Animated.Value(0)).current;

  // Audio playback
  const { playTrack, stopPlayback, pausePlayback, resumePlayback, isPlaying, currentPosition, currentDuration, formatTime, getProgress } = useAudioPlayback();

  // BZY streaming rate configuration
  const BZY_FLOW_RATE_PER_SECOND = 1.5; // 1.5 BZY tokens per second

  // Get real-time BZY price and user data
  const { data: bezyPrice } = useBezyPrice();
  const { data: currentUser } = useCurrentUser();

  const handleFollow = () => {
    setIsFollowing(!isFollowing);
  };

  const handlePauseAudio = async () => {
    try {
      if (isAudioPaused) {
        console.log('▶️ Resuming audio playback');
        await resumePlayback();
        setIsAudioPaused(false);
      } else {
        console.log('⏸️ Pausing audio playback');
        await pausePlayback();
        setIsAudioPaused(true);
      }
    } catch (error) {
      console.error('Failed to pause/resume audio:', error);
    }
  };

  const handlePlayPress = async () => {
    if (!isStreaming) {
      // Start streaming and audio playback
      setStreamStartTime(Date.now());
      setIsStreaming(true);
      setIsAudioPaused(false);

      // Start audio playback
      try {
        await playTrack({
          id: LIVE_EVENT.id,
          title: LIVE_EVENT.title,
          artist: LIVE_EVENT.artist,
          url: LIVE_EVENT.streamUrl,
          duration: LIVE_EVENT.duration,
        });
        console.log('🎵 Live event audio playback started');
      } catch (error) {
        console.error('Error starting audio playback:', error);
        // Continue with payment stream even if audio fails
      }
    } else {
      // Stop streaming and show celebration
      await handleStopStreaming();
    }
  };

  const handleStopStreaming = async () => {
    // Stop audio playback
    await stopPlayback();

    if (streamingBZYAmount > 0 && currentUser) {
      const usdValue = calculateUSDValue(streamingBZYAmount);

      // Store session earnings
      setSessionEarnings({
        bzy: streamingBZYAmount,
        usd: usdValue
      });

      // Save earnings to Supabase
      await saveStreamingEarnings(streamingBZYAmount, usdValue);

      // Record stream to history
      const streamDuration = streamStartTime ? Math.floor((Date.now() - streamStartTime) / 1000) : 0;
      await streamingHistoryService.recordStream(
        currentUser.id,
        'live_event',
        LIVE_EVENT.id,
        LIVE_EVENT.title,
        LIVE_EVENT.artist,
        streamingBZYAmount.toFixed(6),
        BZY_FLOW_RATE_PER_SECOND.toString(),
        streamDuration,
        LIVE_EVENT.artist
      );

      // Show celebration modal
      setShowCelebration(true);

      // Trigger celebration animation
      Animated.spring(celebrationScale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }).start();
    }

    // Reset streaming state
    setIsStreaming(false);
    setStreamStartTime(null);
    setStreamingBZYAmount(0);
    setIsAudioPaused(false);
  };

  const saveStreamingEarnings = async (bzyAmount: number, usdAmount: number) => {
    if (!currentUser?.id) return;

    try {
      const { error } = await supabase
        .from('streaming_earnings')
        .insert([
          {
            user_id: currentUser.id,
            artist_name: LIVE_EVENT.artist,
            track_name: LIVE_EVENT.title,
            bzy_earned: bzyAmount,
            usd_value: usdAmount,
            stream_duration_seconds: streamStartTime ? Math.floor((Date.now() - streamStartTime) / 1000) : 0,
            created_at: new Date().toISOString(),
          }
        ]);

      if (error) {
        console.error('Error saving streaming earnings:', error);
      } else {
        console.log('✅ Streaming earnings saved to Supabase');
      }
    } catch (error) {
      console.error('Failed to save streaming earnings:', error);
    }
  };

  const handleCloseCelebration = () => {
    setShowCelebration(false);
    setSessionEarnings(null);
    celebrationScale.setValue(0);
    
    // Navigate to Dashboard in Account section to view earnings
    console.log('📊 Navigating to Dashboard to view earnings...');
    setTimeout(() => {
      navigation?.navigate('Account', {
        screen: 'Dashboard',
      });
    }, 500);
  };

  const handleBackPress = () => {
    stopPlayback();
    if (navigation?.goBack) {
      navigation.goBack();
    } else if (navigation?.navigate) {
      navigation.navigate('Accounts');
    }
  };

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
      audioService.cleanup();
    };
  }, []);

  // Flowing balance calculation (SoundMoney Protocol balance dance pattern) - BZY tokens
  const calculateFlowingBZYBalance = () => {
    if (!isStreaming || !streamStartTime) return 0;
    const elapsedSeconds = (Date.now() - streamStartTime) / 1000;
    return elapsedSeconds * BZY_FLOW_RATE_PER_SECOND; // BZY tokens per second
  };

  // Calculate equivalent USD value using real-time price
  const calculateUSDValue = (bzyAmount: number) => {
    const rate = bezyPrice?.price_usd || 0.02; // fallback to $0.02 if price not loaded
    return bzyAmount * rate;
  };

  // Real-time streaming animation with smoother updates
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    let animationFrame: number | null = null;

    if (isStreaming && streamStartTime) {
      // Update balance more frequently for smooth animation (40ms like SoundMoney Protocol docs suggest)
      interval = setInterval(() => {
        setStreamingBZYAmount(calculateFlowingBZYBalance());
      }, 40);

      // Pulse animation for streaming indicator
      const pulse = () => {
        Animated.sequence([
          Animated.timing(pulseAnimation, {
            toValue: 1.3,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnimation, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ]).start(() => {
          if (isStreaming) {
            animationFrame = requestAnimationFrame(pulse);
          }
        });
      };
      pulse();
    } else {
      if (interval) {
        clearInterval(interval);
      }
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
      pulseAnimation.setValue(1);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [isStreaming, streamStartTime]);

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
      {/* Header with Back Button */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Live Events</Text>
        <View style={styles.headerSpacer} />
      </View>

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
            <Text style={styles.currentTrackEmoji}>{LIVE_EVENT.emoji}</Text>
          </View>
          <View style={styles.currentTrackInfo}>
            <Text style={styles.currentTrackTitle}>{LIVE_EVENT.title}</Text>
            <Text style={styles.currentTrackArtist}>{LIVE_EVENT.artist}</Text>
          </View>
          <View style={styles.playingIndicator}>
            <Animated.View style={[
              styles.playingDot,
              isStreaming && styles.activePlayingDot,
              isStreaming && { transform: [{ scale: pulseAnimation }] }
            ]} />
          </View>
          <TouchableOpacity
            style={[
              styles.playButton,
              isStreaming && styles.activePlayButton
            ]}
            onPress={isStreaming ? handlePauseAudio : handlePlayPress}
          >
            <Text style={styles.playButtonText}>
              {isStreaming ? (isAudioPaused ? '▶' : '⏸') : '▶'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Audio Progress Bar */}
        {isStreaming && currentDuration && currentDuration > 0 && (
          <View style={styles.audioProgressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: colors.brand.accent,
                    width: `${getProgress()}%`,
                  },
                ]}
              />
            </View>
            <View style={styles.progressTimeContainer}>
              <Text style={[styles.progressTime, { color: colors.text.secondary }]}>
                {formatTime(currentPosition)}
              </Text>
              <Text style={[styles.progressTime, { color: colors.text.secondary }]}>
                {formatTime(currentDuration)}
              </Text>
            </View>
          </View>
        )}

        {/* Floating Streaming Payment Display Box */}
        {isStreaming && (
          <View style={styles.streamingFloatingBox}>
            <LinearGradient
              colors={[colors.brand.accent + '20', colors.brand.primary + '20']}
              style={styles.streamingBoxGradient}
            >
              <View style={styles.streamingBoxHeader}>
                <Animated.View style={[
                  styles.streamingIndicator,
                  { transform: [{ scale: pulseAnimation }] }
                ]}>
                  <Text style={styles.streamingIndicatorText}>🔴</Text>
                </Animated.View>
                <Text style={styles.streamingBoxTitle}>LIVE PAYMENT STREAM</Text>
              </View>

              <View style={styles.streamingBoxContent}>
                <Text style={styles.streamingBoxAmountLabel}>Streaming Earnings</Text>
                <Text style={styles.streamingBoxAmount}>
                  {streamingBZYAmount.toFixed(4)} BZY
                </Text>
                <Text style={styles.streamingBoxUSDValue}>
                  ≈ ${calculateUSDValue(streamingBZYAmount).toFixed(6)} USD
                </Text>
                <Text style={styles.streamingBoxRate}>
                  Flow Rate: {BZY_FLOW_RATE_PER_SECOND} BZY/sec
                </Text>
                <Text style={styles.streamingBoxProtocol}>
                  Powered by SoundMoney Protocol
                </Text>
              </View>
            </LinearGradient>
          </View>
        )}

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

      {/* Celebration Modal */}
      {showCelebration && sessionEarnings && (
        <View style={styles.celebrationOverlay}>
          <Animated.View
            style={[
              styles.celebrationModal,
              { transform: [{ scale: celebrationScale }] }
            ]}
          >
            <LinearGradient
              colors={[colors.brand.accent, colors.brand.primary, colors.brand.secondary]}
              style={styles.celebrationGradient}
            >
              <View style={styles.celebrationContent}>
                {/* Header */}
                <Text style={styles.celebrationTitle}>🎉 Streaming Complete!</Text>
                <Text style={styles.celebrationSubtitle}>You've earned tokens for listening</Text>

                {/* Earnings Display */}
                <View style={styles.earningsContainer}>
                  <View style={styles.primaryEarning}>
                    <Text style={styles.bzyAmount}>
                      {sessionEarnings.bzy.toFixed(4)} BZY
                    </Text>
                    <Text style={styles.bzyLabel}>Tokens Earned</Text>
                  </View>

                  <View style={styles.secondaryEarning}>
                    <Text style={styles.usdValue}>
                      ≈ ${sessionEarnings.usd.toFixed(6)} USD
                    </Text>
                    <Text style={styles.usdLabel}>Market Value</Text>
                  </View>
                </View>

                {/* Track Info */}
                <View style={styles.trackInfoContainer}>
                  <Text style={styles.trackInfoTitle}>{LIVE_EVENT.title}</Text>
                  <Text style={styles.trackInfoArtist}>by {LIVE_EVENT.artist}</Text>
                  <Text style={styles.streamingTime}>
                    {streamStartTime ? Math.floor((Date.now() - streamStartTime) / 1000) : 0}s of streaming
                  </Text>
                </View>

                {/* Success Message */}
                <View style={styles.successMessage}>
                  <Text style={styles.successText}>
                    💫 Earnings saved to your wallet
                  </Text>
                  <Text style={styles.successSubtext}>
                    Keep streaming to earn more BZY tokens!
                  </Text>
                </View>

                {/* Close Button */}
                <TouchableOpacity
                  style={styles.celebrationCloseButton}
                  onPress={handleCloseCelebration}
                >
                  <Text style={styles.celebrationCloseText}>Continue Listening</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </Animated.View>
        </View>
      )}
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
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 18,
    color: colors.text.primary,
    fontWeight: '600',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 40,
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
  // Audio Progress Bar Styles
  audioProgressContainer: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.background.tertiary,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressTimeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  progressTime: {
    ...typography.caption,
    fontSize: 10,
  },
  // Floating Streaming Box Styles
  streamingFloatingBox: {
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: colors.brand.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  streamingBoxGradient: {
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.brand.accent + '30',
  },
  streamingBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  streamingIndicator: {
    marginRight: spacing.sm,
  },
  streamingIndicatorText: {
    fontSize: 12,
  },
  streamingBoxTitle: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '800',
    letterSpacing: 1,
  },
  streamingBoxContent: {
    alignItems: 'center',
  },
  streamingBoxAmountLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '500',
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  streamingBoxAmount: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '800',
    marginBottom: spacing.xs,
    fontFamily: 'monospace',
  },
  streamingBoxUSDValue: {
    ...typography.body,
    color: colors.text.secondary,
    fontWeight: '500',
    marginBottom: spacing.sm,
    opacity: 0.8,
  },
  streamingBoxRate: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  streamingBoxProtocol: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '400',
    opacity: 0.8,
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
  // Celebration Modal Styles
  celebrationOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  celebrationModal: {
    width: '85%',
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 20,
    shadowColor: colors.brand.accent,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  celebrationGradient: {
    padding: spacing.xxl,
  },
  celebrationContent: {
    alignItems: 'center',
  },
  celebrationTitle: {
    ...typography.h1,
    color: colors.text.inverse,
    fontWeight: '800',
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  celebrationSubtitle: {
    ...typography.body,
    color: colors.text.inverse,
    opacity: 0.9,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  earningsContainer: {
    width: '100%',
    marginBottom: spacing.xl,
  },
  primaryEarning: {
    alignItems: 'center',
    marginBottom: spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.1)',
    padding: spacing.lg,
    borderRadius: 16,
    backdropFilter: 'blur(10px)',
  },
  bzyAmount: {
    ...typography.h1,
    fontSize: 36,
    color: colors.text.inverse,
    fontWeight: '900',
    marginBottom: spacing.xs,
    fontFamily: 'monospace',
  },
  bzyLabel: {
    ...typography.caption,
    color: colors.text.inverse,
    opacity: 0.8,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '600',
  },
  secondaryEarning: {
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
  },
  usdValue: {
    ...typography.h3,
    color: colors.text.inverse,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  usdLabel: {
    ...typography.caption,
    color: colors.text.inverse,
    opacity: 0.7,
    fontWeight: '500',
  },
  trackInfoContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: spacing.lg,
    borderRadius: 12,
    width: '100%',
  },
  trackInfoTitle: {
    ...typography.body,
    color: colors.text.inverse,
    fontWeight: '700',
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  trackInfoArtist: {
    ...typography.caption,
    color: colors.text.inverse,
    opacity: 0.8,
    marginBottom: spacing.sm,
  },
  streamingTime: {
    ...typography.caption,
    color: colors.text.inverse,
    opacity: 0.6,
    fontWeight: '500',
  },
  successMessage: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  successText: {
    ...typography.body,
    color: colors.text.inverse,
    fontWeight: '600',
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  successSubtext: {
    ...typography.caption,
    color: colors.text.inverse,
    opacity: 0.8,
    textAlign: 'center',
  },
  celebrationCloseButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: 16,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  celebrationCloseText: {
    ...typography.body,
    color: colors.text.inverse,
    fontWeight: '700',
    fontSize: 18,
  },
});
