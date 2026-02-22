import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography } from '../theme/colors';

interface LoginRequiredModalProps {
  visible: boolean;
  onClose: () => void;
  onLoginPress: () => void;
  title?: string;
  message?: string;
}

export const LoginRequiredModal: React.FC<LoginRequiredModalProps> = ({
  visible,
  onClose,
  onLoginPress,
  title = 'Login Required',
  message = 'You need to log in to buy BEZY tokens and access premium features.',
}) => {
  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={[colors.background.primary, colors.background.secondary]}
          style={styles.gradient}
        >
          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color={colors.text.primary} />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <View style={styles.content}>
              {/* Icon */}
              <View style={styles.iconContainer}>
                <View style={styles.iconCircle}>
                  <Text style={styles.icon}>🔐</Text>
                </View>
              </View>

              {/* Title */}
              <Text style={styles.title}>{title}</Text>

              {/* Message */}
              <Text style={styles.message}>{message}</Text>

              {/* Benefits */}
              <View style={styles.benefitsSection}>
                <Text style={styles.benefitsTitle}>With your account, you can:</Text>
                <View style={styles.benefitsList}>
                  <View style={styles.benefitItem}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                    <Text style={styles.benefitText}>Buy and trade BEZY tokens</Text>
                  </View>
                  <View style={styles.benefitItem}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                    <Text style={styles.benefitText}>Stream music and earn rewards</Text>
                  </View>
                  <View style={styles.benefitItem}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                    <Text style={styles.benefitText}>Create your artist profile</Text>
                  </View>
                  <View style={styles.benefitItem}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                    <Text style={styles.benefitText}>Manage streaming payments</Text>
                  </View>
                  <View style={styles.benefitItem}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                    <Text style={styles.benefitText}>Connect multiple wallets</Text>
                  </View>
                </View>
              </View>

              {/* Login Button */}
              <TouchableOpacity
                style={styles.loginButton}
                onPress={onLoginPress}
              >
                <Text style={styles.loginButtonText}>Login to Continue</Text>
              </TouchableOpacity>

              {/* Alternative Auth Methods */}
              <View style={styles.dividerContainer}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or continue with</Text>
                <View style={styles.dividerLine} />
              </View>

              <View style={styles.authMethodsContainer}>
                <TouchableOpacity
                  style={styles.authMethodButton}
                  onPress={() => {
                    console.log('Sign up with Audius');
                    onLoginPress();
                  }}
                >
                  <Text style={styles.authMethodEmoji}>🎵</Text>
                  <Text style={styles.authMethodLabel}>Audius</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.authMethodButton}
                  onPress={() => {
                    console.log('Sign up with Spotify');
                    onLoginPress();
                  }}
                >
                  <Text style={styles.authMethodEmoji}>🎵</Text>
                  <Text style={styles.authMethodLabel}>Spotify</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.authMethodButton}
                  onPress={() => {
                    console.log('Sign up with Email');
                    onLoginPress();
                  }}
                >
                  <Text style={styles.authMethodEmoji}>📧</Text>
                  <Text style={styles.authMethodLabel}>Email</Text>
                </TouchableOpacity>
              </View>

              {/* Footer Info */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  SoundMoney takes security seriously. Your data is encrypted and never shared without permission.
                </Text>
              </View>
            </View>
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
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    alignItems: 'flex-start',
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: spacing.xl,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.brand.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 50,
  },
  title: {
    ...typography.heading,
    fontSize: 28,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  message: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 24,
  },
  benefitsSection: {
    width: '100%',
    marginBottom: spacing.xl,
  },
  benefitsTitle: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  benefitsList: {
    gap: spacing.md,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  benefitText: {
    ...typography.body,
    color: colors.text.primary,
    marginLeft: spacing.md,
    flex: 1,
  },
  loginButton: {
    width: '100%',
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  loginButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.background.primary,
    fontSize: 16,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginVertical: spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border.primary,
  },
  dividerText: {
    ...typography.small,
    color: colors.text.secondary,
    paddingHorizontal: spacing.md,
  },
  authMethodsContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
    marginBottom: spacing.xl,
  },
  authMethodButton: {
    flex: 1,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
    alignItems: 'center',
  },
  authMethodEmoji: {
    fontSize: 28,
    marginBottom: spacing.sm,
  },
  authMethodLabel: {
    ...typography.small,
    color: colors.text.primary,
    fontWeight: '600',
  },
  footer: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  footerText: {
    ...typography.small,
    color: colors.text.secondary,
    textAlign: 'center',
  },
});
