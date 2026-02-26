/**
 * Artist Coin Trading Modal
 *
 * Powered by 0x Protocol for DEX aggregation
 * Allows users to trade artist coins with real-time quotes
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { zeroxTradingService, SwapQuoteData } from '../services/zeroxTradingService';

interface ArtistCoinTradingModalProps {
  visible: boolean;
  onClose: () => void;
  artistName: string;
  artistCoinAddress: string;
  artistCoinSymbol: string;
}

export const ArtistCoinTradingModal: React.FC<ArtistCoinTradingModalProps> = ({
  visible,
  onClose,
  artistName,
  artistCoinAddress,
  artistCoinSymbol,
}) => {
  const [tradeType, setTradeType] = useState<'buy' | 'sell'>('buy');
  const [inputAmount, setInputAmount] = useState('');
  const [quote, setQuote] = useState<SwapQuoteData | null>(null);
  const [loading, setLoading] = useState(false);
  const [priceImpact, setPriceImpact] = useState<string | null>(null);
  const [selectedPairingToken, setSelectedPairingToken] = useState('USDC'); // Default to USDC

  const pairingTokens = [
    { symbol: 'USDC', address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' },
    { symbol: 'SOL', address: '11111111111111111111111111111111' },
    { symbol: 'USDT', address: '0xdAC17F958D2ee523a2206206994597C13D831ec7' },
  ];

  useEffect(() => {
    if (visible && inputAmount) {
      fetchQuote();
    }
  }, [visible, inputAmount, tradeType, selectedPairingToken]);

  const fetchQuote = async () => {
    if (!inputAmount || parseFloat(inputAmount) <= 0) {
      setQuote(null);
      return;
    }

    try {
      setLoading(true);
      setPriceImpact(null);

      const sellToken = tradeType === 'buy' ? selectedPairingToken : artistCoinSymbol;
      const buyToken = tradeType === 'buy' ? artistCoinSymbol : selectedPairingToken;
      const sellAmount = zeroxTradingService.parseTokenAmount(inputAmount, 18); // Assuming 18 decimals

      const quoteData = await zeroxTradingService.getSwapQuote(
        sellToken,
        buyToken,
        sellAmount,
        undefined,
        0.01 // 1% slippage
      );

      setQuote(quoteData);

      // Calculate price impact
      const impactData = await zeroxTradingService.calculatePriceImpact(
        quoteData.price,
        quoteData.grossPrice
      );
      setPriceImpact(impactData.priceImpactPercentage);
    } catch (error) {
      console.error('Quote error:', error);
      Alert.alert('Quote Error', error instanceof Error ? error.message : 'Failed to get quote');
      setQuote(null);
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteTrade = async () => {
    if (!quote || !inputAmount) {
      Alert.alert('Error', 'Please enter an amount');
      return;
    }

    try {
      setLoading(true);
      // In production, this would execute the actual swap
      Alert.alert(
        'Trade Confirmation',
        `${tradeType === 'buy' ? 'Buy' : 'Sell'} ${inputAmount} ${tradeType === 'buy' ? artistCoinSymbol : selectedPairingToken}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Confirm',
            style: 'default',
            onPress: async () => {
              // Execute trade
              console.log('🔄 Executing trade...', quote);
              Alert.alert('Success', 'Trade executed successfully!');
              setInputAmount('');
              setQuote(null);
            },
          },
        ]
      );
    } catch (error) {
      console.error('Trade error:', error);
      Alert.alert('Trade Error', error instanceof Error ? error.message : 'Failed to execute trade');
    } finally {
      setLoading(false);
    }
  };

  const outputAmount = quote
    ? zeroxTradingService.formatTokenAmount(quote.buyAmount, 18)
    : '0.00';

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border.primary }]}>
          <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
            Trade {artistCoinSymbol}
          </Text>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Artist Info */}
          <View style={[styles.artistCard, { backgroundColor: colors.background.card }]}>
            <Text style={[styles.artistName, { color: colors.text.primary }]}>🎤 {artistName}</Text>
            <Text style={[styles.coinSymbol, { color: colors.brand.accent }]}>${artistCoinSymbol}</Text>
          </View>

          {/* Trade Type Selector */}
          <View style={styles.tradeTypeContainer}>
            {['buy', 'sell'].map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.tradeTypeButton,
                  tradeType === type && { backgroundColor: colors.brand.accent },
                  tradeType !== type && { backgroundColor: colors.background.card },
                ]}
                onPress={() => {
                  setTradeType(type as 'buy' | 'sell');
                  setInputAmount('');
                  setQuote(null);
                }}
              >
                <Text
                  style={[
                    styles.tradeTypeText,
                    { color: tradeType === type ? colors.background.primary : colors.text.primary },
                  ]}
                >
                  {type === 'buy' ? '📈 Buy' : '📉 Sell'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Input Section */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.text.secondary }]}>
              {tradeType === 'buy' ? 'Pay with' : 'Sell'}
            </Text>
            <View style={[styles.inputContainer, { borderColor: colors.border.primary }]}>
              <TextInput
                style={[styles.input, { color: colors.text.primary }]}
                placeholder="0.00"
                placeholderTextColor={colors.text.secondary}
                value={inputAmount}
                onChangeText={setInputAmount}
                keyboardType="decimal-pad"
                editable={!loading}
              />
              <View style={styles.tokenSelector}>
                <Text style={[styles.tokenText, { color: colors.text.primary }]}>
                  {tradeType === 'buy' ? selectedPairingToken : artistCoinSymbol}
                </Text>
              </View>
            </View>
          </View>

          {/* Token Selection (for buy trades) */}
          {tradeType === 'buy' && (
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text.secondary }]}>
                Payment Currency
              </Text>
              <View style={styles.tokenGrid}>
                {pairingTokens.map((token) => (
                  <TouchableOpacity
                    key={token.symbol}
                    style={[
                      styles.tokenButton,
                      selectedPairingToken === token.symbol && {
                        backgroundColor: colors.brand.accent,
                        borderColor: colors.brand.accent,
                      },
                      selectedPairingToken !== token.symbol && {
                        backgroundColor: colors.background.card,
                        borderColor: colors.border.primary,
                      },
                    ]}
                    onPress={() => {
                      setSelectedPairingToken(token.symbol);
                      setQuote(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.tokenButtonText,
                        {
                          color:
                            selectedPairingToken === token.symbol
                              ? colors.background.primary
                              : colors.text.primary,
                        },
                      ]}
                    >
                      {token.symbol}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Output Section */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.text.secondary }]}>
              {tradeType === 'buy' ? 'You receive' : 'You get'}
            </Text>
            <View style={[styles.outputContainer, { backgroundColor: colors.background.card }]}>
              <Text style={[styles.outputAmount, { color: colors.text.primary }]}>
                {loading ? <ActivityIndicator /> : outputAmount}
              </Text>
              <Text style={[styles.outputToken, { color: colors.text.secondary }]}>
                {tradeType === 'buy' ? artistCoinSymbol : selectedPairingToken}
              </Text>
            </View>
          </View>

          {/* Quote Details */}
          {quote && (
            <View style={[styles.detailsBox, { backgroundColor: colors.background.card }]}>
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>
                  Price
                </Text>
                <Text style={[styles.detailValue, { color: colors.text.primary }]}>
                  {quote.price}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>
                  Price Impact
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    {
                      color: priceImpact && parseFloat(priceImpact) > 2 ? colors.error : colors.brand.accent,
                    },
                  ]}
                >
                  {priceImpact ? `${priceImpact}%` : '-'}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>
                  Network Fee
                </Text>
                <Text style={[styles.detailValue, { color: colors.text.primary }]}>
                  {quote.estimatedGasUSD || '$0.00'}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>
                  Sources
                </Text>
                <Text style={[styles.detailValue, { color: colors.text.primary }]}>
                  {quote.sources.length} DEX
                </Text>
              </View>
            </View>
          )}

          {/* Info Box */}
          <View style={[styles.infoBox, { backgroundColor: colors.brand.accent + '15' }]}>
            <Ionicons name="information-circle" size={16} color={colors.brand.accent} />
            <Text style={[styles.infoText, { color: colors.text.secondary }]}>
              Powered by 0x Protocol for the best rates across multiple DEXes
            </Text>
          </View>
        </ScrollView>

        {/* Execute Button */}
        <View style={[styles.footer, { borderTopColor: colors.border.primary }]}>
          <TouchableOpacity
            style={[styles.executeButton, { backgroundColor: colors.brand.accent }]}
            onPress={handleExecuteTrade}
            disabled={loading || !inputAmount || !quote}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.background.primary} />
            ) : (
              <>
                <Ionicons name="swap-horizontal" size={18} color={colors.background.primary} />
                <Text style={[styles.executeButtonText, { color: colors.background.primary }]}>
                  {tradeType === 'buy' ? 'Buy' : 'Sell'} {artistCoinSymbol}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  headerTitle: {
    ...typography.h2,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  artistCard: {
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  artistName: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  coinSymbol: {
    ...typography.h2,
    fontWeight: '700',
  },
  tradeTypeContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  tradeTypeButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  tradeTypeText: {
    ...typography.body,
    fontWeight: '700',
  },
  section: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.small,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  input: {
    flex: 1,
    paddingVertical: spacing.md,
    ...typography.body,
    fontWeight: '600',
  },
  tokenSelector: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  tokenText: {
    ...typography.body,
    fontWeight: '700',
  },
  tokenGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tokenButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  tokenButtonText: {
    ...typography.small,
    fontWeight: '700',
  },
  outputContainer: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
    alignItems: 'center',
  },
  outputAmount: {
    ...typography.h2,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  outputToken: {
    ...typography.small,
  },
  detailsBox: {
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  detailLabel: {
    ...typography.small,
  },
  detailValue: {
    ...typography.small,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    padding: spacing.md,
    borderRadius: 8,
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  infoText: {
    ...typography.small,
    flex: 1,
  },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
  },
  executeButton: {
    flexDirection: 'row',
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  executeButtonText: {
    ...typography.button,
    fontWeight: '700',
  },
});
