/**
 * Spotify Import Screen
 * Display imported Spotify tracks and manage BEZY conversions
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { useSpotifyImport } from '../hooks/useSpotifyImport';
import { spotifyOAuthService } from '../services/spotifyOAuthService';

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
    paddingHorizontal: 16,
  },
  header: {
    marginVertical: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#aaa',
    marginBottom: 16,
  },
  statsContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#1DB954',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 14,
    color: '#aaa',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1DB954',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#1DB954',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonSecondary: {
    flex: 1,
    backgroundColor: '#282828',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  actionButtonTextSecondary: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  tracksHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 12,
  },
  trackCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    marginBottom: 12,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  trackImage: {
    width: 60,
    height: 60,
    backgroundColor: '#282828',
  },
  trackInfo: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  trackTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  trackArtist: {
    fontSize: 12,
    color: '#aaa',
    marginBottom: 8,
  },
  trackMeta: {
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    backgroundColor: '#1DB954',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#000',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#aaa',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  errorContainer: {
    backgroundColor: '#3a0a0a',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#ff6b6b',
  },
  errorText: {
    color: '#ff9999',
    fontSize: 14,
  },
  usdValue: {
    fontSize: 12,
    color: '#aaa',
    marginTop: 4,
  },
});

interface TrackListItem {
  id?: string;
  spotifyTrackId: string;
  title: string;
  artist: string;
  popularity: number;
  albumArtUrl?: string;
  totalEstimatedBezy: number;
}

export const SpotifyImportScreen: React.FC = () => {
  const {
    importedTracks,
    loading,
    error,
    stats,
    loadImportedTracks,
    importTopTracks,
    importSavedTracks,
    clearError,
  } = useSpotifyImport();

  const [refreshing, setRefreshing] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuthentication();
    loadImportedTracks();
  }, []);

  const checkAuthentication = async () => {
    const isAuth = await spotifyOAuthService.isAuthenticated();
    setIsAuthenticated(isAuth);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadImportedTracks();
    setRefreshing(false);
  };

  const handleImportTopTracks = async () => {
    Alert.alert('Import Top Tracks', 'Select time period:', [
      {
        text: 'Last 4 weeks',
        onPress: () => importTopTracks(20, 'short_term'),
      },
      {
        text: 'Last 6 months',
        onPress: () => importTopTracks(20, 'medium_term'),
      },
      {
        text: 'All time',
        onPress: () => importTopTracks(20, 'long_term'),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleImportSavedTracks = async () => {
    Alert.alert(
      'Import Saved Tracks',
      'This will import your liked tracks. Continue?',
      [
        {
          text: 'Yes',
          onPress: () => importSavedTracks(50),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Spotify Import</Text>
          <Text style={styles.subtitle}>
            Import your Spotify tracks and convert streams to BEZY
          </Text>
        </View>

        <View style={styles.emptyState}>
          <Text style={styles.emptyStateIcon}>🔐</Text>
          <Text style={styles.emptyStateText}>
            Spotify authentication required
          </Text>
          <Text style={styles.emptyStateSubtext}>
            Please log in with Spotify to import your tracks
          </Text>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionButtonText}>Log in with Spotify</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Spotify Import</Text>
        <Text style={styles.subtitle}>
          Manage your imported Spotify tracks and BEZY earnings
        </Text>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={clearError}>
            <Text style={{ color: '#aaa', marginTop: 8, fontSize: 12 }}>
              Dismiss
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {stats && (
        <View style={styles.statsContainer}>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total Tracks</Text>
            <Text style={styles.statValue}>{stats.totalTracks}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total BEZY Value</Text>
            <Text style={styles.statValue}>
              {stats.totalEstimatedBezy.toFixed(2)} BEZY
            </Text>
          </View>
          <View>
            <Text style={styles.statLabel}>USD Equivalent</Text>
            <Text style={[styles.statValue, { marginTop: 4 }]}>
              ${stats.totalUsdValue.toFixed(2)}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleImportTopTracks}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.actionButtonText}>Top Tracks</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleImportSavedTracks}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.actionButtonText}>Saved Tracks</Text>
          )}
        </TouchableOpacity>
      </View>

      {loading && importedTracks.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1DB954" />
          <Text style={[styles.subtitle, { marginTop: 12 }]}>
            Loading tracks...
          </Text>
        </View>
      ) : importedTracks.length > 0 ? (
        <>
          <Text style={styles.tracksHeader}>
            Imported Tracks ({importedTracks.length})
          </Text>
          {importedTracks.map((track: TrackListItem) => (
            <View key={track.id || track.spotifyTrackId} style={styles.trackCard}>
              {track.albumArtUrl ? (
                <Image
                  source={{ uri: track.albumArtUrl }}
                  style={styles.trackImage}
                />
              ) : (
                <View
                  style={[
                    styles.trackImage,
                    { justifyContent: 'center', alignItems: 'center' },
                  ]}
                >
                  <Text style={{ fontSize: 24 }}>🎵</Text>
                </View>
              )}
              <View style={styles.trackInfo}>
                <View>
                  <Text style={styles.trackTitle}>{track.title}</Text>
                  <Text style={styles.trackArtist}>{track.artist}</Text>
                </View>
                <View>
                  <View style={styles.trackMeta}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        Pop: {track.popularity}
                      </Text>
                    </View>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {track.totalEstimatedBezy.toFixed(2)} BEZY
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.usdValue}>
                    ≈ ${(track.totalEstimatedBezy * 0.02).toFixed(2)}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateIcon}>🎵</Text>
          <Text style={styles.emptyStateText}>No imported tracks yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Import your Spotify tracks to start earning BEZY
          </Text>
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleImportTopTracks}
            >
              <Text style={styles.actionButtonText}>Import Top Tracks</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButtonSecondary}
              onPress={handleImportSavedTracks}
            >
              <Text style={styles.actionButtonTextSecondary}>
                Import Saved
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
};

export default SpotifyImportScreen;
