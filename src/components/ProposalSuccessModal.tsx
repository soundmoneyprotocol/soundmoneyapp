/**
 * Proposal Success Modal
 * Displays success message after creating a proposal
 */

import React, { useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Animated,
} from 'react-native';

interface ProposalSuccessModalProps {
  visible: boolean;
  playlistName: string;
  onClose: () => void;
  isDemoMode?: boolean;
}

export const ProposalSuccessModal: React.FC<ProposalSuccessModalProps> = ({
  visible,
  playlistName,
  onClose,
  isDemoMode = false,
}) => {
  const [scaleAnim] = React.useState(new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
      }).start();

      // Auto-close after 5 seconds
      const timer = setTimeout(onClose, 5000);
      return () => clearTimeout(timer);
    } else {
      scaleAnim.setValue(0);
    }
  }, [visible, scaleAnim, onClose]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.overlay}>
          <Animated.View
            style={[
              styles.modalContent,
              {
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            {/* Success Icon */}
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>✓</Text>
            </View>

            {/* Title */}
            <Text style={styles.title}>Proposal Created!</Text>

            {/* Subtitle with playlist name */}
            <Text style={styles.subtitle}>
              "{playlistName}" is now open for voting
            </Text>

            {/* Demo Mode Badge */}
            {isDemoMode && (
              <View style={styles.demoBadge}>
                <Text style={styles.demoBadgeText}>🎬 Demo Mode</Text>
              </View>
            )}

            {/* Details */}
            <View style={styles.detailsContainer}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Status:</Text>
                <Text style={styles.detailValue}>Voting</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Duration:</Text>
                <Text style={styles.detailValue}>48 hours</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Starting votes:</Text>
                <Text style={styles.detailValue}>0</Text>
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={onClose}
              >
                <Text style={styles.primaryButtonText}>View Proposal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={onClose}
              >
                <Text style={styles.secondaryButtonText}>Back to List</Text>
              </TouchableOpacity>
            </View>

            {/* Footer message */}
            <Text style={styles.footerText}>
              Community members can now vote on your proposal
            </Text>
          </Animated.View>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },

  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 32,
    width: '85%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },

  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },

  icon: {
    fontSize: 48,
    fontWeight: '700',
    color: '#fff',
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 16,
    color: '#757575',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 22,
  },

  demoBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },

  demoBadgeText: {
    color: '#2E7D32',
    fontSize: 12,
    fontWeight: '600',
  },

  detailsContainer: {
    width: '100%',
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },

  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  detailRow_last: {
    marginBottom: 0,
  },

  detailLabel: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '500',
  },

  detailValue: {
    fontSize: 14,
    color: '#1a1a1a',
    fontWeight: '700',
  },

  buttonContainer: {
    width: '100%',
    gap: 12,
    marginBottom: 16,
  },

  primaryButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },

  secondaryButton: {
    backgroundColor: '#E8E8E8',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryButtonText: {
    color: '#1a1a1a',
    fontSize: 16,
    fontWeight: '600',
  },

  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default ProposalSuccessModal;
