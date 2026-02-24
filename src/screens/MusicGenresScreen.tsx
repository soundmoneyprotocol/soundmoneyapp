import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Image,
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { useMusicLibrary, UserTrack } from '../hooks/useMusicLibrary';
import { useAudioPlayback } from '../hooks/useAudioPlayback';
import { ImportMusicModal } from '../components/ImportMusicModal';
import { TrackSearchModal } from '../components/TrackSearchModal';
import { streamingHistoryService } from '../services/streamingHistoryService';
import { audioService } from '../services/audioService';
import { audiusService } from '../services/audiusService';

interface MusicGenresScreenProps {
  navigation: any;
  route?: any;
}

interface Genre {
  id: string;
  name: string;
  emoji: string;
  color: string;
  trackCount: number;
  description: string;
}

interface Track {
  id: string;
  title: string;
  artist: string;
  artistHandle?: string;
  genre: string;
  duration: string;
  durationMs?: number;
  streamPrice: string; // BZY per second
  coverArt: string;
  isPlaying: boolean;
  isImported?: boolean;
  isAudius?: boolean;
  playCount?: number;
  description?: string;
  isSpotify?: boolean;
  audioUrl?: string;
}

interface PaymentStream {
  isActive: boolean;
  flowRate: string;
  totalStreamed: string;
  recipient: string;
  startTime?: number;
}

export const MusicGenresScreen: React.FC<MusicGenresScreenProps> = ({ navigation, route }) => {
  const { user } = useAuth();
  const { tracks: userTracks, loading: tracksLoading, refreshTracks } = useMusicLibrary();
  const { playTrack, stopPlayback, pausePlayback, resumePlayback, isPlaying, currentPosition, currentDuration, formatTime, getProgress } = useAudioPlayback();

  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [audiusTracks, setAudiusTracks] = useState<Track[]>([]);
  const [loadingAudius, setLoadingAudius] = useState(false);
  const glowAnimation = useRef(new Animated.Value(0)).current;
  const streamingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [paymentStream, setPaymentStream] = useState<PaymentStream>({
    isActive: false,
    flowRate: '0',
    totalStreamed: '0',
    recipient: '',
  });

  useEffect(() => {
    if (route?.params?.selectedGenreId) {
      setSelectedGenre(route.params.selectedGenreId);
    }
  }, [route?.params?.selectedGenreId]);

  // Fetch Audius tracks when genre changes
  useEffect(() => {
    fetchAudiusTracks();
  }, [selectedGenre]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
      audioService.cleanup();
    };
  }, []);

  // Glow animation for track items
  useEffect(() => {
    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnimation, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: false,
        }),
        Animated.timing(glowAnimation, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: false,
        }),
      ])
    );
    glow.start();

    return () => glow.stop();
  }, [glowAnimation]);

  const fetchAudiusTracks = async () => {
    setLoadingAudius(true);
    try {
      let tracks = [];

      if (selectedGenre === 'all') {
        tracks = await audiusService.getTrendingTracks(25);
      } else {
        tracks = await audiusService.searchTracksByGenre(selectedGenre, 25);
      }

      const convertedTracks = tracks.map(track => audiusService.convertToAppTrack(track));
      setAudiusTracks(convertedTracks);
    } catch (error) {
      console.error('Error fetching Audius tracks:', error);
    } finally {
      setLoadingAudius(false);
    }
  };

  const handleBack = () => {
    stopPaymentStream();
    navigation.goBack();
  };

  const genres: Genre[] = [
    {
      id: 'all',
      name: 'All Genres',
      emoji: '🎵',
      color: colors.brand.accent,
      trackCount: 0,
      description: 'Trending on Audius',
    },
    {
      id: 'electronic',
      name: 'Electronic',
      emoji: '🎛️',
      color: colors.brand.primary,
      trackCount: 0,
      description: 'EDM, Synthwave, Techno',
    },
    {
      id: 'hiphop',
      name: 'Hip Hop',
      emoji: '🎤',
      color: colors.brand.secondary,
      trackCount: 0,
      description: 'Rap, Trap, Boom Bap',
    },
    {
      id: 'rock',
      name: 'Rock',
      emoji: '🎸',
      color: colors.brand.orange,
      trackCount: 0,
      description: 'Alternative, Indie, Metal',
    },
    {
      id: 'jazz',
      name: 'Jazz',
      emoji: '🎺',
      color: colors.brand.yellow,
      trackCount: 0,
      description: 'Smooth, Fusion, Traditional',
    },
  ];

  const convertUserTrackToTrack = (userTrack: UserTrack): Track => ({
    id: userTrack.id,
    title: userTrack.title,
    artist: userTrack.artist,
    genre: userTrack.genre || 'imported',
    duration: formatDuration(userTrack.duration_seconds),
    durationMs: userTrack.duration_seconds * 1000,
    streamPrice: '0.0015',
    coverArt: '🎵',
    isPlaying: false,
    isImported: true,
  });

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getAllTracks = (): Track[] => {
    const convertedUserTracks = userTracks.map(convertUserTrackToTrack);

    if (selectedGenre === 'all') {
      return [...audiusTracks, ...convertedUserTracks];
    } else if (selectedGenre === 'imported') {
      return convertedUserTracks;
    } else {
      return [...audiusTracks, ...convertedUserTracks.filter(track => track.genre === selectedGenre)];
    }
  };

  const getUpdatedGenres = (): Genre[] => {
    const importedGenre: Genre = {
      id: 'imported',
      name: 'My Music',
      emoji: '📱',
      color: colors.brand.purple,
      trackCount: userTracks.length,
      description: 'Your imported tracks',
    };

    return [
      {
        ...genres[0],
        trackCount: audiusTracks.length + userTracks.length,
      },
      importedGenre,
      ...genres.slice(1),
    ];
  };

  const handleImportComplete = () => {
    setImportModalVisible(false);
    refreshTracks();
    Alert.alert('Success', 'Music files imported successfully!');
  };

  const handleTrackSelected = (track: any) => {
    // Add the track from search to current tracks
    if (track.isSpotify) {
      console.log(`✅ Added Spotify track: ${track.title}`);
    } else {
      console.log(`✅ Added Audius track: ${track.title}`);
    }
    // Could store this track or immediately start streaming
    startPaymentStream(track);
  };

  const startPaymentStream = async (track: Track) => {
    try {
      console.log(`🎵 Starting playback and payment stream for track: ${track.title}`);
      console.log(`💰 Flow rate: ${track.streamPrice} BZY/second to ${track.artist}`);
      console.log(`🔗 Audio URL provided: ${track.audioUrl ? 'YES' : 'NO'}`);
      if (track.audioUrl) {
        console.log(`   URL: ${track.audioUrl.substring(0, 80)}...`);
      }

      setPaymentStream({
        isActive: true,
        flowRate: track.streamPrice,
        totalStreamed: '0',
        recipient: track.artist,
        startTime: Date.now(),
      });

      setCurrentTrack({ ...track, isPlaying: true });

      // Start audio playback if URL is available
      if (track.audioUrl) {
        console.log(`▶️ Attempting audio playback with URL...`);
        const success = await playTrack({
          id: track.id,
          title: track.title,
          artist: track.artist,
          url: track.audioUrl,
          duration: track.durationMs,
        });

        if (!success) {
          console.warn('⚠️ Audio playback failed, continuing with payment stream');
          Alert.alert('Audio Unavailable', 'Track audio is not available, but streaming payment continues.');
        } else {
          console.log('✅ Audio playback started');
        }
      } else {
        console.warn('⚠️ No audio URL available for track');
      }

      console.log('📊 Starting streaming counter...');
      startStreamingCounter();
    } catch (error) {
      console.error('Failed to start payment stream:', error);
      Alert.alert('Stream Error', 'Failed to start payment stream. Please check your wallet connection.');
    }
  };

  const stopPaymentStream = async () => {
    try {
      // Clear streaming counter interval
      if (streamingIntervalRef.current) {
        clearInterval(streamingIntervalRef.current);
        streamingIntervalRef.current = null;
      }

      // Stop audio playback
      await stopPlayback();

      if (paymentStream.isActive && currentTrack && user?.id) {
        const streamDuration = paymentStream.startTime ? Math.floor((Date.now() - paymentStream.startTime) / 1000) : 0;

        console.log('⏹️  Stopping payment stream');
        console.log(`Total streamed: ${paymentStream.totalStreamed} BZY`);
        console.log(`Duration: ${streamDuration} seconds`);

        try {
          await streamingHistoryService.recordStream(
            user.id,
            'music',
            currentTrack.id,
            currentTrack.title,
            currentTrack.artist,
            paymentStream.totalStreamed,
            paymentStream.flowRate,
            streamDuration,
            paymentStream.recipient
          );
          console.log(`✅ Stream recorded in history: ${currentTrack.title}`);
        } catch (recordError) {
          console.error('Failed to record stream:', recordError);
        }

        setPaymentStream({
          isActive: false,
          flowRate: '0',
          totalStreamed: '0',
          recipient: '',
        });

        if (currentTrack) {
          setCurrentTrack({ ...currentTrack, isPlaying: false });
        }

        // Navigate to Dashboard in Account section after stopping stream
        console.log('📊 Navigating to Dashboard to view earnings...');
        setTimeout(() => {
          navigation.navigate('Account', {
            screen: 'Dashboard',
          });
        }, 500);
      }
    } catch (error) {
      console.error('Failed to stop payment stream:', error);
    }
  };

  const startStreamingCounter = () => {
    // Clear any existing interval
    if (streamingIntervalRef.current) {
      clearInterval(streamingIntervalRef.current);
    }

    console.log('💰 Initializing streaming counter (1 sec interval)...');
    let tickCount = 0;
    
    streamingIntervalRef.current = setInterval(() => {
      tickCount++;
      setPaymentStream(prev => {
        if (!prev.isActive) {
          if (streamingIntervalRef.current) {
            clearInterval(streamingIntervalRef.current);
            streamingIntervalRef.current = null;
          }
          console.log(`⏹️ Counter stopped: isActive = false (after ${tickCount} ticks)`);
          return prev;
        }

        const flowRateNum = parseFloat(prev.flowRate);
        const currentTotal = parseFloat(prev.totalStreamed);
        const newTotal = (currentTotal + flowRateNum).toFixed(6);
        
        if (tickCount === 1 || tickCount % 5 === 0) {
          console.log(`⏱️ Tick ${tickCount}: +${prev.flowRate} → Total: ${newTotal}`);
        }

        return {
          ...prev,
          totalStreamed: newTotal,
        };
      });
    }, 1000);
  };




  const renderGenreCard = ({ item }: { item: Genre }) => (
    <TouchableOpacity
      style={[
        styles.genreCard,
        { backgroundColor: colors.background.card },
        selectedGenre === item.id && { borderColor: item.color, borderWidth: 2 }
      ]}
      onPress={() => {
        if (item.id === 'all') {
          navigation.navigate('AllGenres');
        } else {
          setSelectedGenre(item.id);
        }
      }}
    >
      <View style={[styles.genreIcon, { backgroundColor: item.color }]}>
        <Text style={styles.genreEmoji}>{item.emoji}</Text>
      </View>
      <View style={styles.genreInfo}>
        <Text style={[styles.genreName, { color: colors.text.primary }]}>
          {item.name}
        </Text>
        <Text style={[styles.genreDescription, { color: colors.text.secondary }]}>
          {item.description}
        </Text>
        <Text style={[styles.trackCount, { color: item.color }]}>
          {item.trackCount} tracks
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderTrackItem = ({ item }: { item: Track }) => {
    const isCurrentTrack = currentTrack?.id === item.id;
    const isPlaying_ = isCurrentTrack && paymentStream.isActive;

    const glowBorderColor = glowAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [`${colors.brand.accent}00`, colors.brand.accent],
    });

    return (
      <Animated.View
        style={[
          styles.trackGlowWrapper,
          {
            borderColor: glowBorderColor,
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.trackItem,
            { backgroundColor: colors.background.card },
            isCurrentTrack && styles.activeTrack
          ]}
          onPress={() => isPlaying_
            ? stopPaymentStream()
            : startPaymentStream(item)
          }
        >
          {typeof item.coverArt === 'string' && item.coverArt.startsWith('http') ? (
            <Image
              source={{ uri: item.coverArt }}
              style={styles.trackCoverImage}
              onError={() => {
                // Fallback to emoji if image fails to load
              }}
            />
          ) : (
            <View style={styles.trackCover}>
              <Text style={styles.trackCoverEmoji}>{item.coverArt}</Text>
            </View>
          )}

          {isPlaying_ && (
            <View style={styles.playingIndicator}>
              <View style={[styles.playingDot, { backgroundColor: colors.brand.accent }]} />
              <View style={[styles.playingDot, { backgroundColor: colors.brand.accent }]} />
              <View style={[styles.playingDot, { backgroundColor: colors.brand.accent }]} />
            </View>
          )}

          <View style={styles.trackInfo}>
            <Text style={[styles.trackTitle, { color: colors.text.primary }]} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={[styles.trackArtist, { color: colors.text.secondary }]} numberOfLines={1}>
              {item.artist}
            </Text>
            <View style={styles.trackMeta}>
              <Text style={[styles.trackDuration, { color: colors.text.secondary }]}>
                {item.duration}
              </Text>
              <Text style={[styles.streamPrice, { color: colors.brand.accent }]}>
                {item.streamPrice} BZY/sec
              </Text>
              {item.playCount && item.playCount > 0 && (
                <Text style={[styles.playCount, { color: colors.text.secondary }]}>
                  • {item.playCount.toLocaleString()} plays
                </Text>
              )}
            </View>

            {/* Audio Progress Bar */}
            {isCurrentTrack && currentDuration && currentDuration > 0 && (
              <View style={styles.progressContainer}>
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
                <Text style={[styles.progressTime, { color: colors.text.secondary }]}>
                  {formatTime(currentPosition)} / {formatTime(currentDuration)}
                </Text>
              </View>
            )}
          </View>

          {isCurrentTrack && paymentStream.isActive ? (
            <TouchableOpacity
              style={styles.playButton}
              onPress={stopPaymentStream}
            >
              <Ionicons
                name="pause"
                size={24}
                color={colors.brand.accent}
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.playButton}>
              <Ionicons
                name="play"
                size={24}
                color={colors.brand.accent}
              />
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
          Music Genres
        </Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.searchButton}
            onPress={() => setSearchModalVisible(true)}
          >
            <Ionicons name="search" size={24} color={colors.brand.accent} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.importButton}
            onPress={() => setImportModalVisible(true)}
          >
            <Ionicons name="add-circle" size={24} color={colors.brand.accent} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Payment Stream Status */}
      {paymentStream.isActive && (
        <View style={[styles.streamStatus, { backgroundColor: colors.brand.accent }]}>
          <View style={styles.streamInfo}>
            <Text style={[styles.streamText, { color: colors.background.primary }]}>
              ⚡ Streaming to {paymentStream.recipient}
            </Text>
            <Text style={[styles.streamAmount, { color: colors.background.primary }]}>
              {paymentStream.totalStreamed} BZY • {paymentStream.flowRate}/sec
            </Text>
          </View>
          <TouchableOpacity onPress={stopPaymentStream} style={styles.stopButton}>
            <Ionicons name="stop" size={16} color={colors.background.primary} />
          </TouchableOpacity>
        </View>
      )}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Genre Selection */}
        <View style={styles.genresSection}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Browse Genres
          </Text>
          <FlatList
            data={getUpdatedGenres()}
            renderItem={renderGenreCard}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.genresList}
          />
        </View>

        {/* Tracks */}
        <View style={styles.tracksSection}>
          <View style={styles.tracksHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
              {selectedGenre === 'all' ? 'Trending on Audius' :
               selectedGenre === 'imported' ? 'My Music' :
               getUpdatedGenres().find(g => g.id === selectedGenre)?.name}
            </Text>
            {loadingAudius ? (
              <ActivityIndicator size="small" color={colors.brand.accent} />
            ) : (
              <Text style={[styles.trackCount, { color: colors.text.secondary }]}>
                {getAllTracks().length} tracks
              </Text>
            )}
          </View>

          {loadingAudius && audiusTracks.length === 0 ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.brand.accent} />
              <Text style={[styles.loadingText, { color: colors.text.secondary }]}>
                Loading tracks from Audius...
              </Text>
            </View>
          ) : (
            <FlatList
              data={getAllTracks()}
              renderItem={renderTrackItem}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              contentContainerStyle={styles.tracksList}
            />
          )}
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <View style={[styles.infoCard, { backgroundColor: colors.background.card }]}>
            <Text style={[styles.infoTitle, { color: colors.brand.accent }]}>
              💫 Powered by SoundMoney Protocol
            </Text>
            <Text style={[styles.infoText, { color: colors.text.secondary }]}>
              Stream real music with live payments flowing directly to artists. Every second of listening earns BZY tokens.
            </Text>
            <Text style={[styles.infoSubtext, { color: colors.text.secondary }]}>
              🎵 Music powered by Audius & Spotify Networks • 🔊 Audio playback powered by expo-av
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Import Music Modal */}
      <ImportMusicModal
        visible={importModalVisible}
        onClose={() => setImportModalVisible(false)}
        onImportComplete={handleImportComplete}
      />

      {/* Track Search Modal (Audius + Spotify) */}
      <TrackSearchModal
        visible={searchModalVisible}
        onClose={() => setSearchModalVisible(false)}
        onTrackSelected={handleTrackSelected}
      />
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
  },
  headerButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  searchButton: {
    padding: spacing.sm,
  },
  importButton: {
    padding: spacing.sm,
    marginRight: -spacing.sm,
  },
  streamStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.sm,
    borderRadius: 12,
  },
  streamInfo: {
    flex: 1,
  },
  streamText: {
    ...typography.body,
    fontWeight: '600',
  },
  streamAmount: {
    ...typography.caption,
    fontWeight: '500',
  },
  stopButton: {
    padding: spacing.xs,
  },
  content: {
    flex: 1,
  },
  genresSection: {
    marginVertical: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    fontWeight: '600',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  genresList: {
    paddingHorizontal: spacing.lg,
  },
  genreCard: {
    width: 140,
    padding: spacing.md,
    borderRadius: 16,
    marginRight: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  genreIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  genreEmoji: {
    fontSize: 24,
  },
  genreInfo: {
    alignItems: 'center',
  },
  genreName: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: 2,
  },
  genreDescription: {
    ...typography.caption,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  trackCount: {
    ...typography.small,
    fontWeight: '500',
  },
  tracksSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  tracksHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  tracksList: {
    gap: spacing.sm,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  loadingText: {
    ...typography.body,
    marginTop: spacing.md,
  },
  trackGlowWrapper: {
    borderRadius: 12,
    borderWidth: 2,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 12,
  },
  activeTrack: {
    borderWidth: 2,
    borderColor: 'orange',
  },
  trackCover: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  trackCoverImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: spacing.md,
  },
  trackCoverEmoji: {
    fontSize: 24,
  },
  playingIndicator: {
    position: 'absolute',
    bottom: spacing.md,
    left: spacing.md,
    flexDirection: 'row',
    gap: spacing.xs,
  },
  playingDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  trackInfo: {
    flex: 1,
  },
  trackTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: 2,
  },
  trackArtist: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  trackMeta: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  trackDuration: {
    ...typography.caption,
  },
  streamPrice: {
    ...typography.caption,
    fontWeight: '600',
  },
  playCount: {
    ...typography.caption,
  },
  progressContainer: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  progressBar: {
    height: 4,
    backgroundColor: colors.background.tertiary,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressTime: {
    ...typography.caption,
    fontSize: 10,
  },
  playButton: {
    padding: spacing.sm,
    marginLeft: spacing.sm,
  },
  infoSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  infoCard: {
    padding: spacing.lg,
    borderRadius: 16,
  },
  infoTitle: {
    ...typography.h3,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  infoText: {
    ...typography.body,
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  infoSubtext: {
    ...typography.caption,
    marginTop: spacing.md,
  },
});
