import React, { useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';

interface TipArtistModalProps {
  visible: boolean;
  onClose: () => void;
  artistName: string;
  artistHandle: string;
  onTipSubmit: (amount: number) => void;
}

export const TipArtistModal: React.FC<TipArtistModalProps> = ({
  visible,
  onClose,
  artistName,
  artistHandle,
  onTipSubmit,
}) => {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(5);
  const [customAmount, setCustomAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const presetAmounts = [1, 5, 10, 25, 50, 100];

  const handleTip = async () => {
    const tipAmount = customAmount ? parseFloat(customAmount) : selectedAmount;

    if (!tipAmount || tipAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid tip amount');
      return;
    }

    setLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      console.log(`💰 Tipped $${tipAmount} to ${artistName}`);
      Alert.alert(
        'Thank You! 🎉',
        `Your $${tipAmount} tip has been sent to ${artistName}!\n\nThey'll receive this directly to support their music.`,
        [
          {
            text: 'Done',
            onPress: () => {
              onTipSubmit(tipAmount);
              onClose();
            },
          },
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCustomAmount = (text: string) => {
    setCustomAmount(text);
    setSelectedAmount(null);
  };

  const handlePresetAmount = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={[colors.background.primary, colors.background.secondary]}
          style={styles.gradient}
        >
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Support Your Favorite Artist</Text>
              <TouchableOpacity
                onPress={onClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={24} color={colors.text.primary} />
              </TouchableOpacity>
            </View>

            {/* Artist Info */}
            <View style={styles.artistCard}>
              <View style={styles.artistAvatar}>
                <Text style={styles.avatarEmoji}>🎤</Text>
              </View>
              <View style={styles.artistInfo}>
                <Text style={styles.artistName}>{artistName}</Text>
                <Text style={styles.artistHandle}>{artistHandle}</Text>
              </View>
            </View>

            {/* Tip Description */}
            <View style={styles.descriptionCard}>
              <Ionicons name="heart" size={24} color={colors.brand.accent} />
              <Text style={styles.descriptionText}>
                Your tip goes directly to {artistName.split(' ')[0]} to support their music creation and career
              </Text>
            </View>

            {/* Preset Amounts */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Quick Tip Amount</Text>
              <View style={styles.amountGrid}>
                {presetAmounts.map((amount) => (
                  <TouchableOpacity
                    key={amount}
                    style={[
                      styles.amountButton,
                      selectedAmount === amount && styles.amountButtonSelected,
                    ]}
                    onPress={() => handlePresetAmount(amount)}
                  >
                    <Text
                      style={[
                        styles.amountButtonText,
                        selectedAmount === amount && styles.amountButtonTextSelected,
                      ]}
                    >
                      ${amount}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Custom Amount */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Custom Amount</Text>
              <View style={styles.customAmountContainer}>
                <Text style={styles.currencySymbol}>$</Text>
                <TextInput
                  style={styles.customAmountInput}
                  placeholder="0.00"
                  placeholderTextColor={colors.text.secondary}
                  keyboardType="decimal-pad"
                  value={customAmount}
                  onChangeText={handleCustomAmount}
                />
              </View>
            </View>

            {/* Amount Summary */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Tip Amount:</Text>
                <Text style={styles.summaryValue}>
                  ${customAmount || selectedAmount || '0.00'}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Processing Fee:</Text>
                <Text style={styles.summaryValue}>FREE</Text>
              </View>
              <View style={[styles.summaryRow, styles.summaryTotal]}>
                <Text style={styles.summaryTotalLabel}>Total:</Text>
                <Text style={styles.summaryTotalValue}>
                  ${customAmount || selectedAmount || '0.00'}
                </Text>
              </View>
            </View>

            {/* Benefits */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Support Helps</Text>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.benefitText}>Fund music production & equipment</Text>
              </View>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.benefitText}>Promote their music to more fans</Text>
              </View>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.benefitText}>Launch their liquidity pool & rewards</Text>
              </View>
            </View>

            {/* Action Button */}
            <TouchableOpacity
              style={[styles.tipButton, loading && styles.tipButtonDisabled]}
              onPress={handleTip}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.background.primary} />
              ) : (
                <>
                  <Ionicons name="heart" size={20} color={colors.background.primary} />
                  <Text style={styles.tipButtonText}>
                    Send Tip ${customAmount || selectedAmount || '0'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </LinearGradient>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  gradient: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  headerTitle: {
    ...typography.h2,
    fontWeight: '700',
    color: colors.text.primary,
  },
  artistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
    gap: spacing.md,
  },
  artistAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.brand.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 32,
  },
  artistInfo: {
    flex: 1,
  },
  artistName: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  artistHandle: {
    ...typography.small,
    color: colors.text.secondary,
  },
  descriptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.brand.accent + '10',
    borderRadius: 12,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  descriptionText: {
    ...typography.body,
    color: colors.text.secondary,
    flex: 1,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  amountGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  amountButton: {
    flex: 0.48,
    paddingVertical: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.background.card,
    borderWidth: 2,
    borderColor: colors.border.primary,
    alignItems: 'center',
  },
  amountButtonSelected: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  amountButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
  },
  amountButtonTextSelected: {
    color: colors.background.primary,
  },
  customAmountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border.primary,
    paddingHorizontal: spacing.md,
  },
  currencySymbol: {
    ...typography.h2,
    fontWeight: '700',
    color: colors.text.primary,
  },
  customAmountInput: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    ...typography.h2,
    fontWeight: '700',
    color: colors.text.primary,
  },
  summaryCard: {
    padding: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
    gap: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    ...typography.body,
    color: colors.text.secondary,
  },
  summaryValue: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
  },
  summaryTotal: {
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  summaryTotalLabel: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
  },
  summaryTotalValue: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.brand.accent,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  benefitText: {
    ...typography.body,
    color: colors.text.primary,
    flex: 1,
  },
  tipButton: {
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  tipButtonDisabled: {
    opacity: 0.6,
  },
  tipButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.background.primary,
  },
});
