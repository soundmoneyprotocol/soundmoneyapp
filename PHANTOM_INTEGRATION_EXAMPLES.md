# Phantom React Native SDK - Integration Examples

## Quick Integration Examples

### Example 1: Basic Phantom Wallet Connection in WalletConnectionModal

Add `PhantomWalletConnector` to your Phantom wallet option section:

```tsx
// In WalletConnectionModal.tsx

import { PhantomWalletConnector } from '../components/PhantomWalletConnector';

export const WalletConnectionModal: React.FC<WalletConnectionModalProps> = ({
  visible,
  onClose,
}) => {
  // ... existing code ...

  const renderConnectTab = () => (
    <ScrollView style={styles.tabContent}>
      {/* Phantom Wallet - using official SDK */}
      <View style={styles.walletSection}>
        <Text style={styles.sectionTitle}>Phantom Wallet</Text>
        <View style={styles.connectorContainer}>
          <PhantomWalletConnector
            onConnect={(address) => {
              console.log('Phantom connected:', address);
              // Refresh wallet list
              loadConnectedWallets();
              // Auto-show token operations
              setSelectedSolanaWalletAddress(address);
              setSolanaTokensModalVisible(true);
            }}
            onDisconnect={() => {
              console.log('Phantom disconnected');
              loadConnectedWallets();
            }}
          />
        </View>
      </View>

      {/* Other wallet options... */}
    </ScrollView>
  );

  // ... rest of component ...
};
```

---

### Example 2: Use Phantom Wallet in Custom Component

```tsx
// CustomWalletManager.tsx

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useAccounts } from '@phantom/react-native-sdk';
import { phantomWalletService } from '../services/phantomWalletService';
import { solanaTokenService } from '../services/solanaTokenService';

export const CustomWalletManager: React.FC = () => {
  const { accounts, isConnected } = useAccounts();
  const [balances, setBalances] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (isConnected && accounts && accounts.length > 0) {
      loadBalances();
    }
  }, [isConnected, accounts]);

  const loadBalances = async () => {
    try {
      setLoading(true);
      const address = accounts?.[0]?.address;
      if (!address) return;

      const tokenBalances = await solanaTokenService.getAllTokenBalances(address);
      setBalances(tokenBalances);
    } catch (error) {
      console.error('Failed to load balances:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isConnected || !accounts?.[0]) {
    return <Text>No wallet connected</Text>;
  }

  const address = accounts[0].address;

  return (
    <View>
      <Text>Connected: {address.substring(0, 12)}...</Text>

      {balances.map((token) => (
        <View key={token.symbol}>
          <Text>{token.symbol}: {token.amount}</Text>
        </View>
      ))}

      <TouchableOpacity
        onPress={() => phantomWalletService.disconnect()}
      >
        <Text>Disconnect</Text>
      </TouchableOpacity>
    </View>
  );
};
```

---

### Example 3: Sign a Transaction with Phantom

```tsx
// In a component using Phantom SDK hooks

import { useSignAndSendTransaction } from '@phantom/react-native-sdk';
import { solanaTokenService } from '../services/solanaTokenService';

export const SendTokenComponent: React.FC = () => {
  const { signAndSendTransaction } = useSignAndSendTransaction();
  const [loading, setLoading] = React.useState(false);

  const handleSendToken = async (toAddress: string, amount: number) => {
    try {
      setLoading(true);

      // Get wallet info
      const walletInfo = phantomWalletService.getWalletInfo();
      if (!walletInfo?.isConnected) {
        throw new Error('Wallet not connected');
      }

      // Create transaction (this would be a real transaction)
      // For now, just send via service
      const result = await solanaTokenService.sendSol(
        { publicKey: walletInfo.publicKey },
        toAddress,
        amount
      );

      console.log('Transaction sent:', result.signature);
      return result;
    } catch (error) {
      console.error('Failed to send token:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      {/* UI for token sending */}
    </View>
  );
};
```

---

### Example 4: Network Switching with Phantom

```tsx
// NetworkSwitcher.tsx

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { phantomWalletService, SolanaNetwork } from '../services/phantomWalletService';

export const NetworkSwitcher: React.FC = () => {
  const [currentNetwork, setCurrentNetwork] = React.useState<SolanaNetwork>('devnet');
  const [loading, setLoading] = React.useState(false);

  const handleSwitchNetwork = async (network: SolanaNetwork) => {
    try {
      setLoading(true);
      console.log(`Switching to ${network}...`);

      // Switch in Phantom service
      await phantomWalletService.switchNetwork(network);

      // Switch in token service RPC endpoint
      phantomWalletService.switchNetwork(network);

      setCurrentNetwork(network);
    } catch (error) {
      console.error('Failed to switch network:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      <Text>Current Network: {currentNetwork}</Text>

      {phantomWalletService.getAvailableNetworks().map((network) => (
        <TouchableOpacity
          key={network}
          onPress={() => handleSwitchNetwork(network)}
          disabled={loading || currentNetwork === network}
        >
          <Text>
            {network === currentNetwork ? '✓ ' : ''}
            {phantomWalletService.getNetworkDisplayName(network)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};
```

---

### Example 5: Listen to Connection Changes

```tsx
// WalletStatusMonitor.tsx

import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { phantomWalletService } from '../services/phantomWalletService';

export const WalletStatusMonitor: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [currentNetwork, setCurrentNetwork] = useState('devnet');

  useEffect(() => {
    // Subscribe to connection changes
    const unsubscribeConnection = phantomWalletService.onConnectionChange(
      (connected) => {
        setIsConnected(connected);
        console.log('Connection changed:', connected);
      }
    );

    // Subscribe to network changes
    const unsubscribeNetwork = phantomWalletService.onNetworkChange((network) => {
      setCurrentNetwork(network);
      console.log('Network changed:', network);
    });

    // Initial status
    const status = phantomWalletService.getConnectionStatus();
    setIsConnected(status.isConnected);
    setCurrentNetwork(status.network);

    // Cleanup
    return () => {
      unsubscribeConnection();
      unsubscribeNetwork();
    };
  }, []);

  return (
    <View>
      <Text>
        Status: {isConnected ? 'Connected' : 'Disconnected'}
      </Text>
      <Text>
        Network: {currentNetwork}
      </Text>
    </View>
  );
};
```

---

### Example 6: Full Wallet Integration Screen

```tsx
// WalletIntegrationScreen.tsx

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PhantomWalletConnector } from '../components/PhantomWalletConnector';
import { SolanaTokensModal } from '../components/SolanaTokensModal';
import { phantomWalletService } from '../services/phantomWalletService';
import { colors, spacing } from '../theme/colors';

export const WalletIntegrationScreen: React.FC = () => {
  const [walletInfo, setWalletInfo] = useState(phantomWalletService.getWalletInfo());
  const [showTokensModal, setShowTokensModal] = useState(false);
  const [showNetworkInfo, setShowNetworkInfo] = useState(false);

  useEffect(() => {
    // Listen for wallet changes
    const unsubscribe = phantomWalletService.onConnectionChange(() => {
      setWalletInfo(phantomWalletService.getWalletInfo());
    });

    return unsubscribe;
  }, []);

  const handleConnect = (address: string) => {
    setWalletInfo(phantomWalletService.getWalletInfo());
    Alert.alert('Connected', `Wallet connected: ${address.substring(0, 12)}...`);
  };

  const handleDisconnect = () => {
    setWalletInfo(null);
    Alert.alert('Disconnected', 'Wallet has been disconnected');
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Phantom Wallet Integration</Text>
      </View>

      {/* Connection Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Connection</Text>
        <PhantomWalletConnector
          onConnect={handleConnect}
          onDisconnect={handleDisconnect}
        />
      </View>

      {/* Wallet Info Section */}
      {walletInfo && (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Wallet Information</Text>
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Address:</Text>
                <Text style={styles.infoValue}>
                  {walletInfo.address.substring(0, 12)}...
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Network:</Text>
                <Text style={styles.infoValue}>
                  {phantomWalletService.getNetworkDisplayName(walletInfo.network)}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Status:</Text>
                <Text style={[styles.infoValue, styles.statusConnected]}>
                  {walletInfo.isConnected ? 'Connected' : 'Disconnected'}
                </Text>
              </View>
            </View>
          </View>

          {/* Token Operations Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Token Operations</Text>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setShowTokensModal(true)}
            >
              <Ionicons name="wallet" size={20} color={colors.background.primary} />
              <Text style={styles.actionButtonText}>Manage Tokens</Text>
            </TouchableOpacity>
          </View>

          {/* Network Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Network</Text>
            {phantomWalletService.getAvailableNetworks().map((network) => (
              <TouchableOpacity
                key={network}
                style={[
                  styles.networkButton,
                  walletInfo.network === network && styles.activeNetworkButton,
                ]}
                onPress={async () => {
                  try {
                    await phantomWalletService.switchNetwork(network);
                    setWalletInfo(phantomWalletService.getWalletInfo());
                  } catch (error) {
                    Alert.alert('Error', 'Failed to switch network');
                  }
                }}
              >
                <Ionicons
                  name={walletInfo.network === network ? 'checkmark-circle' : 'circle-outline'}
                  size={20}
                  color={colors.brand.accent}
                />
                <Text style={styles.networkButtonText}>
                  {phantomWalletService.getNetworkDisplayName(network)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      {/* Tokens Modal */}
      <SolanaTokensModal
        visible={showTokensModal}
        onClose={() => setShowTokensModal(false)}
        walletAddress={walletInfo?.address}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  header: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text.primary,
  },
  section: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  infoCard: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  infoLabel: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
  },
  statusConnected: {
    color: '#10B981',
  },
  actionButton: {
    backgroundColor: colors.brand.accent,
    borderRadius: 12,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.background.primary,
  },
  networkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  activeNetworkButton: {
    borderColor: colors.brand.accent,
    backgroundColor: colors.background.secondary,
  },
  networkButtonText: {
    marginLeft: spacing.md,
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
  },
});
```

---

## Key Concepts Recap

### Using Phantom SDK Hooks (In React Components)
```tsx
import { useModal, useAccounts, useConnect } from '@phantom/react-native-sdk';

export const MyComponent = () => {
  const modal = useModal();           // Open modal
  const { accounts } = useAccounts(); // Get wallet addresses
  const { connect } = useConnect();   // Manual connect
};
```

### Using PhantomWalletService (Anywhere in Code)
```tsx
import { phantomWalletService } from '../services/phantomWalletService';

// Non-React code can use service methods
const walletInfo = phantomWalletService.getWalletInfo();
const network = phantomWalletService.getCurrentNetwork();
await phantomWalletService.switchNetwork('mainnet-beta');
```

### Combining Both Approaches
```tsx
// Component handles UI with hooks
export const MyComponent = () => {
  const { accounts } = useAccounts();

  // Service syncs hook data
  useEffect(() => {
    if (accounts && accounts[0]) {
      phantomWalletService.setConnectedWallet(accounts[0].address);
    }
  }, [accounts]);

  // Service can be used everywhere
  const network = phantomWalletService.getCurrentNetwork();
};
```

---

## Testing Checklist

Before deploying, verify:

- [ ] PhantomWalletConnector renders without errors
- [ ] Modal opens when "Connect Phantom" is clicked
- [ ] Can select Google/Apple OAuth
- [ ] Wallet address displays correctly
- [ ] SolanaTokensModal opens with wallet address
- [ ] Balances load from Solana RPC
- [ ] Network switching works
- [ ] Disconnect button works
- [ ] Event listeners fire properly
- [ ] Console shows proper logging

---

**Ready to integrate!** 🚀

Start with Example 1 for the WalletConnectionModal integration, then progressively add more features from the other examples.
