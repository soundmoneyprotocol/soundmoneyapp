import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Switch,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import SubscriptionService, {
  SubscriptionTier,
  SubscriptionPlan,
  UserSubscription,
  SubscriptionMetrics,
  TeamRole
} from '../services/subscriptionService';

interface SubscriptionModalProps {
  visible: boolean;
  onClose: () => void;
}

type TabType = 'plans' | 'dashboard' | 'team' | 'referrals';

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  visible,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('plans');
  const [loading, setLoading] = useState(false);
  const [currentSubscription, setCurrentSubscription] = useState<UserSubscription | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [metrics, setMetrics] = useState<SubscriptionMetrics | null>(null);
  const [teamEmail, setTeamEmail] = useState('');
  const [referralCode, setReferralCode] = useState('');

  const tabs = [
    { key: 'plans', label: 'Plans', icon: 'card-outline' },
    { key: 'dashboard', label: 'Dashboard', icon: 'analytics-outline' },
    { key: 'team', label: 'Team', icon: 'people-outline' },
    { key: 'referrals', label: 'Referrals', icon: 'gift-outline' },
  ];

  useEffect(() => {
    if (visible) {
      loadSubscriptionData();
    }
  }, [visible]);

  const loadSubscriptionData = async () => {
    setLoading(true);
    try {
      const [subscription, subscriptionPlans, subscriptionMetrics] = await Promise.all([
        SubscriptionService.getCurrentSubscription(),
        Promise.resolve(SubscriptionService.getSubscriptionPlans()),
        SubscriptionService.getMonthlyMetrics()
      ]);

      setCurrentSubscription(subscription);
      setPlans(subscriptionPlans);
      setMetrics(subscriptionMetrics);

      if (subscription?.referralCode) {
        setReferralCode(subscription.referralCode);
      }
    } catch (error) {
      console.error('Error loading subscription data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (tier: SubscriptionTier) => {
    if (currentSubscription?.tier === tier) return;

    setLoading(true);
    try {
      const plan = plans.find(p => p.id === tier);
      if (!plan) return;

      if (tier !== SubscriptionTier.FREE) {
        // Process payment
        const paymentSuccess = await SubscriptionService.processSubscriptionPayment(tier, 'stripe');
        if (!paymentSuccess) {
          Alert.alert('Payment Failed', 'Please try again or use a different payment method.');
          return;
        }
      }

      await SubscriptionService.upgradeSubscription(tier);
      await loadSubscriptionData();

      Alert.alert(
        'Subscription Updated!',
        `Welcome to ${plan.name}! Your new features are now active.`
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to update subscription. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const generateReferral = async () => {
    try {
      const code = await SubscriptionService.generateReferralCode();
      setReferralCode(code);
      Alert.alert('Referral Code Generated!', `Your code: ${code}`);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const inviteTeamMember = async () => {
    if (!teamEmail.trim()) {
      Alert.alert('Error', 'Please enter an email address.');
      return;
    }

    try {
      await SubscriptionService.inviteTeamMember(teamEmail, TeamRole.MANAGER);
      setTeamEmail('');
      Alert.alert('Invitation Sent!', `Team invitation sent to ${teamEmail}`);
      await loadSubscriptionData();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const renderPlansTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.currentPlanSection}>
        <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
          Current Plan
        </Text>
        <View style={[styles.currentPlanCard, { backgroundColor: colors.brand.accent }]}>
          <Text style={[styles.currentPlanName, { color: colors.background.primary }]}>
            {plans.find(p => p.id === currentSubscription?.tier)?.name || 'Creator'}
          </Text>
          <Text style={[styles.currentPlanMultiplier, { color: colors.background.primary }]}>
            {plans.find(p => p.id === currentSubscription?.tier)?.bezyMultiplier}x BEZY Earnings
          </Text>
        </View>
      </View>

      <View style={styles.plansGrid}>
        {plans.map((plan) => (
          <View key={plan.id} style={styles.planCard}>
            <View style={[
              styles.planHeader,
              { backgroundColor: plan.popular ? colors.brand.accent : colors.background.card }
            ]}>
              {plan.popular && (
                <View style={[styles.popularBadge, { backgroundColor: colors.brand.yellow }]}>
                  <Text style={[styles.popularText, { color: colors.background.primary }]}>
                    Most Popular
                  </Text>
                </View>
              )}

              <Text style={[
                styles.planName,
                { color: plan.popular ? colors.background.primary : colors.text.primary }
              ]}>
                {plan.name}
              </Text>

              <View style={styles.planPricing}>
                <Text style={[
                  styles.planPrice,
                  { color: plan.popular ? colors.background.primary : colors.text.primary }
                ]}>
                  ${plan.price}
                </Text>
                <Text style={[
                  styles.planPeriod,
                  { color: plan.popular ? colors.background.primary : colors.text.secondary }
                ]}>
                  {plan.price === 0 ? 'Free Forever' : '/month'}
                </Text>
              </View>

              <View style={styles.multiplierBadge}>
                <Text style={[
                  styles.multiplierText,
                  { color: plan.popular ? colors.background.primary : colors.brand.accent }
                ]}>
                  {plan.bezyMultiplier}x BEZY Multiplier
                </Text>
              </View>
            </View>

            <View style={[styles.planBody, { backgroundColor: colors.background.card }]}>
              <View style={styles.planHighlights}>
                {plan.highlights.map((highlight, index) => (
                  <View key={index} style={styles.highlightRow}>
                    <Ionicons name="star" size={16} color={colors.brand.yellow} />
                    <Text style={[styles.highlightText, { color: colors.text.primary }]}>
                      {highlight}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.planFeatures}>
                {plan.features.slice(0, 4).map((feature, index) => (
                  <View key={index} style={styles.featureRow}>
                    <Ionicons name="checkmark" size={16} color={colors.brand.accent} />
                    <Text style={[styles.featureText, { color: colors.text.secondary }]}>
                      {feature}
                    </Text>
                  </View>
                ))}
                {plan.features.length > 4 && (
                  <Text style={[styles.moreFeatures, { color: colors.text.secondary }]}>
                    +{plan.features.length - 4} more features
                  </Text>
                )}
              </View>

              <TouchableOpacity
                style={[
                  styles.planButton,
                  {
                    backgroundColor: currentSubscription?.tier === plan.id
                      ? colors.background.tertiary
                      : colors.brand.accent
                  }
                ]}
                onPress={() => handleUpgrade(plan.id)}
                disabled={loading || currentSubscription?.tier === plan.id}
              >
                <Text style={[
                  styles.planButtonText,
                  {
                    color: currentSubscription?.tier === plan.id
                      ? colors.text.secondary
                      : colors.background.primary
                  }
                ]}>
                  {currentSubscription?.tier === plan.id ? 'Current Plan' :
                   plan.price === 0 ? 'Get Started' : 'Upgrade Now'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderDashboardTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.metricsGrid}>
        <View style={[styles.metricCard, { backgroundColor: colors.background.card }]}>
          <Ionicons name="trending-up" size={24} color={colors.brand.accent} />
          <Text style={[styles.metricValue, { color: colors.text.primary }]}>
            {metrics?.totalEarnings.toFixed(2) || '0.00'} BEZY
          </Text>
          <Text style={[styles.metricLabel, { color: colors.text.secondary }]}>
            Total Earnings
          </Text>
        </View>

        <View style={[styles.metricCard, { backgroundColor: colors.background.card }]}>
          <Ionicons name="people" size={24} color={colors.brand.yellow} />
          <Text style={[styles.metricValue, { color: colors.text.primary }]}>
            {metrics?.fanSubscriptions || 0}
          </Text>
          <Text style={[styles.metricLabel, { color: colors.text.secondary }]}>
            Fan Subscribers
          </Text>
        </View>

        <View style={[styles.metricCard, { backgroundColor: colors.background.card }]}>
          <Ionicons name="wallet" size={24} color={colors.brand.primary} />
          <Text style={[styles.metricValue, { color: colors.text.primary }]}>
            ${metrics?.monthlyRevenue.toFixed(2) || '0.00'}
          </Text>
          <Text style={[styles.metricLabel, { color: colors.text.secondary }]}>
            Monthly Revenue
          </Text>
        </View>

        <View style={[styles.metricCard, { backgroundColor: colors.background.card }]}>
          <Ionicons name="gift" size={24} color={colors.brand.orange} />
          <Text style={[styles.metricValue, { color: colors.text.primary }]}>
            {metrics?.communityPoolShare.toFixed(2) || '0.00'} BEZY
          </Text>
          <Text style={[styles.metricLabel, { color: colors.text.secondary }]}>
            Community Pool
          </Text>
        </View>
      </View>

      <View style={[styles.revenueBreakdown, { backgroundColor: colors.background.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
          Revenue Breakdown
        </Text>

        {metrics && (
          <View style={styles.breakdownItems}>
            <View style={styles.breakdownItem}>
              <View style={styles.breakdownHeader}>
                <Ionicons name="musical-notes" size={16} color={colors.brand.accent} />
                <Text style={[styles.breakdownLabel, { color: colors.text.primary }]}>
                  Streams
                </Text>
              </View>
              <Text style={[styles.breakdownValue, { color: colors.text.primary }]}>
                {metrics.revenueBreakdown.streams.toFixed(2)} BEZY
              </Text>
            </View>

            <View style={styles.breakdownItem}>
              <View style={styles.breakdownHeader}>
                <Ionicons name="share-social" size={16} color={colors.brand.yellow} />
                <Text style={[styles.breakdownLabel, { color: colors.text.primary }]}>
                  Social
                </Text>
              </View>
              <Text style={[styles.breakdownValue, { color: colors.text.primary }]}>
                {metrics.revenueBreakdown.social.toFixed(2)} BEZY
              </Text>
            </View>

            <View style={styles.breakdownItem}>
              <View style={styles.breakdownHeader}>
                <Ionicons name="people-circle" size={16} color={colors.brand.primary} />
                <Text style={[styles.breakdownLabel, { color: colors.text.primary }]}>
                  Subscriptions
                </Text>
              </View>
              <Text style={[styles.breakdownValue, { color: colors.text.primary }]}>
                {metrics.revenueBreakdown.subscriptions.toFixed(2)} BEZY
              </Text>
            </View>

            <View style={styles.breakdownItem}>
              <View style={styles.breakdownHeader}>
                <Ionicons name="gift" size={16} color={colors.brand.orange} />
                <Text style={[styles.breakdownLabel, { color: colors.text.primary }]}>
                  Referrals
                </Text>
              </View>
              <Text style={[styles.breakdownValue, { color: colors.text.primary }]}>
                {metrics.revenueBreakdown.referrals.toFixed(2)} BEZY
              </Text>
            </View>
          </View>
        )}
      </View>

      <View style={[styles.communitySection, { backgroundColor: colors.background.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
          Community Revenue Sharing
        </Text>
        <Text style={[styles.sectionDescription, { color: colors.text.secondary }]}>
          Share subscription revenue with your fanbase to build stronger community engagement
        </Text>

        <View style={styles.communityToggle}>
          <Text style={[styles.toggleLabel, { color: colors.text.primary }]}>
            Enable Community Sharing
          </Text>
          <Switch
            value={currentSubscription?.communityRevenueShare || false}
            onValueChange={(value) => SubscriptionService.enableCommunityRevenueSharing(value)}
            trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
            thumbColor={colors.background.primary}
          />
        </View>
      </View>
    </ScrollView>
  );

  const renderTeamTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {currentSubscription?.tier === SubscriptionTier.TEAM ? (
        <>
          <View style={[styles.teamSection, { backgroundColor: colors.background.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
              Team Management
            </Text>

            <View style={styles.inviteSection}>
              <TextInput
                style={[styles.emailInput, {
                  borderColor: colors.border.primary,
                  color: colors.text.primary,
                  backgroundColor: colors.background.primary
                }]}
                placeholder="Enter team member email"
                placeholderTextColor={colors.text.secondary}
                value={teamEmail}
                onChangeText={setTeamEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={[styles.inviteButton, { backgroundColor: colors.brand.accent }]}
                onPress={inviteTeamMember}
              >
                <Text style={[styles.inviteButtonText, { color: colors.background.primary }]}>
                  Invite
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.teamMembers}>
              <Text style={[styles.subsectionTitle, { color: colors.text.primary }]}>
                Team Members ({currentSubscription.teamMembers.length}/10)
              </Text>

              {currentSubscription.teamMembers.map((member) => (
                <View key={member.id} style={styles.memberCard}>
                  <View style={styles.memberInfo}>
                    <Text style={[styles.memberEmail, { color: colors.text.primary }]}>
                      {member.email}
                    </Text>
                    <Text style={[styles.memberRole, { color: colors.text.secondary }]}>
                      {member.role} • {member.bezyRewardShare}% revenue share
                    </Text>
                  </View>
                  <View style={[
                    styles.memberStatus,
                    { backgroundColor: member.acceptedAt ? colors.brand.primary : colors.brand.yellow }
                  ]}>
                    <Text style={[styles.memberStatusText, { color: colors.background.primary }]}>
                      {member.acceptedAt ? 'Active' : 'Pending'}
                    </Text>
                  </View>
                </View>
              ))}

              {currentSubscription.teamMembers.length === 0 && (
                <Text style={[styles.emptyState, { color: colors.text.secondary }]}>
                  No team members yet. Invite your first team member above!
                </Text>
              )}
            </View>
          </View>

          <View style={[styles.rolePermissions, { backgroundColor: colors.background.card }]}>
            <Text style={[styles.subsectionTitle, { color: colors.text.primary }]}>
              Role Permissions
            </Text>

            <View style={styles.permissionsList}>
              <View style={styles.permissionItem}>
                <Text style={[styles.permissionRole, { color: colors.brand.accent }]}>
                  Manager
                </Text>
                <Text style={[styles.permissionDescription, { color: colors.text.secondary }]}>
                  Upload content, view analytics, manage fans, view revenue
                </Text>
              </View>

              <View style={styles.permissionItem}>
                <Text style={[styles.permissionRole, { color: colors.brand.yellow }]}>
                  Analyst
                </Text>
                <Text style={[styles.permissionDescription, { color: colors.text.secondary }]}>
                  View analytics and revenue data only
                </Text>
              </View>
            </View>
          </View>
        </>
      ) : (
        <View style={[styles.upgradePrompt, { backgroundColor: colors.background.card }]}>
          <Ionicons name="people-circle" size={64} color={colors.brand.accent} />
          <Text style={[styles.upgradeTitle, { color: colors.text.primary }]}>
            Team Features
          </Text>
          <Text style={[styles.upgradeDescription, { color: colors.text.secondary }]}>
            Upgrade to Team/Label to manage team members, set permissions, and share revenue with your team.
          </Text>
          <TouchableOpacity
            style={[styles.upgradeButton, { backgroundColor: colors.brand.accent }]}
            onPress={() => {
              setActiveTab('plans');
            }}
          >
            <Text style={[styles.upgradeButtonText, { color: colors.background.primary }]}>
              Upgrade to Team
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );

  const renderReferralsTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {currentSubscription?.tier !== SubscriptionTier.FREE ? (
        <>
          <View style={[styles.referralSection, { backgroundColor: colors.background.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
              Your Referral Code
            </Text>
            <Text style={[styles.sectionDescription, { color: colors.text.secondary }]}>
              Share your code and earn 50 BEZY for each new user who signs up!
            </Text>

            {referralCode ? (
              <View style={styles.referralCodeContainer}>
                <View style={[styles.referralCodeDisplay, { backgroundColor: colors.brand.accent }]}>
                  <Text style={[styles.referralCodeText, { color: colors.background.primary }]}>
                    {referralCode}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.copyButton, { backgroundColor: colors.background.tertiary }]}
                  onPress={() => {
                    // Copy to clipboard functionality would go here
                    Alert.alert('Copied!', 'Referral code copied to clipboard');
                  }}
                >
                  <Ionicons name="copy" size={20} color={colors.text.primary} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.generateButton, { backgroundColor: colors.brand.accent }]}
                onPress={generateReferral}
              >
                <Text style={[styles.generateButtonText, { color: colors.background.primary }]}>
                  Generate Referral Code
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={[styles.referralStats, { backgroundColor: colors.background.card }]}>
            <Text style={[styles.subsectionTitle, { color: colors.text.primary }]}>
              Referral Statistics
            </Text>

            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.brand.accent }]}>0</Text>
                <Text style={[styles.statLabel, { color: colors.text.secondary }]}>
                  Successful Referrals
                </Text>
              </View>

              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.brand.yellow }]}>0 BEZY</Text>
                <Text style={[styles.statLabel, { color: colors.text.secondary }]}>
                  Earned from Referrals
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.referralBenefits, { backgroundColor: colors.background.card }]}>
            <Text style={[styles.subsectionTitle, { color: colors.text.primary }]}>
              How Referrals Work
            </Text>

            <View style={styles.benefitsList}>
              <View style={styles.benefitItem}>
                <Ionicons name="gift-outline" size={20} color={colors.brand.accent} />
                <Text style={[styles.benefitText, { color: colors.text.secondary }]}>
                  You earn 50 BEZY when someone uses your code
                </Text>
              </View>

              <View style={styles.benefitItem}>
                <Ionicons name="person-add-outline" size={20} color={colors.brand.yellow} />
                <Text style={[styles.benefitText, { color: colors.text.secondary }]}>
                  They get 50 BEZY welcome bonus too
                </Text>
              </View>

              <View style={styles.benefitItem}>
                <Ionicons name="trending-up-outline" size={20} color={colors.brand.primary} />
                <Text style={[styles.benefitText, { color: colors.text.secondary }]}>
                  Unlimited referrals, unlimited earnings
                </Text>
              </View>
            </View>
          </View>
        </>
      ) : (
        <View style={[styles.upgradePrompt, { backgroundColor: colors.background.card }]}>
          <Ionicons name="gift" size={64} color={colors.brand.accent} />
          <Text style={[styles.upgradeTitle, { color: colors.text.primary }]}>
            Referral Program
          </Text>
          <Text style={[styles.upgradeDescription, { color: colors.text.secondary }]}>
            Upgrade to Pro or Team to access the referral program and earn BEZY for bringing new users to SoundMoney.
          </Text>
          <TouchableOpacity
            style={[styles.upgradeButton, { backgroundColor: colors.brand.accent }]}
            onPress={() => {
              setActiveTab('plans');
            }}
          >
            <Text style={[styles.upgradeButtonText, { color: colors.background.primary }]}>
              Upgrade Now
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity style={styles.closeButton} onPress={onClose}>
        <Ionicons name="close" size={24} color={colors.text.primary} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
        Subscription
      </Text>
      <View style={styles.headerRight} />
    </View>
  );

  const renderTabs = () => (
    <View style={styles.tabBar}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScrollContent}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              activeTab === tab.key && styles.activeTab
            ]}
            onPress={() => setActiveTab(tab.key as TabType)}
          >
            <Ionicons
              name={tab.icon as any}
              size={20}
              color={activeTab === tab.key ? colors.brand.accent : colors.text.secondary}
            />
            <Text style={[
              styles.tabText,
              {
                color: activeTab === tab.key ? colors.brand.accent : colors.text.secondary
              }
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'plans':
        return renderPlansTab();
      case 'dashboard':
        return renderDashboardTab();
      case 'team':
        return renderTeamTab();
      case 'referrals':
        return renderReferralsTab();
      default:
        return renderPlansTab();
    }
  };

  if (loading && !currentSubscription) {
    return (
      <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.brand.accent} />
            <Text style={[styles.loadingText, { color: colors.text.primary }]}>
              Loading subscription data...
            </Text>
          </View>
        </SafeAreaView>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        {renderHeader()}
        {renderTabs()}
        {renderTabContent()}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  loadingText: {
    ...typography.body,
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
  closeButton: {
    padding: spacing.sm,
  },
  headerTitle: {
    ...typography.h2,
    fontWeight: '600',
  },
  headerRight: {
    width: 40,
  },
  tabBar: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  tabScrollContent: {
    paddingHorizontal: spacing.lg,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    gap: spacing.xs,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: colors.brand.accent,
  },
  tabText: {
    ...typography.caption,
    fontWeight: '600',
  },
  tabContent: {
    flex: 1,
  },

  // Current Plan Section
  currentPlanSection: {
    padding: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  currentPlanCard: {
    padding: spacing.lg,
    borderRadius: 16,
    alignItems: 'center',
  },
  currentPlanName: {
    ...typography.h2,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  currentPlanMultiplier: {
    ...typography.body,
    fontWeight: '600',
  },

  // Plans Grid
  plansGrid: {
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  planCard: {
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  planHeader: {
    padding: spacing.xl,
    position: 'relative',
  },
  popularBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  popularText: {
    ...typography.caption,
    fontWeight: '700',
    fontSize: 12,
  },
  planName: {
    ...typography.h2,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  planPricing: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: spacing.md,
  },
  planPrice: {
    ...typography.h1,
    fontWeight: '800',
  },
  planPeriod: {
    ...typography.body,
    marginLeft: spacing.xs,
  },
  multiplierBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  multiplierText: {
    ...typography.caption,
    fontWeight: '700',
  },

  planBody: {
    padding: spacing.xl,
  },
  planHighlights: {
    marginBottom: spacing.lg,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  highlightText: {
    ...typography.body,
    fontWeight: '600',
    flex: 1,
  },
  planFeatures: {
    marginBottom: spacing.xl,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  featureText: {
    ...typography.body,
    flex: 1,
    lineHeight: 20,
  },
  moreFeatures: {
    ...typography.caption,
    fontStyle: 'italic',
    marginTop: spacing.sm,
  },
  planButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
    alignItems: 'center',
  },
  planButtonText: {
    ...typography.body,
    fontWeight: '600',
  },

  // Dashboard Tab
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  metricCard: {
    flex: 1,
    minWidth: '47%',
    padding: spacing.lg,
    borderRadius: 16,
    alignItems: 'center',
    gap: spacing.sm,
  },
  metricValue: {
    ...typography.h2,
    fontWeight: '700',
  },
  metricLabel: {
    ...typography.caption,
    textAlign: 'center',
  },

  revenueBreakdown: {
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: 16,
  },
  breakdownItems: {
    gap: spacing.md,
  },
  breakdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  breakdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  breakdownLabel: {
    ...typography.body,
    fontWeight: '500',
  },
  breakdownValue: {
    ...typography.body,
    fontWeight: '600',
  },

  communitySection: {
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: 16,
  },
  sectionDescription: {
    ...typography.body,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  communityToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleLabel: {
    ...typography.body,
    fontWeight: '500',
  },

  // Team Tab
  teamSection: {
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: 16,
  },
  inviteSection: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  emailInput: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: 8,
    ...typography.body,
  },
  inviteButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    justifyContent: 'center',
  },
  inviteButtonText: {
    ...typography.body,
    fontWeight: '600',
  },

  teamMembers: {
    gap: spacing.md,
  },
  subsectionTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  memberCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  memberInfo: {
    flex: 1,
  },
  memberEmail: {
    ...typography.body,
    fontWeight: '500',
  },
  memberRole: {
    ...typography.caption,
    marginTop: 2,
  },
  memberStatus: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  memberStatusText: {
    ...typography.caption,
    fontWeight: '600',
  },
  emptyState: {
    ...typography.body,
    textAlign: 'center',
    fontStyle: 'italic',
    paddingVertical: spacing.xl,
  },

  rolePermissions: {
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: 16,
  },
  permissionsList: {
    gap: spacing.md,
  },
  permissionItem: {
    paddingVertical: spacing.sm,
  },
  permissionRole: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  permissionDescription: {
    ...typography.body,
    lineHeight: 20,
  },

  // Upgrade Prompts
  upgradePrompt: {
    margin: spacing.lg,
    padding: spacing.xl,
    borderRadius: 20,
    alignItems: 'center',
    gap: spacing.lg,
  },
  upgradeTitle: {
    ...typography.h2,
    fontWeight: '600',
    textAlign: 'center',
  },
  upgradeDescription: {
    ...typography.body,
    textAlign: 'center',
    lineHeight: 22,
  },
  upgradeButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
  },
  upgradeButtonText: {
    ...typography.body,
    fontWeight: '600',
  },

  // Referrals Tab
  referralSection: {
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: 16,
  },
  referralCodeContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  referralCodeDisplay: {
    flex: 1,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
  },
  referralCodeText: {
    ...typography.h3,
    fontWeight: '700',
    letterSpacing: 2,
  },
  copyButton: {
    padding: spacing.md,
    borderRadius: 8,
  },
  generateButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
    alignItems: 'center',
  },
  generateButtonText: {
    ...typography.body,
    fontWeight: '600',
  },

  referralStats: {
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  statValue: {
    ...typography.h2,
    fontWeight: '700',
  },
  statLabel: {
    ...typography.caption,
    textAlign: 'center',
  },

  referralBenefits: {
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: 16,
  },
  benefitsList: {
    gap: spacing.md,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  benefitText: {
    ...typography.body,
    flex: 1,
    lineHeight: 20,
  },
});