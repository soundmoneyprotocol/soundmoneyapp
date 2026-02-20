/**
 * Wallet Connection Modal
 * Comprehensive interface for connecting Privy (Ethereum/Solana auto-create), Kepler (Cosmos/Saga), and Phantom (Solana) wallets
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import {
  walletManagementService,
  ConnectedWallet,
  WalletType,
  SupportedChain,
  WalletBalance,
} from '../services/walletManagementService';
import { SolanaTokensModal } from './SolanaTokensModal';
import { solanaTokenService } from '../services/solanaTokenService';

interface WalletConnectionModalProps {
  visible: boolean;
  onClose: () => void;
}

type TabType = 'connect' | 'wallets' | 'settings';

interface WalletOption {
  id: string;
  name: string;
  description: string;
  icon: string;
  chains: SupportedChain[];
  type: WalletType;
  recommended?: boolean;
}

export const WalletConnectionModal: React.FC<WalletConnectionModalProps> = ({
  visible,
  onClose,
}) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('connect');
  const [connectedWallets, setConnectedWallets] = useState<ConnectedWallet[]>([]);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [selectedWallet, setSelectedWallet] = useState<string | null>(null);
  const [walletBalances, setWalletBalances] = useState<Map<string, WalletBalance>>(new Map());
  const [solanaTokensModalVisible, setSolanaTokensModalVisible] = useState(false);
  const [selectedSolanaWalletAddress, setSelectedSolanaWalletAddress] = useState<string | undefined>();
  const [solanaTokenBalances, setSolanaTokenBalances] = useState<Map<string, any>>(new Map());

  const walletOptions: WalletOption[] = [
    {
      id: 'privy',
      name: 'Privy Wallet',
      description: 'Passwordless embedded wallet with automatic Ethereum & Solana creation',
      icon: '🔐',
      chains: [SupportedChain.ETHEREUM, SupportedChain.SOLANA],
      type: WalletType.PRIVY_EMBEDDED,
      recommended: true,
    },
    {
      id: 'kepler',
      name: 'Kepler Wallet',
      description: 'Connect your Kepler wallet for Cosmos ecosystem',
      icon: '🌌',
      chains: [SupportedChain.COSMOS, SupportedChain.SAGA],
      type: WalletType.KEPLER,
    },
    {
      id: 'phantom',
      name: 'Phantom Wallet',
      description: 'Connect your Phantom wallet for Solana',
      icon: '👻',
      chains: [SupportedChain.SOLANA],
      type: WalletType.PHANTOM,
    },
  ];

  useEffect(() => {
    if (visible) {
      loadConnectedWallets();
    }
  }, [visible]);

  const loadConnectedWallets = async () => {
    try {
      setLoading(true);
      const wallets = await walletManagementService.getWallets();
      setConnectedWallets(wallets);

      // Load balances for connected wallets
      const balances = new Map();
      const solanaBalances = new Map();

      for (const wallet of wallets) {
        const balance = await walletManagementService.getWalletBalance(wallet.id);
        if (balance) {
          balances.set(wallet.id, balance);
        }

        // Load detailed Solana token balances
        if (wallet.chain === SupportedChain.SOLANA) {
          try {
            const tokenBalances = await solanaTokenService.getAllTokenBalances(wallet.address);
            solanaBalances.set(wallet.id, tokenBalances);
          } catch (error) {
            console.warn('Failed to load Solana token balances:', error);
          }
        }
      }
      setWalletBalances(balances);
      setSolanaTokenBalances(solanaBalances);
    } catch (error) {
      console.error('Failed to load wallets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnectPrivyWallet = async (method: 'email' | 'google' | 'apple') => {
    try {
      setLoading(true);
      let result = null;

      if (method === 'email') {
        if (!email.trim()) {
          Alert.alert('Error', 'Please enter your email address');
          return;
        }
        result = await walletManagementService.authenticateWithEmail(email);
      } else {
        result = await walletManagementService.authenticateWithSocial(method);
      }

      if (result && result.wallet) {
        Alert.alert(
          'Success',
          `Privy wallet connected successfully! You now have embedded wallets for Ethereum and Solana.`
        );
        await loadConnectedWallets();
        setActiveTab('wallets');
        setEmail('');
      } else {
        Alert.alert('Error', 'Failed to connect Privy wallet');
      }
    } catch (error) {
      console.error('Privy wallet connection error:', error);
      Alert.alert('Error', 'Failed to connect Privy wallet');
    } finally {
      setLoading(false);
    }
  };

  const handleConnectKeplerWallet = async (chain?: 'cosmos' | 'saga') => {
    try {
      setLoading(true);
      let wallet = null;

      if (chain === 'saga') {
        wallet = await walletManagementService.connectSagaChain();
      } else {
        wallet = await walletManagementService.connectKeplerWallet();
      }

      if (wallet) {
        Alert.alert('Success', `${chain === 'saga' ? 'Saga chain' : 'Kepler wallet'} connected successfully!`);
        await loadConnectedWallets();
        setActiveTab('wallets');
      } else {
        Alert.alert('Error', `Failed to connect ${chain === 'saga' ? 'Saga chain' : 'Kepler wallet'}`);
      }
    } catch (error) {
      console.error('Kepler wallet connection error:', error);
      Alert.alert('Error', 'Make sure Kepler wallet is installed and try again');
    } finally {
      setLoading(false);
    }
  };

  const handleConnectPhantomWallet = async () => {
    try {
      setLoading(true);
      const wallet = await walletManagementService.connectPhantomWallet();

      if (wallet) {
        Alert.alert('Success', 'Phantom wallet connected successfully!');
        await loadConnectedWallets();
        setActiveTab('wallets');
      } else {
        Alert.alert('Error', 'Failed to connect Phantom wallet');
      }
    } catch (error) {
      console.error('Phantom wallet connection error:', error);
      Alert.alert('Error', 'Make sure Phantom wallet is installed and try again');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveWallet = async (walletId: string) => {
    Alert.alert(
      'Remove Wallet',
      'Are you sure you want to remove this wallet?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const success = await walletManagementService.removeWallet(walletId);
            if (success) {
              await loadConnectedWallets();
            }
          },
        },
      ]
    );
  };

  const handleSetPrimaryWallet = async (walletId: string) => {
    const success = await walletManagementService.setPrimaryWallet(walletId);
    if (success) {
      await loadConnectedWallets();
    }
  };

  const handleOpenSolanaTokens = (wallet: ConnectedWallet) => {
    if ([SupportedChain.SOLANA].includes(wallet.chain)) {
      setSelectedSolanaWalletAddress(wallet.address);
      setSolanaTokensModalVisible(true);
    }
  };

  const handleCopyAddress = (address: string) => {
    // Copy to clipboard
    Alert.alert('Address Copied', address);
  };

  const renderTabButton = (tab: TabType, icon: keyof typeof Ionicons.glyphMap, title: string) => (
    <TouchableOpacity
      key={tab}
      style={[styles.tabButton, activeTab === tab && styles.activeTabButton]}
      onPress={() => setActiveTab(tab)}
    >
      <Ionicons
        name={icon}
        size={20}
        color={activeTab === tab ? colors.brand.accent : colors.text.secondary}
      />
      <Text style={[
        styles.tabButtonText,
        activeTab === tab && styles.activeTabButtonText
      ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  const renderConnectTab = () => (
    <ScrollView style={styles.connectContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.headerSection}>
        <Text style={styles.sectionTitle}>Connect Your Wallets</Text>
        <Text style={styles.sectionDescription}>
          Securely connect your crypto wallets to access all SoundMoney features
        </Text>
      </View>

      {walletOptions.map((option) => (
        <View key={option.id} style={styles.walletOption}>
          <View style={styles.walletOptionHeader}>
            <View style={styles.walletIconContainer}>
              <Text style={styles.walletIcon}>{option.icon}</Text>
            </View>
            <View style={styles.walletInfo}>
              <View style={styles.walletNameRow}>
                <Text style={styles.walletName}>{option.name}</Text>
                {option.recommended && (
                  <View style={styles.recommendedBadge}>
                    <Text style={styles.recommendedText}>Recommended</Text>
                  </View>
                )}
              </View>
              <Text style={styles.walletDescription}>{option.description}</Text>
              <View style={styles.supportedChains}>
                {option.chains.map((chain) => (
                  <View key={chain} style={styles.chainBadge}>
                    <Text style={styles.chainText}>{chain.toUpperCase()}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {option.id === 'privy' && (
            <View style={styles.connectOptions}>
              <View style={styles.emailOption}>
                <TextInput
                  style={styles.emailInput}
                  placeholder="Enter your email"
                  placeholderTextColor={colors.text.secondary}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.connectButton}
                  onPress={() => handleConnectPrivyWallet('email')}
                  disabled={loading}
                >
                  <Text style={styles.connectButtonText}>Connect with Email</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.socialOptions}>
                <TouchableOpacity
                  style={styles.socialButton}
                  onPress={() => handleConnectPrivyWallet('google')}
                  disabled={loading}
                >
                  <Ionicons name="logo-google" size={20} color={colors.text.primary} />
                  <Text style={styles.socialButtonText}>Google</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.socialButton}
                  onPress={() => handleConnectPrivyWallet('apple')}
                  disabled={loading}
                >
                  <Ionicons name="logo-apple" size={20} color={colors.text.primary} />
                  <Text style={styles.socialButtonText}>Apple</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.autoCreateInfo}>
                <Ionicons name="information-circle-outline" size={16} color={colors.brand.accent} />
                <Text style={styles.autoCreateText}>
                  Wallets for both Ethereum and Solana will be automatically created and ready to use
                </Text>
              </View>
            </View>
          )}

          {option.id === 'kepler' && (
            <View style={styles.connectOptions}>
              <TouchableOpacity
                style={styles.connectButton}
                onPress={() => handleConnectKeplerWallet('cosmos')}
                disabled={loading}
              >
                <Text style={styles.connectButtonText}>Connect for Cosmos</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.connectButton, styles.sagaButton]}
                onPress={() => handleConnectKeplerWallet('saga')}
                disabled={loading}
              >
                <Text style={styles.connectButtonText}>Connect for Saga</Text>
              </TouchableOpacity>
            </View>
          )}

          {option.id === 'phantom' && (
            <TouchableOpacity
              style={styles.connectButton}
              onPress={handleConnectPhantomWallet}
              disabled={loading}
            >
              <Text style={styles.connectButtonText}>Connect Phantom</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
    </ScrollView>
  );

  const renderWalletsTab = () => (
    <View style={styles.walletsContainer}>
      {connectedWallets.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="wallet-outline" size={48} color={colors.text.tertiary} />
          <Text style={styles.emptyStateTitle}>No Wallets Connected</Text>
          <Text style={styles.emptyStateText}>
            Connect your first wallet to get started
          </Text>
          <TouchableOpacity
            style={styles.connectFirstButton}
            onPress={() => setActiveTab('connect')}
          >
            <Text style={styles.connectFirstButtonText}>Connect Wallet</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={connectedWallets}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const balance = walletBalances.get(item.id);
            const isSolanaWallet = [SupportedChain.SOLANA].includes(item.chain);
            const tokenBalances = solanaTokenBalances.get(item.id) || [];

            return (
              <View style={styles.walletCard}>
                {/* Header with Primary Badge */}
                <View style={styles.walletCardHeader}>
                  <View style={styles.walletCardInfo}>
                    <View style={styles.walletNameRow}>
                      <Text style={styles.walletCardName}>
                        {item.nickname || item.type}
                      </Text>
                      <View style={styles.statusIndicator}>
                        <Ionicons name="checkmark-circle" size={16} color={colors.brand.success || '#4CAF50'} />
                      </View>
                    </View>
                    <Text style={styles.walletCardChain}>
                      {item.chain.toUpperCase()}
                    </Text>
                  </View>

                  {item.is_primary && (
                    <View style={styles.primaryBadge}>
                      <Text style={styles.primaryText}>Primary</Text>
                    </View>
                  )}
                </View>

                {/* Wallet Address */}
                <TouchableOpacity
                  style={styles.addressSection}
                  onPress={() => handleCopyAddress(item.address)}
                >
                  <Ionicons name="copy-outline" size={14} color={colors.text.secondary} />
                  <Text style={styles.walletCardAddress}>
                    {item.address.length > 20
                      ? `${item.address.slice(0, 8)}...${item.address.slice(-8)}`
                      : item.address}
                  </Text>
                </TouchableOpacity>

                {/* Balance Section */}
                {balance && (
                  <View style={styles.balanceSection}>
                    <Text style={styles.balanceLabel}>Balance:</Text>
                    <Text style={styles.balanceValue}>{balance.native}</Text>
                  </View>
                )}

                {/* Solana Token Details */}
                {isSolanaWallet && tokenBalances.length > 0 && (
                  <View style={styles.tokenDetailsSection}>
                    <Text style={styles.tokenDetailsTitle}>Tokens:</Text>
                    {tokenBalances.map((token, index) => (
                      <View key={index} style={styles.tokenDetail}>
                        <Text style={styles.tokenSymbol}>{token.symbol}</Text>
                        <Text style={styles.tokenAmount}>{parseFloat(token.amount).toFixed(token.symbol === 'SOL' ? 4 : 2)}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* Actions */}
                <View style={styles.walletCardActions}>
                  {!item.is_primary && (
                    <TouchableOpacity
                      style={styles.setPrimaryButton}
                      onPress={() => handleSetPrimaryWallet(item.id)}
                    >
                      <Text style={styles.setPrimaryText}>Set as Primary</Text>
                    </TouchableOpacity>
                  )}

                  {isSolanaWallet && (
                    <TouchableOpacity
                      style={styles.solanaButton}
                      onPress={() => handleOpenSolanaTokens(item)}
                    >
                      <Ionicons name="wallet" size={16} color={colors.background.primary} />
                      <Text style={styles.solanaButtonText}>Tokens</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => handleRemoveWallet(item.id)}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );

  const renderSettingsTab = () => (
    <ScrollView style={styles.settingsContainer}>
      <View style={styles.settingsSection}>
        <Text style={styles.sectionTitle}>Wallet Settings</Text>

        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingLabel}>Auto-connect on startup</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.text.secondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingLabel}>Backup settings</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.text.secondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingLabel}>Security preferences</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.text.secondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.settingItem, styles.dangerousItem]}
          onPress={async () => {
            Alert.alert(
              'Disconnect All Wallets',
              'This will remove all connected wallets. Are you sure?',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Disconnect All',
                  style: 'destructive',
                  onPress: async () => {
                    await walletManagementService.logout();
                    await loadConnectedWallets();
                  },
                },
              ]
            );
          }}
        >
          <Text style={[styles.settingLabel, styles.dangerousText]}>
            Disconnect all wallets
          </Text>
          <Ionicons name="log-out-outline" size={16} color={colors.error} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'connect': return renderConnectTab();
      case 'wallets': return renderWalletsTab();
      case 'settings': return renderSettingsTab();
      default: return null;
    }
  };

  return (
    <>
      <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.text.primary} />
            </TouchableOpacity>
            <Text style={styles.title}>Connected Wallets</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Tab Bar */}
          <View style={styles.tabBar}>
            {renderTabButton('connect', 'add-outline', 'Connect')}
            {renderTabButton('wallets', 'wallet-outline', 'Wallets')}
            {renderTabButton('settings', 'settings-outline', 'Settings')}
          </View>

          {/* Content */}
          <View style={styles.content}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.brand.accent} />
                <Text style={styles.loadingText}>Connecting...</Text>
              </View>
            ) : (
              renderTabContent()
            )}
          </View>
        </View>
      </Modal>

      {/* Solana Tokens Modal */}
      <SolanaTokensModal
        visible={solanaTokensModalVisible}
        onClose={() => setSolanaTokensModalVisible(false)}
        walletAddress={selectedSolanaWalletAddress}
      />
    </>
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
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  closeButton: {
    padding: spacing.sm,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  headerSpacer: {
    width: 40,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  activeTabButton: {
    borderBottomWidth: 2,
    borderBottomColor: colors.brand.accent,
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.secondary,
    marginLeft: spacing.xs,
  },
  activeTabButtonText: {
    color: colors.brand.accent,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.text.secondary,
    fontSize: 16,
  },
  connectContainer: {
    flex: 1,
    padding: spacing.lg,
  },
  headerSection: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  sectionDescription: {
    fontSize: 16,
    color: colors.text.secondary,
    lineHeight: 24,
  },
  walletOption: {
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  walletOptionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  walletIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  walletIcon: {
    fontSize: 24,
  },
  walletInfo: {
    flex: 1,
  },
  walletNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  walletName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginRight: spacing.sm,
  },
  recommendedBadge: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 12,
  },
  recommendedText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.background.primary,
  },
  walletDescription: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  supportedChains: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chainBadge: {
    backgroundColor: colors.background.tertiary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: spacing.xs,
    marginBottom: spacing.xs,
  },
  chainText: {
    fontSize: 12,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  connectOptions: {
    marginTop: spacing.md,
  },
  emailOption: {
    marginBottom: spacing.md,
  },
  emailInput: {
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderRadius: 12,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  connectButton: {
    backgroundColor: colors.brand.accent,
    padding: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  connectButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.background.primary,
  },
  sagaButton: {
    backgroundColor: colors.brand.purple,
  },
  socialOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  socialButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.secondary,
    padding: spacing.md,
    borderRadius: 12,
    marginHorizontal: spacing.xs,
  },
  socialButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
    marginLeft: spacing.sm,
  },
  autoCreateInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.tertiary,
    padding: spacing.md,
    borderRadius: 12,
    marginTop: spacing.md,
  },
  autoCreateText: {
    fontSize: 12,
    color: colors.text.secondary,
    marginLeft: spacing.sm,
    flex: 1,
  },
  walletsContainer: {
    flex: 1,
    padding: spacing.lg,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text.primary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyStateText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  connectFirstButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 12,
  },
  connectFirstButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.background.primary,
  },
  walletCard: {
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  walletCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  walletCardInfo: {
    flex: 1,
  },
  walletCardName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  walletCardChain: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.accent,
    marginBottom: spacing.xs,
  },
  walletCardAddress: {
    fontSize: 13,
    color: colors.text.secondary,
    fontFamily: 'monospace',
  },
  statusIndicator: {
    marginLeft: spacing.sm,
  },
  addressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  primaryBadge: {
    backgroundColor: colors.brand.yellow,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 8,
  },
  primaryText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.background.primary,
  },
  balanceSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  balanceLabel: {
    fontSize: 14,
    color: colors.text.secondary,
    marginRight: spacing.sm,
  },
  balanceValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  tokenDetailsSection: {
    backgroundColor: colors.background.secondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  tokenDetailsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  tokenDetail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  tokenSymbol: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.text.primary,
  },
  tokenAmount: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.brand.accent,
  },
  walletCardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  setPrimaryButton: {
    backgroundColor: colors.background.secondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    flex: 1,
  },
  setPrimaryText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.primary,
    textAlign: 'center',
  },
  solanaButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  solanaButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.background.primary,
  },
  removeButton: {
    padding: spacing.sm,
  },
  settingsContainer: {
    flex: 1,
    padding: spacing.lg,
  },
  settingsSection: {
    marginBottom: spacing.xl,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  settingLabel: {
    fontSize: 16,
    color: colors.text.primary,
  },
  dangerousItem: {
    marginTop: spacing.lg,
    borderBottomColor: 'transparent',
  },
  dangerousText: {
    color: colors.error,
  },
});
