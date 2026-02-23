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

interface ArtistPoolContributionModalProps {
  visible: boolean;
  onClose: () => void;
  artistName: string;
  artistHandle: string;
  poolAddress: string;
  currentPoolSize: number;
  targetPoolSize: number;
  onContribute: (amount: number) => void;
}

export const ArtistPoolContributionModal: React.FC<ArtistPoolContributionModalProps> = ({
  visible,
  onClose,
  artistName,
  artistHandle,
  poolAddress,
  currentPoolSize,
  targetPoolSize,
  onContribute,
}) => {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(25);
  const [customAmount, setCustomAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const presetAmounts = [10, 25, 50, 100, 250, 500];
  const poolProgress = (currentPoolSize / targetPoolSize) * 100;

  const handleContribute = async () => {
    const contributeAmount = customAmount ? parseFloat(customAmount) : selectedAmount;

    if (!contributeAmount || contributeAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid contribution amount');
      return;
    }

    setLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const newPoolSize = currentPoolSize + contributeAmount;
      const progress = Math.min((newPoolSize / targetPoolSize) * 100, 100);

      console.log(`💎 Contributed ${contributeAmount} BZY to ${artistName}'s pool`);
      console.log(`   Pool progress: ${progress.toFixed(1)}% (${newPoolSize}/${targetPoolSize} BZY)`);

      Alert.alert(
        'Contribution Received! 🙏',
        `Thank you for contributing ${contributeAmount} BZY to ${artistName}'s Streaming Pool!\n\nPool Progress: ${progress.toFixed(1)}%\n\nYou'll earn rewards from the pool's revenue distribution.`,
        [
          {
            text: 'Done',
            onPress: () => {
              onContribute(contributeAmount);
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

  const contributionAmount = customAmount ? parseFloat(customAmount) : selectedAmount;
  const estimatedReward = contributionAmount ? (contributionAmount * 0.15).toFixed(2) : '0.00';
  const newPoolSize = currentPoolSize + (contributionAmount || 0);
  const newProgress = Math.min((newPoolSize / targetPoolSize) * 100, 100);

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
              <Text style={styles.headerTitle}>Contribute to Pool</Text>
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

            {/* Pool Progress */}
            <View style={styles.poolProgressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressTitle}>🎯 Streaming Pool Progress</Text>
                <Text style={styles.progressPercentage}>{poolProgress.toFixed(1)}%</Text>
              </View>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(poolProgress, 100)}%` },
                  ]}
                />
              </View>
              <View style={styles.progressInfo}>
                <Text style={styles.progressText}>
                  {currentPoolSize.toFixed(0)} / {targetPoolSize.toFixed(0)} BZY
                </Text>
                <Text style={styles.progressSubtext}>
                  {(targetPoolSize - currentPoolSize).toFixed(0)} BZY until launch
                </Text>
              </View>
            </View>

            {/* Description */}
            <View style={styles.descriptionCard}>
              <Ionicons name="shield-checkmark" size={20} color={colors.brand.accent} />
              <Text style={styles.descriptionText}>
                Support {artistName.split(' ')[0]}'s growth. Your contribution helps launch their streaming rewards pool and earns you a share of revenue.
              </Text>
            </View>

            {/* Contribution Types */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Contribution Amount</Text>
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
                      {amount}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Custom Amount */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Custom Amount (BZY)</Text>
              <View style={styles.customAmountContainer}>
                <TextInput
                  style={styles.customAmountInput}
                  placeholder="0.00"
                  placeholderTextColor={colors.text.secondary}
                  keyboardType="decimal-pad"
                  value={customAmount}
                  onChangeText={handleCustomAmount}
                />
                <Text style={styles.bezySymbol}>BZY</Text>
              </View>
            </View>

            {/* Contribution Summary */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Your Contribution:</Text>
                <Text style={styles.summaryValue}>{customAmount || selectedAmount || '0'} BZY</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Share Percentage:</Text>
                <Text style={styles.summaryValue}>
                  {contributionAmount
                    ? ((contributionAmount / (newPoolSize || 1)) * 100).toFixed(2)
                    : '0'}
                  %
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Est. Annual Reward:</Text>
                <Text style={styles.summaryValue}>{estimatedReward} BZY</Text>
              </View>
              <View style={[styles.summaryRow, styles.summaryDivider]}>
                <Text style={styles.summaryLabel}>New Pool Size:</Text>
                <Text style={styles.summaryValue}>{newPoolSize.toFixed(0)} BZY</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>New Progress:</Text>
                <Text style={styles.summaryValue}>{newProgress.toFixed(1)}%</Text>
              </View>
            </View>

            {/* Benefits */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Benefits</Text>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={18} color={colors.brand.success} />
                <Text style={styles.benefitText}>Earn revenue share from pool earnings</Text>
              </View>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={18} color={colors.brand.success} />
                <Text style={styles.benefitText}>Help artist launch liquidity rewards</Text>
              </View>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={18} color={colors.brand.success} />
                <Text style={styles.benefitItem}>Stake in growing artist community</Text>
              </View>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={18} color={colors.brand.success} />
                <Text style={styles.benefitText}>Support independent music creation</Text>
              </View>
            </View>

            {/* Pool Info */}
            <View style={styles.infoCard}>
              <View style={styles.infoHeader}>
                <Ionicons name="information-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.infoTitle}>Pool Information</Text>
              </View>
              <View style={styles.infoDetails}>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Pool Address:</Text>
                  <Text style={styles.infoValue}>{poolAddress.substring(0, 12)}...</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Liquidity Provider Share:</Text>
                  <Text style={styles.infoValue}>15%</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Artist Share:</Text>
                  <Text style={styles.infoValue}>85%</Text>
                </View>
              </View>
            </View>

            {/* Contribute Button */}
            <TouchableOpacity
              style={[styles.contributeButton, loading && styles.contributeButtonDisabled]}
              onPress={handleContribute}
              disabled={loading || !contributionAmount}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.background.primary} />
              ) : (
                <>
                  <Ionicons name="add-circle" size={20} color={colors.background.primary} />
                  <Text style={styles.contributeButtonText}>
                    Contribute {customAmount || selectedAmount || '0'} BZY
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
  poolProgressSection: {
    padding: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
    gap: spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
  },
  progressPercentage: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.brand.accent,
  },
  progressBar: {
    height: 8,
    backgroundColor: colors.background.primary,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.brand.accent,
  },
  progressInfo: {
    gap: spacing.xs,
  },
  progressText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
  },
  progressSubtext: {
    ...typography.small,
    color: colors.text.secondary,
  },
  descriptionCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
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
    flex: 0.31,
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
    gap: spacing.md,
  },
  customAmountInput: {
    flex: 1,
    paddingVertical: spacing.md,
    ...typography.h2,
    fontWeight: '700',
    color: colors.text.primary,
  },
  bezySymbol: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.secondary,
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
    fontWeight: '700',
    color: colors.text.primary,
  },
  summaryDivider: {
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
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
  infoCard: {
    padding: spacing.lg,
    backgroundColor: colors.brand.secondary + '10',
    borderRadius: 12,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
    gap: spacing.md,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  infoTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
  },
  infoDetails: {
    gap: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    ...typography.small,
    color: colors.text.secondary,
  },
  infoValue: {
    ...typography.small,
    fontWeight: '600',
    color: colors.text.primary,
  },
  contributeButton: {
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  contributeButtonDisabled: {
    opacity: 0.6,
  },
  contributeButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.background.primary,
  },
});
