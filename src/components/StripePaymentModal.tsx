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
} from 'react-native';
import { CardField, useStripe } from '@stripe/stripe-react-native';
import { colors, spacing, typography } from '../theme/colors';
import { stripeService, BEZY_TOKEN_PRICE_USD } from '../services/stripeService';

interface StripePaymentModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (purchaseData: { bezyTokens: number; transactionId: string }) => void;
}

export const StripePaymentModal: React.FC<StripePaymentModalProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  const { createPaymentMethod, confirmPayment } = useStripe();
  const [usdAmount, setUsdAmount] = useState('50.00');
  const [bezyTokens, setBezyTokens] = useState(500);
  const [email, setEmail] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardComplete, setCardComplete] = useState(false);

  useEffect(() => {
    const amount = parseFloat(usdAmount) || 0;
    setBezyTokens(stripeService.calculateBezyTokens(amount));
  }, [usdAmount]);

  const presetAmounts = [
    { usd: 10, bezy: 100, label: '$10' },
    { usd: 25, bezy: 250, label: '$25' },
    { usd: 50, bezy: 500, label: '$50' },
    { usd: 100, bezy: 1000, label: '$100' },
    { usd: 250, bezy: 2500, label: '$250' },
    { usd: 500, bezy: 5000, label: '$500' },
  ];

  const handleAmountSelect = (amount: number) => {
    setUsdAmount(amount.toString());
  };

  const handleCustomAmountChange = (text: string) => {
    // Allow only numbers and decimal points
    const cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) return;

    if (parts[1] && parts[1].length > 2) {
      parts[1] = parts[1].substring(0, 2);
    }

    const formatted = parts.join('.');
    setUsdAmount(formatted);
  };

  const validateInputs = (): boolean => {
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

  const handlePurchase = async () => {
    if (!validateInputs()) return;

    setIsProcessing(true);

    try {
      await stripeService.initialize();

      // Create payment method
      const { paymentMethod, error: pmError } = await createPaymentMethod({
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

      if (!paymentMethod) {
        Alert.alert('Payment Error', 'Failed to create payment method');
        return;
      }

      // Process the purchase
      const purchaseData = {
        amount_usd: parseFloat(usdAmount),
        bezy_tokens: bezyTokens,
        user_email: email,
        payment_method_id: paymentMethod.id,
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

  const resetForm = () => {
    setUsdAmount('50.00');
    setEmail('');
    setCardComplete(false);
  };

  const handleClose = () => {
    if (!isProcessing) {
      resetForm();
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Buy BEZY Tokens</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleClose}
              disabled={isProcessing}
            >
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Amount Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Select Amount</Text>
              <View style={styles.presetGrid}>
                {presetAmounts.map((preset, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.presetButton,
                      parseFloat(usdAmount) === preset.usd && styles.presetButtonSelected,
                    ]}
                    onPress={() => handleAmountSelect(preset.usd)}
                    disabled={isProcessing}
                  >
                    <Text style={[
                      styles.presetButtonText,
                      parseFloat(usdAmount) === preset.usd && styles.presetButtonTextSelected,
                    ]}>
                      {preset.label}
                    </Text>
                    <Text style={[
                      styles.presetTokenText,
                      parseFloat(usdAmount) === preset.usd && styles.presetTokenTextSelected,
                    ]}>
                      {stripeService.formatTokens(preset.bezy)} BEZY
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Custom Amount */}
              <View style={styles.customAmountSection}>
                <Text style={styles.inputLabel}>Custom Amount (USD)</Text>
                <TextInput
                  style={styles.amountInput}
                  value={usdAmount}
                  onChangeText={handleCustomAmountChange}
                  placeholder="Enter amount"
                  keyboardType="decimal-pad"
                  editable={!isProcessing}
                />
              </View>

              {/* Conversion Display */}
              <View style={styles.conversionContainer}>
                <Text style={styles.conversionText}>
                  {stripeService.formatCurrency(parseFloat(usdAmount) || 0)} = {' '}
                  <Text style={styles.conversionTokens}>
                    {stripeService.formatTokens(bezyTokens)} BEZY
                  </Text>
                </Text>
                <Text style={styles.rateText}>
                  Rate: {stripeService.formatCurrency(BEZY_TOKEN_PRICE_USD)} per BEZY
                </Text>
              </View>
            </View>

            {/* Email Input */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Email Address</Text>
              <TextInput
                style={styles.textInput}
                value={email}
                onChangeText={setEmail}
                placeholder="your@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isProcessing}
              />
            </View>

            {/* Card Input */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Payment Information</Text>
              <View style={styles.cardContainer}>
                <CardField
                  postalCodeEnabled={true}
                  placeholders={{
                    number: '4242 4242 4242 4242',
                  }}
                  cardStyle={styles.card}
                  style={styles.cardField}
                  onCardChange={(cardDetails) => {
                    setCardComplete(cardDetails.complete);
                  }}
                  disabled={isProcessing}
                />
              </View>
            </View>

            {/* Security Notice */}
            <View style={styles.securitySection}>
              <Text style={styles.securityText}>
                🔒 Your payment is secured by Stripe. We never store your card details.
              </Text>
            </View>
          </ScrollView>

          {/* Purchase Button */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[
                styles.purchaseButton,
                (!cardComplete || isProcessing) && styles.purchaseButtonDisabled,
              ]}
              onPress={handlePurchase}
              disabled={!cardComplete || isProcessing}
            >
              {isProcessing ? (
                <ActivityIndicator color={colors.background.primary} size="small" />
              ) : (
                <Text style={styles.purchaseButtonText}>
                  Purchase {stripeService.formatTokens(bezyTokens)} BEZY for {stripeService.formatCurrency(parseFloat(usdAmount) || 0)}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.background.primary,
    borderRadius: 16,
    width: '100%',
    maxHeight: '90%',
    maxWidth: 400,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  title: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: colors.text.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  scrollContent: {
    maxHeight: 500,
  },
  section: {
    padding: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  sectionTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  presetButton: {
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    minWidth: '30%',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  presetButtonSelected: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  presetButtonText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  presetButtonTextSelected: {
    color: colors.background.primary,
  },
  presetTokenText: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: 2,
  },
  presetTokenTextSelected: {
    color: colors.background.primary,
  },
  customAmountSection: {
    marginBottom: spacing.lg,
  },
  inputLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  amountInput: {
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    ...typography.body,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  conversionContainer: {
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  conversionText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  conversionTokens: {
    color: colors.brand.accent,
  },
  rateText: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  textInput: {
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    ...typography.body,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  cardContainer: {
    backgroundColor: colors.background.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  cardField: {
    height: 50,
    marginVertical: spacing.sm,
  },
  card: {
    backgroundColor: colors.background.card,
    textColor: colors.text.primary,
    fontSize: 16,
  },
  securitySection: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  securityText: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  footer: {
    padding: spacing.xl,
  },
  purchaseButton: {
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
  },
  purchaseButtonDisabled: {
    backgroundColor: colors.border.primary,
  },
  purchaseButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
    textAlign: 'center',
  },
});