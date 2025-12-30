import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { useMusicLibrary, UserTrack } from '../hooks/useMusicLibrary';
import { ImportMusicModal } from '../components/ImportMusicModal';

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
  genre: string;
  duration: string;
  streamPrice: string; // BZY per second
  coverArt: string;
  isPlaying: boolean;
  isImported?: boolean; // Flag for user-imported tracks
}

interface PaymentStream {
  isActive: boolean;
  flowRate: string; // BZY per second
  totalStreamed: string;
  recipient: string;
}

export const MusicGenresScreen: React.FC<MusicGenresScreenProps> = ({ navigation, route }) => {
  const { user } = useAuth();
  const { tracks: userTracks, loading: tracksLoading, refreshTracks, getTracksByGenre } = useMusicLibrary();
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [paymentStream, setPaymentStream] = useState<PaymentStream>({
    isActive: false,
    flowRate: '0',
    totalStreamed: '0',
    recipient: '',
  });

  // Handle navigation params from AllGenres screen
  useEffect(() => {
    if (route?.params?.selectedGenreId) {
      setSelectedGenre(route.params.selectedGenreId);
    }
  }, [route?.params?.selectedGenreId]);

  const handleBack = () => {
    // Stop any active streams before navigating back
    stopPaymentStream();
    navigation.goBack();
  };

  const genres: Genre[] = [
    {
      id: 'all',
      name: 'All Genres',
      emoji: '🎵',
      color: colors.brand.accent,
      trackCount: 1250,
      description: 'Discover all music',
    },
    {
      id: 'electronic',
      name: 'Electronic',
      emoji: '🎛️',
      color: colors.brand.primary,
      trackCount: 450,
      description: 'EDM, Synthwave, Techno',
    },
    {
      id: 'hiphop',
      name: 'Hip Hop',
      emoji: '🎤',
      color: colors.brand.secondary,
      trackCount: 380,
      description: 'Rap, Trap, Boom Bap',
    },
    {
      id: 'rock',
      name: 'Rock',
      emoji: '🎸',
      color: colors.brand.orange,
      trackCount: 290,
      description: 'Alternative, Indie, Metal',
    },
    {
      id: 'jazz',
      name: 'Jazz',
      emoji: '🎺',
      color: colors.brand.yellow,
      trackCount: 130,
      description: 'Smooth, Fusion, Traditional',
    },
  ];

  const sampleTracks: Track[] = [
    {
      id: '1',
      title: 'Neon Dreams',
      artist: 'CyberSynth',
      genre: 'electronic',
      duration: '3:45',
      streamPrice: '0.001',
      coverArt: '🌟',
      isPlaying: false,
    },
    {
      id: '2',
      title: 'Digital Waves',
      artist: 'TechFlow',
      genre: 'electronic',
      duration: '4:20',
      streamPrice: '0.0008',
      coverArt: '🌊',
      isPlaying: false,
    },
    {
      id: '3',
      title: 'Street Anthem',
      artist: 'UrbanPoet',
      genre: 'hiphop',
      duration: '3:12',
      streamPrice: '0.0012',
      coverArt: '🏙️',
      isPlaying: false,
    },
    {
      id: '4',
      title: 'Lightning Strike',
      artist: 'ThunderBolt',
      genre: 'rock',
      duration: '4:05',
      streamPrice: '0.0009',
      coverArt: '⚡',
      isPlaying: false,
    },
    {
      id: '5',
      title: 'Midnight Blues',
      artist: 'SmoothSax',
      genre: 'jazz',
      duration: '5:30',
      streamPrice: '0.0007',
      coverArt: '🌙',
      isPlaying: false,
    },
  ];

  // Convert UserTrack to Track format for display compatibility
  const convertUserTrackToTrack = (userTrack: UserTrack): Track => ({
    id: userTrack.id,
    title: userTrack.title,
    artist: userTrack.artist,
    genre: userTrack.genre || 'imported',
    duration: formatDuration(userTrack.duration_seconds),
    streamPrice: '0.0015', // BZY per second for imported tracks
    coverArt: '🎵', // Default emoji for imported tracks
    isPlaying: false,
    isImported: true, // Flag to identify imported tracks
  });

  // Helper function to format duration from seconds to MM:SS
  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Combine sample tracks with user imported tracks
  const getAllTracks = (): Track[] => {
    const convertedUserTracks = userTracks.map(convertUserTrackToTrack);

    if (selectedGenre === 'all') {
      return [...convertedUserTracks, ...sampleTracks];
    } else if (selectedGenre === 'imported') {
      return convertedUserTracks;
    } else {
      // Filter by genre for both user tracks and sample tracks
      const filteredUserTracks = convertedUserTracks.filter(track =>
        track.genre === selectedGenre
      );
      const filteredSampleTracks = sampleTracks.filter(track =>
        track.genre === selectedGenre
      );
      return [...filteredUserTracks, ...filteredSampleTracks];
    }
  };

  // Update genre list to include imported tracks count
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
        ...genres[0], // 'all' genre
        trackCount: genres[0].trackCount + userTracks.length,
      },
      importedGenre,
      ...genres.slice(1), // Other genres
    ];
  };

  const handleImportComplete = () => {
    setImportModalVisible(false);
    refreshTracks();
    Alert.alert('Success', 'Music files imported successfully!');
  };

  const startPaymentStream = async (track: Track) => {
    try {
      // TODO: Integrate with @superfluid-finance/sdk-core
      // This is where we'll create a real-time payment stream to the artist
      console.log(`Starting payment stream for track: ${track.title}`);
      console.log(`Flow rate: ${track.streamPrice} BZY/second to ${track.artist}`);

      // Mock implementation - replace with actual Superfluid integration
      setPaymentStream({
        isActive: true,
        flowRate: track.streamPrice,
        totalStreamed: '0',
        recipient: track.artist,
      });

      setCurrentTrack({ ...track, isPlaying: true });

      // Start simulated streaming counter
      startStreamingCounter();

    } catch (error) {
      console.error('Failed to start payment stream:', error);
      Alert.alert('Stream Error', 'Failed to start payment stream. Please check your wallet connection.');
    }
  };

  const stopPaymentStream = async () => {
    try {
      if (paymentStream.isActive) {
        console.log('Stopping payment stream');
        console.log(`Total streamed: ${paymentStream.totalStreamed} BZY`);

        // TODO: Stop the Superfluid stream
        setPaymentStream({
          isActive: false,
          flowRate: '0',
          totalStreamed: paymentStream.totalStreamed,
          recipient: '',
        });

        if (currentTrack) {
          setCurrentTrack({ ...currentTrack, isPlaying: false });
        }
      }
    } catch (error) {
      console.error('Failed to stop payment stream:', error);
    }
  };

  const startStreamingCounter = () => {
    // Simulate real-time payment streaming
    const interval = setInterval(() => {
      setPaymentStream(prev => {
        if (!prev.isActive) {
          clearInterval(interval);
          return prev;
        }

        const newTotal = (parseFloat(prev.totalStreamed) + parseFloat(prev.flowRate)).toFixed(6);
        return {
          ...prev,
          totalStreamed: newTotal,
        };
      });
    }, 1000); // Update every second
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

  const renderTrackItem = ({ item }: { item: Track }) => (
    <TouchableOpacity
      style={[
        styles.trackItem,
        { backgroundColor: colors.background.card },
        currentTrack?.id === item.id && styles.activeTrack
      ]}
      onPress={() => currentTrack?.id === item.id && currentTrack?.isPlaying
        ? stopPaymentStream()
        : startPaymentStream(item)
      }
    >
      <View style={styles.trackCover}>
        <Text style={styles.trackCoverEmoji}>{item.coverArt}</Text>
        {currentTrack?.id === item.id && currentTrack?.isPlaying && (
          <View style={styles.playingIndicator}>
            <View style={[styles.playingDot, { backgroundColor: colors.brand.accent }]} />
            <View style={[styles.playingDot, { backgroundColor: colors.brand.accent }]} />
            <View style={[styles.playingDot, { backgroundColor: colors.brand.accent }]} />
          </View>
        )}
      </View>

      <View style={styles.trackInfo}>
        <Text style={[styles.trackTitle, { color: colors.text.primary }]}>
          {item.title}
        </Text>
        <Text style={[styles.trackArtist, { color: colors.text.secondary }]}>
          {item.artist}
        </Text>
        <View style={styles.trackMeta}>
          <Text style={[styles.trackDuration, { color: colors.text.secondary }]}>
            {item.duration}
          </Text>
          <Text style={[styles.streamPrice, { color: colors.brand.accent }]}>
            {item.streamPrice} BZY/sec
          </Text>
        </View>
      </View>

      <TouchableOpacity style={styles.playButton}>
        <Ionicons
          name={currentTrack?.id === item.id && currentTrack?.isPlaying ? 'pause' : 'play'}
          size={24}
          color={colors.brand.accent}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );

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
        <TouchableOpacity
          style={styles.importButton}
          onPress={() => setImportModalVisible(true)}
        >
          <Ionicons name="add-circle" size={24} color={colors.brand.accent} />
        </TouchableOpacity>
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
              {selectedGenre === 'all' ? 'All Tracks' :
               selectedGenre === 'imported' ? 'My Music' :
               getUpdatedGenres().find(g => g.id === selectedGenre)?.name}
            </Text>
            <Text style={[styles.trackCount, { color: colors.text.secondary }]}>
              {getAllTracks().length} tracks
            </Text>
          </View>

          <FlatList
            data={getAllTracks()}
            renderItem={renderTrackItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            contentContainerStyle={styles.tracksList}
          />
        </View>

        {/* Superfluid Integration Info */}
        <View style={styles.infoSection}>
          <View style={[styles.infoCard, { backgroundColor: colors.background.card }]}>
            <Text style={[styles.infoTitle, { color: colors.brand.accent }]}>
              💫 Powered by Superfluid
            </Text>
            <Text style={[styles.infoText, { color: colors.text.secondary }]}>
              Real-time streaming payments flow directly to artists every second you listen.
              No delays, no intermediaries - just continuous value transfer.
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
    ...typography.caption,
    fontWeight: '600',
  },
  tracksSection: {
    marginBottom: spacing.xl,
  },
  tracksHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  tracksList: {
    paddingHorizontal: spacing.lg,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  activeTrack: {
    borderColor: colors.brand.accent,
    backgroundColor: colors.background.secondary,
  },
  trackCover: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    position: 'relative',
  },
  trackCoverEmoji: {
    fontSize: 24,
  },
  playingIndicator: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    flexDirection: 'row',
    gap: 2,
  },
  playingDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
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
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trackDuration: {
    ...typography.caption,
  },
  streamPrice: {
    ...typography.caption,
    fontWeight: '600',
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  infoSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  infoCard: {
    padding: spacing.lg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  infoTitle: {
    ...typography.h4,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  infoText: {
    ...typography.body,
    lineHeight: 22,
  },
});