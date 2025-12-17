import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { EditMetadataModal } from '../components/EditMetadataModal';

const { width } = Dimensions.get('window');

interface StreamingPaymentsScreenProps {
  navigation?: any;
}

interface StreamTransaction {
  id: string;
  address: string;
  amount: string;
  time: string;
  type: 'incoming' | 'outgoing';
  token: string;
}

export const StreamingPaymentsScreen: React.FC<StreamingPaymentsScreenProps> = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('Streams');
  const [activeFilter, setActiveFilter] = useState('Incoming');
  const [poolAddress, setPoolAddress] = useState('');
  const [memberAddress, setMemberAddress] = useState('');
  const [wrapAmount, setWrapAmount] = useState('');
  const [showEditMetadataModal, setShowEditMetadataModal] = useState(false);

  const walletAddress = '999.50652019';
  const networkType = 'Goerli';
  const accountType = 'Regular account';
  const netBalance = '2';

  const streamTransactions: StreamTransaction[] = [
    {
      id: '1',
      address: '0x12312...236xd4432',
      amount: '80.33401939',
      time: '1 minute',
      type: 'incoming',
      token: 'fDAIx'
    },
    {
      id: '2',
      address: '201939288946/day',
      amount: '80.33401939',
      time: '1 minute',
      type: 'incoming',
      token: 'fDAIx'
    },
    {
      id: '3',
      address: '0x12312...236xd4432',
      amount: '80.33401939',
      time: '1 minute',
      type: 'outgoing',
      token: 'fDAIx'
    },
  ];

  const tabs = ['Streams', 'Indexes', 'Super Tokens'];
  const filters = ['Incoming', 'Outgoing'];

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
    console.log('Saving metadata:', metadata);
    // Handle metadata save logic here
  };

  const handleFetchBalance = () => {
    console.log('Fetching balance...');
  };

  const handleWrapTokens = () => {
    console.log('Wrapping tokens:', wrapAmount);
  };

  const handleConnectToPool = () => {
    console.log('Connecting to pool:', poolAddress);
  };

  const handleDisconnectFromPool = () => {
    console.log('Disconnecting from pool');
  };

  const handleClaimAllTokens = () => {
    console.log('Claiming all tokens');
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
              Network
            </Text>
            <Text style={[styles.networkValue, { color: colors.text.primary }]}>
              {accountType}
            </Text>
          </View>
        </View>

        {/* Wallet Address */}
        <View style={styles.walletContainer}>
          <Text style={[styles.walletAddress, { color: colors.text.primary }]}>
            {walletAddress}
          </Text>
          <Text style={[styles.walletLabel, { color: colors.text.secondary }]}>
            fDAIx
          </Text>
        </View>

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
            Stream represents super token flow between a sender and a receiver. Sender creates, updates, and deletes streams, while receiver accounts can only read. Each stream may span over a period from the creation to deletion based on user's use case.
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
            Edit Metadata
          </Text>

          <View style={styles.inputContainer}>
            <Text style={[styles.inputLabel, { color: colors.text.secondary }]}>
              Pool Address
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background.card, color: colors.text.primary }]}
              value={poolAddress}
              onChangeText={setPoolAddress}
              placeholder="Enter pool address"
              placeholderTextColor={colors.text.secondary}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={[styles.inputLabel, { color: colors.text.secondary }]}>
              Member Address
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background.card, color: colors.text.primary }]}
              value={memberAddress}
              onChangeText={setMemberAddress}
              placeholder="Enter member address"
              placeholderTextColor={colors.text.secondary}
            />
          </View>

          <TouchableOpacity
            style={[styles.poolButton, { backgroundColor: colors.brand.primary }]}
            onPress={handleConnectToPool}
          >
            <Text style={[styles.poolButtonText, { color: colors.background.primary }]}>
              Connect to Pool
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.poolButton, { backgroundColor: colors.background.card, borderWidth: 1, borderColor: colors.border.primary }]}
            onPress={handleDisconnectFromPool}
          >
            <Text style={[styles.poolButtonText, { color: colors.text.primary }]}>
              Disconnect from Pool
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.poolButton, { backgroundColor: colors.brand.accent }]}
            onPress={handleClaimAllTokens}
          >
            <Text style={[styles.poolButtonText, { color: colors.background.primary }]}>
              Claim All Tokens
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.connectWalletButton, { backgroundColor: colors.brand.secondary }]}
            onPress={handleEditMetadata}
          >
            <Text style={[styles.connectWalletButtonText, { color: colors.background.primary }]}>
              Edit Metadata
            </Text>
          </TouchableOpacity>
        </View>

        {/* Net Balance Section */}
        <View style={styles.balanceSection}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Net Balance
          </Text>

          <View style={styles.balanceContainer}>
            <Ionicons name="help-circle" size={32} color={colors.text.secondary} />
            <Text style={[styles.balanceValue, { color: colors.text.primary }]}>
              {netBalance}
            </Text>
          </View>

          <Text style={[styles.balanceDescription, { color: colors.text.secondary }]}>
            Enter your token/address in the code editor, then click Fetch Balance to compare your net balance from the subgraph with this blockchain balance.
          </Text>

          <TouchableOpacity
            style={[styles.fetchButton, { backgroundColor: colors.brand.orange }]}
            onPress={handleFetchBalance}
          >
            <Text style={[styles.fetchButtonText, { color: colors.background.primary }]}>
              Fetch Balance
            </Text>
          </TouchableOpacity>

          <View style={styles.wrapContainer}>
            <Text style={[styles.wrapLabel, { color: colors.text.secondary }]}>
              Amount to Wrap
            </Text>
            <View style={styles.wrapInputContainer}>
              <TextInput
                style={[styles.wrapInput, { backgroundColor: colors.background.card, color: colors.text.primary }]}
                value={wrapAmount}
                onChangeText={setWrapAmount}
                placeholder="0"
                placeholderTextColor={colors.text.secondary}
                keyboardType="numeric"
              />
              <TouchableOpacity
                style={[styles.wrapButton, { backgroundColor: colors.background.card }]}
                onPress={handleWrapTokens}
              >
                <Text style={[styles.wrapButtonText, { color: colors.text.primary }]}>
                  Wrap Tokens
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

      </ScrollView>

      {/* Edit Metadata Modal */}
      <EditMetadataModal
        visible={showEditMetadataModal}
        onClose={handleCloseEditMetadata}
        onSave={handleSaveMetadata}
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
  balanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  balanceValue: {
    ...typography.h1,
    fontWeight: '700',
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
  },
  wrapLabel: {
    ...typography.body,
    fontWeight: '500',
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
});