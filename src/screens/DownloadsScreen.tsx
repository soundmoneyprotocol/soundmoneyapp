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
import { PlayHistoryService, PlaySession } from '../services/playHistoryService';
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
  const [selectedTrackForDownload, setSelectedTrackForDownload] = useState<DownloadedTrack | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);

  useEffect(() => {
    // Check if navigating from track purchase
    if (route?.params?.trackId) {
      console.log('✅ Track added to downloads:', route.params.trackId);
      // In production, fetch the new track from backend
    }
  }, [route?.params?.trackId]);

  // Cleanup modal state helper function
  const closeAllModals = () => {
    console.log('🔒 Closing all modals in DownloadsScreen');
    setShowDownloadModal(false);
    setShowSaveModal(false);
    setDownloadingTrackId(null);
    setDownloadProgress(0);
    setSelectedTrackForDownload(null);
  };

  // Cleanup on navigation away - use beforeRemove for tab/stack navigation
  useEffect(() => {
    const unsubscribe = navigation?.addListener?.('beforeRemove', () => {
      console.log('📱 DownloadsScreen: beforeRemove triggered - closing modals');
      closeAllModals();
    });

    return () => {
      unsubscribe?.();
    };
  }, [navigation]);

  // Also cleanup when screen loses focus (for bottom tab navigation)
  useEffect(() => {
    const unsubscribe = navigation?.addListener?.('blur', () => {
      console.log('📱 DownloadsScreen: blur triggered - closing modals');
      closeAllModals();
    });

    return () => {
      unsubscribe?.();
    };
  }, [navigation]);

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      console.log('📱 DownloadsScreen: unmounting - closing modals');
      closeAllModals();
    };
  }, []);

  const handlePlayTrack = async (track: DownloadedTrack) => {
    console.log('▶️ Playing track:', track.title);

    // Start play session tracking
    const playSession = await PlayHistoryService.startPlaySession(
      track.id,
      track.title,
      track.artist,
      parseInt(track.duration.split(':')[0]) * 60 + parseInt(track.duration.split(':')[1]) // convert MM:SS to seconds
    );

    // Simulate play for 5 seconds as demo (in production, this would be real audio player)
    await new Promise(resolve => setTimeout(resolve, 5000));

    // End play session
    await PlayHistoryService.endPlaySession(playSession, 5);

    Alert.alert(
      'Now Playing',
      `Playing: ${track.title} by ${track.artist}\n\n💰 You earned ~${(5 * 0.01 / 0.50).toFixed(2)} BZY from this play!`,
      [{ text: 'Great!', style: 'default' }]
    );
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
      closeAllModals();

      Alert.alert(
        '✅ Download Complete!',
        `"${track.title}" has been downloaded to your SoundMoney app.\n\nYou can play it anytime from this screen, even offline!`,
        [{ text: 'Great!', style: 'default' }]
      );
    } catch (error) {
      console.error('❌ Download failed:', error);
      closeAllModals();

      Alert.alert(
        'Download Failed',
        `Failed to download "${track.title}". Please try again.\n\nError: ${error instanceof Error ? error.message : 'Unknown error'}`,
        [{ text: 'OK', style: 'default' }]
      );
    }
  };

  const handleDownloadPress = (track: DownloadedTrack) => {
    if (!track.isDownloadedToDevice) {
      setSelectedTrackForDownload(track);
      setShowSaveModal(true);
    }
  };

  const handleConfirmDownload = async () => {
    if (selectedTrackForDownload) {
      setShowSaveModal(false);
      await downloadTrackToDevice(selectedTrackForDownload);
      setSelectedTrackForDownload(null);
    }
  };

  const renderDownloadItem = ({ item }: { item: DownloadedTrack }) => (
    <View style={styles.downloadItem}>
      <TouchableOpacity
        style={styles.trackContent}
        onPress={() => handlePlayTrack(item)}
        activeOpacity={0.7}
      >
        <View style={styles.trackIcon}>
          <Text style={styles.trackIconEmoji}>{item.icon}</Text>
        </View>

        <View style={styles.trackInfoContainer}>
          <Text style={styles.trackTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.trackArtist} numberOfLines={1}>
            {item.artist} • {item.duration}
          </Text>
          <Text style={styles.downloadDate}>
            {item.isDownloadedToDevice ? '✅ Downloaded to iPhone' : `Purchased ${item.downloadedAt}`}
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.downloadButton,
          item.isDownloadedToDevice && styles.downloadedButton,
        ]}
        onPress={() => handleDownloadPress(item)}
        disabled={item.isDownloadedToDevice}
      >
        <Ionicons
          name={item.isDownloadedToDevice ? 'checkmark-circle' : 'cloud-download-outline'}
          size={24}
          color={item.isDownloadedToDevice ? colors.brand.success : colors.brand.accent}
        />
      </TouchableOpacity>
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
                  Tap the cloud icon to save tracks locally on your device. Downloaded tracks can be played offline anytime!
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

        {/* Save to iPhone Modal */}
        <Modal
          visible={showSaveModal}
          transparent={true}
          animationType="slide"
        >
          <View style={styles.modalOverlay}>
            <View style={styles.saveModalContent}>
              <View style={styles.saveModalHeader}>
                <Text style={styles.saveModalTitle}>Save to iPhone</Text>
                <TouchableOpacity
                  onPress={() => setShowSaveModal(false)}
                  style={styles.saveModalCloseButton}
                >
                  <Ionicons name="close" size={24} color={colors.text.primary} />
                </TouchableOpacity>
              </View>

              <View style={styles.saveModalBody}>
                <Text style={styles.saveModalIcon}>📱</Text>
                <Text style={styles.saveModalTrackTitle}>
                  {selectedTrackForDownload?.title}
                </Text>
                <Text style={styles.saveModalArtist}>
                  {selectedTrackForDownload?.artist}
                </Text>

                <View style={styles.saveModalInfo}>
                  <Ionicons name="information-circle" size={20} color={colors.brand.accent} />
                  <Text style={styles.saveModalInfoText}>
                    This will add the track to your iPhone's Music Library in the "SoundMoney Music" album
                  </Text>
                </View>

                <View style={styles.saveModalDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Duration:</Text>
                    <Text style={styles.detailValue}>{selectedTrackForDownload?.duration}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Size:</Text>
                    <Text style={styles.detailValue}>~3.2 MB</Text>
                  </View>
                </View>
              </View>

              <View style={styles.saveModalActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setShowSaveModal(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.confirmButton}
                  onPress={handleConfirmDownload}
                >
                  <Ionicons name="cloud-download-outline" size={20} color={colors.background.primary} />
                  <Text style={styles.confirmButtonText}>Save to iPhone</Text>
                </TouchableOpacity>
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
    padding: spacing.lg,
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
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  emptyDescription: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.xl,
    textAlign: 'center',
    lineHeight: 1.5,
  },
  browseButton: {
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
  },
  browseButtonText: {
    ...typography.button,
    color: colors.background.primary,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  statIcon: {
    fontSize: 24,
    marginBottom: spacing.sm,
  },
  statValue: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.text.primary,
  },
  statLabel: {
    ...typography.small,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  downloadsSection: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  sectionSubtitle: {
    ...typography.small,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  downloadsList: {
    gap: spacing.md,
  },
  downloadItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  trackContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  trackIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: colors.brand.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  trackIconEmoji: {
    fontSize: 24,
  },
  trackInfoContainer: {
    flex: 1,
  },
  trackTitle: {
    ...typography.button,
    fontWeight: '600',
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
    color: colors.text.secondary,
    fontSize: 11,
  },
  downloadButton: {
    padding: spacing.sm,
    marginLeft: spacing.md,
  },
  downloadedButton: {
    opacity: 0.6,
  },
  infoCard: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  creatorInfoCard: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.xl,
  },
  infoContent: {
    flex: 1,
    marginLeft: spacing.md,
  },
  infoTitle: {
    ...typography.button,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  infoText: {
    ...typography.small,
    color: colors.text.secondary,
    lineHeight: 1.4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  progressModalContent: {
    backgroundColor: colors.background.primary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    width: '100%',
    alignItems: 'center',
  },
  progressTitle: {
    ...typography.h2,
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
    backgroundColor: colors.background.card,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.brand.accent,
  },
  progressText: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.text.primary,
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
    color: colors.text.primary,
    fontWeight: '500',
  },
  saveModalContent: {
    backgroundColor: colors.background.primary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    width: '100%',
  },
  saveModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  saveModalTitle: {
    ...typography.h2,
    fontWeight: '700',
    color: colors.text.primary,
  },
  saveModalCloseButton: {
    padding: spacing.sm,
  },
  saveModalBody: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  saveModalIcon: {
    fontSize: 64,
    marginBottom: spacing.lg,
  },
  saveModalTrackTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  saveModalArtist: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  saveModalInfo: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
    flexDirection: 'row',
    gap: spacing.md,
  },
  saveModalInfoText: {
    flex: 1,
    ...typography.small,
    color: colors.text.secondary,
    lineHeight: 1.4,
  },
  saveModalDetails: {
    width: '100%',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    ...typography.small,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  detailValue: {
    ...typography.small,
    fontWeight: '600',
    color: colors.text.primary,
  },
  saveModalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: colors.background.card,
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  cancelButtonText: {
    ...typography.button,
    color: colors.text.primary,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  confirmButtonText: {
    ...typography.button,
    color: colors.background.primary,
    fontWeight: '600',
  },
});
