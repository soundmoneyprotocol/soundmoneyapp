import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Clipboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../theme/colors';

interface CreatorProgramScreenProps {
  navigation?: any;
}

export const CreatorProgramScreen: React.FC<CreatorProgramScreenProps> = ({ navigation }) => {
  const [referralUrl, setReferralUrl] = useState('Enter your referral');

  const handleCopyReferral = () => {
    if (referralUrl && referralUrl !== 'Enter your referral') {
      Clipboard.setString(referralUrl);
      Alert.alert('Copied!', 'Referral URL copied to clipboard');
    }
  };

  const handleMakePayment = () => {
    Alert.alert(
      'Payment',
      'This would redirect to the payment system. Payment processing coming soon!',
      [{ text: 'OK', style: 'default' }]
    );
  };

  const handleClose = () => {
    navigation?.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Content Creator{'\n'}Beta Program</Text>
          <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Pricing Section */}
        <View style={styles.pricingSection}>
          <View style={styles.pricingRow}>
            <Text style={styles.monthlyPrice}>$20<Text style={styles.period}>/month</Text></Text>
            <Text style={styles.yearlyPrice}>$250<Text style={styles.period}>/year</Text></Text>
          </View>

          <View style={styles.discountSection}>
            <Text style={styles.discountText}>
              <Text style={styles.referralText}>referral code discount</Text>{'\n'}
              <Text style={styles.discountPrice}>$99<Text style={styles.period}>/year early</Text></Text>
            </Text>
          </View>
        </View>

        {/* Referral URL Section */}
        <View style={styles.referralSection}>
          <Text style={styles.referralLabel}>Referral URL</Text>
          <View style={styles.referralInputContainer}>
            <TextInput
              style={styles.referralInput}
              value={referralUrl}
              onChangeText={setReferralUrl}
              placeholder="Enter your referral"
              placeholderTextColor={colors.text.secondary}
            />
            <TouchableOpacity style={styles.copyButton} onPress={handleCopyReferral}>
              <Text style={styles.copyIcon}>📋</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Limited Time Offer */}
        <Text style={styles.limitedTimeText}>
          *Limited time offer to join the beta program{'\n'}
          and receive this special yearly rate
        </Text>

        {/* Make Payment Button */}
        <TouchableOpacity style={styles.paymentButton} onPress={handleMakePayment}>
          <Text style={styles.paymentButtonText}>Make a Payment</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerTitle: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
    lineHeight: 28,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    color: colors.text.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  pricingSection: {
    marginBottom: spacing.xxl,
  },
  pricingRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: spacing.lg,
    gap: spacing.xl,
  },
  monthlyPrice: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
    fontSize: 24,
  },
  yearlyPrice: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
    fontSize: 24,
  },
  period: {
    ...typography.body,
    color: colors.text.secondary,
    fontWeight: '400',
    fontSize: 16,
  },
  discountSection: {
    marginTop: spacing.md,
  },
  discountText: {
    lineHeight: 24,
  },
  referralText: {
    ...typography.body,
    color: colors.text.secondary,
    fontWeight: '400',
  },
  discountPrice: {
    ...typography.h3,
    color: colors.brand.accent,
    fontWeight: '700',
  },
  referralSection: {
    marginBottom: spacing.xl,
  },
  referralLabel: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  referralInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  referralInput: {
    flex: 1,
    ...typography.body,
    color: colors.text.primary,
    paddingVertical: spacing.xs,
  },
  copyButton: {
    padding: spacing.xs,
  },
  copyIcon: {
    fontSize: 16,
  },
  limitedTimeText: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 18,
    textAlign: 'left',
    marginBottom: spacing.xxl,
  },
  paymentButton: {
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 'auto',
    marginBottom: spacing.xl,
  },
  paymentButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '600',
  },
});