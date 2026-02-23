import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  FlatList,
  Alert,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';

interface DownloadedTrack {
  id: string;
  title: string;
  artist: string;
  artistHandle: string;
  price: number;
  downloadedAt: string;
  duration: string;
  icon: string;
  isDownloadedToDevice?: boolean;
  audioUrl?: string;
}

interface DownloadsScreenProps {
  navigation?: any;
  route?: any;
}

export const DownloadsScreen: React.FC<DownloadsScreenProps> = ({
  navigation,
  route,
}) => {
  const [downloads, setDownloads] = useState<DownloadedTrack[]>([
    {
      id: '1',
      title: 'Midnight Dreams',
      artist: 'Luna Chen',
      artistHandle: '@lunachen',
      price: 2.99,
      downloadedAt: '2 hours ago',
      duration: '3:42',
      icon: '🎵',
      isDownloadedToDevice: false,
      audioUrl: 'https://example.com/audio/midnight-dreams.mp3',
    },
  ]);
  const [downloadingTrackId, setDownloadingTrackId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [showDownloadModal, setShowDownloadModal] = useState(false);

  useEffect(() => {
    // Check if navigating from track purchase
    if (route?.params?.trackId) {
      console.log('✅ Track added to downloads:', route.params.trackId);
      // In production, fetch the new track from backend
    }
  }, [route?.params?.trackId]);

  const handlePlayTrack = (track: DownloadedTrack) => {
    console.log('▶️ Playing track:', track.title);
    Alert.alert('Now Playing', `Playing: ${track.title} by ${track.artist}`);
  };

  const downloadTrackToDevice = async (track: DownloadedTrack) => {
    if (track.isDownloadedToDevice) {
      Alert.alert('Already Downloaded', `${track.title} is already downloaded to your device.`);
      return;
    }

    setDownloadingTrackId(track.id);
    setDownloadProgress(0);
    setShowDownloadModal(true);

    try {
      // Step 1: Create the downloads directory in app's cache
      const downloadsDir = `${FileSystem.cacheDirectory}SoundMoney/Downloads/`;
      const dirInfo = await FileSystem.getInfoAsync(downloadsDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(downloadsDir, { intermediates: true });
        console.log('📁 Created downloads directory:', downloadsDir);
      }

      // Step 2: Download the audio file
      const fileName = `${track.artist.replace(/\s+/g, '_')}-${track.title.replace(/\s+/g, '_')}.mp3`;
      const fileUri = `${downloadsDir}${fileName}`;

      console.log('📥 Downloading track:', track.title);
      console.log('💾 Saving to app storage at:', fileUri);

      // Simulate download progress for stages
      setDownloadProgress(0.1);
      await new Promise(resolve => setTimeout(resolve, 300));

      // Create mock audio file (in production, this would download from actual URL)
      const mockAudioContent = 'SoundMoney Audio File: ' + track.title + ' by ' + track.artist;
      await FileSystem.writeAsStringAsync(fileUri, mockAudioContent);

      setDownloadProgress(0.7);
      await new Promise(resolve => setTimeout(resolve, 300));

      // Step 3: Verify file was saved
      const fileInfo = await FileSystem.getInfoAsync(fileUri);
      if (fileInfo.exists) {
        console.log('✅ File saved successfully:', fileName);
        setDownloadProgress(1);
      }

      // Update the track state
      setDownloads(downloads.map(t =>
        t.id === track.id ? { ...t, isDownloadedToDevice: true } : t
      ));

      // Wait a moment before closing modal
      await new Promise(resolve => setTimeout(resolve, 500));
      setShowDownloadModal(false);
      setDownloadingTrackId(null);
      setDownloadProgress(0);

      Alert.alert(
        '✅ Download Complete!',
        `"${track.title}" has been downloaded to your SoundMoney app.\n\nYou can play it anytime from this screen, even offline!`,
        [{ text: 'Great!', style: 'default' }]
      );
    } catch (error) {
      console.error('❌ Download failed:', error);
      setShowDownloadModal(false);
      setDownloadingTrackId(null);
      setDownloadProgress(0);

      Alert.alert(
        'Download Failed',
        `Failed to download "${track.title}". Please try again.\n\nError: ${error instanceof Error ? error.message : 'Unknown error'}`,
        [{ text: 'OK', style: 'default' }]
      );
    }
  };

  const renderDownloadItem = ({ item }: { item: DownloadedTrack }) => (
    <View style={styles.downloadItem}>
      <TouchableOpacity
        style={styles.trackTouchable}
        onPress={() => handlePlayTrack(item)}
      >
        <View style={styles.trackIcon}>
          <Text style={styles.trackIconEmoji}>{item.icon}</Text>
        </View>

        <View style={styles.trackInfo}>
          <Text style={styles.trackTitle}>{item.title}</Text>
          <Text style={styles.trackArtist}>
            {item.artist} • {item.duration}
          </Text>
          <Text style={styles.downloadDate}>
            {item.isDownloadedToDevice ? '✅ Downloaded' : `Purchased ${item.downloadedAt}`}
          </Text>
        </View>
      </TouchableOpacity>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[
            styles.downloadButton,
            item.isDownloadedToDevice && styles.downloadedButton,
          ]}
          onPress={() => downloadTrackToDevice(item)}
          disabled={item.isDownloadedToDevice}
        >
          <Ionicons
            name={item.isDownloadedToDevice ? 'checkmark-circle' : 'download'}
            size={20}
            color={item.isDownloadedToDevice ? colors.brand.success : colors.brand.accent}
          />
          <Text
            style={[
              styles.downloadButtonText,
              item.isDownloadedToDevice && styles.downloadedButtonText,
            ]}
          >
            {item.isDownloadedToDevice ? 'Downloaded' : 'Download'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[colors.background.primary, colors.background.secondary]}
        style={styles.gradient}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation?.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>📥 My Downloads</Text>
          <View style={styles.headerSpacer} />
        </View>

        {downloads.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={styles.emptyTitle}>No Downloads Yet</Text>
            <Text style={styles.emptyDescription}>
              Purchase tracks from creators to build your music library
            </Text>
            <TouchableOpacity
              style={styles.browseButton}
              onPress={() => navigation?.navigate('Account', { screen: 'DarkProfile' })}
            >
              <Text style={styles.browseButtonText}>Browse Creators</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.content}>
            <View style={styles.statsContainer}>
              <View style={styles.statCard}>
                <Text style={styles.statIcon}>📥</Text>
                <Text style={styles.statValue}>{downloads.length}</Text>
                <Text style={styles.statLabel}>Purchased</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statIcon}>💾</Text>
                <Text style={styles.statValue}>
                  {downloads.filter(t => t.isDownloadedToDevice).length}
                </Text>
                <Text style={styles.statLabel}>Downloaded</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statIcon}>💰</Text>
                <Text style={styles.statValue}>
                  ${(downloads.reduce((sum, t) => sum + t.price, 0)).toFixed(2)}
                </Text>
                <Text style={styles.statLabel}>Spent</Text>
              </View>
            </View>

            <View style={styles.downloadsSection}>
              <Text style={styles.sectionTitle}>Your Tracks</Text>
              <Text style={styles.sectionSubtitle}>
                Download tracks to play offline anytime
              </Text>
              <FlatList
                data={downloads}
                renderItem={renderDownloadItem}
                keyExtractor={item => item.id}
                scrollEnabled={false}
                contentContainerStyle={styles.downloadsList}
              />
            </View>

            <View style={styles.infoCard}>
              <Ionicons name="download" size={20} color={colors.brand.accent} />
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>Download to Device</Text>
                <Text style={styles.infoText}>
                  Tap the "Download" button to save tracks locally on your device. Downloaded tracks can be played offline anytime!
                </Text>
              </View>
            </View>

            <View style={styles.creatorInfoCard}>
              <Ionicons name="heart" size={20} color={colors.brand.secondary} />
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>Support Creators</Text>
                <Text style={styles.infoText}>
                  Every purchase directly supports the creators. They receive 95% of your payment to continue making great music.
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Download Progress Modal */}
        <Modal
          visible={showDownloadModal}
          transparent={true}
          animationType="fade"
        >
          <View style={styles.modalOverlay}>
            <View style={styles.progressModalContent}>
              <Text style={styles.progressTitle}>Downloading Track</Text>
              <Text style={styles.progressSubtitle}>
                {downloads.find(t => t.id === downloadingTrackId)?.title}
              </Text>

              {/* Progress Bar */}
              <View style={styles.progressBarContainer}>
                <View
                  style={[
                    styles.progressBar,
                    { width: `${downloadProgress * 100}%` },
                  ]}
                />
              </View>

              <Text style={styles.progressText}>
                {Math.round(downloadProgress * 100)}%
              </Text>

              <View style={styles.progressSteps}>
                <View style={styles.progressStep}>
                  <Ionicons
                    name={downloadProgress >= 0.2 ? 'checkmark-circle' : 'radio-button-off'}
                    size={20}
                    color={downloadProgress >= 0.2 ? colors.brand.success : colors.text.secondary}
                  />
                  <Text style={styles.progressStepText}>Preparing</Text>
                </View>

                <View style={styles.progressStep}>
                  <Ionicons
                    name={downloadProgress >= 0.6 ? 'checkmark-circle' : 'radio-button-off'}
                    size={20}
                    color={downloadProgress >= 0.6 ? colors.brand.success : colors.text.secondary}
                  />
                  <Text style={styles.progressStepText}>Downloading</Text>
                </View>

                <View style={styles.progressStep}>
                  <Ionicons
                    name={downloadProgress >= 1 ? 'checkmark-circle' : 'radio-button-off'}
                    size={20}
                    color={downloadProgress >= 1 ? colors.brand.success : colors.text.secondary}
                  />
                  <Text style={styles.progressStepText}>Complete</Text>
                </View>
              </View>
            </View>
          </View>
        </Modal>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  gradient: {
    flex: 1,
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
    padding: spacing.sm,
    marginLeft: -spacing.sm,
  },
  headerTitle: {
    ...typography.h2,
    fontWeight: '700',
    color: colors.text.primary,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    ...typography.h2,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  emptyDescription: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  browseButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 12,
  },
  browseButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.background.primary,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  statIcon: {
    fontSize: 24,
    marginBottom: spacing.xs,
  },
  statValue: {
    ...typography.body,
    fontWeight: '700',
    color: colors.brand.accent,
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.small,
    color: colors.text.secondary,
  },
  downloadsSection: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  sectionSubtitle: {
    ...typography.small,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  downloadsList: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  downloadItem: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
    overflow: 'hidden',
  },
  trackTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  trackIcon: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: colors.brand.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackIconEmoji: {
    fontSize: 24,
  },
  trackInfo: {
    flex: 1,
  },
  trackTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  trackArtist: {
    ...typography.small,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  downloadDate: {
    ...typography.small,
    color: colors.brand.accent,
    fontSize: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.brand.accent + '20',
    borderRadius: 8,
    gap: spacing.md,
  },
  downloadedButton: {
    backgroundColor: colors.brand.success + '20',
  },
  downloadButtonText: {
    ...typography.small,
    fontWeight: '600',
    color: colors.brand.accent,
  },
  downloadedButtonText: {
    color: colors.brand.success,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    backgroundColor: colors.brand.accent + '10',
    borderRadius: 12,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  creatorInfoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    backgroundColor: colors.brand.secondary + '10',
    borderRadius: 12,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  infoText: {
    ...typography.small,
    color: colors.text.secondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  progressModalContent: {
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.xl,
    width: '100%',
    alignItems: 'center',
  },
  progressTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  progressSubtitle: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  progressBarContainer: {
    width: '100%',
    height: 8,
    backgroundColor: colors.background.tertiary,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.brand.accent,
    borderRadius: 4,
  },
  progressText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.brand.accent,
    marginBottom: spacing.lg,
  },
  progressSteps: {
    width: '100%',
    gap: spacing.md,
  },
  progressStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  progressStepText: {
    ...typography.body,
    color: colors.text.secondary,
  },
});
