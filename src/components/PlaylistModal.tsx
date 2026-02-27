import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  FlatList,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Switch,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { useMusicLibrary, UserTrack } from '../hooks/useMusicLibrary';
import {
  tokenCuratedPlaylistService,
  TokenCuratedPlaylist,
  PlaylistTrack,
  PlaylistVote,
  PayolaProposal,
  VotingPower,
} from '../services/tokenCuratedPlaylistService';
import { AudiusPlaylistCard } from './AudiusPlaylistCard';

interface PlaylistModalProps {
  visible: boolean;
  onClose: () => void;
}

type TabType = 'my_playlists' | 'discover' | 'create' | 'governance';

export const PlaylistModal: React.FC<PlaylistModalProps> = ({ visible, onClose }) => {
  const { user } = useAuth();
  const { tracks } = useMusicLibrary();
  const [activeTab, setActiveTab] = useState<TabType>('my_playlists');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Data state
  const [userPlaylists, setUserPlaylists] = useState<TokenCuratedPlaylist[]>([]);
  const [publicPlaylists, setPublicPlaylists] = useState<TokenCuratedPlaylist[]>([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState<TokenCuratedPlaylist | null>(null);
  const [votingPower, setVotingPower] = useState<VotingPower | null>(null);

  // Create playlist state
  const [createMode, setCreateMode] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistType, setNewPlaylistType] = useState<TokenCuratedPlaylist['type']>('personal');

  // Voting state
  const [showVotingModal, setShowVotingModal] = useState(false);
  const [votingTrack, setVotingTrack] = useState<PlaylistTrack | null>(null);
  const [voteReasoning, setVoteReasoning] = useState('');

  // Payola state
  const [showPayolaModal, setShowPayolaModal] = useState(false);
  const [payolaAmount, setPayolaAmount] = useState('');
  const [payolaMessage, setPayolaMessage] = useState('');

  // Animation
  const pulseAnimation = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible && user?.id) {
      fetchData();
      startPulseAnimation();
    }
  }, [visible, user?.id]);

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const fetchData = async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const [myPlaylists, discoverPlaylists] = await Promise.all([
        tokenCuratedPlaylistService.getUserPlaylists(user.id),
        tokenCuratedPlaylistService.getPublicPlaylists(20),
      ]);

      setUserPlaylists(myPlaylists);
      setPublicPlaylists(discoverPlaylists);
    } catch (error) {
      console.error('Error fetching playlist data:', error);
      Alert.alert('Error', 'Failed to load playlists');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleCreatePlaylist = async () => {
    if (!user?.id || !newPlaylistName.trim()) return;

    try {
      setLoading(true);
      const newPlaylist = await tokenCuratedPlaylistService.createPlaylist(
        user.id,
        newPlaylistName.trim(),
        newPlaylistType
      );

      setUserPlaylists(prev => [newPlaylist, ...prev]);
      setNewPlaylistName('');
      setCreateMode(false);

      Alert.alert('Success', 'Playlist created successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to create playlist');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTrackToPlaylist = async (playlist: TokenCuratedPlaylist, track: UserTrack) => {
    if (!user?.id) return;

    try {
      await tokenCuratedPlaylistService.addTrackToPlaylist(
        playlist.id,
        track,
        user.id
      );

      Alert.alert('Success', 'Track added to playlist!');
      await fetchData(); // Refresh data
    } catch (error) {
      Alert.alert('Error', 'Failed to add track to playlist');
    }
  };

  const handleVote = async (
    voteType: PlaylistVote['vote_type']
  ) => {
    if (!user?.id || !selectedPlaylist || !votingTrack) return;

    try {
      await tokenCuratedPlaylistService.submitVote(
        selectedPlaylist.id,
        votingTrack.id,
        user.id,
        voteType,
        voteReasoning.trim() || undefined
      );

      setShowVotingModal(false);
      setVotingTrack(null);
      setVoteReasoning('');

      Alert.alert('Success', 'Vote submitted!');
      await fetchData(); // Refresh data
    } catch (error) {
      Alert.alert('Error', 'Failed to submit vote');
    }
  };

  const handlePayolaSubmission = async () => {
    if (!user?.id || !selectedPlaylist || !votingTrack || !payolaAmount) return;

    const amount = parseFloat(payolaAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    try {
      await tokenCuratedPlaylistService.submitPayolaProposal(
        selectedPlaylist.id,
        votingTrack.id,
        user.id,
        amount,
        payolaMessage.trim() || undefined
      );

      setShowPayolaModal(false);
      setPayolaAmount('');
      setPayolaMessage('');

      Alert.alert('Success', 'Payola proposal submitted!');
      await fetchData();
    } catch (error) {
      Alert.alert('Error', 'Failed to submit payola proposal');
    }
  };

  const getPlaylistTypeIcon = (type: TokenCuratedPlaylist['type']): string => {
    switch (type) {
      case 'personal': return 'person-outline';
      case 'token_curated': return 'logo-bitcoin';
      case 'community_governed': return 'people-outline';
      case 'payola_enabled': return 'cash-outline';
      default: return 'list-outline';
    }
  };

  const getPlaylistTypeColor = (type: TokenCuratedPlaylist['type']): string => {
    switch (type) {
      case 'personal': return colors.text.secondary;
      case 'token_curated': return colors.brand.yellow;
      case 'community_governed': return colors.brand.primary;
      case 'payola_enabled': return colors.brand.success;
      default: return colors.text.secondary;
    }
  };

  const formatTimeAgo = (timestamp: string): string => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInHours = Math.floor((now.getTime() - time.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
  };

  const renderTabButton = (tabKey: TabType, label: string, icon: string) => (
    <TouchableOpacity
      style={[styles.tabButton, activeTab === tabKey && styles.activeTab]}
      onPress={() => setActiveTab(tabKey)}
    >
      <Ionicons
        name={icon as any}
        size={18}
        color={activeTab === tabKey ? colors.background.primary : colors.text.secondary}
      />
      <Text style={[
        styles.tabText,
        activeTab === tabKey && styles.activeTabText
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderPlaylistCard = (playlist: TokenCuratedPlaylist) => (
    <TouchableOpacity
      key={playlist.id}
      style={styles.playlistCard}
      onPress={() => setSelectedPlaylist(playlist)}
    >
      <View style={styles.playlistHeader}>
        <View style={styles.playlistIconContainer}>
          <Ionicons
            name={getPlaylistTypeIcon(playlist.type) as any}
            size={24}
            color={getPlaylistTypeColor(playlist.type)}
          />
          {playlist.governance.voting_enabled && (
            <Animated.View
              style={[
                styles.votingIndicator,
                { transform: [{ scale: pulseAnimation }] }
              ]}
            />
          )}
        </View>

        <View style={styles.playlistInfo}>
          <Text style={styles.playlistName}>{playlist.name}</Text>
          <Text style={styles.playlistType}>
            {playlist.type.replace('_', ' ').toUpperCase()}
          </Text>
          <Text style={styles.playlistStats}>
            {playlist.tracks.length} tracks • {playlist.engagement_metrics.total_plays} plays
          </Text>
        </View>

        <View style={styles.playlistMeta}>
          <Text style={styles.playlistTime}>
            {formatTimeAgo(playlist.updated_at)}
          </Text>
          {playlist.governance.payola_enabled && (
            <View style={styles.payolaBadge}>
              <Text style={styles.payolaBadgeText}>
                {playlist.governance.inclusion_fee} BEZY
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Governance Summary */}
      {(playlist.governance.voting_enabled || playlist.governance.payola_enabled) && (
        <View style={styles.governanceSummary}>
          {playlist.governance.voting_enabled && (
            <View style={styles.governanceItem}>
              <Ionicons name="checkmark-circle" size={14} color={colors.brand.primary} />
              <Text style={styles.governanceText}>Community Voting</Text>
            </View>
          )}
          {playlist.governance.payola_enabled && (
            <View style={styles.governanceItem}>
              <Ionicons name="cash" size={14} color={colors.brand.success} />
              <Text style={styles.governanceText}>Paid Inclusion</Text>
            </View>
          )}
          {playlist.governance.auto_ranking && (
            <View style={styles.governanceItem}>
              <Ionicons name="trending-up" size={14} color={colors.brand.accent} />
              <Text style={styles.governanceText}>Dynamic Ranking</Text>
            </View>
          )}
        </View>
      )}
    </TouchableOpacity>
  );

  const renderTrackItem = (track: PlaylistTrack, playlist: TokenCuratedPlaylist) => (
    <View key={track.id} style={styles.trackItem}>
      <View style={styles.trackPosition}>
        <Text style={styles.positionNumber}>#{track.position}</Text>
      </View>

      <View style={styles.trackContent}>
        <Text style={styles.trackTitle}>{track.track_info.title}</Text>
        <Text style={styles.trackArtist}>{track.track_info.artist}</Text>

        <View style={styles.trackMetrics}>
          <Text style={styles.trackScore}>
            Score: {(track.vote_score + track.engagement_score).toFixed(1)}
          </Text>
          {track.payola_amount && (
            <Text style={styles.payolaIndicator}>
              💰 {track.payola_amount} BEZY
            </Text>
          )}
        </View>
      </View>

      <View style={styles.trackActions}>
        <View style={[
          styles.statusBadge,
          { backgroundColor:
            track.status === 'active' ? colors.brand.success :
            track.status === 'pending_approval' ? colors.brand.orange :
            track.status === 'rejected' ? colors.brand.error :
            colors.text.secondary
          }
        ]}>
          <Text style={styles.statusText}>{track.status}</Text>
        </View>

        {playlist.governance.voting_enabled && (
          <TouchableOpacity
            style={styles.voteButton}
            onPress={() => {
              setVotingTrack(track);
              setShowVotingModal(true);
            }}
          >
            <Ionicons name="thumbs-up" size={16} color={colors.brand.primary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderMyPlaylists = () => (
    <ScrollView style={styles.tabContent} refreshControl={
      <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
    }>
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Playlists ({userPlaylists.length})</Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => setCreateMode(true)}
          >
            <Ionicons name="add" size={20} color={colors.background.primary} />
            <Text style={styles.createButtonText}>Create</Text>
          </TouchableOpacity>
        </View>

        {/* Audius Playlist Integration */}
        <AudiusPlaylistCard playlistId="l5Q60YO" />

        {createMode && (
          <View style={styles.createForm}>
            <TextInput
              style={styles.createInput}
              placeholder="Playlist name..."
              value={newPlaylistName}
              onChangeText={setNewPlaylistName}
              maxLength={50}
            />

            <View style={styles.typeSelector}>
              {(['personal', 'token_curated', 'community_governed', 'payola_enabled'] as const).map(type => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeButton,
                    newPlaylistType === type && styles.selectedTypeButton
                  ]}
                  onPress={() => setNewPlaylistType(type)}
                >
                  <Ionicons
                    name={getPlaylistTypeIcon(type) as any}
                    size={16}
                    color={newPlaylistType === type ? colors.background.primary : colors.text.secondary}
                  />
                  <Text style={[
                    styles.typeButtonText,
                    newPlaylistType === type && styles.selectedTypeButtonText
                  ]}>
                    {type.replace('_', ' ')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.createActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setCreateMode(false);
                  setNewPlaylistName('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.saveButton,
                  !newPlaylistName.trim() && styles.saveButtonDisabled
                ]}
                onPress={handleCreatePlaylist}
                disabled={!newPlaylistName.trim()}
              >
                <Text style={styles.saveButtonText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {userPlaylists.map(renderPlaylistCard)}
      </View>
    </ScrollView>
  );

  const renderDiscover = () => (
    <ScrollView style={styles.tabContent} refreshControl={
      <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
    }>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Discover Playlists</Text>
        <Text style={styles.sectionSubtitle}>
          Explore token-curated and community-governed playlists
        </Text>

        {publicPlaylists.map(renderPlaylistCard)}
      </View>
    </ScrollView>
  );

  const renderCreate = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Add Tracks to Playlists</Text>

        {selectedPlaylist && (
          <View style={styles.selectedPlaylistInfo}>
            <Text style={styles.selectedPlaylistName}>
              Adding to: {selectedPlaylist.name}
            </Text>
            <TouchableOpacity
              onPress={() => setSelectedPlaylist(null)}
              style={styles.clearSelectionButton}
            >
              <Ionicons name="close" size={16} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.subsectionTitle}>Your Tracks</Text>
        {tracks.length > 0 ? (
          <FlatList
            data={tracks.slice(0, 20)}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.musicTrackItem}
                onPress={() => {
                  if (selectedPlaylist) {
                    handleAddTrackToPlaylist(selectedPlaylist, item);
                  } else {
                    Alert.alert('Select Playlist', 'Please select a playlist first');
                  }
                }}
              >
                <View style={styles.trackIcon}>
                  <Ionicons name="musical-note" size={20} color={colors.brand.accent} />
                </View>
                <View style={styles.musicTrackInfo}>
                  <Text style={styles.musicTrackTitle}>{item.title}</Text>
                  <Text style={styles.musicTrackArtist}>{item.artist}</Text>
                </View>
                {selectedPlaylist && (
                  <Ionicons name="add" size={20} color={colors.brand.primary} />
                )}
              </TouchableOpacity>
            )}
          />
        ) : (
          <Text style={styles.emptyText}>No tracks available</Text>
        )}
      </View>
    </ScrollView>
  );

  const renderGovernance = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Playlist Governance</Text>

        {selectedPlaylist ? (
          <View>
            <View style={styles.playlistGovernanceHeader}>
              <Text style={styles.governancePlaylistName}>{selectedPlaylist.name}</Text>
              <TouchableOpacity
                onPress={() => setSelectedPlaylist(null)}
                style={styles.clearSelectionButton}
              >
                <Ionicons name="close" size={16} color={colors.text.secondary} />
              </TouchableOpacity>
            </View>

            {/* Governance Settings Display */}
            <View style={styles.governanceSettings}>
              <View style={styles.governanceSetting}>
                <Text style={styles.settingLabel}>Voting Enabled</Text>
                <Switch
                  value={selectedPlaylist.governance.voting_enabled}
                  disabled
                  trackColor={{ false: colors.text.secondary, true: colors.brand.primary }}
                />
              </View>
              <View style={styles.governanceSetting}>
                <Text style={styles.settingLabel}>Payola Enabled</Text>
                <Switch
                  value={selectedPlaylist.governance.payola_enabled}
                  disabled
                  trackColor={{ false: colors.text.secondary, true: colors.brand.success }}
                />
              </View>
              <View style={styles.governanceSetting}>
                <Text style={styles.settingLabel}>Auto Ranking</Text>
                <Switch
                  value={selectedPlaylist.governance.auto_ranking}
                  disabled
                  trackColor={{ false: colors.text.secondary, true: colors.brand.accent }}
                />
              </View>
            </View>

            {/* Playlist Tracks with Governance */}
            <Text style={styles.subsectionTitle}>Tracks & Voting</Text>
            {selectedPlaylist.tracks.map(track => renderTrackItem(track, selectedPlaylist))}
          </View>
        ) : (
          <View style={styles.noPlaylistSelected}>
            <Ionicons name="vote" size={64} color={colors.text.secondary} />
            <Text style={styles.noPlaylistTitle}>Select a Playlist</Text>
            <Text style={styles.noPlaylistText}>
              Choose a playlist from "My Playlists" or "Discover" to view governance options
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'my_playlists':
        return renderMyPlaylists();
      case 'discover':
        return renderDiscover();
      case 'create':
        return renderCreate();
      case 'governance':
        return renderGovernance();
      default:
        return renderMyPlaylists();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Token Curated Playlists</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          {renderTabButton('my_playlists', 'My Lists', 'list')}
          {renderTabButton('discover', 'Discover', 'compass')}
          {renderTabButton('create', 'Add Tracks', 'add-circle')}
          {renderTabButton('governance', 'Vote', 'checkmark-circle')}
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.brand.accent} />
            <Text style={styles.loadingText}>Loading playlists...</Text>
          </View>
        ) : (
          renderTabContent()
        )}

        {/* Voting Modal */}
        <Modal
          visible={showVotingModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowVotingModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.votingModal}>
              <Text style={styles.votingTitle}>Vote on Track</Text>
              <Text style={styles.votingTrackInfo}>
                {votingTrack?.track_info.title} by {votingTrack?.track_info.artist}
              </Text>

              <TextInput
                style={styles.reasoningInput}
                placeholder="Reasoning (optional)..."
                value={voteReasoning}
                onChangeText={setVoteReasoning}
                multiline
                maxLength={200}
              />

              <View style={styles.voteButtons}>
                <TouchableOpacity
                  style={[styles.voteOptionButton, { backgroundColor: colors.brand.success }]}
                  onPress={() => handleVote('include')}
                >
                  <Text style={styles.voteButtonText}>Include</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.voteOptionButton, { backgroundColor: colors.brand.error }]}
                  onPress={() => handleVote('exclude')}
                >
                  <Text style={styles.voteButtonText}>Exclude</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.voteOptionButton, { backgroundColor: colors.brand.primary }]}
                  onPress={() => handleVote('rank_up')}
                >
                  <Text style={styles.voteButtonText}>Rank Up</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.voteOptionButton, { backgroundColor: colors.brand.orange }]}
                  onPress={() => handleVote('rank_down')}
                >
                  <Text style={styles.voteButtonText}>Rank Down</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.cancelVoteButton}
                onPress={() => setShowVotingModal(false)}
              >
                <Text style={styles.cancelVoteText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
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

  // Tabs
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.background.secondary,
    paddingHorizontal: spacing.sm,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: colors.brand.accent,
  },
  tabText: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.xs,
    fontSize: 11,
  },
  activeTabText: {
    color: colors.brand.accent,
    fontWeight: '600',
  },

  // Content
  tabContent: {
    flex: 1,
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

  // Sections
  section: {
    padding: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
  },
  sectionSubtitle: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  subsectionTitle: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '600',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },

  // Create Button
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    gap: spacing.xs,
  },
  createButtonText: {
    ...typography.caption,
    color: colors.background.primary,
    fontWeight: '600',
  },

  // Create Form
  createForm: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.lg,
  },
  createInput: {
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.md,
    color: colors.text.primary,
    ...typography.body,
  },
  typeSelector: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  typeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border.primary,
    gap: spacing.sm,
  },
  selectedTypeButton: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  typeButtonText: {
    ...typography.caption,
    color: colors.text.secondary,
    textTransform: 'capitalize',
  },
  selectedTypeButtonText: {
    color: colors.background.primary,
  },
  createActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  cancelButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  cancelButtonText: {
    ...typography.body,
    color: colors.text.secondary,
  },
  saveButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
  },
  saveButtonDisabled: {
    backgroundColor: colors.text.secondary,
    opacity: 0.5,
  },
  saveButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '600',
  },

  // Playlist Cards
  playlistCard: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  playlistHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  playlistIconContainer: {
    position: 'relative',
    marginRight: spacing.md,
  },
  votingIndicator: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.brand.success,
  },
  playlistInfo: {
    flex: 1,
  },
  playlistName: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  playlistType: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  playlistStats: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  playlistMeta: {
    alignItems: 'flex-end',
  },
  playlistTime: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  payolaBadge: {
    backgroundColor: colors.brand.success,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 10,
  },
  payolaBadgeText: {
    ...typography.caption,
    color: colors.background.primary,
    fontWeight: '700',
    fontSize: 10,
  },

  // Governance
  governanceSummary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  governanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  governanceText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontSize: 11,
  },

  // Tracks
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  trackPosition: {
    width: 30,
    alignItems: 'center',
    marginRight: spacing.md,
  },
  positionNumber: {
    ...typography.h4,
    color: colors.brand.accent,
    fontWeight: '800',
  },
  trackContent: {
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
  trackMetrics: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  trackScore: {
    ...typography.caption,
    color: colors.brand.primary,
    fontWeight: '600',
  },
  payolaIndicator: {
    ...typography.caption,
    color: colors.brand.success,
    fontWeight: '600',
  },
  trackActions: {
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusText: {
    ...typography.caption,
    color: colors.background.primary,
    fontWeight: '700',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  voteButton: {
    padding: spacing.xs,
  },

  // Music Tracks
  musicTrackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  trackIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  musicTrackInfo: {
    flex: 1,
  },
  musicTrackTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  musicTrackArtist: {
    ...typography.caption,
    color: colors.text.secondary,
  },

  // Selected Playlist Info
  selectedPlaylistInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.accent + '20',
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.lg,
  },
  selectedPlaylistName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    flex: 1,
  },
  clearSelectionButton: {
    padding: spacing.xs,
  },

  // Governance
  playlistGovernanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  governancePlaylistName: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
  },
  governanceSettings: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  governanceSetting: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingLabel: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
  },

  // No Playlist Selected
  noPlaylistSelected: {
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
  },
  noPlaylistTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  noPlaylistText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.xl,
  },

  // Voting Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  votingModal: {
    backgroundColor: colors.background.primary,
    borderRadius: 16,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 400,
  },
  votingTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  votingTrackInfo: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  reasoningInput: {
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.lg,
    minHeight: 60,
    textAlignVertical: 'top',
    color: colors.text.primary,
    ...typography.body,
  },
  voteButtons: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  voteOptionButton: {
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  voteButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
  },
  cancelVoteButton: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  cancelVoteText: {
    ...typography.body,
    color: colors.text.secondary,
  },

  // Empty State
  emptyText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    fontStyle: 'italic',
    paddingVertical: spacing.xl,
  },
});