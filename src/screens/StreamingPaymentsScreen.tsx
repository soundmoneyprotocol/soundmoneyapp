import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { EditMetadataModal } from '../components/EditMetadataModal';
import { PrivacyToolsModal } from '../components/PrivacyToolsModal';
import { phantomWalletService } from '../services/phantomWalletService';
import { solanaTokenService, TokenBalance } from '../services/solanaTokenService';
import { useAuth } from '../context/AuthContext';

const { width } = Dimensions.get('window');

interface StreamingPaymentsScreenProps {
  navigation?: any;
  route?: any;
}

interface StreamTransaction {
  id: string;
  address: string;
  amount: string;
  time: string;
  type: 'incoming' | 'outgoing';
  token: string;
}

export const StreamingPaymentsScreen: React.FC<StreamingPaymentsScreenProps> = ({ navigation, route }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('Streams');
  const [activeFilter, setActiveFilter] = useState('Incoming');
  const [poolAddress, setPoolAddress] = useState('');
  const [memberAddress, setMemberAddress] = useState('');
  const [wrapAmount, setWrapAmount] = useState('');
  const [showEditMetadataModal, setShowEditMetadataModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [walletConnected, setWalletConnected] = useState(false);
  const [connectedAddress, setConnectedAddress] = useState('');
  const [networkType, setNetworkType] = useState('localhost');
  const [walletBalance, setWalletBalance] = useState<TokenBalance[]>([]);
  const [bzySolBalance, setBzySolBalance] = useState('0');
  const [solBalance, setSolBalance] = useState('0');
  const [selectedNetwork, setSelectedNetwork] = useState('localhost');
  const [showPrivacyTools, setShowPrivacyTools] = useState(false);

  const accountType = 'Regular account';

  // Initialize wallet connection and fetch balances
  useEffect(() => {
    initializeWallet();
  }, []);

  // Handle route params when returning from Bezy
  useEffect(() => {
    const unsubscribe = navigation?.addListener('focus', () => {
      const params = route?.params;
      if (params?.poolAddressFromBezy) {
        setPoolAddress(params.poolAddressFromBezy);
        console.log('✅ Pool address populated from Bezy');
        // Clear the param to avoid re-population
        navigation?.setParams({ poolAddressFromBezy: null });
      }
      if (params?.memberAddressFromBezy) {
        setMemberAddress(params.memberAddressFromBezy);
        console.log('✅ Member address populated from Bezy');
        // Clear the param to avoid re-population
        navigation?.setParams({ memberAddressFromBezy: null });
      }
    });
    return unsubscribe;
  }, [navigation, route?.params]);

  const initializeWallet = async () => {
    try {
      setLoading(true);
      // Get current network
      const currentNetwork = solanaTokenService.getCurrentNetwork();
      setNetworkType(currentNetwork);
      setSelectedNetwork(currentNetwork);

      // Get wallet info from Phantom service
      const walletInfo = phantomWalletService.getWalletInfo();
      if (walletInfo) {
        setWalletConnected(true);
        setConnectedAddress(walletInfo.address);

        // Fetch balances for connected wallet
        await fetchBalances(walletInfo.address);
      } else {
        // Show message for user to connect wallet
        console.log('No wallet connected. Please connect wallet to use streaming payments.');
      }
    } catch (error) {
      console.error('Failed to initialize wallet:', error);
      Alert.alert('Error', 'Failed to initialize wallet');
    } finally {
      setLoading(false);
    }
  };

  const fetchBalances = async (address: string) => {
    try {
      setLoading(true);
      const balances = await solanaTokenService.getAllTokenBalances(address);
      setWalletBalance(balances);

      // Extract specific balances
      const bzyToken = balances.find(b => b.symbol === 'BZY');
      const sol = balances.find(b => b.symbol === 'SOL');

      if (bzyToken) {
        setBzySolBalance(bzyToken.amount);
      }
      if (sol) {
        setSolBalance(sol.amount);
      }
    } catch (error) {
      console.error('Failed to fetch balances:', error);
      Alert.alert('Error', 'Failed to fetch balances');
    } finally {
      setLoading(false);
    }
  };

  const streamTransactions: StreamTransaction[] = [
    {
      id: '1',
      address: '0x12312...236xd4432',
      amount: '80.33401939',
      time: '1 minute',
      type: 'incoming',
      token: 'BZY'
    },
    {
      id: '2',
      address: '201939288946/day',
      amount: '80.33401939',
      time: '1 minute',
      type: 'incoming',
      token: 'BZY'
    },
    {
      id: '3',
      address: '0x12312...236xd4432',
      amount: '80.33401939',
      time: '1 minute',
      type: 'outgoing',
      token: 'BZY'
    },
  ];

  const tabs = ['Streams', 'Indexes', 'Streaming Tokens'];
  const filters = ['Incoming', 'Outgoing'];
  const networks = ['localhost', 'devnet', 'testnet', 'mainnet-beta'];

  const filteredTransactions = streamTransactions.filter(tx =>
    tx.type === activeFilter.toLowerCase()
  );

  const handleBackPress = () => {
    navigation?.goBack();
  };

  const handleEditMetadata = () => {
    setShowEditMetadataModal(true);
  };

  const handleCloseEditMetadata = () => {
    setShowEditMetadataModal(false);
  };

  const handleSaveMetadata = (metadata: any) => {
    console.log('💾 Saving metadata:', metadata);
    Alert.alert('Success', 'Metadata updated successfully!', [
      {
        text: 'Continue',
        onPress: () => {
          console.log('✅ Metadata saved - navigating to Data Monetization');
          navigation?.navigate('Account', {
          screen: 'DataMonetization',
          params: {
            from: 'streaming-payments',
          },
        });
        },
      },
    ]);
  };

  const handleFetchBalance = async () => {
    if (!walletConnected) {
      Alert.alert('Wallet Not Connected', 'Please connect your wallet first');
      return;
    }
    await fetchBalances(connectedAddress);
    Alert.alert('Success', 'Balance fetched successfully!');
  };

  const handleWrapTokens = () => {
    if (!walletConnected) {
      Alert.alert('Wallet Not Connected', 'Please connect your wallet first');
      return;
    }
    if (!wrapAmount || parseFloat(wrapAmount) <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount to wrap');
      return;
    }

    // Check if user has enough BZY
    if (parseFloat(wrapAmount) > parseFloat(bzySolBalance)) {
      Alert.alert('Insufficient Balance', `You only have ${bzySolBalance} BZY available`);
      return;
    }

    console.log(`Wrapping ${wrapAmount} BZY for wallet ${connectedAddress}`);
    Alert.alert('Success', `Initiated wrapping of ${wrapAmount} BZY tokens`);
    setWrapAmount('');
  };

  const handleOpenTokenWrapDocs = async () => {
    const url = 'https://www.solana-program.com/docs/token-wrap';
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Error', 'Unable to open documentation link');
      }
    } catch (error) {
      console.error('Error opening URL:', error);
      Alert.alert('Error', 'Failed to open documentation');
    }
  };

  const handleConnectToPool = () => {
    if (!poolAddress.trim()) {
      Alert.alert('Error', 'Please enter a pool address');
      return;
    }
    console.log('Connecting to pool:', poolAddress);
    Alert.alert('Success', `Connected to pool: ${poolAddress}`);
  };

  const handleDisconnectFromPool = () => {
    console.log('Disconnecting from pool');
    Alert.alert('Success', 'Disconnected from pool');
  };

  const handleClaimAllTokens = () => {
    if (!walletConnected) {
      Alert.alert('Wallet Not Connected', 'Please connect your wallet first');
      return;
    }
    console.log('Claiming all tokens');
    Alert.alert('Success', 'Initiated claiming of all tokens');
  };

  const handleNetworkChange = async (newNetwork: string) => {
    try {
      setLoading(true);
      solanaTokenService.switchNetwork(newNetwork as any);
      setNetworkType(newNetwork);
      setSelectedNetwork(newNetwork);

      // Refresh balances for new network
      if (walletConnected) {
        await fetchBalances(connectedAddress);
      }
      Alert.alert('Success', `Switched to ${newNetwork} network`);
    } catch (error) {
      console.error('Failed to switch network:', error);
      Alert.alert('Error', 'Failed to switch network');
    } finally {
      setLoading(false);
    }
  };

  const handleConnectWallet = () => {
    if (!walletConnected) {
      // Use test wallet for demo
      const testWallet = phantomWalletService.getTestWallet();
      phantomWalletService.setConnectedWallet(testWallet);
      setWalletConnected(true);
      setConnectedAddress(testWallet);
      fetchBalances(testWallet);
      Alert.alert('Connected', `Connected to wallet: ${testWallet.substring(0, 12)}...`);
    }
  };

  const handlePoolAddressFocus = () => {
    if (!poolAddress.trim()) {
      console.log('📍 Pool address empty - navigating to Bezy');
      navigation?.navigate('Bezy', {
        fromStreamingPayments: true,
        addressType: 'pool'
      });
    }
  };

  const handleMemberAddressFocus = () => {
    if (!memberAddress.trim()) {
      console.log('📍 Member address empty - navigating to Bezy');
      navigation?.navigate('Bezy', {
        fromStreamingPayments: true,
        addressType: 'member'
      });
    }
  };

  const renderTransaction = (transaction: StreamTransaction) => (
    <View key={transaction.id} style={styles.transactionItem}>
      <View style={styles.transactionLeft}>
        <Text style={[styles.transactionAddress, { color: colors.text.primary }]}>
          {transaction.address}
        </Text>
        <Text style={[styles.transactionTime, { color: colors.text.secondary }]}>
          {transaction.time}
        </Text>
      </View>
      <View style={styles.transactionRight}>
        <Text style={[styles.transactionToken, { color: colors.text.secondary }]}>
          {transaction.token}
        </Text>
        <Text style={[styles.transactionAmount, { color: colors.text.primary }]}>
          {transaction.amount}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
            <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
            STREAM
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Network Selector */}
        <View style={styles.networkSelectorContainer}>
          <Text style={[styles.networkLabel, { color: colors.text.secondary }]}>
            Select Network
          </Text>
          <View style={styles.networkButtonsContainer}>
            {networks.map((network) => (
              <TouchableOpacity
                key={network}
                style={[
                  styles.networkButton,
                  selectedNetwork === network && styles.networkButtonActive
                ]}
                onPress={() => handleNetworkChange(network)}
                disabled={loading}
              >
                <Text
                  style={[
                    styles.networkButtonText,
                    selectedNetwork === network && styles.networkButtonTextActive
                  ]}
                >
                  {network}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Network Info */}
        <View style={styles.networkContainer}>
          <View style={styles.networkItem}>
            <Text style={[styles.networkLabel, { color: colors.text.secondary }]}>
              Network
            </Text>
            <Text style={[styles.networkValue, { color: colors.text.primary }]}>
              {networkType}
            </Text>
          </View>
          <View style={styles.networkItem}>
            <Text style={[styles.networkLabel, { color: colors.text.secondary }]}>
              Account Type
            </Text>
            <Text style={[styles.networkValue, { color: colors.text.primary }]}>
              {accountType}
            </Text>
          </View>
        </View>

        {/* Wallet Address */}
        <View style={styles.walletContainer}>
          {walletConnected ? (
            <>
              <Text style={[styles.walletAddress, { color: colors.text.primary }]}>
                {connectedAddress.substring(0, 8)}...{connectedAddress.substring(-8)}
              </Text>
              <Text style={[styles.walletLabel, { color: colors.brand.accent }]}>
                ✅ Connected
              </Text>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={[styles.connectButton, { backgroundColor: colors.brand.accent }]}
                onPress={handleConnectWallet}
              >
                <Text style={[styles.connectButtonText, { color: colors.background.primary }]}>
                  Connect Wallet
                </Text>
              </TouchableOpacity>
              <Text style={[styles.walletLabel, { color: colors.text.secondary }]}>
                Connect your wallet to continue
              </Text>
            </>
          )}
        </View>

        {walletConnected && (
          <>
            {/* Balance Display */}
            <View style={styles.balanceDisplayContainer}>
              <View style={styles.balanceCard}>
                <Text style={[styles.balanceTitle, { color: colors.text.secondary }]}>
                  SOL Balance
                </Text>
                <Text style={[styles.balanceAmount, { color: colors.brand.accent }]}>
                  {solBalance}
                </Text>
              </View>
              <View style={styles.balanceCard}>
                <Text style={[styles.balanceTitle, { color: colors.text.secondary }]}>
                  BZY Balance
                </Text>
                <Text style={[styles.balanceAmount, { color: colors.brand.accent }]}>
                  {bzySolBalance}
                </Text>
              </View>
            </View>
          </>
        )}

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tab,
                activeTab === tab && styles.activeTab
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab && styles.activeTabText
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Stream Type Indicator */}
        <View style={styles.streamTypeContainer}>
          <Ionicons name="help-circle" size={20} color={colors.text.secondary} />
          <Text style={[styles.streamTypeText, { color: colors.text.secondary }]}>
            SoundMoney Protocol pays both Streamers and Listeners in BZY pairs! Liquidity Providers and Staking Artists can earn in BZY too. Artists can create, update, and delete streaming metadata and monetize their data in{' '}
            <Text 
              style={[styles.streamTypeLink]} 
              onPress={() => {
                console.log('🔐 Opening Privacy Tools');
                setShowPrivacyTools(true);
              }}
            >
              Privacy Tools
            </Text>
            .
          </Text>
        </View>

        {/* Filter Buttons */}
        <View style={styles.filterContainer}>
          {filters.map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterButton,
                activeFilter === filter && styles.activeFilterButton
              ]}
              onPress={() => setActiveFilter(filter)}
            >
              <Text
                style={[
                  styles.filterText,
                  activeFilter === filter && styles.activeFilterText
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Transactions List */}
        <View style={styles.transactionsContainer}>
          {filteredTransactions.map(renderTransaction)}
        </View>

        {/* Edit Metadata Section */}
        <View style={styles.metadataSection}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Pool Management
          </Text>

          <View style={styles.inputContainer}>
            <Text style={[styles.inputLabel, { color: colors.text.secondary }]}>
              Pool Address
              {poolAddress ? '' : ' 💡 Click to get from Bezy'}
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background.card, color: colors.text.primary }]}
              value={poolAddress}
              onChangeText={setPoolAddress}
              onFocus={handlePoolAddressFocus}
              placeholder="Enter or click to get pool address from Bezy"
              placeholderTextColor={colors.text.secondary}
              editable={walletConnected && !loading}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={[styles.inputLabel, { color: colors.text.secondary }]}>
              Member Address
              {memberAddress ? '' : ' 💡 Click to get from Bezy'}
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background.card, color: colors.text.primary }]}
              value={memberAddress}
              onChangeText={setMemberAddress}
              onFocus={handleMemberAddressFocus}
              placeholder="Enter or click to get member address from Bezy"
              placeholderTextColor={colors.text.secondary}
              editable={walletConnected && !loading}
            />
          </View>

          <TouchableOpacity
            style={[styles.poolButton, { backgroundColor: colors.brand.primary, opacity: walletConnected ? 1 : 0.5 }]}
            onPress={handleConnectToPool}
            disabled={!walletConnected || loading}
          >
            <Text style={[styles.poolButtonText, { color: colors.background.primary }]}>
              Connect to Pool
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.poolButton, { backgroundColor: colors.background.card, borderWidth: 1, borderColor: colors.border.primary, opacity: walletConnected ? 1 : 0.5 }]}
            onPress={handleDisconnectFromPool}
            disabled={!walletConnected || loading}
          >
            <Text style={[styles.poolButtonText, { color: colors.text.primary }]}>
              Disconnect from Pool
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.poolButton, { backgroundColor: colors.brand.accent, opacity: walletConnected ? 1 : 0.5 }]}
            onPress={handleClaimAllTokens}
            disabled={!walletConnected || loading}
          >
            <Text style={[styles.poolButtonText, { color: colors.background.primary }]}>
              Claim All Tokens
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.connectWalletButton, { backgroundColor: colors.brand.secondary }]}
            onPress={handleEditMetadata}
            disabled={!walletConnected}
          >
            <Text style={[styles.connectWalletButtonText, { color: colors.background.primary }]}>
              Edit Metadata
            </Text>
          </TouchableOpacity>
        </View>

        {/* Net Balance Section */}
        <View style={styles.balanceSection}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Token Management
          </Text>

          <Text style={[styles.balanceDescription, { color: colors.text.secondary }]}>
            Fetch your current BZY balance from the blockchain and wrap additional BZY tokens for streaming payments.
          </Text>

          <TouchableOpacity
            style={[styles.fetchButton, { backgroundColor: colors.brand.orange, opacity: walletConnected ? 1 : 0.5 }]}
            onPress={handleFetchBalance}
            disabled={!walletConnected || loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.background.primary} />
            ) : (
              <Text style={[styles.fetchButtonText, { color: colors.background.primary }]}>
                Fetch Balance
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.wrapContainer}>
            <Text style={[styles.wrapLabel, { color: colors.text.secondary }]}>
              Amount of BZY to Wrap
            </Text>
            <Text style={[styles.wrapSubLabel, { color: colors.text.tertiary }]}>
              Available: {bzySolBalance} BZY
            </Text>
            <View style={styles.wrapInputContainer}>
              <TextInput
                style={[styles.wrapInput, { backgroundColor: colors.background.card, color: colors.text.primary }]}
                value={wrapAmount}
                onChangeText={setWrapAmount}
                placeholder="0"
                placeholderTextColor={colors.text.secondary}
                keyboardType="numeric"
                editable={walletConnected && !loading}
              />
              <TouchableOpacity
                style={[styles.wrapButton, { backgroundColor: colors.background.card, opacity: walletConnected ? 1 : 0.5 }]}
                onPress={handleWrapTokens}
                disabled={!walletConnected || loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={colors.text.primary} />
                ) : (
                  <Text style={[styles.wrapButtonText, { color: colors.text.primary }]}>
                    Wrap BZY
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Token Wrap Documentation Link */}
          <TouchableOpacity
            style={[styles.docLink, { backgroundColor: colors.background.card, borderLeftColor: colors.brand.accent }]}
            onPress={handleOpenTokenWrapDocs}
          >
            <View style={styles.docLinkContent}>
              <Ionicons name="information-circle" size={20} color={colors.brand.accent} />
              <View style={styles.docLinkText}>
                <Text style={[styles.docLinkTitle, { color: colors.text.primary }]}>
                  Learn About Token Wrapping
                </Text>
                <Text style={[styles.docLinkDescription, { color: colors.text.secondary }]}>
                  View Solana documentation on token wrapping
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />
          </TouchableOpacity>
        </View>

      </ScrollView>

      {/* Edit Metadata Modal */}
      <EditMetadataModal
        visible={showEditMetadataModal}
        onClose={handleCloseEditMetadata}
        onSave={handleSaveMetadata}
      />

      {/* Privacy Tools Modal */}
      <PrivacyToolsModal
        visible={showPrivacyTools}
        onClose={() => setShowPrivacyTools(false)}
      />

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h1,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 40,
  },
  networkSelectorContainer: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  networkButtonsContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  networkButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  networkButtonActive: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  networkButtonText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  networkButtonTextActive: {
    color: colors.background.primary,
    fontWeight: '600',
  },
  networkContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  networkItem: {
    flex: 1,
  },
  networkLabel: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  networkValue: {
    ...typography.body,
    fontWeight: '600',
  },
  walletContainer: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  walletAddress: {
    ...typography.h2,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  walletLabel: {
    ...typography.caption,
    fontWeight: '500',
  },
  connectButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  connectButtonText: {
    ...typography.body,
    fontWeight: '600',
  },
  balanceDisplayContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  balanceCard: {
    flex: 1,
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
    alignItems: 'center',
  },
  balanceTitle: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  balanceAmount: {
    ...typography.h3,
    fontWeight: '700',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  tab: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.background.card,
  },
  activeTab: {
    backgroundColor: colors.text.primary,
  },
  tabText: {
    ...typography.body,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  activeTabText: {
    color: colors.background.primary,
    fontWeight: '600',
  },
  streamTypeContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  streamTypeText: {
    ...typography.caption,
    flex: 1,
    lineHeight: 18,
  },
  streamTypeLink: {
    color: colors.brand.accent,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  filterButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.background.card,
  },
  activeFilterButton: {
    backgroundColor: colors.brand.accent,
  },
  filterText: {
    ...typography.body,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  activeFilterText: {
    color: colors.background.primary,
    fontWeight: '600',
  },
  transactionsContainer: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  transactionLeft: {
    flex: 1,
  },
  transactionAddress: {
    ...typography.body,
    fontWeight: '500',
    marginBottom: 4,
  },
  transactionTime: {
    ...typography.caption,
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionToken: {
    ...typography.caption,
    marginBottom: 4,
  },
  transactionAmount: {
    ...typography.body,
    fontWeight: '600',
  },
  metadataSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.h2,
    fontWeight: '600',
    marginBottom: spacing.lg,
  },
  inputContainer: {
    marginBottom: spacing.lg,
  },
  inputLabel: {
    ...typography.body,
    fontWeight: '500',
    marginBottom: spacing.sm,
  },
  input: {
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  poolButton: {
    borderRadius: 8,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  poolButtonText: {
    ...typography.body,
    fontWeight: '600',
  },
  connectWalletButton: {
    borderRadius: 8,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  connectWalletButtonText: {
    ...typography.body,
    fontWeight: '600',
  },
  balanceSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  balanceDescription: {
    ...typography.caption,
    lineHeight: 18,
    marginBottom: spacing.lg,
  },
  fetchButton: {
    borderRadius: 8,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  fetchButtonText: {
    ...typography.body,
    fontWeight: '600',
  },
  wrapContainer: {
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  wrapLabel: {
    ...typography.body,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  wrapSubLabel: {
    ...typography.caption,
    marginBottom: spacing.sm,
  },
  wrapInputContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  wrapInput: {
    flex: 1,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  wrapButton: {
    borderRadius: 8,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  wrapButtonText: {
    ...typography.body,
    fontWeight: '600',
  },
  docLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: 8,
    borderLeftWidth: 4,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  docLinkContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  docLinkText: {
    flex: 1,
  },
  docLinkTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  docLinkDescription: {
    ...typography.caption,
  },
});
