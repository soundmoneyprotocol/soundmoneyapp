import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';

interface UploadMusicScreenProps {
  navigation: any;
}

interface TrackMetadata {
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: string;
  description: string;
  streamPrice: string; // SMC per second
}

interface FileUploadState {
  uri: string | null;
  name: string;
  size: number;
  type: string;
  duration?: number;
}

// Abstract upload service - Phase 1: Supabase, Phase 2+: AWS/Enterprise
interface UploadService {
  uploadFile(file: FileUploadState, metadata: TrackMetadata, onProgress: (progress: number) => void): Promise<string>;
  processAudio(fileId: string): Promise<void>;
  publishTrack(fileId: string, metadata: TrackMetadata): Promise<string>;
}

// Phase 1: Supabase Implementation
class SupabaseUploadService implements UploadService {
  async uploadFile(file: FileUploadState, metadata: TrackMetadata, onProgress: (progress: number) => void): Promise<string> {
    // TODO: Implement Supabase storage upload
    // - Upload to supabase.storage.buckets.music
    // - Generate file ID and metadata record
    console.log('Supabase Upload:', { file, metadata });

    // Simulate upload progress
    for (let i = 0; i <= 100; i += 10) {
      await new Promise(resolve => setTimeout(resolve, 200));
      onProgress(i);
    }

    return 'supabase-file-id-' + Date.now();
  }

  async processAudio(fileId: string): Promise<void> {
    // TODO: Implement Supabase Edge Function for audio processing
    // - Format validation (MP3, WAV, FLAC, AAC)
    // - Metadata extraction (duration, bitrate, format)
    // - Waveform generation for UI
    // - Quality analysis and optimization
    console.log('Supabase Audio Processing:', fileId);
  }

  async publishTrack(fileId: string, metadata: TrackMetadata): Promise<string> {
    // TODO: Implement track publishing
    // - Create track record in PostgreSQL
    // - Set up SoundMoney Protocol streaming parameters
    // - Generate track URL and streaming endpoints
    console.log('Supabase Publish Track:', { fileId, metadata });
    return 'track-' + Date.now();
  }
}

// Phase 2+: Enterprise Implementation (future)
class EnterpriseUploadService implements UploadService {
  async uploadFile(file: FileUploadState, metadata: TrackMetadata, onProgress: (progress: number) => void): Promise<string> {
    // TODO: AWS S3 + Lambda + RDS implementation
    // - S3 multipart upload with progress tracking
    // - Lambda functions for processing pipeline
    // - Kafka events for real-time updates
    // - Redis caching for metadata
    // - Prometheus metrics collection
    throw new Error('Enterprise service not implemented yet');
  }

  async processAudio(fileId: string): Promise<void> {
    // TODO: Distributed processing pipeline
    // - RabbitMQ job queues
    // - Celery workers for heavy processing
    // - Docker containers with audio libraries
    // - Results stored in ELK stack for analytics
    throw new Error('Enterprise processing not implemented yet');
  }

  async publishTrack(fileId: string, metadata: TrackMetadata): Promise<string> {
    // TODO: Microservices architecture
    // - K8s deployed track service
    // - Consul service discovery
    // - NGINX load balancing
    // - Zookeeper coordination
    // - Grafana monitoring dashboards
    throw new Error('Enterprise publishing not implemented yet');
  }
}

export const UploadMusicScreen: React.FC<UploadMusicScreenProps> = ({ navigation }) => {
  const { user } = useAuth();
  const [uploadFile, setUploadFile] = useState<FileUploadState>({ uri: null, name: '', size: 0, type: '' });
  const [metadata, setMetadata] = useState<TrackMetadata>({
    title: '',
    artist: user?.name || '',
    album: '',
    genre: '',
    year: new Date().getFullYear().toString(),
    description: '',
    streamPrice: '0.001',
  });
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState<'idle' | 'uploading' | 'processing' | 'publishing' | 'completed'>('idle');

  // Animation values
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Service selection based on environment/feature flags
  const uploadService: UploadService = new SupabaseUploadService();
  // Future: const uploadService: UploadService = process.env.USE_ENTERPRISE === 'true' ? new EnterpriseUploadService() : new SupabaseUploadService();

  const handleBack = () => {
    if (isUploading) {
      Alert.alert(
        'Upload in Progress',
        'Are you sure you want to cancel the upload?',
        [
          { text: 'Continue Upload', style: 'cancel' },
          { text: 'Cancel Upload', style: 'destructive', onPress: () => navigation.goBack() }
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  const selectAudioFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const file = result.assets[0];
        const fileInfo = await FileSystem.getInfoAsync(file.uri);

        setUploadFile({
          uri: file.uri,
          name: file.name,
          size: file.size || 0,
          type: file.mimeType || 'audio/unknown',
        });

        // Auto-populate title from filename
        if (!metadata.title) {
          const titleFromFile = file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ');
          setMetadata(prev => ({ ...prev, title: titleFromFile }));
        }
      }
    } catch (error) {
      console.error('File selection error:', error);
      Alert.alert('Error', 'Failed to select audio file. Please try again.');
    }
  };

  const validateForm = (): boolean => {
    if (!uploadFile.uri) {
      Alert.alert('Missing File', 'Please select an audio file to upload.');
      return false;
    }
    if (!metadata.title.trim()) {
      Alert.alert('Missing Title', 'Please enter a title for your track.');
      return false;
    }
    if (!metadata.genre.trim()) {
      Alert.alert('Missing Genre', 'Please select a genre for your track.');
      return false;
    }
    if (parseFloat(metadata.streamPrice) < 0) {
      Alert.alert('Invalid Price', 'Stream price must be 0 or higher.');
      return false;
    }
    return true;
  };

  const startUpload = async () => {
    if (!validateForm()) return;

    setIsUploading(true);
    setUploadProgress(0);
    setUploadStage('uploading');

    try {
      // Stage 1: File Upload
      console.log('🚀 Starting upload process...');
      const fileId = await uploadService.uploadFile(uploadFile, metadata, (progress) => {
        setUploadProgress(progress);
        Animated.timing(progressAnim, {
          toValue: progress,
          duration: 200,
          useNativeDriver: false,
        }).start();
      });

      // Stage 2: Audio Processing
      setUploadStage('processing');
      console.log('🎵 Processing audio...');
      await uploadService.processAudio(fileId);

      // Stage 3: Track Publishing
      setUploadStage('publishing');
      console.log('📢 Publishing track...');
      const trackId = await uploadService.publishTrack(fileId, metadata);

      // Stage 4: Completed
      setUploadStage('completed');
      console.log('✅ Upload completed:', trackId);

      Alert.alert(
        'Upload Successful!',
        'Your track has been uploaded and is now available for streaming.',
        [
          { text: 'Upload Another', onPress: resetForm },
          { text: 'Go Back', onPress: () => navigation.goBack() }
        ]
      );

    } catch (error) {
      console.error('Upload error:', error);
      Alert.alert(
        'Upload Failed',
        'There was an error uploading your track. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setUploadFile({ uri: null, name: '', size: 0, type: '' });
    setMetadata({
      title: '',
      artist: user?.name || '',
      album: '',
      genre: '',
      year: new Date().getFullYear().toString(),
      description: '',
      streamPrice: '0.001',
    });
    setUploadProgress(0);
    setUploadStage('idle');
    progressAnim.setValue(0);
  };

  const genres = [
    'Electronic', 'Hip Hop', 'Rock', 'Jazz', 'Pop', 'Classical',
    'Country', 'R&B', 'Reggae', 'Metal', 'Folk', 'Blues'
  ];

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getUploadStageText = (): string => {
    switch (uploadStage) {
      case 'uploading': return 'Uploading file...';
      case 'processing': return 'Processing audio...';
      case 'publishing': return 'Publishing track...';
      case 'completed': return 'Upload completed!';
      default: return 'Ready to upload';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Upload Music</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Upload Progress */}
        {isUploading && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 100],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {getUploadStageText()} ({Math.round(uploadProgress)}%)
            </Text>
          </View>
        )}

        {/* File Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Audio File</Text>
          <TouchableOpacity
            style={[styles.fileSelector, uploadFile.uri && styles.fileSelectorSelected]}
            onPress={selectAudioFile}
            disabled={isUploading}
          >
            <Ionicons
              name={uploadFile.uri ? "musical-note" : "cloud-upload"}
              size={32}
              color={uploadFile.uri ? colors.brand.accent : colors.text.secondary}
            />
            <View style={styles.fileSelectorText}>
              <Text style={[styles.fileSelectorTitle, uploadFile.uri && styles.fileSelectorTitleSelected]}>
                {uploadFile.uri ? uploadFile.name : 'Select Audio File'}
              </Text>
              <Text style={styles.fileSelectorSubtitle}>
                {uploadFile.uri
                  ? `${uploadFile.type} • ${formatFileSize(uploadFile.size)}`
                  : 'MP3, WAV, FLAC, AAC supported'
                }
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Track Metadata */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Track Information</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Title *</Text>
            <TextInput
              style={styles.textInput}
              value={metadata.title}
              onChangeText={(text) => setMetadata(prev => ({ ...prev, title: text }))}
              placeholder="Enter track title"
              placeholderTextColor={colors.text.secondary}
              editable={!isUploading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Artist</Text>
            <TextInput
              style={styles.textInput}
              value={metadata.artist}
              onChangeText={(text) => setMetadata(prev => ({ ...prev, artist: text }))}
              placeholder="Enter artist name"
              placeholderTextColor={colors.text.secondary}
              editable={!isUploading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Album</Text>
            <TextInput
              style={styles.textInput}
              value={metadata.album}
              onChangeText={(text) => setMetadata(prev => ({ ...prev, album: text }))}
              placeholder="Enter album name"
              placeholderTextColor={colors.text.secondary}
              editable={!isUploading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Genre *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.genreContainer}>
              {genres.map((genre) => (
                <TouchableOpacity
                  key={genre}
                  style={[
                    styles.genreChip,
                    metadata.genre === genre && styles.genreChipSelected
                  ]}
                  onPress={() => setMetadata(prev => ({ ...prev, genre }))}
                  disabled={isUploading}
                >
                  <Text style={[
                    styles.genreChipText,
                    metadata.genre === genre && styles.genreChipTextSelected
                  ]}>
                    {genre}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Description</Text>
            <TextInput
              style={[styles.textInput, styles.textAreaInput]}
              value={metadata.description}
              onChangeText={(text) => setMetadata(prev => ({ ...prev, description: text }))}
              placeholder="Describe your track..."
              placeholderTextColor={colors.text.secondary}
              multiline
              numberOfLines={3}
              editable={!isUploading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Stream Price (SMC per second)</Text>
            <TextInput
              style={styles.textInput}
              value={metadata.streamPrice}
              onChangeText={(text) => setMetadata(prev => ({ ...prev, streamPrice: text }))}
              placeholder="0.001"
              placeholderTextColor={colors.text.secondary}
              keyboardType="decimal-pad"
              editable={!isUploading}
            />
          </View>
        </View>

        {/* SoundMoney Protocol Integration Info */}
        <View style={styles.infoSection}>
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>💫 Powered by SoundMoney Protocol</Text>
            <Text style={styles.infoText}>
              Your track will use real-time streaming payments. Listeners pay per second of playback,
              creating continuous revenue streams directly to your wallet.
            </Text>
          </View>
        </View>

        {/* Upload Button */}
        <View style={styles.uploadSection}>
          <TouchableOpacity
            style={[
              styles.uploadButton,
              (!uploadFile.uri || !metadata.title || !metadata.genre || isUploading) && styles.uploadButtonDisabled
            ]}
            onPress={startUpload}
            disabled={!uploadFile.uri || !metadata.title || !metadata.genre || isUploading}
          >
            {isUploading ? (
              <ActivityIndicator size="small" color={colors.background.primary} />
            ) : (
              <Ionicons name="cloud-upload" size={24} color={colors.background.primary} />
            )}
            <Text style={styles.uploadButtonText}>
              {isUploading ? 'Uploading...' : 'Upload Track'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Architecture Info (Development) */}
        {__DEV__ && (
          <View style={styles.devSection}>
            <Text style={styles.devTitle}>🏗️ Architecture: Supabase → Enterprise</Text>
            <Text style={styles.devText}>
              Current: Supabase Storage + Edge Functions{'\n'}
              Future: AWS + K8s + Kafka + Redis + ELK + Prometheus
            </Text>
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
    color: colors.text.primary,
    fontWeight: '700',
  },
  headerRight: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  progressContainer: {
    margin: spacing.lg,
    marginBottom: spacing.xl,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.background.tertiary,
    borderRadius: 3,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.brand.accent,
    borderRadius: 3,
  },
  progressText: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  fileSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.border.primary,
    borderStyle: 'dashed',
  },
  fileSelectorSelected: {
    borderColor: colors.brand.accent,
    borderStyle: 'solid',
    backgroundColor: colors.background.secondary,
  },
  fileSelectorText: {
    marginLeft: spacing.md,
    flex: 1,
  },
  fileSelectorTitle: {
    ...typography.body,
    color: colors.text.secondary,
    fontWeight: '600',
    marginBottom: 2,
  },
  fileSelectorTitleSelected: {
    color: colors.text.primary,
  },
  fileSelectorSubtitle: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  inputGroup: {
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  inputLabel: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  textInput: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    ...typography.body,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  textAreaInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  genreContainer: {
    flexDirection: 'row',
  },
  genreChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background.card,
    borderRadius: 20,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  genreChipSelected: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  genreChipText: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '600',
  },
  genreChipTextSelected: {
    color: colors.background.primary,
  },
  infoSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  infoCard: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  infoTitle: {
    ...typography.h4,
    color: colors.brand.accent,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  infoText: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  uploadSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.accent,
    padding: spacing.lg,
    borderRadius: 16,
    gap: spacing.sm,
  },
  uploadButtonDisabled: {
    backgroundColor: colors.background.tertiary,
    opacity: 0.6,
  },
  uploadButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
  },
  devSection: {
    margin: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.background.tertiary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  devTitle: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  devText: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 16,
  },
});
