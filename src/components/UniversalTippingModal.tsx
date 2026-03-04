/**
 * Universal Tipping Modal Component
 * Allows users to send cross-chain tips to streamers
 * Integrated into LiveEventsScreen
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  FlatList,
  Image,
  Alert,
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useUniversalTipping } from '../hooks/useUniversalTipping';
import { TipToken, Tip } from '../services/universalTippingService';

interface UniversalTippingModalProps {
  visible: boolean;
  streamerAddress: string;
  streamerName: string;
  streamEventId?: string;
  userAddress?: string;
  onClose: () => void;
  onTipSent?: (tip: any) => void;
}

export default function UniversalTippingModal({
  visible,
  streamerAddress,
  streamerName,
  streamEventId,
  userAddress,
  onClose,
  onTipSent,
}: UniversalTippingModalProps) {
  const [tippingState, tippingActions] = useUniversalTipping(userAddress);
  const [activeTab, setActiveTab] = useState<'tip' | 'history'>('tip');
  const [showTokenPicker, setShowTokenPicker] = useState(false);

  // Fetch streamer stats and tips on open
  useEffect(() => {
    if (visible) {
      tippingActions.fetchStreamerStats(streamerAddress);
      tippingActions.fetchStreamerTips(streamerAddress);
      if (streamEventId) {
        tippingActions.fetchStreamEventTips(streamEventId);
      }
    }
  }, [visible, streamerAddress, streamEventId]);

  // Handle successful tip
  useEffect(() => {
    if (tippingState.success && tippingState.lastTipId) {
      Alert.alert('Success', tippingState.success);
      tippingActions.clearSuccess();

      // Refresh tips list
      tippingActions.fetchStreamerTips(streamerAddress);
      if (streamEventId) {
        tippingActions.fetchStreamEventTips(streamEventId);
      }

      // Call callback
      if (onTipSent) {
        onTipSent({ tipId: tippingState.lastTipId });
      }
    }
  }, [tippingState.success]);

  // Handle error
  useEffect(() => {
    if (tippingState.error) {
      Alert.alert('Error', tippingState.error);
      tippingActions.clearError();
    }
  }, [tippingState.error]);

  const handleSendTip = async () => {
    if (!userAddress) {
      Alert.alert('Error', 'Please connect your wallet to send tips');
      return;
    }

    const tip = await tippingActions.sendTip(streamerAddress, streamEventId);
    if (tip) {
      tippingActions.reset();
      setActiveTab('history');
    }
  };

  const renderChainSelector = () => (
    <View style={styles.chainSelector}>
      <Text style={styles.sectionLabel}>Select Chain</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chainScroll}>
        {(['solana', 'ethereum', 'polygon', 'optimism', 'arbitrum', 'base'] as const).map((chain) => (
          <TouchableOpacity
            key={chain}
            style={[
              styles.chainButton,
              tippingState.selectedChain === chain && styles.chainButtonActive,
            ]}
            onPress={() => tippingActions.setSelectedChain(chain)}
          >
            <Text
              style={[
                styles.chainButtonText,
                tippingState.selectedChain === chain && styles.chainButtonTextActive,
              ]}
            >
              {chain.charAt(0).toUpperCase() + chain.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderTokenSelector = () => (
    <View style={styles.tokenSelector}>
      <TouchableOpacity
        style={styles.tokenButton}
        onPress={() => setShowTokenPicker(!showTokenPicker)}
      >
        <View style={styles.selectedTokenInfo}>
          {tippingState.selectedToken?.logoURI && (
            <Image
              source={{ uri: tippingState.selectedToken.logoURI }}
              style={styles.tokenLogo}
            />
          )}
          <View>
            <Text style={styles.tokenName}>
              {tippingState.selectedToken?.symbol || 'Select Token'}
            </Text>
            <Text style={styles.tokenChain}>
              {tippingState.selectedToken?.name}
            </Text>
          </View>
        </View>
        <MaterialIcons name="expand-more" size={24} color="#007AFF" />
      </TouchableOpacity>

      {showTokenPicker && (
        <ScrollView style={styles.tokenPicker} nestedScrollEnabled>
          {tippingState.supportedTokens
            .filter((t) => t.chain === tippingState.selectedChain)
            .map((token) => (
              <TouchableOpacity
                key={`${token.chain}-${token.symbol}`}
                style={styles.tokenPickerItem}
                onPress={() => {
                  tippingActions.setSelectedToken(token);
                  setShowTokenPicker(false);
                }}
              >
                {token.logoURI && (
                  <Image source={{ uri: token.logoURI }} style={styles.tokenLogoSmall} />
                )}
                <View style={styles.tokenPickerInfo}>
                  <Text style={styles.tokenPickerSymbol}>{token.symbol}</Text>
                  <Text style={styles.tokenPickerName}>{token.name}</Text>
                </View>
                <Text style={styles.tokenPickerRate}>
                  ${token.exchangeRate.toFixed(2)}
                </Text>
              </TouchableOpacity>
            ))}
        </ScrollView>
      )}
    </View>
  );

  const renderTipForm = () => (
    <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.formSection}>
        <Text style={styles.label}>Amount ({tippingState.selectedToken?.symbol})</Text>
        <View style={styles.amountInputContainer}>
          <TextInput
            style={styles.amountInput}
            placeholder="0.00"
            placeholderTextColor="#999"
            keyboardType="decimal-pad"
            value={tippingState.tipAmount}
            onChangeText={tippingActions.setTipAmount}
          />
          <Text style={styles.amountCurrency}>
            ${tippingState.tipAmountUSD.toFixed(2)}
          </Text>
        </View>
      </View>

      <View style={styles.quickAmounts}>
        {[1, 5, 10, 25].map((usdAmount) => (
          <TouchableOpacity
            key={usdAmount}
            style={styles.quickAmountButton}
            onPress={() => {
              if (tippingState.selectedToken) {
                const tokenAmount = (usdAmount / tippingState.selectedToken.exchangeRate).toFixed(6);
                tippingActions.setTipAmount(tokenAmount);
              }
            }}
          >
            <Text style={styles.quickAmountText}>${usdAmount}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.formSection}>
        <Text style={styles.label}>Message (Optional)</Text>
        <TextInput
          style={styles.messageInput}
          placeholder="Add a message for the streamer..."
          placeholderTextColor="#999"
          multiline
          maxLength={280}
          value={tippingState.tipMessage}
          onChangeText={tippingActions.setTipMessage}
        />
        <Text style={styles.charCount}>
          {tippingState.tipMessage.length}/280
        </Text>
      </View>

      {/* Fee breakdown */}
      <View style={styles.feeBreakdown}>
        <View style={styles.feeRow}>
          <Text style={styles.feeLabel}>Tip Amount</Text>
          <Text style={styles.feeValue}>
            {tippingState.tipAmount || '0'} {tippingState.selectedToken?.symbol}
          </Text>
        </View>
        <View style={styles.feeRow}>
          <Text style={styles.feeLabel}>Network Fee</Text>
          <Text style={styles.feeValue}>${tippingState.estimatedFee.toFixed(4)}</Text>
        </View>
        <View style={[styles.feeRow, styles.feeRowTotal]}>
          <Text style={styles.feeLabelTotal}>Total</Text>
          <Text style={styles.feeValueTotal}>
            ${(tippingState.tipAmountUSD + tippingState.estimatedFee).toFixed(2)}
          </Text>
        </View>
      </View>

      {/* Send button */}
      <TouchableOpacity
        style={[
          styles.sendButton,
          (!tippingState.isValidTip || tippingState.isSending) && styles.sendButtonDisabled,
        ]}
        onPress={handleSendTip}
        disabled={!tippingState.isValidTip || tippingState.isSending}
      >
        {tippingState.isSending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <MaterialIcons name="volunteer-activism" size={20} color="#fff" />
            <Text style={styles.sendButtonText}>Send Tip</Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );

  const renderTipHistory = () => {
    const tips = streamEventId ? tippingState.streamEventTips : tippingState.streamerTips;

    if (tips.length === 0) {
      return (
        <View style={styles.emptyState}>
          <MaterialIcons name="card-giftcard" size={48} color="#ccc" />
          <Text style={styles.emptyStateText}>No tips yet</Text>
          <Text style={styles.emptyStateSubtext}>Be the first to support {streamerName}!</Text>
        </View>
      );
    }

    return (
      <FlatList
        data={tips}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.tipHistoryItem}>
            <View style={styles.tipHeader}>
              <Text style={styles.tipperName}>
                {item.tipper.displayName || `${item.tipper.address.slice(0, 6)}...`}
              </Text>
              <Text style={styles.tipTime}>
                {new Date(item.timestamp).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.tipAmount}>
              <Text style={styles.tipAmountValue}>
                {item.amount.quantity.toFixed(4)} {item.amount.token.symbol}
              </Text>
              <Text style={styles.tipAmountUSD}>
                ${item.amount.usdValue.toFixed(2)}
              </Text>
            </View>
            {item.message && (
              <Text style={styles.tipMessage}>{item.message}</Text>
            )}
            <View style={[styles.tipStatus, item.status === 'confirmed' && styles.statusConfirmed]}>
              <Text style={styles.tipStatusText}>
                {item.status === 'confirmed' ? '✓ Confirmed' : 'Pending...'}
              </Text>
            </View>
          </View>
        )}
        scrollEnabled={false}
        contentContainerStyle={styles.historyList}
      />
    );
  };

  const renderStreamerStats = () => {
    if (!tippingState.streamerStats) {
      return null;
    }

    const stats = tippingState.streamerStats;

    return (
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>${stats.totalEarningsUSD.toFixed(0)}</Text>
          <Text style={styles.statLabel}>Total Earned</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.tipCount}</Text>
          <Text style={styles.statLabel}>Tips Received</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {stats.topTippers.length > 0 ? stats.topTippers[0].displayName || '...' : 'N/A'}
          </Text>
          <Text style={styles.statLabel}>Top Tipper</Text>
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Send a Tip to {streamerName}</Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Streamer Stats */}
        {renderStreamerStats()}

        {/* Tab Selector */}
        <View style={styles.tabSelector}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'tip' && styles.tabActive]}
            onPress={() => setActiveTab('tip')}
          >
            <Text style={[styles.tabText, activeTab === 'tip' && styles.tabTextActive]}>
              Send Tip
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'history' && styles.tabActive]}
            onPress={() => setActiveTab('history')}
          >
            <Text style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}>
              Tips ({tippingState.streamerTips.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        {activeTab === 'tip' ? (
          <>
            {renderChainSelector()}
            {renderTokenSelector()}
            {renderTipForm()}
          </>
        ) : (
          renderTipHistory()
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },

  // Stats
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#007AFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
  },

  // Tabs
  tabSelector: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#007AFF',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  tabTextActive: {
    color: '#007AFF',
  },

  // Chain selector
  chainSelector: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  chainScroll: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  chainButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  chainButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  chainButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#666',
  },
  chainButtonTextActive: {
    color: '#fff',
  },

  // Token selector
  tokenSelector: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  tokenButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#f9f9f9',
  },
  selectedTokenInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  tokenLogo: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  tokenName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  tokenChain: {
    fontSize: 12,
    color: '#999',
  },
  tokenPicker: {
    maxHeight: 200,
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  tokenPickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    gap: 10,
  },
  tokenLogoSmall: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  tokenPickerInfo: {
    flex: 1,
  },
  tokenPickerSymbol: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
  },
  tokenPickerName: {
    fontSize: 12,
    color: '#999',
  },
  tokenPickerRate: {
    fontSize: 13,
    fontWeight: '600',
    color: '#007AFF',
  },

  // Form
  formContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  formSection: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    paddingHorizontal: 12,
  },
  amountInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    paddingVertical: 12,
  },
  amountCurrency: {
    fontSize: 14,
    color: '#999',
    marginLeft: 8,
  },
  quickAmounts: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  quickAmountButton: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  quickAmountText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#007AFF',
    textAlign: 'center',
  },
  messageInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#000',
    maxHeight: 100,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
    textAlign: 'right',
  },

  // Fee breakdown
  feeBreakdown: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  feeRowTotal: {
    paddingTopMargin: 8,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  feeLabel: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  feeLabelTotal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#000',
  },
  feeValue: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  feeValueTotal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#007AFF',
  },

  // Send button
  sendButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 20,
    gap: 8,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },

  // History
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#999',
    marginTop: 12,
  },
  emptyStateSubtext: {
    fontSize: 13,
    color: '#ccc',
    marginTop: 4,
  },
  historyList: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  tipHistoryItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  tipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tipperName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
  },
  tipTime: {
    fontSize: 12,
    color: '#999',
  },
  tipAmount: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  tipAmountValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#007AFF',
  },
  tipAmountUSD: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  tipMessage: {
    fontSize: 13,
    color: '#333',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  tipStatus: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#fff3cd',
    borderRadius: 6,
  },
  statusConfirmed: {
    backgroundColor: '#d4edda',
  },
  tipStatusText: {
    fontSize: 12,
    color: '#856404',
  },
});
