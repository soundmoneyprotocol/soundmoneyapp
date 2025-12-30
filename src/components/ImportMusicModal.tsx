import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { Audio } from 'expo-av';
import { colors, spacing, typography } from '../theme/colors';
import { useCurrentUser } from '../hooks/useApi';
import { supabase } from '../services/supabaseService';

interface ImportMusicModalProps {
  visible: boolean;
  onClose: () => void;
  onImportComplete?: (tracks: ImportedTrack[]) => void;
}

interface ImportedTrack {
  id: string;
  title: string;
  artist: string;
  filename: string;
  duration: number;
  fileUri: string;
  fileSize: number;
  genre?: string;
}

export const ImportMusicModal: React.FC<ImportMusicModalProps> = ({
  visible,
  onClose,
  onImportComplete,
}) => {
  const { user } = useCurrentUser();
  const [selectedFiles, setSelectedFiles] = useState<DocumentPicker.DocumentPickerAsset[]>([]);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<string>('');

  const SUPPORTED_AUDIO_TYPES = [
    'audio/mpeg', // .mp3
    'audio/wav',  // .wav
    'audio/x-wav', // .wav alternative
    'audio/aiff', // .aif
    'audio/x-aiff', // .aif alternative
    'audio/mp4',  // .m4a
    'audio/x-m4a', // .m4a alternative
  ];

  const pickAudioFiles = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return;
      }

      // Filter for supported audio types
      const supportedFiles = result.assets.filter(file => {
        if (!file.mimeType || !SUPPORTED_AUDIO_TYPES.includes(file.mimeType)) {
          console.warn(`Unsupported file type: ${file.mimeType} for ${file.name}`);
          return false;
        }
        return true;
      });

      if (supportedFiles.length === 0) {
        Alert.alert(
          'Unsupported Files',
          'Please select audio files (.mp3, .wav, .aif, .m4a)'
        );
        return;
      }

      if (supportedFiles.length !== result.assets.length) {
        Alert.alert(
          'Some Files Skipped',
          `${result.assets.length - supportedFiles.length} files were skipped due to unsupported format.`
        );
      }

      setSelectedFiles(supportedFiles);
    } catch (error) {
      console.error('Error picking files:', error);
      Alert.alert('Error', 'Failed to select files. Please try again.');
    }
  };

  const extractMetadata = async (file: DocumentPicker.DocumentPickerAsset): Promise<Partial<ImportedTrack>> => {
    try {
      // Extract basic info from filename
      const filename = file.name;
      const nameWithoutExtension = filename.replace(/\.[^/.]+$/, '');

      // Try to parse artist and title from filename (Artist - Title format)
      const parts = nameWithoutExtension.split(' - ');
      let artist = 'Unknown Artist';
      let title = nameWithoutExtension;

      if (parts.length >= 2) {
        artist = parts[0].trim();
        title = parts.slice(1).join(' - ').trim();
      }

      // Get audio duration using expo-av
      let duration = 0;
      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri: file.uri },
          { shouldPlay: false }
        );
        const status = await sound.getStatusAsync();
        if (status.isLoaded) {
          duration = Math.floor((status.durationMillis || 0) / 1000);
        }
        await sound.unloadAsync();
      } catch (audioError) {
        console.warn('Could not extract duration for', filename, audioError);
      }

      return {
        title,
        artist,
        filename,
        duration,
        fileSize: file.size || 0,
      };
    } catch (error) {
      console.error('Error extracting metadata:', error);
      return {
        title: file.name.replace(/\.[^/.]+$/, ''),
        artist: 'Unknown Artist',
        filename: file.name,
        duration: 0,
        fileSize: file.size || 0,
      };
    }
  };

  const copyFileToAppStorage = async (file: DocumentPicker.DocumentPickerAsset): Promise<string> => {
    try {
      const documentsDir = FileSystem.documentDirectory;
      const musicDir = `${documentsDir}music/`;

      // Ensure music directory exists
      const dirInfo = await FileSystem.getInfoAsync(musicDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(musicDir, { intermediates: true });
      }

      // Generate unique filename to avoid conflicts
      const timestamp = Date.now();
      const extension = file.name.split('.').pop() || 'mp3';
      const uniqueFilename = `${timestamp}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
      const destinationUri = `${musicDir}${uniqueFilename}`;

      // Copy file to app storage
      await FileSystem.copyAsync({
        from: file.uri,
        to: destinationUri,
      });

      return destinationUri;
    } catch (error) {
      console.error('Error copying file to app storage:', error);
      throw new Error(`Failed to copy ${file.name}`);
    }
  };

  const saveTrackToDatabase = async (track: ImportedTrack): Promise<void> => {
    try {
      const { error } = await supabase
        .from('user_tracks')
        .insert({
          user_id: user?.id,
          title: track.title,
          artist: track.artist,
          filename: track.filename,
          file_uri: track.fileUri,
          duration_seconds: track.duration,
          file_size_bytes: track.fileSize,
          genre: track.genre || null,
          imported_at: new Date().toISOString(),
        });

      if (error) {
        console.error('Database error:', error);
        throw new Error(`Failed to save ${track.title} to database`);
      }
    } catch (error) {
      console.error('Error saving track to database:', error);
      throw error;
    }
  };

  const importFiles = async () => {
    if (!user?.id) {
      Alert.alert('Error', 'Please log in to import music');
      return;
    }

    if (selectedFiles.length === 0) {
      Alert.alert('No Files', 'Please select audio files to import');
      return;
    }

    setImporting(true);
    const importedTracks: ImportedTrack[] = [];
    const errors: string[] = [];

    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        setImportProgress(`Processing ${file.name} (${i + 1}/${selectedFiles.length})`);

        try {
          // Extract metadata
          const metadata = await extractMetadata(file);

          // Copy file to app storage
          const localUri = await copyFileToAppStorage(file);

          // Create track object
          const track: ImportedTrack = {
            id: `${Date.now()}_${i}`,
            title: metadata.title || file.name,
            artist: metadata.artist || 'Unknown Artist',
            filename: metadata.filename || file.name,
            duration: metadata.duration || 0,
            fileUri: localUri,
            fileSize: metadata.fileSize || 0,
            genre: metadata.genre,
          };

          // Save to database
          await saveTrackToDatabase(track);

          importedTracks.push(track);
        } catch (fileError) {
          console.error(`Error importing ${file.name}:`, fileError);
          errors.push(`${file.name}: ${fileError.message}`);
        }
      }

      setImportProgress('Import complete!');

      if (importedTracks.length > 0) {
        Alert.alert(
          'Import Complete',
          `Successfully imported ${importedTracks.length} track${importedTracks.length === 1 ? '' : 's'}${
            errors.length > 0 ? `\n\n${errors.length} file${errors.length === 1 ? '' : 's'} failed` : ''
          }`
        );

        onImportComplete?.(importedTracks);
        onClose();
        setSelectedFiles([]);
      } else {
        Alert.alert('Import Failed', 'No files could be imported.\n\n' + errors.join('\n'));
      }
    } catch (error) {
      console.error('Import error:', error);
      Alert.alert('Import Error', 'An unexpected error occurred during import');
    } finally {
      setImporting(false);
      setImportProgress('');
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const clearAll = () => {
    setSelectedFiles([]);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Import Music</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Instructions */}
          <View style={styles.instructionsCard}>
            <View style={styles.instructionHeader}>
              <Ionicons name="musical-notes" size={24} color={colors.brand.accent} />
              <Text style={styles.instructionTitle}>Import Your Music</Text>
            </View>
            <Text style={styles.instructionText}>
              Select audio files (.mp3, .wav, .aif, .m4a) from your device to import into your music library.
              Once imported, you can play these tracks while earning BZY!
            </Text>
          </View>

          {/* File Selection */}
          <View style={styles.section}>
            <TouchableOpacity style={styles.pickButton} onPress={pickAudioFiles} disabled={importing}>
              <Ionicons name="folder-open" size={24} color={colors.background.primary} />
              <Text style={styles.pickButtonText}>
                {selectedFiles.length === 0 ? 'Select Audio Files' : 'Add More Files'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Selected Files */}
          {selectedFiles.length > 0 && (
            <View style={styles.section}>
              <View style={styles.selectedHeader}>
                <Text style={styles.sectionTitle}>
                  Selected Files ({selectedFiles.length})
                </Text>
                <TouchableOpacity onPress={clearAll} disabled={importing}>
                  <Text style={styles.clearAllText}>Clear All</Text>
                </TouchableOpacity>
              </View>

              {selectedFiles.map((file, index) => (
                <View key={index} style={styles.fileItem}>
                  <View style={styles.fileInfo}>
                    <Ionicons name="musical-note" size={20} color={colors.brand.accent} />
                    <View style={styles.fileDetails}>
                      <Text style={styles.fileName} numberOfLines={1}>{file.name}</Text>
                      <Text style={styles.fileSize}>
                        {((file.size || 0) / 1024 / 1024).toFixed(1)} MB
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => removeFile(index)}
                    style={styles.removeButton}
                    disabled={importing}
                  >
                    <Ionicons name="trash" size={18} color={colors.error} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* Import Progress */}
          {importing && (
            <View style={styles.progressSection}>
              <ActivityIndicator size="large" color={colors.brand.accent} />
              <Text style={styles.progressText}>{importProgress}</Text>
            </View>
          )}
        </ScrollView>

        {/* Footer */}
        {selectedFiles.length > 0 && (
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.importButton, importing && styles.importButtonDisabled]}
              onPress={importFiles}
              disabled={importing}
            >
              {importing ? (
                <ActivityIndicator size="small" color={colors.background.primary} />
              ) : (
                <Ionicons name="download" size={20} color={colors.background.primary} />
              )}
              <Text style={styles.importButtonText}>
                {importing ? 'Importing...' : `Import ${selectedFiles.length} File${selectedFiles.length === 1 ? '' : 's'}`}
              </Text>
            </TouchableOpacity>
          </View>
        )}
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
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  title: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
  },
  closeButton: {
    padding: spacing.sm,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  instructionsCard: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  instructionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  instructionTitle: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
  instructionText: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 22,
  },
  section: {
    marginBottom: spacing.lg,
  },
  pickButton: {
    backgroundColor: colors.brand.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderRadius: 12,
    gap: spacing.sm,
  },
  pickButtonText: {
    ...typography.h4,
    color: colors.background.primary,
    fontWeight: '600',
  },
  selectedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '600',
  },
  clearAllText: {
    ...typography.body,
    color: colors.error,
    fontWeight: '500',
  },
  fileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.xs,
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.sm,
  },
  fileDetails: {
    flex: 1,
  },
  fileName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
    marginBottom: 2,
  },
  fileSize: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  removeButton: {
    padding: spacing.sm,
  },
  progressSection: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  progressText: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  importButton: {
    backgroundColor: colors.brand.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderRadius: 12,
    gap: spacing.sm,
  },
  importButtonDisabled: {
    opacity: 0.6,
  },
  importButtonText: {
    ...typography.h4,
    color: colors.background.primary,
    fontWeight: '600',
  },
});