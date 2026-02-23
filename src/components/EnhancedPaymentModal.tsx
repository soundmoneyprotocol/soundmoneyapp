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
  Dimensions,
} from 'react-native';
import { CardField, useStripe } from '@stripe/stripe-react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { stripeService, BEZY_TOKEN_PRICE_USD } from '../services/stripeService';

const { width } = Dimensions.get('window');

type PaymentMethod = 'card' | 'cashapp' | 'stablecoin';

interface EnhancedPaymentModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (purchaseData: { bezyTokens: number; transactionId: string }) => void;
  userEmail?: string;
}

export const EnhancedPaymentModal: React.FC<EnhancedPaymentModalProps> = ({
  visible,
  onClose,
  onSuccess,
  userEmail = '',
}) => {
  const { createPaymentMethod } = useStripe();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [usdAmount, setUsdAmount] = useState('50.00');
  const [bezyTokens, setBezyTokens] = useState(500);
  const [email, setEmail] = useState(userEmail);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardComplete, setCardComplete] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [stablecoinType, setStablecoinType] = useState('USDC');

  useEffect(() => {
    const amount = parseFloat(usdAmount) || 0;
    setBezyTokens(stripeService.calculateBezyTokens(amount));
  }, [usdAmount]);

  useEffect(() => {
    if (visible) {
      setEmail(userEmail);
    }
  }, [visible, userEmail]);

  const presetAmounts = [
    { usd: 10, bezy: 100, label: '$10' },
    { usd: 25, bezy: 250, label: '$25' },
    { usd: 50, bezy: 500, label: '$50' },
    { usd: 100, bezy: 1000, label: '$100' },
    { usd: 250, bezy: 2500, label: '$250' },
    { usd: 500, bezy: 5000, label: '$500' },
  ];

  const stablecoins = [
    { name: 'USDC', chain: 'Solana', icon: '◎' },
    { name: 'USDT', chain: 'Solana', icon: '◎' },
    { name: 'USDC', chain: 'Polygon', icon: '⟠' },
  ];

  const handleAmountSelect = (amount: number) => {
    setUsdAmount(amount.toString());
  };

  const handleCustomAmountChange = (text: string) => {
    const cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) return;

    if (parts[1] && parts[1].length > 2) {
      parts[1] = parts[1].substring(0, 2);
    }

    const formatted = parts.join('.');
    setUsdAmount(formatted);
  };

  const validateCardPayment = (): boolean => {
    if (!email || !email.includes('@')) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return false;
    }

    if (!cardComplete) {
      Alert.alert('Incomplete Card', 'Please complete your card information.');
      return false;
    }

    const amount = parseFloat(usdAmount);
    if (amount < 1 || amount > 10000) {
      Alert.alert('Invalid Amount', 'Amount must be between $1 and $10,000.');
      return false;
    }

    return true;
  };

  const validateCashAppPayment = (): boolean => {
    if (!email || !email.includes('@')) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return false;
    }

    const amount = parseFloat(usdAmount);
    if (amount < 1 || amount > 10000) {
      Alert.alert('Invalid Amount', 'Amount must be between $1 and $10,000.');
      return false;
    }

    return true;
  };

  const validateStablecoinPayment = (): boolean => {
    if (!walletAddress || walletAddress.length < 20) {
      Alert.alert('Invalid Wallet', 'Please enter a valid wallet address.');
      return false;
    }

    const amount = parseFloat(usdAmount);
    if (amount < 1 || amount > 10000) {
      Alert.alert('Invalid Amount', 'Amount must be between $1 and $10,000.');
      return false;
    }

    return true;
  };

  const handleCardPayment = async () => {
    if (!validateCardPayment()) return;

    setIsProcessing(true);
    try {
      await stripeService.initialize();

      const { paymentMethod: pm, error: pmError } = await createPaymentMethod({
        paymentMethodType: 'Card',
        paymentMethodData: {
          billingDetails: {
            email: email,
          },
        },
      });

      if (pmError) {
        Alert.alert('Payment Error', pmError.message || 'Failed to create payment method');
        return;
      }

      if (!pm) {
        Alert.alert('Payment Error', 'Failed to create payment method');
        return;
      }

      const purchaseData = {
        amount_usd: parseFloat(usdAmount),
        bezy_tokens: bezyTokens,
        user_email: email,
        payment_method_id: pm.id,
      };

      const result = await stripeService.processBezyPurchase(purchaseData);

      if (result.success && result.transaction_id && result.bezy_tokens) {
        onSuccess({
          bezyTokens: result.bezy_tokens,
          transactionId: result.transaction_id,
        });
        onClose();
      } else {
        Alert.alert('Purchase Failed', result.error || 'Unknown error occurred');
      }
    } catch (error) {
      Alert.alert(
        'Purchase Failed',
        error instanceof Error ? error.message : 'An unexpected error occurred'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCashAppPayment = async () => {
    if (!validateCashAppPayment()) return;

    setIsProcessing(true);
    try {
      console.log('💰 Processing CashApp payment...');
      console.log(`Amount: $${usdAmount}, BEZY: ${bezyTokens}, Email: ${email}`);

      // TODO: Integrate with CashApp API
      // This is a placeholder for CashApp integration
      Alert.alert(
        'CashApp Payment',
        `Payment of $${usdAmount} for ${bezyTokens} BEZY tokens`,
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => setIsProcessing(false),
          },
          {
            text: 'Confirm',
            onPress: () => {
              // Simulate successful payment
              onSuccess({
                bezyTokens: bezyTokens,
                transactionId: `cashapp_${Date.now()}`,
              });
              setIsProcessing(false);
              onClose();
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        'Payment Failed',
        error instanceof Error ? error.message : 'An unexpected error occurred'
      );
      setIsProcessing(false);
    }
  };

  const handleStablecoinPayment = async () => {
    if (!validateStablecoinPayment()) return;

    setIsProcessing(true);
    try {
      console.log('🪙 Processing Stablecoin payment...');
      console.log(`Stablecoin: ${stablecoinType}, Amount: $${usdAmount}, BEZY: ${bezyTokens}`);
      console.log(`Wallet Address: ${walletAddress}`);

      // TODO: Integrate with blockchain payment processor
      // This would typically use a service like THORChain, 1inch, or direct smart contract interaction
      Alert.alert(
        'Stablecoin Payment',
        `Send ${usdAmount} ${stablecoinType} from your wallet to complete the transaction.`,
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => setIsProcessing(false),
          },
          {
            text: 'Confirm',
            onPress: () => {
              // Simulate successful payment
              onSuccess({
                bezyTokens: bezyTokens,
                transactionId: `stablecoin_${Date.now()}`,
              });
              setIsProcessing(false);
              onClose();
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        'Payment Failed',
        error instanceof Error ? error.message : 'An unexpected error occurred'
      );
      setIsProcessing(false);
    }
  };

  const handlePurchase = async () => {
    if (paymentMethod === 'card') {
      await handleCardPayment();
    } else if (paymentMethod === 'cashapp') {
      await handleCashAppPayment();
    } else if (paymentMethod === 'stablecoin') {
      await handleStablecoinPayment();
    }
  };

  const handleClose = () => {
    setEmail(userEmail);
    setCardComplete(false);
    setWalletAddress('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Buy BEZY Tokens</Text>
          <TouchableOpacity onPress={handleClose}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Payment Method Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment Method</Text>
            <View style={styles.methodContainer}>
              <TouchableOpacity
                style={[
                  styles.methodButton,
                  paymentMethod === 'card' && styles.methodButtonActive,
                ]}
                onPress={() => setPaymentMethod('card')}
              >
                <Ionicons name="card" size={24} color={paymentMethod === 'card' ? colors.brand.accent : colors.text.secondary} />
                <Text style={[styles.methodLabel, paymentMethod === 'card' && styles.methodLabelActive]}>
                  Credit/Debit
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.methodButton,
                  paymentMethod === 'cashapp' && styles.methodButtonActive,
                ]}
                onPress={() => setPaymentMethod('cashapp')}
              >
                <Text style={{ fontSize: 24 }}>💵</Text>
                <Text style={[styles.methodLabel, paymentMethod === 'cashapp' && styles.methodLabelActive]}>
                  CashApp
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.methodButton,
                  paymentMethod === 'stablecoin' && styles.methodButtonActive,
                ]}
                onPress={() => setPaymentMethod('stablecoin')}
              >
                <Text style={{ fontSize: 24 }}>🪙</Text>
                <Text style={[styles.methodLabel, paymentMethod === 'stablecoin' && styles.methodLabelActive]}>
                  Stablecoin
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Amount Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Amount</Text>
            <View style={styles.presetAmounts}>
              {presetAmounts.map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  style={[
                    styles.presetButton,
                    usdAmount === preset.usd.toString() && styles.presetButtonActive,
                  ]}
                  onPress={() => handleAmountSelect(preset.usd)}
                >
                  <Text style={[styles.presetLabel, usdAmount === preset.usd.toString() && styles.presetLabelActive]}>
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.customAmountContainer}>
              <Text style={styles.label}>Custom Amount (USD)</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter amount"
                placeholderTextColor={colors.text.secondary}
                value={usdAmount}
                onChangeText={handleCustomAmountChange}
                keyboardType="decimal-pad"
              />
            </View>

            <View style={styles.tokenDisplay}>
              <Text style={styles.tokenLabel}>You'll receive:</Text>
              <Text style={styles.tokenAmount}>{bezyTokens.toLocaleString()} BEZY</Text>
            </View>
          </View>

          {/* Payment Details */}
          {paymentMethod === 'card' && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Payment Information</Text>

              <Text style={styles.label}>Email Address</Text>
              <TextInput
                style={styles.input}
                placeholder="your@email.com"
                placeholderTextColor={colors.text.secondary}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                editable={!isProcessing}
              />

              <Text style={styles.label}>Card Details</Text>
              <CardField
                postalCodeEnabled={true}
                placeholders={{
                  number: '4242 4242 4242 4242',
                  expiry: '12/25',
                  cvc: '123',
                  postalCode: '12345',
                }}
                cardStyle={styles.card}
                style={styles.cardField}
                onCardChange={(cardDetails) => {
                  console.log('Card details:', cardDetails);
                  setCardComplete(cardDetails.complete);
                }}
                disabled={isProcessing}
              />

              {/* Test Card Information */}
              <View style={styles.testCardInfo}>
                <Text style={styles.testCardTitle}>💳 Test Card Information</Text>
                <Text style={styles.testCardText}>Number: 4242 4242 4242 4242</Text>
                <Text style={styles.testCardText}>Expiry: Any future date (e.g., 12/25)</Text>
                <Text style={styles.testCardText}>CVC: Any 3 digits (e.g., 123)</Text>
                <Text style={styles.testCardText}>Postal Code: Any 5+ digits (e.g., 12345)</Text>
              </View>
            </View>
          )}

          {paymentMethod === 'cashapp' && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>CashApp Details</Text>

              <Text style={styles.label}>Email Address</Text>
              <TextInput
                style={styles.input}
                placeholder="your@email.com"
                placeholderTextColor={colors.text.secondary}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                editable={!isProcessing}
              />

              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.infoText}>
                  You'll be redirected to CashApp to complete the payment securely.
                </Text>
              </View>
            </View>
          )}

          {paymentMethod === 'stablecoin' && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Stablecoin Payment</Text>

              <Text style={styles.label}>Select Stablecoin</Text>
              <View style={styles.stablecoinGrid}>
                {stablecoins.map((stable) => (
                  <TouchableOpacity
                    key={`${stable.name}-${stable.chain}`}
                    style={[
                      styles.stablecoinButton,
                      stablecoinType === stable.name && styles.stablecoinButtonActive,
                    ]}
                    onPress={() => setStablecoinType(stable.name)}
                  >
                    <Text style={styles.stablecoinIcon}>{stable.icon}</Text>
                    <Text style={styles.stablecoinLabel}>{stable.name}</Text>
                    <Text style={styles.stablecoinChain}>{stable.chain}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Your Wallet Address</Text>
              <TextInput
                style={[styles.input, styles.walletInput]}
                placeholder="Enter your wallet address"
                placeholderTextColor={colors.text.secondary}
                value={walletAddress}
                onChangeText={setWalletAddress}
                editable={!isProcessing}
              />

              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.infoText}>
                  Send the exact amount in {stablecoinType} to the provided address. Your BEZY will be delivered upon confirmation.
                </Text>
              </View>
            </View>
          )}

          {/* Purchase Button */}
          <TouchableOpacity
            style={[styles.purchaseButton, isProcessing && styles.purchaseButtonDisabled]}
            onPress={handlePurchase}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator size="small" color={colors.background.primary} />
            ) : (
              <Text style={styles.purchaseButtonText}>
                Purchase {bezyTokens} BEZY for ${usdAmount}
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              By purchasing, you agree to our Terms of Service and acknowledge the risks of cryptocurrency investments.
            </Text>
          </View>
        </ScrollView>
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
  headerTitle: {
    ...typography.heading,
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  methodContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  methodButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.lg,
    borderRadius: 12,
    backgroundColor: colors.background.card,
    borderWidth: 2,
    borderColor: colors.border.primary,
  },
  methodButtonActive: {
    borderColor: colors.brand.accent,
    backgroundColor: colors.brand.accent + '15',
  },
  methodLabel: {
    ...typography.small,
    color: colors.text.secondary,
    marginTop: spacing.sm,
    fontWeight: '600',
  },
  methodLabelActive: {
    color: colors.brand.accent,
  },
  presetAmounts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  presetButton: {
    flex: 0.31,
    paddingVertical: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
    alignItems: 'center',
  },
  presetButtonActive: {
    borderColor: colors.brand.accent,
    backgroundColor: colors.brand.accent,
  },
  presetLabel: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
  },
  presetLabelActive: {
    color: colors.background.primary,
  },
  customAmountContainer: {
    marginTop: spacing.md,
  },
  label: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  input: {
    ...typography.body,
    backgroundColor: colors.background.card,
    color: colors.text.primary,
    padding: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border.primary,
    marginBottom: spacing.md,
  },
  walletInput: {
    fontFamily: 'monospace',
    fontSize: 12,
  },
  card: {
    backgroundColor: colors.background.card,
    textColor: colors.text.primary,
    borderColor: colors.border.primary,
  },
  cardField: {
    width: '100%',
    height: 50,
    marginVertical: spacing.md,
  },
  tokenDisplay: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.brand.accent + '15',
    alignItems: 'center',
  },
  tokenLabel: {
    ...typography.small,
    color: colors.text.secondary,
  },
  tokenAmount: {
    ...typography.heading,
    fontSize: 28,
    fontWeight: '700',
    color: colors.brand.accent,
    marginTop: spacing.sm,
  },
  stablecoinGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  stablecoinButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
    alignItems: 'center',
  },
  stablecoinButtonActive: {
    borderColor: colors.brand.accent,
    backgroundColor: colors.brand.accent + '15',
  },
  stablecoinIcon: {
    fontSize: 24,
    marginBottom: spacing.sm,
  },
  stablecoinLabel: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
    fontSize: 12,
  },
  stablecoinChain: {
    ...typography.small,
    color: colors.text.secondary,
    fontSize: 11,
  },
  infoBox: {
    flexDirection: 'row',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.brand.accent + '10',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  infoText: {
    ...typography.small,
    color: colors.text.secondary,
    flex: 1,
  },
  purchaseButton: {
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  purchaseButtonDisabled: {
    opacity: 0.6,
  },
  purchaseButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.background.primary,
  },
  footer: {
    paddingVertical: spacing.lg,
    marginBottom: spacing.xl,
  testCardInfo: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.brand.accent + '10',
    marginBottom: spacing.md,
  },
  testCardTitle: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  testCardText: {
    ...typography.small,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
    fontFamily: 'monospace',
  },
  },
  footerText: {
    ...typography.small,
    color: colors.text.secondary,
    textAlign: 'center',
  },
});
