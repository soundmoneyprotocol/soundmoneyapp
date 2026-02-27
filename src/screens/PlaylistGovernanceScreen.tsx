/**
 * Playlist Governance Screen
 * Main screen for viewing and interacting with playlist governance proposals
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Text,
  Alert,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { usePlaylistGovernance } from '../hooks/usePlaylistGovernance';
import ProposalSuccessModal from '../components/ProposalSuccessModal';
import {
  ProposalCard,
  VotingModal,
  GovernanceStats,
  VotingPowerBadge,
} from '../components/GovernanceComponents';

interface PlaylistGovernanceScreenProps {
  navigation: any;
  route?: any;
}

export const PlaylistGovernanceScreen: React.FC<PlaylistGovernanceScreenProps> = ({
  navigation,
  route,
}) => {
  const {
    proposals,
    votingPower,
    loading,
    error,
    demoMode,
    fetchProposals,
    getProposalDetail,
    submitVote,
    fetchVotingPower,
  } = usePlaylistGovernance();

  const [selectedProposal, setSelectedProposal] = useState<any>(null);
  const [votingModalVisible, setVotingModalVisible] = useState(false);
  const [filter, setFilter] = useState<'All' | 'Voting' | 'Approved' | 'Rejected'>('All');
  const [stats, setStats] = useState<any>(null);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [successProposalName, setSuccessProposalName] = useState('');

  // Listen for successful proposal creation via route params
  useEffect(() => {
    if (route?.params?.proposalCreated) {
      setSuccessProposalName(route.params.proposalName || 'Proposal');
      setSuccessModalVisible(true);
      // Clear the params
      navigation.setParams({ proposalCreated: false, proposalName: '' });
      // Reload proposals
      loadProposals();
    }
  }, [route?.params?.proposalCreated]);

  // Load proposals on screen focus
  useFocusEffect(
    useCallback(() => {
      loadProposals();
    }, [])
  );

  const loadProposals = async () => {
    try {
      const filterState = filter === 'All' ? undefined : filter;
      await fetchProposals({ state: filterState });
    } catch (err) {
      // Silently handle errors (hook already logs them)
      // Only real errors should bubble up here
    }
  };

  const handleProposalPress = async (proposal: any) => {
    try {
      const details = await getProposalDetail(proposal.id);
      setSelectedProposal(details);
      setStats(details);
    } catch (err) {
      Alert.alert('Error', 'Failed to load proposal details');
    }
  };

  const handleVotePress = async () => {
    setVotingModalVisible(true);
  };

  const handleVoteSubmit = async (choice: 'approve' | 'reject' | 'abstain') => {
    try {
      await submitVote(selectedProposal.id, choice);
      setVotingModalVisible(false);
      await loadProposals();
    } catch (err) {
      throw err;
    }
  };

  const handleNavigateToCreate = () => {
    navigation.navigate('CreatePlaylistProposal');
  };

  const filteredProposals = proposals.filter((p) => {
    if (filter === 'All') return true;
    return p.state === filter;
  });

  if (loading && proposals.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#2196F3" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header with Demo Mode Indicator */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.title}>🏛️ Governance</Text>
            {demoMode && (
              <View style={styles.demoBadge}>
                <Text style={styles.demoBadgeText}>🎬 DEMO</Text>
              </View>
            )}
          </View>
          <Text style={styles.subtitle}>Vote on playlist proposals</Text>
        </View>

        {/* Voting Power Badge */}
        {votingPower && (
          <VotingPowerBadge
            baseVotes={votingPower.baseVotes}
            tokenMultiplier={votingPower.tokenMultiplier}
            totalVotingPower={votingPower.totalVotingPower}
          />
        )}

        {/* Filter Tabs */}
        <View style={styles.filterContainer}>
          {(['All', 'Voting', 'Approved', 'Rejected'] as const).map((filterOption) => (
            <TouchableOpacity
              key={filterOption}
              style={[
                styles.filterButton,
                filter === filterOption && styles.filterButtonActive,
              ]}
              onPress={() => {
                setFilter(filterOption);
                loadProposals();
              }}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  filter === filterOption && styles.filterButtonTextActive,
                ]}
              >
                {filterOption}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Error Message - only show actual errors, not expected "no data" states */}
        {error && !error.includes('408') && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
          </View>
        )}

        {/* Proposals List */}
        {filteredProposals.length > 0 ? (
          <View style={styles.proposalsContainer}>
            {filteredProposals.map((proposal) => (
              <ProposalCard
                key={proposal.id}
                proposal={proposal}
                onDetails={() => handleProposalPress(proposal)}
                onVote={() => {
                  handleProposalPress(proposal);
                  handleVotePress();
                }}
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No proposals in this category</Text>
            <Text style={styles.emptySubtext}>Be the first to create one!</Text>
          </View>
        )}

        {/* Create Proposal Button */}
        <TouchableOpacity style={styles.createButton} onPress={handleNavigateToCreate}>
          <Text style={styles.createButtonText}>+ Create New Proposal</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Success Modal */}
      <ProposalSuccessModal
        visible={successModalVisible}
        playlistName={successProposalName}
        onClose={() => setSuccessModalVisible(false)}
        isDemoMode={demoMode}
      />

      {/* Voting Modal */}
      {selectedProposal && (
        <VotingModal
          visible={votingModalVisible}
          proposalTitle={selectedProposal.playlistName}
          onClose={() => setVotingModalVisible(false)}
          onVote={handleVoteSubmit}
          loading={loading}
        />
      )}

      {/* Selected Proposal Stats (if open) */}
      {selectedProposal && !votingModalVisible && (
        <View style={styles.detailsPanel}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setSelectedProposal(null)}
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>

          <Text style={styles.detailsTitle}>{selectedProposal.playlistName}</Text>

          {stats && (
            <GovernanceStats
              totalVotes={stats.voting.yes + stats.voting.no + stats.voting.abstain}
              approveVotes={stats.voting.yes}
              rejectVotes={stats.voting.no}
              abstainVotes={stats.voting.abstain}
              totalWeight={stats.voting.totalWeight}
            />
          )}

          <TouchableOpacity style={styles.voteButton} onPress={handleVotePress}>
            <Text style={styles.voteButtonText}>Cast Your Vote</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },

  scrollView: {
    flex: 1,
  },

  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },

  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
  },

  demoBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },

  demoBadgeText: {
    color: '#2E7D32',
    fontSize: 11,
    fontWeight: '700',
  },

  subtitle: {
    fontSize: 14,
    color: '#757575',
  },

  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },

  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },

  filterButtonActive: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3',
  },

  filterButtonText: {
    fontSize: 13,
    color: '#757575',
    fontWeight: '500',
  },

  filterButtonTextActive: {
    color: '#fff',
  },

  errorContainer: {
    marginHorizontal: 16,
    marginVertical: 8,
    backgroundColor: '#FFEBEE',
    borderRadius: 8,
    padding: 12,
  },

  errorText: {
    color: '#C62828',
    fontSize: 13,
  },

  proposalsContainer: {
    marginVertical: 8,
  },

  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },

  emptyText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '600',
  },

  emptySubtext: {
    fontSize: 12,
    color: '#9E9E9E',
    marginTop: 4,
  },

  createButton: {
    marginHorizontal: 16,
    marginVertical: 20,
    paddingVertical: 12,
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    alignItems: 'center',
  },

  createButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  detailsPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 32,
    maxHeight: '60%',
  },

  closeButton: {
    alignSelf: 'flex-end',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },

  closeButtonText: {
    fontSize: 24,
    color: '#757575',
  },

  detailsTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },

  voteButton: {
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: '#2196F3',
    borderRadius: 8,
    alignItems: 'center',
  },

  voteButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default PlaylistGovernanceScreen;
