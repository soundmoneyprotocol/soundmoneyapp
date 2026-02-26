/**
 * Governance UI Components
 * Reusable components for playlist governance interface
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { usePlaylistGovernance, PlaylistProposal, OnChainProposal } from '../hooks/usePlaylistGovernance';

// ============================================
// Proposal Card Component
// ============================================

interface ProposalCardProps {
  proposal: PlaylistProposal;
  onVote?: () => void;
  onDetails?: () => void;
}

export const ProposalCard: React.FC<ProposalCardProps> = ({ proposal, onVote, onDetails }) => {
  const getStateColor = (state: string) => {
    switch (state) {
      case 'Voting':
        return '#4CAF50';
      case 'Approved':
        return '#2196F3';
      case 'Rejected':
        return '#F44336';
      case 'Executed':
        return '#9C27B0';
      default:
        return '#757575';
    }
  };

  const timeRemaining = Math.max(0, proposal.votingDeadline - Math.floor(Date.now() / 1000));
  const hoursRemaining = Math.floor(timeRemaining / 3600);
  const minutesRemaining = Math.floor((timeRemaining % 3600) / 60);

  return (
    <TouchableOpacity style={styles.proposalCard} onPress={onDetails}>
      <View style={styles.proposalHeader}>
        <Text style={styles.proposalTitle}>{proposal.playlistName}</Text>
        <View
          style={[
            styles.proposalBadge,
            { backgroundColor: getStateColor(proposal.state) },
          ]}
        >
          <Text style={styles.proposalBadgeText}>{proposal.state}</Text>
        </View>
      </View>

      <Text style={styles.proposalProposer}>By {proposal.proposer}</Text>

      <View style={styles.votingStats}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Approve</Text>
          <Text style={styles.statValue}>{proposal.approveVotes}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Reject</Text>
          <Text style={styles.statValue}>{proposal.rejectVotes}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Total</Text>
          <Text style={styles.statValue}>{proposal.totalVotes}</Text>
        </View>
      </View>

      {proposal.state === 'Voting' && (
        <View style={styles.timeRemaining}>
          <Text style={styles.timeText}>
            ⏱️ {hoursRemaining}h {minutesRemaining}m remaining
          </Text>
        </View>
      )}

      <TouchableOpacity style={styles.voteButton} onPress={onVote}>
        <Text style={styles.voteButtonText}>Vote Now</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

// ============================================
// Voting Modal Component
// ============================================

interface VotingModalProps {
  visible: boolean;
  proposalTitle: string;
  onClose: () => void;
  onVote: (choice: 'approve' | 'reject' | 'abstain') => Promise<void>;
  loading: boolean;
}

export const VotingModal: React.FC<VotingModalProps> = ({
  visible,
  proposalTitle,
  onClose,
  onVote,
  loading,
}) => {
  const [selectedChoice, setSelectedChoice] = useState<'approve' | 'reject' | 'abstain' | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);

  const handleVote = async () => {
    if (!selectedChoice) {
      Alert.alert('Error', 'Please select a vote');
      return;
    }

    setSubmitting(true);
    try {
      await onVote(selectedChoice);
      Alert.alert('Success', 'Vote submitted successfully!');
      onClose();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to submit vote');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Vote on Proposal</Text>
          <Text style={styles.modalSubtitle}>{proposalTitle}</Text>

          <View style={styles.voteOptions}>
            <VoteOption
              label="Approve"
              description="Support this proposal"
              selected={selectedChoice === 'approve'}
              onPress={() => setSelectedChoice('approve')}
              color="#4CAF50"
            />
            <VoteOption
              label="Reject"
              description="Oppose this proposal"
              selected={selectedChoice === 'reject'}
              onPress={() => setSelectedChoice('reject')}
              color="#F44336"
            />
            <VoteOption
              label="Abstain"
              description="No opinion"
              selected={selectedChoice === 'abstain'}
              onPress={() => setSelectedChoice('abstain')}
              color="#FFC107"
            />
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton]}
              onPress={onClose}
              disabled={submitting}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.modalButton,
                styles.submitButton,
                (!selectedChoice || submitting) && styles.disabledButton,
              ]}
              onPress={handleVote}
              disabled={!selectedChoice || submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitButtonText}>Submit Vote</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

interface VoteOptionProps {
  label: string;
  description: string;
  selected: boolean;
  onPress: () => void;
  color: string;
}

const VoteOption: React.FC<VoteOptionProps> = ({
  label,
  description,
  selected,
  onPress,
  color,
}) => (
  <TouchableOpacity
    style={[styles.voteOption, selected && styles.voteOptionSelected]}
    onPress={onPress}
  >
    <View style={[styles.voteOptionDot, { backgroundColor: color }]} />
    <View style={styles.voteOptionText}>
      <Text style={styles.voteOptionLabel}>{label}</Text>
      <Text style={styles.voteOptionDescription}>{description}</Text>
    </View>
    {selected && <Text style={styles.checkmark}>✓</Text>}
  </TouchableOpacity>
);

// ============================================
// Governance Stats Component
// ============================================

interface GovernanceStatsProps {
  totalVotes: number;
  approveVotes: number;
  rejectVotes: number;
  abstainVotes: number;
  totalWeight: number;
}

export const GovernanceStats: React.FC<GovernanceStatsProps> = ({
  totalVotes,
  approveVotes,
  rejectVotes,
  abstainVotes,
  totalWeight,
}) => {
  const approvalPercentage = totalWeight > 0 ? Math.round((approveVotes / totalWeight) * 100) : 0;

  return (
    <View style={styles.statsContainer}>
      <Text style={styles.statsTitle}>Voting Results</Text>

      <View style={styles.voteProgressBar}>
        <View
          style={[
            styles.progressSegment,
            {
              flex: approveVotes,
              backgroundColor: '#4CAF50',
            },
          ]}
        />
        <View
          style={[
            styles.progressSegment,
            {
              flex: rejectVotes,
              backgroundColor: '#F44336',
            },
          ]}
        />
        <View
          style={[
            styles.progressSegment,
            {
              flex: abstainVotes,
              backgroundColor: '#FFC107',
            },
          ]}
        />
      </View>

      <View style={styles.voteBreakdown}>
        <StatItem
          label="Approve"
          value={approveVotes}
          percentage={approvalPercentage}
          color="#4CAF50"
        />
        <StatItem
          label="Reject"
          value={rejectVotes}
          percentage={totalWeight > 0 ? Math.round((rejectVotes / totalWeight) * 100) : 0}
          color="#F44336"
        />
        <StatItem
          label="Abstain"
          value={abstainVotes}
          percentage={totalWeight > 0 ? Math.round((abstainVotes / totalWeight) * 100) : 0}
          color="#FFC107"
        />
      </View>

      <View style={styles.votesSummary}>
        <Text style={styles.summaryText}>Total Votes: {totalVotes}</Text>
        <Text style={styles.summaryText}>Total Weight: {totalWeight.toFixed(1)}</Text>
      </View>
    </View>
  );
};

interface StatItemProps {
  label: string;
  value: number;
  percentage: number;
  color: string;
}

const StatItem: React.FC<StatItemProps> = ({ label, value, percentage, color }) => (
  <View style={styles.statItemContainer}>
    <View style={[styles.colorDot, { backgroundColor: color }]} />
    <View style={styles.statItemContent}>
      <Text style={styles.statItemLabel}>{label}</Text>
      <Text style={styles.statItemValue}>
        {value} votes ({percentage}%)
      </Text>
    </View>
  </View>
);

// ============================================
// Voting Power Badge Component
// ============================================

interface VotingPowerBadgeProps {
  baseVotes: number;
  tokenMultiplier: number;
  totalVotingPower: number;
}

export const VotingPowerBadge: React.FC<VotingPowerBadgeProps> = ({
  baseVotes,
  tokenMultiplier,
  totalVotingPower,
}) => (
  <View style={styles.votingPowerBadge}>
    <Text style={styles.votingPowerLabel}>Your Voting Power</Text>
    <Text style={styles.votingPowerValue}>{totalVotingPower.toFixed(1)}x</Text>
    <View style={styles.votingPowerBreakdown}>
      <Text style={styles.breakdownText}>Base: {baseVotes}x</Text>
      <Text style={styles.breakdownText}>Token: +{tokenMultiplier.toFixed(2)}x</Text>
    </View>
  </View>
);

// ============================================
// Create Proposal Form Component
// ============================================

interface CreateProposalFormProps {
  onSubmit: (config: any) => Promise<void>;
  loading: boolean;
}

export const CreateProposalForm: React.FC<CreateProposalFormProps> = ({ onSubmit, loading }) => {
  const [playlistName, setPlaylistName] = useState('');
  const [description, setDescription] = useState('');
  const [votingHours, setVotingHours] = useState('24');
  const [payolaEnabled, setPayolaEnabled] = useState(false);

  const handleSubmit = async () => {
    if (!playlistName.trim()) {
      Alert.alert('Error', 'Please enter a playlist name');
      return;
    }

    try {
      await onSubmit({
        playlistName,
        description,
        votingPeriodHours: parseInt(votingHours),
        payolaEnabled,
      });
      setPlaylistName('');
      setDescription('');
      setVotingHours('24');
      setPayolaEnabled(false);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to create proposal');
    }
  };

  return (
    <ScrollView style={styles.formContainer}>
      <Text style={styles.formTitle}>Create New Playlist Proposal</Text>

      <View style={styles.formGroup}>
        <Text style={styles.formLabel}>Playlist Name *</Text>
        <TextInput
          style={styles.formInput}
          placeholder="e.g., House Beats Weekly"
          value={playlistName}
          onChangeText={setPlaylistName}
          editable={!loading}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.formLabel}>Description</Text>
        <TextInput
          style={[styles.formInput, styles.formTextArea]}
          placeholder="Tell us about this playlist..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          editable={!loading}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.formLabel}>Voting Period (hours)</Text>
        <TextInput
          style={styles.formInput}
          placeholder="24"
          value={votingHours}
          onChangeText={setVotingHours}
          keyboardType="number-pad"
          editable={!loading}
        />
      </View>

      <TouchableOpacity
        style={[styles.checkboxContainer, payolaEnabled && styles.checkboxChecked]}
        onPress={() => setPayolaEnabled(!payolaEnabled)}
        disabled={loading}
      >
        <View style={[styles.checkbox, payolaEnabled && styles.checkboxInner]} />
        <Text style={styles.checkboxLabel}>Enable Payola (artists can pay for inclusion)</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.submitButton, loading && styles.disabledButton]}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitButtonText}>Create Proposal</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

// ============================================
// Styles
// ============================================

const styles = StyleSheet.create({
  // Proposal Card
  proposalCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },

  proposalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },

  proposalTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },

  proposalBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
  },

  proposalBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },

  proposalProposer: {
    fontSize: 13,
    color: '#757575',
    marginBottom: 12,
  },

  votingStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E0E0E0',
  },

  statItem: {
    alignItems: 'center',
  },

  statLabel: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },

  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#212121',
  },

  timeRemaining: {
    backgroundColor: '#FFF3E0',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginVertical: 8,
  },

  timeText: {
    fontSize: 12,
    color: '#E65100',
    fontWeight: '600',
  },

  voteButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },

  voteButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },

  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },

  modalSubtitle: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 20,
  },

  voteOptions: {
    marginVertical: 16,
  },

  voteOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginVertical: 8,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 10,
  },

  voteOptionSelected: {
    borderColor: '#2196F3',
    backgroundColor: '#F5F7FB',
  },

  voteOptionDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },

  voteOptionText: {
    flex: 1,
  },

  voteOptionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },

  voteOptionDescription: {
    fontSize: 12,
    color: '#757575',
  },

  checkmark: {
    fontSize: 20,
    color: '#4CAF50',
    marginLeft: 8,
  },

  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },

  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },

  cancelButton: {
    borderWidth: 2,
    borderColor: '#757575',
  },

  cancelButtonText: {
    color: '#757575',
    fontSize: 14,
    fontWeight: '600',
  },

  submitButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },

  submitButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  disabledButton: {
    opacity: 0.6,
  },

  // Stats
  statsContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 16,
  },

  statsTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },

  voteProgressBar: {
    height: 20,
    backgroundColor: '#E0E0E0',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 16,
    flexDirection: 'row',
  },

  progressSegment: {
    height: '100%',
  },

  voteBreakdown: {
    gap: 8,
  },

  statItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },

  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },

  statItemContent: {
    flex: 1,
  },

  statItemLabel: {
    fontSize: 13,
    fontWeight: '600',
  },

  statItemValue: {
    fontSize: 12,
    color: '#757575',
    marginTop: 2,
  },

  votesSummary: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    gap: 4,
  },

  summaryText: {
    fontSize: 12,
    color: '#757575',
  },

  // Voting Power Badge
  votingPowerBadge: {
    backgroundColor: '#F3E5F5',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginVertical: 12,
  },

  votingPowerLabel: {
    fontSize: 12,
    color: '#7B1FA2',
    marginBottom: 4,
  },

  votingPowerValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#7B1FA2',
    marginBottom: 8,
  },

  votingPowerBreakdown: {
    flexDirection: 'row',
    gap: 16,
  },

  breakdownText: {
    fontSize: 12,
    color: '#7B1FA2',
  },

  // Form
  formContainer: {
    padding: 16,
  },

  formTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },

  formGroup: {
    marginBottom: 16,
  },

  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },

  formInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },

  formTextArea: {
    textAlignVertical: 'top',
  },

  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 16,
  },

  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#757575',
    borderRadius: 4,
    marginRight: 12,
  },

  checkboxChecked: {
    backgroundColor: '#2196F3',
  },

  checkboxInner: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3',
  },

  checkboxLabel: {
    fontSize: 14,
    flex: 1,
  },
});
