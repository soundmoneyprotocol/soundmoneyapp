/**
 * Track Search Modal
 * Search and add tracks from Audius and Spotify
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { audiusService } from '../services/audiusService';
import { spotifyService } from '../services/spotifyService';

type Source = 'audius' | 'spotify' | 'both';

interface TrackSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onTrackSelected: (track: any) => void;
}

export const TrackSearchModal: React.FC<TrackSearchModalProps> = ({
  visible,
  onClose,
  onTrackSelected,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [source, setSource] = useState<Source>('both');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [selectedTracks, setSelectedTracks] = useState<Set<string>>(new Set());

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) {
      Alert.alert('Search', 'Please enter a search query');
      return;
    }

    setLoading(true);
    setResults([]);
    setSelectedTracks(new Set());

    try {
      const allResults: any[] = [];

      // Search Audius
      if (source === 'audius' || source === 'both') {
        try {
          console.log('🎵 Searching Audius...');
          const audiusTracks = await audiusService.searchTracksByGenre(searchQuery, 15);
          allResults.push(
            ...audiusTracks.map(track => ({
              ...track,
              source: 'audius',
              trackId: track.id,
            }))
          );
        } catch (error) {
          console.error('Error searching Audius:', error);
        }
      }

      // Search Spotify
      if (source === 'spotify' || source === 'both') {
        try {
          console.log('🎵 Searching Spotify...');
          const spotifyTracks = await spotifyService.searchTracks(searchQuery, 15);
          allResults.push(
            ...spotifyTracks.map(track => spotifyService.convertToAppTrack(track))
          );
        } catch (error) {
          console.error('Error searching Spotify:', error);
        }
      }

      setResults(allResults);
      console.log(`✅ Found ${allResults.length} total results`);
    } catch (error) {
      console.error('Search error:', error);
      Alert.alert('Error', 'Failed to search tracks');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, source]);

  const toggleTrackSelection = (trackId: string) => {
    const newSelected = new Set(selectedTracks);
    if (newSelected.has(trackId)) {
      newSelected.delete(trackId);
    } else {
      newSelected.add(trackId);
    }
    setSelectedTracks(newSelected);
  };

  const handleAddSelected = () => {
    if (selectedTracks.size === 0) {
      Alert.alert('Select Tracks', 'Please select at least one track');
      return;
    }

    const tracksToAdd = results.filter(t => selectedTracks.has(t.trackId || t.id));
    tracksToAdd.forEach(track => onTrackSelected(track));

    Alert.alert('Success', `Added ${tracksToAdd.length} track(s)`);
    setSearchQuery('');
    setResults([]);
    setSelectedTracks(new Set());
    onClose();
  };

  const renderTrackItem = ({ item }: { item: any }) => {
    const isSelected = selectedTracks.has(item.trackId || item.id);
    const isAudius = item.source === 'audius';
    const isSpotify = item.isSpotify;

    return (
      <TouchableOpacity
        style={[
          styles.trackItem,
          isSelected && styles.trackItemSelected,
        ]}
        onPress={() => toggleTrackSelection(item.trackId || item.id)}
      >
        {/* Track Image/Cover */}
        <View style={styles.trackCover}>
          {typeof item.coverArt === 'string' && item.coverArt.startsWith('http') ? (
            <Image
              source={{ uri: item.coverArt }}
              style={styles.coverImage}
              onError={() => {
                // Fallback handled
              }}
            />
          ) : (
            <View style={styles.coverEmoji}>
              <Text style={styles.coverEmojiText}>
                {item.coverArt || '🎵'}
              </Text>
            </View>
          )}
        </View>

        {/* Track Info */}
        <View style={styles.trackInfo}>
          <Text style={styles.trackTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.trackArtist} numberOfLines={1}>
            {item.artist}
          </Text>
          <View style={styles.trackMeta}>
            <Text style={styles.trackDuration}>{item.duration}</Text>
            <Text style={styles.trackSource}>
              {isAudius ? '🎵 Audius' : isSpotify ? '🎧 Spotify' : 'Unknown'}
            </Text>
            {item.popularity && (
              <Text style={styles.popularity}>⭐ {item.popularity}</Text>
            )}
          </View>
        </View>

        {/* Selection Checkbox */}
        <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
          {isSelected && (
            <Ionicons name="checkmark" size={16} color={colors.background.primary} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Search & Add Tracks</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        {/* Source Selector */}
        <View style={styles.sourceSelector}>
          {(['audius', 'spotify', 'both'] as const).map(src => (
            <TouchableOpacity
              key={src}
              style={[
                styles.sourceButton,
                source === src && styles.sourceButtonActive,
              ]}
              onPress={() => setSource(src)}
            >
              <Text style={[
                styles.sourceButtonText,
                source === src && styles.sourceButtonTextActive,
              ]}>
                {src === 'both' ? '🎵 Both' : src === 'audius' ? '🎵 Audius' : '🎧 Spotify'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={20} color={colors.text.secondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search tracks, artists, genres..."
              placeholderTextColor={colors.text.secondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
            />
          </View>
          <TouchableOpacity
            style={styles.searchButton}
            onPress={handleSearch}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.background.primary} />
            ) : (
              <Ionicons name="search" size={20} color={colors.background.primary} />
            )}
          </TouchableOpacity>
        </View>

        {/* Results */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.brand.accent} />
            <Text style={styles.loadingText}>Searching {source}...</Text>
          </View>
        ) : results.length === 0 && searchQuery ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color={colors.text.secondary} />
            <Text style={styles.emptyTitle}>No Tracks Found</Text>
            <Text style={styles.emptyText}>
              Try searching with different keywords
            </Text>
          </View>
        ) : (
          <>
            <FlatList
              data={results}
              renderItem={renderTrackItem}
              keyExtractor={(item, index) =>
                `${item.trackId || item.id}-${index}`
              }
              contentContainerStyle={styles.resultsList}
              ListHeaderComponent={
                results.length > 0 ? (
                  <View style={styles.resultsHeader}>
                    <Text style={styles.resultsCount}>
                      {results.length} results • {selectedTracks.size} selected
                    </Text>
                  </View>
                ) : null
              }
            />

            {/* Add Button */}
            {results.length > 0 && (
              <View style={styles.bottomBar}>
                <TouchableOpacity
                  style={[
                    styles.addButton,
                    selectedTracks.size === 0 && styles.addButtonDisabled,
                  ]}
                  onPress={handleAddSelected}
                  disabled={selectedTracks.size === 0}
                >
                  <Ionicons name="add-circle" size={20} color={colors.background.primary} />
                  <Text style={styles.addButtonText}>
                    Add {selectedTracks.size > 0 ? `(${selectedTracks.size})` : ''}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </>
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
  sourceSelector: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  sourceButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.background.card,
    alignItems: 'center',
  },
  sourceButtonActive: {
    backgroundColor: colors.brand.accent,
  },
  sourceButtonText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  sourceButtonTextActive: {
    color: colors.background.primary,
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.md,
    color: colors.text.primary,
    ...typography.body,
  },
  searchButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.md,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  resultsList: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  resultsHeader: {
    marginBottom: spacing.md,
  },
  resultsCount: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  trackItemSelected: {
    backgroundColor: colors.brand.accent + '20',
    borderWidth: 2,
    borderColor: colors.brand.accent,
  },
  trackCover: {
    width: 50,
    height: 50,
    borderRadius: 8,
    overflow: 'hidden',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverEmoji: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverEmojiText: {
    fontSize: 24,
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
    alignItems: 'center',
  },
  trackDuration: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  trackSource: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '600',
  },
  popularity: {
    ...typography.caption,
    color: colors.brand.orange,
    fontWeight: '600',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  bottomBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    gap: spacing.sm,
  },
  addButtonDisabled: {
    backgroundColor: colors.text.secondary,
    opacity: 0.5,
  },
  addButtonText: {
    ...typography.h4,
    color: colors.background.primary,
    fontWeight: '700',
  },
});
