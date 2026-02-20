/**
 * Phantom Wallet Connector Component
 * Provides React component integration with official @phantom/react-native-sdk
 * Handles wallet connection via Phantom's built-in modal
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  useModal,
  useAccounts,
  useConnect,
} from '@phantom/react-native-sdk';
import { colors, spacing } from '../theme/colors';
import { phantomWalletService } from '../services/phantomWalletService';

interface PhantomWalletConnectorProps {
  onConnect?: (address: string) => void;
  onDisconnect?: () => void;
}

export const PhantomWalletConnector: React.FC<PhantomWalletConnectorProps> = ({
  onConnect,
  onDisconnect,
}) => {
  const modal = useModal();
  const { accounts } = useAccounts();
  const { connect: phantomConnect } = useConnect();

  const isConnected = accounts && accounts.length > 0;
  const walletAddress = accounts?.[0]?.address || null;

  React.useEffect(() => {
    // When wallet is connected via Phantom SDK, update our service
    if (isConnected && walletAddress) {
      console.log(`🔗 Phantom connected: ${walletAddress.substring(0, 12)}...`);
      phantomWalletService.setConnectedWallet(walletAddress);
      onConnect?.(walletAddress);
    } else if (!isConnected) {
      phantomWalletService.disconnect();
      onDisconnect?.();
    }
  }, [isConnected, walletAddress, onConnect, onDisconnect]);

  const handleConnect = async () => {
    try {
      console.log('🔗 Opening Phantom connection modal...');
      // Open the built-in Phantom connection modal
      modal.open();
    } catch (error) {
      console.error('Failed to open Phantom modal:', error);
      Alert.alert('Error', 'Failed to open Phantom wallet');
    }
  };

  const handleDisconnect = async () => {
    try {
      console.log('👋 Disconnecting Phantom wallet...');
      await phantomWalletService.disconnect();
      onDisconnect?.();
    } catch (error) {
      console.error('Failed to disconnect:', error);
      Alert.alert('Error', 'Failed to disconnect wallet');
    }
  };

  if (isConnected && walletAddress) {
    return (
      <View style={styles.container}>
        <View style={styles.connectedCard}>
          <View style={styles.connectedHeader}>
            <View style={styles.statusIndicator} />
            <View style={styles.connectedInfo}>
              <Text style={styles.connectedLabel}>Connected to Phantom</Text>
              <Text style={styles.connectedAddress}>
                {walletAddress.substring(0, 8)}...{walletAddress.substring(walletAddress.length - 8)}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.disconnectButton}
            onPress={handleDisconnect}
          >
            <Ionicons name="close-circle-outline" size={18} color={colors.error} />
            <Text style={styles.disconnectButtonText}>Disconnect</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.connectButton} onPress={handleConnect}>
        <Ionicons name="wallet" size={20} color={colors.background.primary} />
        <Text style={styles.connectButtonText}>Connect Phantom Wallet</Text>
      </TouchableOpacity>

      <Text style={styles.infoText}>
        Connect your Phantom wallet to view balances and send tokens
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  connectButton: {
    backgroundColor: colors.brand.accent,
    borderRadius: 12,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  connectButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.background.primary,
  },
  infoText: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  connectedCard: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  connectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
    marginRight: spacing.md,
  },
  connectedInfo: {
    flex: 1,
  },
  connectedLabel: {
    fontSize: 12,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  connectedAddress: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.brand.accent,
    fontFamily: 'monospace',
  },
  disconnectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
    paddingTop: spacing.md,
  },
  disconnectButtonText: {
    fontSize: 14,
    color: colors.error,
    fontWeight: '500',
  },
});
