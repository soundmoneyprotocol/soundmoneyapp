import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { PrivacyToolsModal } from '../components/PrivacyToolsModal';

interface DataMonetizationScreenProps {
  navigation?: any;
  route?: any;
}

interface DataMetrics {
  totalTracksStreamed: number;
  totalListeningHours: number;
  totalDataValue: number; // in BEZY
  earnedThisMonth: number; // in BEZY
  activeDataShares: number;
}

export const DataMonetizationScreen: React.FC<DataMonetizationScreenProps> = ({
  navigation,
  route,
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPrivacyTools, setShowPrivacyTools] = useState(false);
  const [privacyToolsCompleted, setPrivacyToolsCompleted] = useState(false);
  const [metrics, setMetrics] = useState<DataMetrics>({
    totalTracksStreamed: 1247,
    totalListeningHours: 892,
    totalDataValue: 3450,
    earnedThisMonth: 287,
    activeDataShares: 4,
  });

  useEffect(() => {
    console.log('📊 Data Monetization Screen loaded');
    console.log('   From:', route?.params?.from || 'unknown');
    // In production, fetch real data from backend
  }, []);

  const handleBack = () => {
    console.log('◀️ Going back from Data Monetization');
    // If coming from pool, go back to Bezy
    // If coming from streaming payments, go back to streaming payments
    const from = route?.params?.from;
    if (from === 'pool') {
      navigation?.navigate('Bezy');
    } else if (from === 'streaming-payments') {
      navigation?.navigate('Support', {
        screen: 'StreamingPayments',
      });
    } else {
      // Default fallback
      navigation?.goBack();
    }
  };

  const handleManageDataSettings = () => {
    console.log('⚙️ Opening Privacy Tools to manage data settings');
    setShowPrivacyTools(true);
  };

  const handlePrivacyToolsClose = () => {
    console.log('✅ Privacy Tools closed - navigating to Leaderboard');
    setShowPrivacyTools(false);
    // Mark as completed
    setPrivacyToolsCompleted(true);
    // Auto-navigate to Leaderboard after privacy settings are saved
    setTimeout(() => {
      navigation?.navigate('Account', {
        screen: 'Leaderboard',
        params: {
          from: 'data-monetization',
        },
      });
    }, 800);
  };

  const handleContinueToLeaderboard = () => {
    console.log('🏆 Navigating to Leaderboard');
    navigation?.navigate('Account', {
      screen: 'Leaderboard',
      params: {
        from: 'data-monetization',
      },
    });
  };

  const isFirstTimeSetup = !privacyToolsCompleted;

  return (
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
          {/* Header with Navigation */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={handleBack}
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>💰 Data Monetization</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Progress Indicator */}
          <View style={styles.progressContainer}>
            <View style={styles.progressStep}>
              <View style={[styles.stepCircle, styles.stepCircleActive]}>
                <Text style={styles.stepNumber}>1</Text>
              </View>
              <Text style={[styles.stepLabel, styles.stepLabelActive]}>Data Setup</Text>
            </View>
            <View style={styles.progressLine} />
            <View style={styles.progressStep}>
              <View style={[styles.stepCircle, styles.stepCircleNext]}>
                <Text style={styles.stepNumber}>2</Text>
              </View>
              <Text style={[styles.stepLabel, styles.stepLabelNext]}>Leaderboard</Text>
            </View>
          </View>

          {/* Welcome Section */}
          <View style={styles.welcomeSection}>
            <Text style={styles.welcomeText}>
              Welcome to SoundMoney's Data Monetization Program! 🎉
            </Text>
            <Text style={styles.welcomeSubtext}>
              Your streaming data is now active and generating BEZY rewards. Listeners earn from their listening,
              artists earn from their streams, and you're monetizing your data insights.
            </Text>
          </View>

          {/* Metrics Overview */}
          <View style={styles.metricsGrid}>
            <View style={styles.metricCard}>
              <Text style={styles.metricIcon}>🎵</Text>
              <Text style={styles.metricLabel}>Tracks Streamed</Text>
              <Text style={styles.metricValue}>{metrics.totalTracksStreamed.toLocaleString()}</Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricIcon}>⏱️</Text>
              <Text style={styles.metricLabel}>Listening Hours</Text>
              <Text style={styles.metricValue}>{metrics.totalListeningHours.toLocaleString()}</Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricIcon}>💎</Text>
              <Text style={styles.metricLabel}>Data Value</Text>
              <Text style={styles.metricValue}>{metrics.totalDataValue.toLocaleString()} BZY</Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricIcon}>📈</Text>
              <Text style={styles.metricLabel}>This Month</Text>
              <Text style={styles.metricValue}>+{metrics.earnedThisMonth} BZY</Text>
            </View>
          </View>

          {/* Active Data Sharing */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>📊 Active Data Sharing</Text>
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>{metrics.activeDataShares} Active</Text>
              </View>
            </View>

            <View style={styles.dataSharesList}>
              <View style={styles.dataShareItem}>
                <View style={styles.dataShareInfo}>
                  <Text style={styles.dataShareName}>🎵 Listening History</Text>
                  <Text style={styles.dataShareDescription}>
                    Shared with: Artist Recommendation Engine
                  </Text>
                </View>
                <Text style={styles.dataShareEarnings}>+45 BZY/mo</Text>
              </View>

              <View style={styles.dataShareItem}>
                <View style={styles.dataShareInfo}>
                  <Text style={styles.dataShareName}>📊 Metadata Analytics</Text>
                  <Text style={styles.dataShareDescription}>
                    Shared with: Liquidity Providers
                  </Text>
                </View>
                <Text style={styles.dataShareEarnings}>+78 BZY/mo</Text>
              </View>

              <View style={styles.dataShareItem}>
                <View style={styles.dataShareInfo}>
                  <Text style={styles.dataShareName}>📈 Earnings Data</Text>
                  <Text style={styles.dataShareDescription}>
                    Shared with: Research Partners
                  </Text>
                </View>
                <Text style={styles.dataShareEarnings}>+52 BZY/mo</Text>
              </View>

              <View style={styles.dataShareItem}>
                <View style={styles.dataShareInfo}>
                  <Text style={styles.dataShareName}>💬 Fan Interaction Data</Text>
                  <Text style={styles.dataShareDescription}>
                    Shared with: Community Analytics
                  </Text>
                </View>
                <Text style={styles.dataShareEarnings}>+112 BZY/mo</Text>
              </View>
            </View>
          </View>

          {/* How It Works */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>⚙️ How Streaming Rewards Work</Text>

            <View style={styles.explainerItem}>
              <View style={styles.explainerNumber}>
                <Text style={styles.explainerNumberText}>1️⃣</Text>
              </View>
              <View style={styles.explainerContent}>
                <Text style={styles.explainerTitle}>Artists Set Base Price</Text>
                <Text style={styles.explainerText}>
                  Artists set base BZY streaming price per second on each track via Streaming Pools
                </Text>
              </View>
            </View>

            <View style={styles.explainerItem}>
              <View style={styles.explainerNumber}>
                <Text style={styles.explainerNumberText}>2️⃣</Text>
              </View>
              <View style={styles.explainerContent}>
                <Text style={styles.explainerTitle}>Artist Earns Per Second</Text>
                <Text style={styles.explainerText}>
                  Artists earn $0.01 USD equivalent per second their track is streamed by users
                </Text>
              </View>
            </View>

            <View style={styles.explainerItem}>
              <View style={styles.explainerNumber}>
                <Text style={styles.explainerNumberText}>3️⃣</Text>
              </View>
              <View style={styles.explainerContent}>
                <Text style={styles.explainerTitle}>Listener Earns Too</Text>
                <Text style={styles.explainerText}>
                  Listeners earn BZY rewards based on the artist's base price and their listening duration
                </Text>
              </View>
            </View>

            <View style={styles.explainerItem}>
              <View style={styles.explainerNumber}>
                <Text style={styles.explainerNumberText}>4️⃣</Text>
              </View>
              <View style={styles.explainerContent}>
                <Text style={styles.explainerTitle}>Data Monetization Bonus</Text>
                <Text style={styles.explainerText}>
                  Share your data through Privacy Tools to earn additional BZY rewards monthly
                </Text>
              </View>
            </View>
          </View>

          {/* Benefits Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🎁 Your Benefits</Text>

            <View style={styles.benefitsList}>
              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.benefitText}>
                  Earn BEZY from every second of music you listen to
                </Text>
              </View>

              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.benefitText}>
                  Earn extra BEZY by sharing your data with trusted partners
                </Text>
              </View>

              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.benefitText}>
                  Artists earn directly from your engagement with their tracks
                </Text>
              </View>

              <View style={styles.benefitItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.benefitText}>
                  Full control over your privacy and data sharing preferences
                </Text>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            {isFirstTimeSetup && (
              <>
                <View style={styles.setupPrompt}>
                  <Ionicons name="shield-checkmark" size={24} color={colors.brand.accent} />
                  <View style={styles.setupPromptText}>
                    <Text style={styles.setupTitle}>Complete Your Data Privacy Setup</Text>
                    <Text style={styles.setupDescription}>
                      Configure your privacy settings to maximize your earnings
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleManageDataSettings}
                >
                  <Text style={styles.primaryButtonText}>⚙️ Configure Privacy Settings</Text>
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleManageDataSettings}
            >
              <Text style={styles.secondaryButtonText}>
                {isFirstTimeSetup ? '📋 View Settings' : '⚙️ Manage Privacy Settings'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.primaryButton, privacyToolsCompleted && styles.nextButton]}
              onPress={handleContinueToLeaderboard}
            >
              <View style={styles.buttonContent}>
                <Text style={styles.primaryButtonText}>
                  {isFirstTimeSetup ? 'Skip for Now' : 'Continue to Leaderboard'}
                </Text>
                <Ionicons name="chevron-forward" size={20} color={colors.background.primary} />
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.bottomSpacing} />
        </ScrollView>
      </LinearGradient>

      {/* Privacy Tools Modal */}
      <PrivacyToolsModal
        visible={showPrivacyTools}
        onClose={handlePrivacyToolsClose}
      />
    </SafeAreaView>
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
    paddingBottom: spacing.xl,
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
  backButton: {
    padding: spacing.sm,
  },
  headerTitle: {
    ...typography.heading,
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
  },
  headerSpacer: {
    width: 32,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  progressStep: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  stepCircleActive: {
    backgroundColor: colors.brand.accent + '20',
    borderColor: colors.brand.accent,
  },
  stepCircleNext: {
    backgroundColor: colors.background.card,
    borderColor: colors.border.primary,
  },
  stepNumber: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
  },
  stepLabel: {
    ...typography.small,
    fontWeight: '600',
  },
  stepLabelActive: {
    color: colors.brand.accent,
  },
  stepLabelNext: {
    color: colors.text.secondary,
  },
  progressLine: {
    width: 40,
    height: 2,
    backgroundColor: colors.border.primary,
  },
  welcomeSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.brand.accent + '10',
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderRadius: 12,
  },
  welcomeText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  welcomeSubtext: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  metricCard: {
    flex: 0.48,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
    alignItems: 'center',
  },
  metricIcon: {
    fontSize: 28,
    marginBottom: spacing.xs,
  },
  metricLabel: {
    ...typography.small,
    fontSize: 12,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  metricValue: {
    ...typography.body,
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.accent,
    marginTop: spacing.xs,
  },
  section: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    fontSize: 16,
  },
  activeBadge: {
    backgroundColor: colors.brand.success + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  activeBadgeText: {
    ...typography.small,
    color: colors.brand.success,
    fontWeight: '600',
  },
  dataSharesList: {
    gap: spacing.md,
  },
  dataShareItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  dataShareInfo: {
    flex: 1,
  },
  dataShareName: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  dataShareDescription: {
    ...typography.small,
    color: colors.text.secondary,
  },
  dataShareEarnings: {
    ...typography.body,
    fontWeight: '700',
    color: colors.brand.accent,
  },
  explainerItem: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  explainerNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brand.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  explainerNumberText: {
    fontSize: 20,
  },
  explainerContent: {
    flex: 1,
  },
  explainerTitle: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  explainerText: {
    ...typography.small,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  benefitsList: {
    gap: spacing.md,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  benefitText: {
    ...typography.body,
    color: colors.text.primary,
    flex: 1,
    paddingTop: spacing.xs,
  },
  buttonContainer: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  setupPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.brand.accent + '10',
    borderRadius: 12,
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  setupPromptText: {
    flex: 1,
  },
  setupTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  setupDescription: {
    ...typography.small,
    color: colors.text.secondary,
  },
  primaryButton: {
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
  },
  nextButton: {
    backgroundColor: colors.brand.accent,
  },
  primaryButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.background.primary,
  },
  secondaryButton: {
    backgroundColor: colors.background.card,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  secondaryButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  bottomSpacing: {
    height: spacing.xl,
  },
});
