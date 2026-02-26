import React, { useState, useEffect, useCallback } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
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

  // Helper function to close all modals
  const closeAllModals = useCallback(() => {
    setShowDownloadModal(false);
    setShowSaveModal(false);
    setDownloadingTrackId(null);
    setDownloadProgress(0);
    setSelectedTrackForDownload(null);
    console.log('🔒 Closed all modals');
  }, []);

  // Three-layer modal cleanup: beforeRemove (stack navigation)
  useEffect(() => {
    const unsubscribe = navigation?.addListener('beforeRemove', () => {
      closeAllModals();
    });
    return unsubscribe;
  }, [navigation, closeAllModals]);

  // Three-layer modal cleanup: blur (tab navigation) + initial focus close
  useFocusEffect(
    useCallback(() => {
      // Close modals when component first gains focus (e.g., on app load or tab switch)
      closeAllModals();

      return () => {
        // Component is losing focus (navigating away via tab or drawer)
        closeAllModals();
      };
    }, [closeAllModals])
  );

  // Three-layer modal cleanup: component unmount
  useEffect(() => {
    return () => {
      closeAllModals();
    };
  }, [closeAllModals]);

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
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: spacing.md,
  },
  trackContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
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
    flexShrink: 0,
  },
  trackIconEmoji: {
    fontSize: 24,
  },
  trackInfoContainer: {
    flex: 1,
    minWidth: 0,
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
  downloadButton: {
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  downloadedButton: {
    opacity: 0.5,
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
  // Save Modal Styles
  saveModalContent: {
    backgroundColor: colors.background.card,
    marginTop: 'auto',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '75%',
    overflow: 'hidden',
  },
  saveModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  saveModalTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.text.primary,
  },
  saveModalCloseButton: {
    padding: spacing.sm,
  },
  saveModalBody: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    gap: spacing.lg,
  },
  saveModalIcon: {
    fontSize: 60,
    marginBottom: spacing.md,
  },
  saveModalTrackTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.text.primary,
    textAlign: 'center',
  },
  saveModalArtist: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  saveModalInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.brand.accent + '10',
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.md,
  },
  saveModalInfoText: {
    ...typography.small,
    color: colors.text.secondary,
    flex: 1,
  },
  saveModalDetails: {
    width: '100%',
    backgroundColor: colors.background.tertiary,
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    ...typography.small,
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
  },
  cancelButton: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 2,
    borderColor: colors.border.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
  },
  confirmButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.brand.accent,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  confirmButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.background.primary,
  },
});
