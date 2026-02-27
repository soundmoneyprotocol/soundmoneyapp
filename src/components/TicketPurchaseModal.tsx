/**
 * Ticket Purchase Modal
 *
 * cNFT ticket purchase flow with multi-currency pricing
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { cnftTicketingService, TicketPurchaseRequest } from '../services/cnftTicketingService';
import { KydLabsEvent } from '../services/kydlabsService';
import { walletManagementService } from '../services/walletManagementService';
import { priceConversionService, PriceData } from '../services/priceConversionService';

interface TicketPurchaseModalProps {
  visible: boolean;
  event: KydLabsEvent | null;
  onClose: () => void;
  onPurchaseSuccess: () => void;
}

export const TicketPurchaseModal: React.FC<TicketPurchaseModalProps> = ({
  visible,
  event,
  onClose,
  onPurchaseSuccess,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [ticketType, setTicketType] = useState<'general' | 'vip' | 'premium'>('general');
  const [currency, setCurrency] = useState<'SOL' | 'BZY' | 'USDC'>('SOL');
  const [loading, setLoading] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletLoading, setWalletLoading] = useState(true);
  const [prices, setPrices] = useState<PriceData | null>(null);
  const [pricesLoading, setPricesLoading] = useState(true);

  // Get connected wallet and fetch prices on mount or when visible changes
  useEffect(() => {
    if (visible) {
      loadConnectedWallet();
      loadPrices();
    }
  }, [visible]);

  const loadConnectedWallet = async () => {
    try {
      setWalletLoading(true);
      const primaryWallet = await walletManagementService.getPrimaryWallet();

      if (primaryWallet) {
        console.log(`✅ Using wallet: ${primaryWallet.address.substring(0, 8)}...`);
        setWalletAddress(primaryWallet.address);
      } else {
        console.warn('⚠️ No connected wallet found');
        const demoWallet = '7h5Ky7n3Z2x9Q4w1p6m8L9v3c5d1e7f9g2h4j5k6l';
        setWalletAddress(demoWallet);
      }
    } catch (error) {
      console.error('Failed to load wallet:', error);
      const demoWallet = '7h5Ky7n3Z2x9Q4w1p6m8L9v3c5d1e7f9g2h4j5k6l';
      setWalletAddress(demoWallet);
    } finally {
      setWalletLoading(false);
    }
  };

  const loadPrices = async () => {
    try {
      setPricesLoading(true);
      console.log('💰 Fetching live prices...');
      const fetchedPrices = await priceConversionService.fetchPrices();
      setPrices(fetchedPrices);
      console.log('✅ Prices loaded:', fetchedPrices);
    } catch (error) {
      console.error('Failed to fetch prices:', error);
      setPrices(priceConversionService.getPrices());
    } finally {
      setPricesLoading(false);
    }
  };

  // Calculate pricing
  const getTicketPrice = () => {
    const basePrice = event?.ticketInfo.price || 0;
    switch (ticketType) {
      case 'vip':
        return basePrice * 1.5;
      case 'premium':
        return basePrice * 3;
      default:
        return basePrice;
    }
  };

  const ticketPrice = getTicketPrice();
  const totalPriceUSD = ticketPrice * quantity;

  // Convert USD to different currencies
  const getPriceInCurrency = (usdAmount: number, curr: 'SOL' | 'BZY' | 'USDC'): number => {
    if (!prices) return 0;
    return usdAmount / prices[curr];
  };

  const totalInSOL = getPriceInCurrency(totalPriceUSD, 'SOL');
  const totalInBZY = getPriceInCurrency(totalPriceUSD, 'BZY');
  const totalInUSDC = getPriceInCurrency(totalPriceUSD, 'USDC');

  const getTotalInSelectedCurrency = () => {
    switch (currency) {
      case 'SOL':
        return totalInSOL;
      case 'BZY':
        return totalInBZY;
      case 'USDC':
        return totalInUSDC;
      default:
        return totalInSOL;
    }
  };

  const handlePurchase = async () => {
    if (!event || !walletAddress) return;

    try {
      setLoading(true);
      console.log('🎫 Processing purchase...');

      await cnftTicketingService.initialize();

      const purchaseRequest: TicketPurchaseRequest = {
        eventId: event.id,
        eventTitle: event.title,
        eventDate: event.date,
        eventVenue: event.venue.name,
        quantity,
        ticketType,
        price: ticketPrice,
        currency: currency === 'USDC' ? 'SOL' : currency, // cNFT service expects SOL/BZY
        buyerWallet: walletAddress,
      };

      const result = await cnftTicketingService.purchaseTicket(purchaseRequest);

      if (result.success) {
        console.log('✅ Purchase successful!');
        Alert.alert(
          '🎉 Purchase Successful!',
          `You bought ${quantity} ${ticketType.toUpperCase()} ticket(s) for ${event.title}!\n\nTransaction: ${result.transactionHash?.substring(0, 20)}...`,
          [
            {
              text: 'View My Tickets',
              onPress: () => {
                onPurchaseSuccess();
                onClose();
              },
            },
            {
              text: 'Continue Shopping',
              onPress: onClose,
              style: 'cancel',
            },
          ]
        );
      } else {
        Alert.alert('Purchase Failed', result.error || 'Failed to purchase tickets');
      }
    } catch (error) {
      console.error('❌ Purchase error:', error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Purchase failed');
    } finally {
      setLoading(false);
    }
  };

  if (!event) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background.primary }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border.primary }]}>
          <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
            Purchase Tickets
          </Text>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Event Info */}
          <View style={[styles.section, { backgroundColor: colors.background.card }]}>
            <Text style={[styles.eventTitle, { color: colors.text.primary }]}>
              {event.title}
            </Text>
            <View style={styles.eventDetails}>
              <View style={styles.detailRow}>
                <Ionicons name="calendar" size={16} color={colors.brand.accent} />
                <Text style={[styles.detailText, { color: colors.text.secondary }]}>
                  {new Date(event.date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Ionicons name="location" size={16} color={colors.brand.accent} />
                <Text style={[styles.detailText, { color: colors.text.secondary }]}>
                  {event.venue.name}
                </Text>
              </View>
            </View>
          </View>

          {/* Ticket Type Selection */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
              Ticket Type
            </Text>
            <View style={styles.typeSelector}>
              {(['general', 'vip', 'premium'] as const).map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeButton,
                    {
                      backgroundColor:
                        ticketType === type ? colors.brand.accent : colors.background.card,
                      borderColor:
                        ticketType === type ? colors.brand.accent : colors.border.primary,
                    },
                  ]}
                  onPress={() => setTicketType(type)}
                >
                  <Text
                    style={[
                      styles.typeButtonText,
                      {
                        color:
                          ticketType === type ? colors.background.primary : colors.text.primary,
                        fontWeight: ticketType === type ? '700' : '500',
                      },
                    ]}
                  >
                    {type === 'general' && '🎟️'}
                    {type === 'vip' && '👑'}
                    {type === 'premium' && '💎'}
                    {' '}
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </Text>
                  <Text
                    style={[
                      styles.typePrice,
                      {
                        color:
                          ticketType === type
                            ? colors.background.primary
                            : colors.text.secondary,
                      },
                    ]}
                  >
                    ${getTicketPrice().toFixed(2)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Pricing Info */}
            <View style={[styles.pricingInfo, { backgroundColor: colors.brand.accent + '10' }]}>
              <Text style={[styles.pricingInfoText, { color: colors.text.secondary }]}>
                💡 VIP is 50% more than General • Premium is 100% more than VIP
              </Text>
            </View>
          </View>

          {/* Quantity Selection */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
              Quantity
            </Text>
            <View style={styles.quantitySelector}>
              <TouchableOpacity
                style={[styles.quantityButton, { borderColor: colors.border.primary }]}
                onPress={() => setQuantity(Math.max(1, quantity - 1))}
              >
                <Ionicons name="remove" size={20} color={colors.text.primary} />
              </TouchableOpacity>

              <Text style={[styles.quantityText, { color: colors.text.primary }]}>
                {quantity}
              </Text>

              <TouchableOpacity
                style={[styles.quantityButton, { borderColor: colors.border.primary }]}
                onPress={() => setQuantity(quantity + 1)}
              >
                <Ionicons name="add" size={20} color={colors.text.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Currency Selection */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
              Payment Currency
            </Text>
            <View style={styles.currencySelector}>
              {(['SOL', 'BZY', 'USDC'] as const).map((curr) => (
                <TouchableOpacity
                  key={curr}
                  style={[
                    styles.currencyButton,
                    {
                      backgroundColor:
                        currency === curr ? colors.brand.accent : colors.background.card,
                      borderColor:
                        currency === curr ? colors.brand.accent : colors.border.primary,
                    },
                  ]}
                  onPress={() => setCurrency(curr)}
                >
                  <Text
                    style={[
                      styles.currencyText,
                      {
                        color:
                          currency === curr ? colors.background.primary : colors.text.primary,
                        fontWeight: currency === curr ? '700' : '500',
                      },
                    ]}
                  >
                    {curr}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Live Price Conversion */}
          {!pricesLoading && prices && (
            <View style={[styles.section, { backgroundColor: colors.brand.accent + '08' }]}>
              <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
                💱 Current Prices
              </Text>
              <View style={styles.priceConversionGrid}>
                {[
                  { symbol: 'SOL', price: prices.SOL, amount: totalInSOL },
                  { symbol: 'BEZY', price: prices.BEZY, amount: totalInBZY },
                  { symbol: 'USDC', price: prices.USDC, amount: totalInUSDC },
                ].map((item) => (
                  <View
                    key={item.symbol}
                    style={[
                      styles.conversionBox,
                      {
                        backgroundColor:
                          currency === item.symbol
                            ? colors.brand.accent + '20'
                            : colors.background.card,
                      },
                    ]}
                  >
                    <Text style={[styles.conversionSymbol, { color: colors.text.primary }]}>
                      {item.symbol}
                    </Text>
                    <Text
                      style={[styles.conversionPrice, { color: colors.text.secondary }]}
                    >
                      ${item.price.toFixed(item.symbol === 'BEZY' ? 4 : 2)}
                    </Text>
                    <Text style={[styles.conversionAmount, { color: colors.brand.accent }]}>
                      {item.amount.toFixed(6)} {item.symbol}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Price Breakdown */}
          <View style={[styles.section, { backgroundColor: colors.background.card }]}>
            <View style={styles.priceRow}>
              <Text style={[styles.priceLabel, { color: colors.text.secondary }]}>
                Unit Price (USD):
              </Text>
              <Text style={[styles.priceValue, { color: colors.text.primary }]}>
                ${getTicketPrice().toFixed(2)}
              </Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={[styles.priceLabel, { color: colors.text.secondary }]}>
                Quantity:
              </Text>
              <Text style={[styles.priceValue, { color: colors.text.primary }]}>
                x{quantity}
              </Text>
            </View>
            <View style={[styles.priceDivider, { borderBottomColor: colors.border.primary }]} />
            <View style={styles.priceRow}>
              <Text style={[styles.totalLabel, { color: colors.text.primary }]}>
                Total (USD):
              </Text>
              <Text style={[styles.totalPrice, { color: colors.brand.accent }]}>
                ${totalPriceUSD.toFixed(2)}
              </Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={[styles.totalLabel, { color: colors.text.primary }]}>
                You Pay ({currency}):
              </Text>
              <Text style={[styles.totalPrice, { color: colors.brand.accent }]}>
                {getTotalInSelectedCurrency().toFixed(6)} {currency}
              </Text>
            </View>
          </View>

          {/* Info */}
          <View style={[styles.infoBox, { backgroundColor: colors.brand.accent + '15' }]}>
            <Ionicons name="information-circle" size={16} color={colors.brand.accent} />
            <Text style={[styles.infoText, { color: colors.text.secondary }]}>
              Prices updated in real-time. Tickets will be minted as cNFTs on Solana and stored
              securely in your wallet.
            </Text>
          </View>
        </ScrollView>

        {/* Purchase Button */}
        <View style={[styles.footer, { borderTopColor: colors.border.primary }]}>
          <TouchableOpacity
            style={[styles.cancelButton, { borderColor: colors.border.primary }]}
            onPress={onClose}
            disabled={loading || walletLoading || pricesLoading}
          >
            <Text style={[styles.cancelButtonText, { color: colors.text.primary }]}>
              Cancel
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.purchaseButton, { backgroundColor: colors.brand.accent }]}
            onPress={handlePurchase}
            disabled={loading || walletLoading || !walletAddress || pricesLoading}
          >
            {loading || walletLoading || pricesLoading ? (
              <ActivityIndicator size="small" color={colors.background.primary} />
            ) : (
              <>
                <Ionicons name="ticket" size={18} color={colors.background.primary} />
                <Text style={[styles.purchaseButtonText, { color: colors.background.primary }]}>
                  Buy for {getTotalInSelectedCurrency().toFixed(6)} {currency}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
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
  section: {
    marginBottom: spacing.lg,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  sectionTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  eventTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  eventDetails: {
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailText: {
    ...typography.small,
  },
  typeSelector: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  typeButton: {
    padding: spacing.md,
    borderRadius: 8,
    borderWidth: 1.5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeButtonText: {
    ...typography.body,
  },
  typePrice: {
    ...typography.small,
    fontWeight: '600',
  },
  pricingInfo: {
    padding: spacing.sm,
    borderRadius: 8,
    marginTop: spacing.sm,
  },
  pricingInfoText: {
    ...typography.small,
    textAlign: 'center',
    fontWeight: '500',
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    justifyContent: 'center',
  },
  quantityButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityText: {
    ...typography.h3,
    fontWeight: '700',
    minWidth: 40,
    textAlign: 'center',
  },
  currencySelector: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  currencyButton: {
    flex: 1,
    padding: spacing.md,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  currencyText: {
    ...typography.body,
  },
  priceConversionGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  conversionBox: {
    flex: 1,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  conversionSymbol: {
    ...typography.body,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  conversionPrice: {
    ...typography.small,
    marginBottom: spacing.xs,
  },
  conversionAmount: {
    ...typography.small,
    fontWeight: '600',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  priceLabel: {
    ...typography.small,
  },
  priceValue: {
    ...typography.small,
    fontWeight: '600',
  },
  priceDivider: {
    borderBottomWidth: 1,
    marginVertical: spacing.md,
  },
  totalLabel: {
    ...typography.body,
    fontWeight: '600',
  },
  totalPrice: {
    ...typography.h2,
    fontWeight: '700',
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
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    borderTopWidth: 1,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelButtonText: {
    ...typography.button,
    fontWeight: '600',
  },
  purchaseButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  purchaseButtonText: {
    ...typography.button,
    fontWeight: '700',
  },
});
