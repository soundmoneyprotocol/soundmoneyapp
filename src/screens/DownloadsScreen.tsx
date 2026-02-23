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
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
    },
  ]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Check if navigating from track purchase
    if (route?.params?.trackId) {
      console.log('✅ Track downloaded:', route.params.trackId);
    }
  }, [route?.params?.trackId]);

  const handlePlayTrack = (track: DownloadedTrack) => {
    console.log('▶️ Playing track:', track.title);
  };

  const handleDeleteTrack = (trackId: string) => {
    setDownloads(downloads.filter(t => t.id !== trackId));
  };

  const renderDownloadItem = ({ item }: { item: DownloadedTrack }) => (
    <TouchableOpacity
      style={styles.downloadItem}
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
        <Text style={styles.downloadDate}>Downloaded {item.downloadedAt}</Text>
      </View>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteTrack(item.id)}
      >
        <Ionicons name="trash-outline" size={20} color={colors.text.secondary} />
      </TouchableOpacity>
    </TouchableOpacity>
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
                <Text style={styles.statLabel}>Downloaded</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statIcon}>💾</Text>
                <Text style={styles.statValue}>
                  {(downloads.reduce((sum, t) => sum + t.price, 0)).toFixed(2)}
                </Text>
                <Text style={styles.statLabel}>Total Spent</Text>
              </View>
            </View>

            <View style={styles.downloadsSection}>
              <Text style={styles.sectionTitle}>Your Downloads</Text>
              <FlatList
                data={downloads}
                renderItem={renderDownloadItem}
                keyExtractor={item => item.id}
                scrollEnabled={false}
                contentContainerStyle={styles.downloadsList}
              />
            </View>

            <View style={styles.infoCard}>
              <Ionicons name="information-circle" size={20} color={colors.brand.accent} />
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>Your Support Matters</Text>
                <Text style={styles.infoText}>
                  Every purchase directly supports the creators. They receive 95% of your payment to continue making great music.
                </Text>
              </View>
            </View>
          </View>
        )}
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
    marginBottom: spacing.md,
  },
  downloadsList: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  downloadItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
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
  deleteButton: {
    padding: spacing.sm,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    backgroundColor: colors.brand.accent + '10',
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
});
