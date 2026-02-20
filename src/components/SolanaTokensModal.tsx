/**
 * Solana Tokens Modal
 * Displays SPL token balances, send/receive, and swap functionality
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
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { solanaTokenService, TokenBalance, TOKENS, SolanaNetwork } from '../services/solanaTokenService';
import { phantomWalletService } from '../services/phantomWalletService';

interface SolanaTokensModalProps {
  visible: boolean;
  onClose: () => void;
  walletAddress?: string;
}

type TokenTabType = 'balances' | 'send' | 'swap' | 'network';

// Helper function to validate Solana address
const isValidSolanaAddress = (address: string): boolean => {
  if (!address || typeof address !== 'string') return false;
  // Solana addresses are 32-44 characters long and base58 encoded
  return address.length >= 32 && address.length <= 44;
};

export const SolanaTokensModal: React.FC<SolanaTokensModalProps> = ({
  visible,
  onClose,
  walletAddress: initialWalletAddress,
}) => {
  const [activeTab, setActiveTab] = useState<TokenTabType>('balances');
  const [tokenBalances, setTokenBalances] = useState<TokenBalance[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentNetwork, setCurrentNetwork] = useState<SolanaNetwork>('localhost');
  const [isConnected, setIsConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [displayAddress, setDisplayAddress] = useState<string>('');

  // Send/Receive state
  const [sendToAddress, setSendToAddress] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [selectedTokenForSend, setSelectedTokenForSend] = useState('SOL');

  // Swap state
  const [swapFromToken, setSwapFromToken] = useState('SOL');
  const [swapToToken, setSwapToToken] = useState('BZY');
  const [swapAmount, setSwapAmount] = useState('');
  const [swapQuote, setSwapQuote] = useState<any>(null);

  useEffect(() => {
    if (visible) {
      initializeWallet();
    }
  }, [visible, initialWalletAddress]);

  const initializeWallet = async () => {
    try {
      setLoading(true);

      // Get current network from service
      const network = solanaTokenService.getCurrentNetwork();
      setCurrentNetwork(network);

      // Determine wallet address with validation
      let addr = '';

      // Check if initialWalletAddress is valid
      if (initialWalletAddress && isValidSolanaAddress(initialWalletAddress)) {
        addr = initialWalletAddress;
        console.log(`✅ Using provided wallet address: ${addr.substring(0, 12)}...`);
      } else if (initialWalletAddress) {
        console.warn(`⚠️ Invalid wallet address provided: ${initialWalletAddress}`);
      }

      // If no valid address from props, try service
      if (!addr) {
        const walletInfo = phantomWalletService.getWalletInfo();
        if (walletInfo && isValidSolanaAddress(walletInfo.address)) {
          addr = walletInfo.address;
          console.log(`✅ Using connected wallet: ${addr.substring(0, 12)}...`);
        }
      }

      // Fall back to test wallet if still no valid address
      if (!addr) {
        addr = phantomWalletService.getTestWallet();
        console.log(`✅ Using test wallet: ${addr.substring(0, 12)}...`);
      }

      // Final validation
      if (!isValidSolanaAddress(addr)) {
        throw new Error(`Invalid wallet address: ${addr}`);
      }

      console.log(`🔍 Final wallet address: ${addr}`);
      setWalletAddress(addr);
      setDisplayAddress(`${addr.substring(0, 8)}...${addr.substring(addr.length - 8)}`);

      // Load balances
      await loadTokenBalances(addr);

      // Check connection status
      const status = phantomWalletService.getConnectionStatus();
      setIsConnected(status.isConnected);
      setCurrentNetwork(status.network);
    } catch (error) {
      console.error('Failed to initialize wallet:', error);
      Alert.alert('Error', `Failed to initialize wallet: ${error instanceof Error ? error.message : 'Unknown error'}`);

      // Use test wallet as final fallback
      const testWallet = phantomWalletService.getTestWallet();
      if (isValidSolanaAddress(testWallet)) {
        setWalletAddress(testWallet);
        setDisplayAddress(`${testWallet.substring(0, 8)}...${testWallet.substring(testWallet.length - 8)}`);
        await loadTokenBalances(testWallet);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadTokenBalances = async (addr: string) => {
    try {
      if (!isValidSolanaAddress(addr)) {
        throw new Error(`Invalid Solana address: ${addr}`);
      }

      setLoading(true);

      console.log(`📊 Loading balances for ${addr.substring(0, 12)}...`);

      const balances = await solanaTokenService.getAllTokenBalances(addr);
      setTokenBalances(balances);

      // Update network info
      const networkInfo = await solanaTokenService.getNetworkInfo();
      console.log('✅ Network info:', networkInfo);
    } catch (error) {
      console.error('Failed to load token balances:', error);
      Alert.alert('Error', 'Failed to load token balances');
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchNetwork = async (network: SolanaNetwork) => {
    try {
      setLoading(true);
      solanaTokenService.switchNetwork(network);

      if (isConnected) {
        await phantomWalletService.switchNetwork(network);
      }

      setCurrentNetwork(network);
      await loadTokenBalances(walletAddress);

      Alert.alert('Success', `Switched to ${phantomWalletService.getNetworkDisplayName(network)}`);
    } catch (error) {
      Alert.alert('Error', `Failed to switch network: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSendToken = async () => {
    try {
      if (!sendToAddress.trim() || !sendAmount.trim()) {
        Alert.alert('Error', 'Please enter destination address and amount');
        return;
      }

      if (!isConnected) {
        Alert.alert('Error', 'Phantom wallet not connected');
        return;
      }

      setLoading(true);

      const walletInfo = phantomWalletService.getWalletInfo();
      if (!walletInfo) throw new Error('Wallet not found');

      let result;
      if (selectedTokenForSend === 'SOL') {
        result = await solanaTokenService.sendSol(
          { publicKey: walletInfo.publicKey },
          sendToAddress,
          parseFloat(sendAmount)
        );
      } else {
        const tokenMint = TOKENS[selectedTokenForSend as keyof typeof TOKENS]?.mint;
        if (!tokenMint) throw new Error('Token not supported');

        result = await solanaTokenService.sendToken(
          { publicKey: walletInfo.publicKey },
          sendToAddress,
          tokenMint,
          parseFloat(sendAmount)
        );
      }

      if (result.status === 'success') {
        Alert.alert('Success', `${selectedTokenForSend} sent!\nSignature: ${result.signature.substring(0, 20)}...`);
        setSendToAddress('');
        setSendAmount('');
        await loadTokenBalances(walletAddress);
      } else {
        Alert.alert('Error', result.error || 'Transaction failed');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to send token');
    } finally {
      setLoading(false);
    }
  };

  const handleGetSwapQuote = async () => {
    try {
      if (!swapAmount.trim()) {
        Alert.alert('Error', 'Please enter amount to swap');
        return;
      }

      setLoading(true);
      const quote = await solanaTokenService.getSwapQuote(swapFromToken, swapToToken, swapAmount);
      setSwapQuote(quote);
    } catch (error) {
      Alert.alert('Error', 'Failed to get swap quote');
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteSwap = async () => {
    try {
      if (!swapQuote) {
        Alert.alert('Error', 'Please get a quote first');
        return;
      }

      if (!isConnected) {
        Alert.alert('Error', 'Phantom wallet not connected');
        return;
      }

      setLoading(true);
      const walletInfo = phantomWalletService.getWalletInfo();
      if (!walletInfo) throw new Error('Wallet not found');

      const result = await solanaTokenService.executeSwap(
        { publicKey: walletInfo.publicKey },
        swapFromToken,
        swapToToken,
        swapAmount
      );

      if (result.status === 'success') {
        Alert.alert('Success', `Swap completed!\nSignature: ${result.signature}`);
        setSwapAmount('');
        setSwapQuote(null);
        await loadTokenBalances(walletAddress);
      } else {
        Alert.alert('Error', result.error || 'Swap failed');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to execute swap');
    } finally {
      setLoading(false);
    }
  };

  const renderBalancesTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Wallet Address */}
      <View style={styles.walletCard}>
        <Text style={styles.walletLabel}>Connected Wallet</Text>
        <Text style={styles.walletAddress}>{displayAddress}</Text>
      </View>

      {/* Connection Status */}
      <View style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <View style={[styles.statusIndicator, { backgroundColor: isConnected ? '#10B981' : '#EF4444' }]} />
          <View style={styles.statusText}>
            <Text style={styles.statusTitle}>Connection Status</Text>
            <Text style={styles.statusSubtitle}>
              {isConnected ? `Connected on ${phantomWalletService.getNetworkDisplayName(currentNetwork)}` : 'Not connected'}
            </Text>
          </View>
        </View>
      </View>

      {/* Token Balances */}
      <Text style={styles.sectionTitle}>Token Balances</Text>
      {tokenBalances.length === 0 ? (
        <View style={styles.emptyStateSmall}>
          <Text style={styles.emptyStateText}>No tokens found or loading...</Text>
        </View>
      ) : (
        <FlatList
          scrollEnabled={false}
          data={tokenBalances}
          keyExtractor={(item) => item.symbol}
          renderItem={({ item }) => (
            <View style={styles.tokenCard}>
              <View style={styles.tokenInfo}>
                <Text style={styles.tokenSymbol}>{item.symbol}</Text>
                <Text style={styles.tokenName}>{TOKENS[item.symbol as keyof typeof TOKENS]?.name || 'Unknown Token'}</Text>
              </View>
              <View style={styles.tokenBalance}>
                <Text style={styles.tokenAmount}>{item.amount}</Text>
                {item.usdValue && <Text style={styles.tokenValue}>${item.usdValue}</Text>}
              </View>
            </View>
          )}
        />
      )}
    </ScrollView>
  );

  const renderSendTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionTitle}>Send Tokens</Text>

      {/* Token Selector */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Token</Text>
        <View style={styles.selectBox}>
          <Text style={styles.selectText}>{selectedTokenForSend}</Text>
          <Ionicons name="chevron-down" size={20} color={colors.text.secondary} />
        </View>
      </View>

      {/* Amount Input */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Amount</Text>
        <TextInput
          style={styles.input}
          placeholder="0.00"
          placeholderTextColor={colors.text.secondary}
          value={sendAmount}
          onChangeText={setSendAmount}
          keyboardType="decimal-pad"
        />
        <Text style={styles.balanceHint}>
          Available: {tokenBalances.find((t) => t.symbol === selectedTokenForSend)?.amount || '0'}
        </Text>
      </View>

      {/* Recipient Address */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Recipient Address</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter Solana address"
          placeholderTextColor={colors.text.secondary}
          value={sendToAddress}
          onChangeText={setSendToAddress}
          multiline
          numberOfLines={3}
        />
      </View>

      <TouchableOpacity
        style={[styles.actionButton, !isConnected && styles.disabledButton]}
        onPress={handleSendToken}
        disabled={loading || !isConnected}
      >
        <Text style={styles.actionButtonText}>{loading ? 'Sending...' : 'Send'}</Text>
      </TouchableOpacity>

      {!isConnected && (
        <View style={styles.warningCard}>
          <Ionicons name="alert-circle-outline" size={20} color={colors.error} />
          <Text style={styles.warningText}>Connect Phantom wallet to send tokens</Text>
        </View>
      )}
    </ScrollView>
  );

  const renderSwapTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionTitle}>Swap Tokens</Text>

      {/* From Token */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>From</Text>
        <View style={styles.selectBox}>
          <Text style={styles.selectText}>{swapFromToken}</Text>
          <Ionicons name="chevron-down" size={20} color={colors.text.secondary} />
        </View>
      </View>

      {/* Amount */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Amount</Text>
        <TextInput
          style={styles.input}
          placeholder="0.00"
          placeholderTextColor={colors.text.secondary}
          value={swapAmount}
          onChangeText={setSwapAmount}
          keyboardType="decimal-pad"
        />
      </View>

      {/* Swap Arrow */}
      <View style={styles.swapArrow}>
        <Ionicons name="arrow-down" size={24} color={colors.brand.accent} />
      </View>

      {/* To Token */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>To</Text>
        <View style={styles.selectBox}>
          <Text style={styles.selectText}>{swapToToken}</Text>
          <Ionicons name="chevron-down" size={20} color={colors.text.secondary} />
        </View>
      </View>

      {/* Swap Quote */}
      {swapQuote && (
        <View style={styles.quoteCard}>
          <View style={styles.quoteRow}>
            <Text style={styles.quoteLabel}>You'll receive</Text>
            <Text style={styles.quoteValue}>{swapQuote.toAmount} {swapToToken}</Text>
          </View>
          <View style={styles.quoteRow}>
            <Text style={styles.quoteLabel}>Price Impact</Text>
            <Text style={styles.quoteValue}>{swapQuote.priceImpact}</Text>
          </View>
          <View style={styles.quoteRow}>
            <Text style={styles.quoteLabel}>Fee</Text>
            <Text style={styles.quoteValue}>{swapQuote.fee} {swapFromToken}</Text>
          </View>
        </View>
      )}

      <TouchableOpacity
        style={[styles.actionButton, swapQuote && styles.swapActionButton]}
        onPress={swapQuote ? handleExecuteSwap : handleGetSwapQuote}
        disabled={loading}
      >
        <Text style={styles.actionButtonText}>{loading ? 'Loading...' : swapQuote ? 'Execute Swap' : 'Get Quote'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderNetworkTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionTitle}>Network Settings</Text>

      {/* Current Network Info */}
      <View style={styles.networkInfoCard}>
        <Text style={styles.networkInfoTitle}>Current Network</Text>
        <Text style={styles.networkInfoValue}>{phantomWalletService.getNetworkDisplayName(currentNetwork)}</Text>
      </View>

      {/* Network Selection */}
      <Text style={styles.label}>Switch Network</Text>
      {phantomWalletService.getAvailableNetworks().map((network) => (
        <TouchableOpacity
          key={network}
          style={[styles.networkButton, currentNetwork === network && styles.activeNetworkButton]}
          onPress={() => handleSwitchNetwork(network)}
          disabled={loading}
        >
          <View style={styles.networkButtonContent}>
            <Ionicons
              name={currentNetwork === network ? 'radio-button-on' : 'radio-button-off'}
              size={24}
              color={currentNetwork === network ? colors.brand.accent : colors.text.secondary}
            />
            <View style={styles.networkButtonText}>
              <Text style={[styles.networkName, currentNetwork === network && styles.activeNetworkName]}>
                {phantomWalletService.getNetworkDisplayName(network)}
              </Text>
              <Text style={styles.networkDescription}>
                {network === 'mainnet-beta' ? 'Production' : 'Testing'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      ))}

      {/* Network Status */}
      <View style={styles.statusCard}>
        <Text style={styles.statusTitle}>Network Status</Text>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>RPC Endpoint</Text>
          <Text style={styles.statusValue}>Connected</Text>
        </View>
      </View>
    </ScrollView>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>Solana Tokens</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Tab Bar */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar}>
          {(['balances', 'send', 'swap', 'network'] as TokenTabType[]).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabButton, activeTab === tab && styles.activeTabButton]}
              onPress={() => setActiveTab(tab)}
            >
              <Ionicons
                name={
                  tab === 'balances'
                    ? 'wallet'
                    : tab === 'send'
                    ? 'send'
                    : tab === 'swap'
                    ? 'swap-vertical'
                    : 'globe'
                }
                size={18}
                color={activeTab === tab ? colors.brand.accent : colors.text.secondary}
              />
              <Text
                style={[
                  styles.tabButtonText,
                  activeTab === tab && styles.activeTabButtonText,
                ]}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Content */}
        <View style={styles.content}>
          {loading && activeTab === 'balances' ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.brand.accent} />
              <Text style={styles.loadingText}>Loading balances...</Text>
            </View>
          ) : (
            <>
              {activeTab === 'balances' && renderBalancesTab()}
              {activeTab === 'send' && renderSendTab()}
              {activeTab === 'swap' && renderSwapTab()}
              {activeTab === 'network' && renderNetworkTab()}
            </>
          )}
        </View>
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
    paddingHorizontal: spacing.sm,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginRight: spacing.sm,
  },
  activeTabButton: {
    borderBottomWidth: 2,
    borderBottomColor: colors.brand.accent,
  },
  tabButtonText: {
    fontSize: 13,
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
  tabContent: {
    flex: 1,
    padding: spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.text.secondary,
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.md,
    marginTop: spacing.md,
  },
  walletCard: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  walletLabel: {
    fontSize: 12,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  walletAddress: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.brand.accent,
    fontFamily: 'monospace',
  },
  statusCard: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.md,
  },
  statusText: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
  },
  statusSubtitle: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
    marginTop: spacing.sm,
  },
  statusLabel: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
  },
  emptyStateSmall: {
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  tokenCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  tokenInfo: {
    flex: 1,
  },
  tokenSymbol: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  tokenName: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  tokenBalance: {
    alignItems: 'flex-end',
  },
  tokenAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
  },
  tokenValue: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  formGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderRadius: 12,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text.primary,
    backgroundColor: colors.background.card,
  },
  selectBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderRadius: 12,
    padding: spacing.md,
    backgroundColor: colors.background.card,
  },
  selectText: {
    fontSize: 16,
    color: colors.text.primary,
    fontWeight: '500',
  },
  balanceHint: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  actionButton: {
    backgroundColor: colors.brand.accent,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  swapActionButton: {
    backgroundColor: colors.brand.purple,
  },
  disabledButton: {
    opacity: 0.5,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.background.primary,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    marginTop: spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
  },
  warningText: {
    fontSize: 14,
    color: colors.error,
    marginLeft: spacing.md,
    flex: 1,
  },
  swapArrow: {
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  quoteCard: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    marginVertical: spacing.lg,
    borderWidth: 1,
    borderColor: colors.brand.accent,
  },
  quoteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  quoteLabel: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  quoteValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
  },
  networkInfoCard: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  networkInfoTitle: {
    fontSize: 12,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  networkInfoValue: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.brand.accent,
  },
  networkButton: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  activeNetworkButton: {
    borderColor: colors.brand.accent,
    backgroundColor: colors.background.secondary,
  },
  networkButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  networkButtonText: {
    marginLeft: spacing.md,
    flex: 1,
  },
  networkName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  activeNetworkName: {
    color: colors.brand.accent,
  },
  networkDescription: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
});
