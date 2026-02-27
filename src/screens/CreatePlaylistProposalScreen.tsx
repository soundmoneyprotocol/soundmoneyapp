/**
 * Create Playlist Proposal Screen
 * Screen for creating new playlist governance proposals
 */

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  TextInput,
  Switch,
} from 'react-native';
import { usePlaylistGovernance } from '../hooks/usePlaylistGovernance';

interface CreatePlaylistProposalScreenProps {
  navigation: any;
}

export const CreatePlaylistProposalScreen: React.FC<CreatePlaylistProposalScreenProps> = ({
  navigation,
}) => {
  const { createProposal, initializeRealm, loading, demoMode } = usePlaylistGovernance();

  const [step, setStep] = useState<'basic' | 'governance' | 'confirm'>('basic');
  const [formData, setFormData] = useState({
    playlistName: '',
    description: '',
    votingPeriodHours: '24',
    minVoteThreshold: '5',
    payolaEnabled: false,
    curatorOverride: true,
    autoRanking: true,
  });

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNextStep = () => {
    if (step === 'basic') {
      if (!formData.playlistName.trim()) {
        Alert.alert('Error', 'Please enter a playlist name');
        return;
      }
      setStep('governance');
    } else if (step === 'governance') {
      setStep('confirm');
    }
  };

  const handlePreviousStep = () => {
    if (step === 'governance') {
      setStep('basic');
    } else if (step === 'confirm') {
      setStep('governance');
    }
  };

  const handleCreateProposal = async () => {
    try {
      await createProposal({
        playlistName: formData.playlistName,
        description: formData.description,
        votingPeriodHours: parseInt(formData.votingPeriodHours),
        minVoteThreshold: parseInt(formData.minVoteThreshold),
        payolaEnabled: formData.payolaEnabled,
        curatorOverride: formData.curatorOverride,
        autoRanking: formData.autoRanking,
      });

      // Navigate back and pass the proposal details
      navigation.navigate('PlaylistGovernance', {
        proposalCreated: true,
        proposalName: formData.playlistName,
      });
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to create proposal');
    }
  };

  const getProgressPercentage = () => {
    if (step === 'basic') return 33;
    if (step === 'governance') return 66;
    return 100;
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View
          style={[
            styles.progressBar,
            { width: `${getProgressPercentage()}%` },
          ]}
        />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Demo Mode Indicator */}
        {demoMode && (
          <View style={styles.demoBanner}>
            <Text style={styles.demoBannerText}>
              🎬 Demo Mode - This proposal will be simulated
            </Text>
          </View>
        )}

        {/* Step Indicator */}
        <View style={styles.stepIndicator}>
          <StepDot active={step === 'basic' || step === 'governance' || step === 'confirm'} number={1} label="Basic Info" />
          <View style={styles.stepLine} />
          <StepDot active={step === 'governance' || step === 'confirm'} number={2} label="Governance" />
          <View style={styles.stepLine} />
          <StepDot active={step === 'confirm'} number={3} label="Confirm" />
        </View>

        {/* Basic Info Step */}
        {step === 'basic' && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Create New Playlist</Text>
            <Text style={styles.stepDescription}>
              Start by providing basic information about your playlist
            </Text>

            <View style={styles.formGroup}>
              <Label>Playlist Name *</Label>
              <TextInput
                style={styles.input}
                placeholder="e.g., House Beats Weekly"
                value={formData.playlistName}
                onChangeText={(value) => handleInputChange('playlistName', value)}
                editable={!loading}
              />
              <HelperText>
                This will be the name of your governed playlist
              </HelperText>
            </View>

            <View style={styles.formGroup}>
              <Label>Description</Label>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Tell us about this playlist..."
                value={formData.description}
                onChangeText={(value) => handleInputChange('description', value)}
                multiline
                numberOfLines={4}
                editable={!loading}
              />
              <HelperText>
                Describe the theme and purpose of your playlist
              </HelperText>
            </View>
          </View>
        )}

        {/* Governance Settings Step */}
        {step === 'governance' && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Governance Settings</Text>
            <Text style={styles.stepDescription}>
              Configure how community voting will work
            </Text>

            <View style={styles.formGroup}>
              <Label>Voting Period (hours)</Label>
              <TextInput
                style={styles.input}
                placeholder="24"
                value={formData.votingPeriodHours}
                onChangeText={(value) => handleInputChange('votingPeriodHours', value)}
                keyboardType="number-pad"
                editable={!loading}
              />
              <HelperText>
                How long proposals will be open for voting
              </HelperText>
            </View>

            <View style={styles.formGroup}>
              <Label>Minimum Vote Threshold</Label>
              <TextInput
                style={styles.input}
                placeholder="5"
                value={formData.minVoteThreshold}
                onChangeText={(value) => handleInputChange('minVoteThreshold', value)}
                keyboardType="number-pad"
                editable={!loading}
              />
              <HelperText>
                Minimum votes needed for a proposal to be considered
              </HelperText>
            </View>

            <OptionToggle
              label="Enable Payola"
              description="Allow artists to pay for track inclusion"
              value={formData.payolaEnabled}
              onValueChange={(value) => handleInputChange('payolaEnabled', value)}
            />

            <OptionToggle
              label="Curator Override"
              description="Allow curator to override voting decisions"
              value={formData.curatorOverride}
              onValueChange={(value) => handleInputChange('curatorOverride', value)}
            />

            <OptionToggle
              label="Auto-Ranking"
              description="Automatically rank tracks by engagement"
              value={formData.autoRanking}
              onValueChange={(value) => handleInputChange('autoRanking', value)}
            />
          </View>
        )}

        {/* Confirmation Step */}
        {step === 'confirm' && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Review & Create</Text>
            <Text style={styles.stepDescription}>
              Confirm your playlist proposal details
            </Text>

            <View style={styles.summaryCard}>
              <SummaryItem label="Playlist Name" value={formData.playlistName} />
              <Divider />
              <SummaryItem label="Description" value={formData.description || 'Not provided'} />
              <Divider />
              <SummaryItem label="Voting Period" value={`${formData.votingPeriodHours} hours`} />
              <Divider />
              <SummaryItem label="Min Votes" value={formData.minVoteThreshold} />
              <Divider />
              <SummaryItem label="Payola Enabled" value={formData.payolaEnabled ? 'Yes' : 'No'} />
              <Divider />
              <SummaryItem label="Curator Override" value={formData.curatorOverride ? 'Yes' : 'No'} />
              <Divider />
              <SummaryItem label="Auto-Ranking" value={formData.autoRanking ? 'Yes' : 'No'} />
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoTitle}>📋 What happens next?</Text>
              <Text style={styles.infoText}>
                {demoMode
                  ? 'Your proposal will be simulated and you\'ll see it in the governance list immediately.'
                  : 'Your proposal will be created on the Solana blockchain. Community members with BEZY tokens will be able to vote on playlists and track inclusion.'}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Navigation Buttons */}
      <View style={styles.navigationContainer}>
        {step !== 'basic' && (
          <TouchableOpacity
            style={styles.button}
            onPress={handlePreviousStep}
            disabled={loading}
          >
            <Text style={styles.buttonText}>← Back</Text>
          </TouchableOpacity>
        )}

        {step !== 'confirm' && (
          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={handleNextStep}
            disabled={loading}
          >
            <Text style={styles.primaryButtonText}>Next →</Text>
          </TouchableOpacity>
        )}

        {step === 'confirm' && (
          <TouchableOpacity
            style={[styles.button, styles.successButton]}
            onPress={handleCreateProposal}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.successButtonText}>✓ Create Proposal</Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
};

// ============================================
// Helper Components
// ============================================

interface StepDotProps {
  active: boolean;
  number: number;
  label: string;
}

const StepDot: React.FC<StepDotProps> = ({ active, number, label }) => (
  <View style={styles.stepDot}>
    <View
      style={[
        styles.stepDotCircle,
        { backgroundColor: active ? '#2196F3' : '#E0E0E0' },
      ]}
    >
      <Text style={styles.stepDotText}>{number}</Text>
    </View>
    <Text style={[styles.stepDotLabel, { color: active ? '#2196F3' : '#757575' }]}>
      {label}
    </Text>
  </View>
);

const Label: React.FC<{ children: string }> = ({ children }) => (
  <Text style={styles.label}>{children}</Text>
);

const HelperText: React.FC<{ children: string }> = ({ children }) => (
  <Text style={styles.helperText}>{children}</Text>
);

interface OptionToggleProps {
  label: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

const OptionToggle: React.FC<OptionToggleProps> = ({ label, description, value, onValueChange }) => (
  <View style={styles.toggleOption}>
    <View style={styles.toggleContent}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Text style={styles.toggleDescription}>{description}</Text>
    </View>
    <Switch value={value} onValueChange={onValueChange} />
  </View>
);

interface SummaryItemProps {
  label: string;
  value: string;
}

const SummaryItem: React.FC<SummaryItemProps> = ({ label, value }) => (
  <View style={styles.summaryItem}>
    <Text style={styles.summaryLabel}>{label}</Text>
    <Text style={styles.summaryValue}>{value}</Text>
  </View>
);

const Divider: React.FC = () => <View style={styles.divider} />;

// ============================================
// Styles
// ============================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },

  progressContainer: {
    height: 4,
    backgroundColor: '#E0E0E0',
    overflow: 'hidden',
  },

  progressBar: {
    height: '100%',
    backgroundColor: '#2196F3',
    transition: 'width 0.3s ease',
  },

  content: {
    flex: 1,
    padding: 16,
  },

  demoBanner: {
    backgroundColor: '#E8F5E9',
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 6,
    marginBottom: 16,
  },

  demoBannerText: {
    color: '#2E7D32',
    fontSize: 13,
    fontWeight: '600',
  },

  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 32,
  },

  stepDot: {
    alignItems: 'center',
  },

  stepDotCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },

  stepDotText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },

  stepDotLabel: {
    fontSize: 11,
    fontWeight: '500',
  },

  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 8,
  },

  stepContent: {
    marginBottom: 32,
  },

  stepTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },

  stepDescription: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 24,
  },

  formGroup: {
    marginBottom: 24,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },

  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#fff',
  },

  textArea: {
    textAlignVertical: 'top',
  },

  helperText: {
    fontSize: 12,
    color: '#757575',
    marginTop: 6,
  },

  toggleOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 12,
  },

  toggleContent: {
    flex: 1,
  },

  toggleLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },

  toggleDescription: {
    fontSize: 12,
    color: '#757575',
  },

  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },

  summaryItem: {
    marginVertical: 8,
  },

  summaryLabel: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },

  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
  },

  divider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 12,
  },

  infoBox: {
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },

  infoTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },

  infoText: {
    fontSize: 12,
    color: '#2E7D32',
    lineHeight: 18,
  },

  navigationContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },

  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    alignItems: 'center',
  },

  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#757575',
  },

  primaryButton: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3',
  },

  primaryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  successButton: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },

  successButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default CreatePlaylistProposalScreen;
