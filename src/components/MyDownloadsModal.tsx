import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';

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
}

interface MyDownloadsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const MyDownloadsModal: React.FC<MyDownloadsModalProps> = ({
  visible,
  onClose,
}) => {
  // Mock data - in production, this would come from your downloads state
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
      isDownloadedToDevice: true,
    },
  ]);

  const formatDate = (dateString: string): string => {
    // For mock data like "2 hours ago", just return as is
    if (dateString.includes('ago') || dateString.includes('hour') || dateString.includes('day')) {
      return dateString;
    }
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleDownloadToPhone = (track: DownloadedTrack) => {
    Alert.alert(
      'Download to Phone',
      `Download "${track.title}" to your device's local storage?`,
      [
        {
          text: 'Cancel',
          onPress: () => {},
          style: 'cancel',
        },
        {
          text: 'Download',
          onPress: () => {
            // Mark as downloaded
            setDownloads(downloads.map(t =>
              t.id === track.id ? { ...t, isDownloadedToDevice: true } : t
            ));
            Alert.alert('Success', `"${track.title}" has been downloaded to your phone.`);
          },
          style: 'default',
        },
      ]
    );
  };

  const renderTrackItem = ({ item }: { item: DownloadedTrack }) => (
    <View style={styles.trackItem}>
      <View style={styles.trackIcon}>
        <Text style={styles.trackIconEmoji}>{item.icon}</Text>
      </View>

      <View style={styles.trackInfo}>
        <Text style={styles.trackTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.trackArtist} numberOfLines={1}>
          {item.artist} • {item.duration}
        </Text>
        <View style={styles.trackMeta}>
          <Ionicons name="checkmark-circle" size={12} color={colors.brand.success} />
          <Text style={styles.trackDate}>
            Downloaded {formatDate(item.downloadedAt)}
          </Text>
          <Text style={styles.trackPrice}>
            ${item.price.toFixed(2)}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDownloadToPhone(item)}
      >
        <Ionicons name="cloud-download-outline" size={18} color={colors.brand.accent} />
      </TouchableOpacity>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Ionicons name="cloud-download-outline" size={64} color={colors.text.secondary} />
      </View>
      <Text style={styles.emptyTitle}>No Downloads Yet</Text>
      <Text style={styles.emptyText}>
        Purchase tracks from creators and download them to your device to access offline.
      </Text>
    </View>
  );

  const totalSpent = downloads.reduce((sum, t) => sum + t.price, 0);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>My Downloads</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Stats Overview */}
          {downloads.length > 0 && (
            <View style={styles.statsContainer}>
              <Text style={styles.statsTitle}>Download Stats</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{downloads.length}</Text>
                  <Text style={styles.statLabel}>Tracks</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    {downloads.filter(t => t.isDownloadedToDevice).length}
                  </Text>
                  <Text style={styles.statLabel}>Downloaded</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    ${totalSpent.toFixed(2)}
                  </Text>
                  <Text style={styles.statLabel}>Spent</Text>
                </View>
              </View>
            </View>
          )}

          {/* Downloads List */}
          <View style={styles.downloadsSection}>
            <Text style={styles.sectionTitle}>
              {downloads.length > 0 ? 'Your Downloads' : 'Get Started'}
            </Text>

            {downloads.length > 0 ? (
              <FlatList
                data={downloads}
                renderItem={renderTrackItem}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              renderEmptyState()
            )}
          </View>

          {/* Footer Info */}
          {downloads.length > 0 && (
            <View style={styles.footerInfo}>
              <View style={styles.infoCard}>
                <View style={styles.infoHeader}>
                  <Ionicons name="information-circle" size={20} color={colors.brand.accent} />
                  <Text style={styles.infoTitle}>Playing Downloads</Text>
                </View>
                <Text style={styles.infoText}>
                  All downloaded tracks can be played offline. You'll continue earning BZY
                  when you listen, and your plays support the creators.
                </Text>
              </View>
            </View>
          )}
        </ScrollView>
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
  downloadsSection: {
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
    width: 45,
    height: 45,
    backgroundColor: colors.brand.accent + '20',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  trackIconEmoji: {
    fontSize: 22,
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
    alignItems: 'center',
    gap: spacing.xs,
  },
  trackDate: {
    ...typography.caption,
    color: colors.text.secondary,
    fontSize: 11,
  },
  trackPrice: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '600',
    fontSize: 11,
  },
  deleteButton: {
    padding: spacing.sm,
    marginLeft: spacing.sm,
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
