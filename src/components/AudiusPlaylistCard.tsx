/**
 * Audius Playlist Card
 * Display Audius playlist information and integration
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';

interface AudiusPlaylistCardProps {
  playlistId?: string;
  onPlaylistLoad?: (playlist: PlaylistData) => void;
}

interface PlaylistData {
  id: string;
  name: string;
  description: string;
  playlistOwnerHandle: string;
  playlistOwnerId: string;
  trackCount: number;
  coverArtUrl?: string;
  permalink: string;
  playlistContents: Track[];
}

interface Track {
  key: string;
  metadata: {
    title: string;
    artist: string;
  };
}

export const AudiusPlaylistCard: React.FC<AudiusPlaylistCardProps> = ({
  playlistId = 'l5Q60YO',
  onPlaylistLoad,
}) => {
  const [playlist, setPlaylist] = useState<PlaylistData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPlaylistData();
  }, [playlistId]);

  const fetchPlaylistData = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log(`🎵 Fetching Audius playlist: ${playlistId}`);

      const response = await fetch(
        `https://api.audius.co/v1/playlists/${playlistId}`
      );

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      console.log('📊 API Response:', JSON.stringify(data, null, 2));

      // Handle API response structure - data.data could be array or object
      const playlistData = Array.isArray(data.data) ? data.data[0] : data.data;

      if (!playlistData) {
        throw new Error('Invalid playlist data structure');
      }

      // Extract user info - handle both direct user object and nested structures
      const user = playlistData.user;
      if (!user) {
        throw new Error('User information not found in playlist data');
      }

      // Extract playlist contents - may be array or need separate fetch
      const tracks = (playlistData.playlist_contents || []).map((item: any) => {
        const track = item.track || item;
        return {
          key: track.id,
          metadata: {
            title: track.title || 'Unknown',
            artist: track.user?.handle || track.user?.username || 'Unknown Artist',
          },
        };
      });

      console.log(`📈 Extracted ${tracks.length} tracks from playlist_contents`);

      const playlist: PlaylistData = {
        id: playlistData.id,
        name: playlistData.name,
        description: playlistData.description || '',
        playlistOwnerHandle: user.handle || user.username || 'Unknown',
        playlistOwnerId: user.id,
        trackCount: playlistData.track_count || tracks.length || 0,
        coverArtUrl: playlistData.artwork?.['480x480'] || playlistData.artwork?.['1000x1000'],
        permalink: playlistData.permalink || '',
        playlistContents: tracks,
      };

      setPlaylist(playlist);
      console.log(`✅ Playlist loaded: ${playlist.name} with ${tracks.length} tracks`);

      if (onPlaylistLoad) {
        onPlaylistLoad(playlist);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch playlist';
      setError(message);
      console.error('❌ Error fetching playlist:', err);
      Alert.alert('Error', message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background.card }]}>
        <ActivityIndicator size="large" color={colors.brand.accent} />
        <Text style={[styles.loadingText, { color: colors.text.secondary }]}>
          Loading Audius playlist...
        </Text>
      </View>
    );
  }

  if (error || !playlist) {
    return (
      <View style={[styles.errorContainer, { backgroundColor: colors.background.card }]}>
        <Ionicons name="alert-circle" size={40} color={colors.brand.accent} />
        <Text style={[styles.errorTitle, { color: colors.text.primary }]}>
          Failed to Load Playlist
        </Text>
        <Text style={[styles.errorMessage, { color: colors.text.secondary }]}>
          {error || 'Unknown error'}
        </Text>
        <TouchableOpacity
          style={[styles.retryButton, { backgroundColor: colors.brand.accent }]}
          onPress={fetchPlaylistData}
        >
          <Text style={[styles.retryButtonText, { color: colors.background.primary }]}>
            Retry
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background.card }]}>
      {/* Header */}
      <View style={styles.header}>
        {playlist.coverArtUrl && (
          <Image source={{ uri: playlist.coverArtUrl }} style={styles.coverArt} />
        )}
        <View style={styles.headerInfo}>
          <Text style={[styles.playlistName, { color: colors.text.primary }]} numberOfLines={2}>
            {playlist.name}
          </Text>
          <View style={styles.creatorRow}>
            <Ionicons name="person-circle" size={16} color={colors.brand.accent} />
            <Text style={[styles.creatorHandle, { color: colors.text.secondary }]}>
              @{playlist.playlistOwnerHandle}
            </Text>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="musical-notes" size={14} color={colors.brand.accent} />
              <Text style={[styles.statText, { color: colors.text.secondary }]}>
                {playlist.trackCount} tracks
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Description */}
      {playlist.description && (
        <View style={[styles.descriptionSection, { borderTopColor: colors.border.primary }]}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            About This Playlist
          </Text>
          <Text style={[styles.description, { color: colors.text.secondary }]}>
            {playlist.description}
          </Text>
        </View>
      )}

      {/* Tracks List */}
      {playlist.playlistContents && playlist.playlistContents.length > 0 ? (
        <View style={[styles.tracksSection, { borderTopColor: colors.border.primary }]}>
          <View style={styles.tracksHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
              Tracks ({playlist.playlistContents.length})
            </Text>
          </View>
          <ScrollView
            style={styles.tracksList}
            scrollEnabled={false}
            nestedScrollEnabled={true}
          >
            {playlist.playlistContents.slice(0, 5).map((track, index) => (
              <View
                key={track.key}
                style={[styles.trackItem, { borderBottomColor: colors.border.primary }]}
              >
                <Text style={[styles.trackNumber, { color: colors.text.secondary }]}>
                  {index + 1}
                </Text>
                <View style={styles.trackInfo}>
                  <Text
                    style={[styles.trackTitle, { color: colors.text.primary }]}
                    numberOfLines={1}
                  >
                    {track.metadata.title}
                  </Text>
                  <Text
                    style={[styles.trackArtist, { color: colors.text.secondary }]}
                    numberOfLines={1}
                  >
                    {track.metadata.artist}
                  </Text>
                </View>
              </View>
            ))}
            {playlist.playlistContents.length > 5 && (
              <Text style={[styles.moreTracksText, { color: colors.text.secondary }]}>
                + {playlist.playlistContents.length - 5} more tracks
              </Text>
            )}
          </ScrollView>
        </View>
      ) : (
        <View style={[styles.noTracksContainer, { borderTopColor: colors.border.primary }]}>
          <Ionicons name="musical-notes" size={32} color={colors.text.secondary} />
          <Text style={[styles.noTracksText, { color: colors.text.secondary }]}>
            No tracks available
          </Text>
        </View>
      )}

      {/* Audius Link */}
      <TouchableOpacity
        style={[styles.audiosLink, { borderTopColor: colors.border.primary }]}
        onPress={() => {
          console.log(`Opening Audius: https://audius.co/${playlist.playlistOwnerHandle}/playlist/${playlistId}`);
        }}
      >
        <Ionicons name="open-outline" size={18} color={colors.brand.accent} />
        <Text style={[styles.audiosLinkText, { color: colors.brand.accent }]}>
          Open on Audius
        </Text>
        <Ionicons name="chevron-forward" size={16} color={colors.brand.accent} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  loadingContainer: {
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
    marginBottom: spacing.lg,
  },
  loadingText: {
    ...typography.small,
  },
  errorContainer: {
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
    marginBottom: spacing.lg,
  },
  errorTitle: {
    ...typography.h3,
    fontWeight: '700',
  },
  errorMessage: {
    ...typography.body,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
    marginTop: spacing.md,
  },
  retryButtonText: {
    ...typography.caption,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  coverArt: {
    width: 100,
    height: 100,
    borderRadius: 12,
  },
  headerInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.sm,
  },
  playlistName: {
    ...typography.h2,
    fontWeight: '700',
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  creatorHandle: {
    ...typography.small,
    fontWeight: '500',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statText: {
    ...typography.small,
  },
  descriptionSection: {
    padding: spacing.lg,
    borderTopWidth: 1,
  },
  sectionTitle: {
    ...typography.body,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  description: {
    ...typography.body,
    lineHeight: 22,
  },
  tracksSection: {
    borderTopWidth: 1,
  },
  tracksHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  tracksList: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  trackNumber: {
    ...typography.small,
    fontWeight: '600',
    width: 24,
    textAlign: 'center',
  },
  trackInfo: {
    flex: 1,
  },
  trackTitle: {
    ...typography.body,
    fontWeight: '600',
  },
  trackArtist: {
    ...typography.small,
  },
  moreTracksText: {
    ...typography.small,
    fontStyle: 'italic',
    paddingVertical: spacing.md,
    textAlign: 'center',
  },
  noTracksContainer: {
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
    borderTopWidth: 1,
  },
  noTracksText: {
    ...typography.body,
    fontStyle: 'italic',
  },
  audiosLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
  },
  audiosLinkText: {
    ...typography.body,
    fontWeight: '600',
    flex: 1,
    marginLeft: spacing.md,
  },
});

export default AudiusPlaylistCard;
