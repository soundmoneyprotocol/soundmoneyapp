import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useMusicLibrary, UserTrack } from '../hooks/useMusicLibrary';

interface MyUploadsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const MyUploadsModal: React.FC<MyUploadsModalProps> = ({
  visible,
  onClose,
}) => {
  const { tracks, loading, getTotalLibraryStats } = useMusicLibrary();
  const stats = getTotalLibraryStats();

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number): string => {
    const mb = bytes / 1024 / 1024;
    return `${mb.toFixed(1)} MB`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const renderTrackItem = ({ item }: { item: UserTrack }) => (
    <View style={styles.trackItem}>
      <View style={styles.trackIcon}>
        <Ionicons name="musical-note" size={20} color={colors.brand.accent} />
      </View>

      <View style={styles.trackInfo}>
        <Text style={styles.trackTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.trackArtist} numberOfLines={1}>
          {item.artist}
        </Text>
        <View style={styles.trackMeta}>
          <Text style={styles.trackDuration}>
            {formatDuration(item.duration_seconds)}
          </Text>
          <Text style={styles.trackSize}>
            {formatFileSize(item.file_size_bytes)}
          </Text>
          <Text style={styles.trackDate}>
            {formatDate(item.imported_at)}
          </Text>
        </View>
      </View>

      <View style={styles.trackStats}>
        <View style={styles.playCountContainer}>
          <Ionicons name="play" size={12} color={colors.text.secondary} />
          <Text style={styles.playCount}>{item.play_count}</Text>
        </View>
        {item.is_favorite && (
          <Ionicons name="heart" size={16} color={colors.brand.accent} />
        )}
      </View>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Ionicons name="cloud-upload-outline" size={64} color={colors.text.secondary} />
      </View>
      <Text style={styles.emptyTitle}>No Uploads Yet</Text>
      <Text style={styles.emptyText}>
        Import your music files to start building your library and earning BZY while you listen.
      </Text>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>My Uploads</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingState}>
            <Text style={styles.loadingText}>Loading your uploads...</Text>
          </View>
        ) : (
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Stats Overview */}
            {tracks.length > 0 && (
              <View style={styles.statsContainer}>
                <Text style={styles.statsTitle}>Library Overview</Text>
                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stats.totalTracks}</Text>
                    <Text style={styles.statLabel}>Tracks</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>
                      {Math.floor(stats.totalDuration / 60)}m
                    </Text>
                    <Text style={styles.statLabel}>Total Time</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>
                      {(stats.totalSize / 1024 / 1024).toFixed(0)}MB
                    </Text>
                    <Text style={styles.statLabel}>Storage</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stats.genres.length}</Text>
                    <Text style={styles.statLabel}>Genres</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Tracks List */}
            <View style={styles.tracksSection}>
              <Text style={styles.sectionTitle}>
                {tracks.length > 0 ? 'Your Music' : 'Get Started'}
              </Text>

              {tracks.length > 0 ? (
                <FlatList
                  data={tracks}
                  renderItem={renderTrackItem}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                  showsVerticalScrollIndicator={false}
                />
              ) : (
                renderEmptyState()
              )}
            </View>

            {/* Genres List */}
            {stats.genres.length > 0 && (
              <View style={styles.genresSection}>
                <Text style={styles.sectionTitle}>Genres in Your Library</Text>
                <View style={styles.genresList}>
                  {stats.genres.map((genre, index) => (
                    <View key={genre} style={styles.genreChip}>
                      <Text style={styles.genreText}>{genre}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Footer Info */}
            <View style={styles.footerInfo}>
              <View style={styles.infoCard}>
                <View style={styles.infoHeader}>
                  <Ionicons name="information-circle" size={20} color={colors.brand.accent} />
                  <Text style={styles.infoTitle}>Earning BZY</Text>
                </View>
                <Text style={styles.infoText}>
                  Every track you upload can earn 0.0015 BZY per second when played.
                  Keep importing and listening to grow your earnings!
                </Text>
              </View>
            </View>
          </ScrollView>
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
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
  },
  closeButton: {
    padding: spacing.sm,
  },
  content: {
    flex: 1,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
  },
  statsContainer: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  statsTitle: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    ...typography.h3,
    color: colors.brand.accent,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  tracksSection: {
    padding: spacing.lg,
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.sm,
  },
  trackIcon: {
    width: 40,
    height: 40,
    backgroundColor: colors.background.tertiary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  trackInfo: {
    flex: 1,
  },
  trackTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  trackArtist: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  trackMeta: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  trackDuration: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  trackSize: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  trackDate: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  trackStats: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  playCountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  playCount: {
    ...typography.caption,
    color: colors.text.secondary,
    fontSize: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
  },
  emptyIcon: {
    marginBottom: spacing.lg,
    opacity: 0.5,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  emptyText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.xl,
  },
  genresSection: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  genresList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  genreChip: {
    backgroundColor: colors.background.card,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  genreText: {
    ...typography.caption,
    color: colors.text.primary,
    fontSize: 12,
  },
  footerInfo: {
    padding: spacing.lg,
  },
  infoCard: {
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  infoTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  infoText: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 18,
  },
});