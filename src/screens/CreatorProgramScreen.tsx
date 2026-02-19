import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import {
  creatorFundingService,
  FundingApplication,
  ApplicationStatus,
  FundingType,
  BezyCares501c3Info
} from '../services/creatorFundingService';

interface CreatorProgramScreenProps {
  navigation?: any;
}

const { width } = Dimensions.get('window');

type TabType = 'overview' | 'apply' | 'applications' | 'emergency' | 'bezy-cares';

export const CreatorProgramScreen: React.FC<CreatorProgramScreenProps> = ({ navigation }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [applications, setApplications] = useState<FundingApplication[]>([]);
  const [bezyCares, setBezyCares] = useState<BezyCares501c3Info | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [apps, bezyCareInfo] = await Promise.all([
        creatorFundingService.getApplications(),
        Promise.resolve(creatorFundingService.getBezyCares501c3Info())
      ]);
      setApplications(apps);
      setBezyCares(bezyCareInfo);
    } catch (error) {
      console.error('Error loading creator program data:', error);
      Alert.alert('Error', 'Failed to load program information');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    navigation?.goBack();
  };

  const handleStartApplication = (type: FundingType) => {
    // Navigate to funding application form
    navigation?.navigate('FundingApplication', { type });
  };

  const renderOverview = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Hero Section */}
      <View style={styles.heroSection}>
        <Text style={styles.heroTitle}>Creator Program</Text>
        <Text style={styles.heroSubtitle}>
          Empowering Creative Entrepreneurs with Funding & Resources
        </Text>
        <Text style={styles.heroDescription}>
          Get up to $2,500 in funding for your creative business through our 501(c)(3) non-profit BEZY CARES.
        </Text>
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => handleStartApplication(FundingType.GENERAL_BUSINESS)}
        >
          <View style={styles.actionCardIcon}>
            <Ionicons name="business-outline" size={32} color={colors.brand.accent} />
          </View>
          <Text style={styles.actionCardTitle}>Business Funding</Text>
          <Text style={styles.actionCardDescription}>
            Apply for funding to start or grow your creative business
          </Text>
          <Text style={styles.actionCardAmount}>Up to $2,500</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => handleStartApplication(FundingType.EMERGENCY_RELIEF)}
        >
          <View style={styles.actionCardIcon}>
            <Ionicons name="shield-checkmark-outline" size={32} color={colors.error} />
          </View>
          <Text style={styles.actionCardTitle}>Emergency Relief</Text>
          <Text style={styles.actionCardDescription}>
            Get emergency funding for LA Fire or disaster recovery
          </Text>
          <Text style={styles.actionCardAmount}>Up to $2,500</Text>
        </TouchableOpacity>
      </View>

      {/* What We Fund */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>What We Fund</Text>
        <View style={styles.fundingGrid}>
          {[
            { icon: 'document-text-outline', title: 'Business Registration', desc: 'LLC, C-Corp filing fees' },
            { icon: 'megaphone-outline', title: 'Marketing & Promotion', desc: 'Digital campaigns, materials' },
            { icon: 'musical-notes-outline', title: 'Music Rights', desc: 'Copyright, ASCAP registration' },
            { icon: 'desktop-outline', title: 'Equipment & Tools', desc: 'Recording gear, software' },
            { icon: 'library-outline', title: 'Legal Services', desc: 'Contracts, IP protection' },
            { icon: 'globe-outline', title: 'Digital Presence', desc: 'Website, online platforms' },
          ].map((item, index) => (
            <View key={index} style={styles.fundingItem}>
              <Ionicons name={item.icon as any} size={24} color={colors.brand.accent} />
              <Text style={styles.fundingItemTitle}>{item.title}</Text>
              <Text style={styles.fundingItemDesc}>{item.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Statistics */}
      <View style={styles.statsSection}>
        <Text style={styles.sectionTitle}>Program Impact</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>150+</Text>
            <Text style={styles.statLabel}>Creators Funded</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>$250K+</Text>
            <Text style={styles.statLabel}>Total Funding</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>95%</Text>
            <Text style={styles.statLabel}>Success Rate</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderApply = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.applySection}>
        <Text style={styles.sectionTitle}>Application Process</Text>

        <View style={styles.processSteps}>
          {[
            { step: '1', title: 'Complete Application', desc: 'Fill out comprehensive funding application form' },
            { step: '2', title: 'Business Assessment', desc: 'We review your business structure and needs' },
            { step: '3', title: 'Music Rights Check', desc: 'ASCAP status or Trap Chain Publishing enrollment' },
            { step: '4', title: 'Committee Review', desc: 'BEZY CARES board reviews your application' },
            { step: '5', title: 'Funding Decision', desc: 'Receive approval and funding disbursement' },
          ].map((item, index) => (
            <View key={index} style={styles.processStep}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{item.step}</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>{item.title}</Text>
                <Text style={styles.stepDescription}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.applicationTypes}>
          <Text style={styles.sectionSubtitle}>Choose Application Type</Text>

          <TouchableOpacity
            style={styles.applicationTypeCard}
            onPress={() => handleStartApplication(FundingType.GENERAL_BUSINESS)}
          >
            <View style={styles.applicationTypeHeader}>
              <Ionicons name="business-outline" size={28} color={colors.brand.accent} />
              <Text style={styles.applicationTypeTitle}>General Business Funding</Text>
            </View>
            <Text style={styles.applicationTypeDescription}>
              For creative entrepreneurs starting or expanding their business. Covers marketing, equipment, legal fees, and business registration.
            </Text>
            <View style={styles.applicationTypeFeatures}>
              <Text style={styles.featureText}>• Business structure assessment</Text>
              <Text style={styles.featureText}>• Music rights registration guidance</Text>
              <Text style={styles.featureText}>• Up to $2,500 funding</Text>
              <Text style={styles.featureText}>• 2-4 week review process</Text>
            </View>
            <View style={styles.applicationTypeButton}>
              <Text style={styles.buttonText}>Start Application</Text>
              <Ionicons name="arrow-forward" size={20} color={colors.text.inverse} />
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );

  const renderApplications = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.applicationsSection}>
        <Text style={styles.sectionTitle}>Your Applications</Text>

        {applications.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-outline" size={64} color={colors.text.secondary} />
            <Text style={styles.emptyStateTitle}>No Applications Yet</Text>
            <Text style={styles.emptyStateText}>
              Ready to get funding for your creative business? Start your first application today.
            </Text>
            <TouchableOpacity
              style={styles.emptyStateButton}
              onPress={() => setActiveTab('apply')}
            >
              <Text style={styles.emptyStateButtonText}>Start Application</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.applicationsList}>
            {applications.slice(0, 3).map((app) => (
              <View key={app.id} style={styles.applicationCard}>
                <View style={styles.applicationHeader}>
                  <View style={styles.applicationInfo}>
                    <Text style={styles.applicationTitle}>
                      {app.funding_request.funding_type === FundingType.EMERGENCY_RELIEF
                        ? 'Emergency Relief'
                        : 'Business Funding'}
                    </Text>
                    <Text style={styles.applicationAmount}>
                      ${app.funding_request.amount_requested.toLocaleString()}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(app.status) }]}>
                    <Text style={styles.statusText}>{getStatusText(app.status)}</Text>
                  </View>
                </View>

                <Text style={styles.applicationDescription}>
                  {app.funding_request.business_plan_summary}
                </Text>

                <View style={styles.applicationFooter}>
                  <Text style={styles.applicationDate}>
                    Applied {new Date(app.created_at).toLocaleDateString()}
                  </Text>
                  <TouchableOpacity style={styles.viewButton}>
                    <Text style={styles.viewButtonText}>View Details</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderEmergency = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.emergencySection}>
        <View style={styles.emergencyHeader}>
          <Ionicons name="warning-outline" size={32} color={colors.error} />
          <Text style={styles.sectionTitle}>Emergency Relief Funding</Text>
        </View>

        <View style={styles.emergencyAlert}>
          <Text style={styles.emergencyAlertTitle}>LA Fire Relief Program</Text>
          <Text style={styles.emergencyAlertText}>
            If you've been impacted by the LA fires or other disasters, we're here to help with emergency funding up to $2,500.
          </Text>
        </View>

        <View style={styles.emergencyInfo}>
          <Text style={styles.sectionSubtitle}>Emergency Funding Covers:</Text>
          <View style={styles.emergencyList}>
            {[
              'Equipment replacement for fire/disaster damage',
              'Temporary studio space rental',
              'Lost income recovery support',
              'Business continuity expenses',
              'Emergency legal and administrative costs'
            ].map((item, index) => (
              <View key={index} style={styles.emergencyListItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                <Text style={styles.emergencyListText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.emergencyRequirements}>
          <Text style={styles.sectionSubtitle}>Required Documentation:</Text>
          <Text style={styles.requirementText}>
            • Proof of impact (evacuation notice, insurance claim, photos)
          </Text>
          <Text style={styles.requirementText}>
            • 500-word emergency impact statement
          </Text>
          <Text style={styles.requirementText}>
            • Current creative work portfolio
          </Text>
          <Text style={styles.requirementText}>
            • Timeline for fund usage
          </Text>
        </View>

        <TouchableOpacity
          style={styles.emergencyButton}
          onPress={() => handleStartApplication(FundingType.EMERGENCY_RELIEF)}
        >
          <Text style={styles.emergencyButtonText}>Apply for Emergency Relief</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderBezyCares = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {bezyCares && (
        <View style={styles.bezyCaresSection}>
          <View style={styles.bezyCaresHeader}>
            <Text style={styles.sectionTitle}>{bezyCares.organization_name}</Text>
            <Text style={styles.bezyCaresSubtitle}>501(c)(3) Non-Profit Organization</Text>
            <Text style={styles.bezyCaresEin}>EIN: {bezyCares.ein}</Text>
          </View>

          <View style={styles.missionSection}>
            <Text style={styles.sectionSubtitle}>Our Mission</Text>
            <Text style={styles.missionText}>{bezyCares.mission_statement}</Text>
          </View>

          <View style={styles.focusAreasSection}>
            <Text style={styles.sectionSubtitle}>Focus Areas</Text>
            {bezyCares.focus_areas.map((area, index) => (
              <View key={index} style={styles.focusAreaItem}>
                <Ionicons name="arrow-forward" size={16} color={colors.brand.accent} />
                <Text style={styles.focusAreaText}>{area}</Text>
              </View>
            ))}
          </View>

          <View style={styles.criteriaSection}>
            <Text style={styles.sectionSubtitle}>Funding Criteria</Text>
            <View style={styles.criteriaCard}>
              <Text style={styles.criteriaTitle}>Maximum Amount: ${bezyCares.funding_criteria.max_amount.toLocaleString()}</Text>

              <Text style={styles.criteriaSubheading}>Eligible Expenses:</Text>
              {bezyCares.funding_criteria.eligible_expenses.map((expense, index) => (
                <Text key={index} style={styles.criteriaItem}>• {expense}</Text>
              ))}
            </View>
          </View>

          <View style={styles.processSection}>
            <Text style={styles.sectionSubtitle}>Application Process</Text>
            <Text style={styles.processTimeline}>Review Timeline: {bezyCares.application_process.review_timeline}</Text>

            {bezyCares.application_process.steps.map((step, index) => (
              <View key={index} style={styles.processStepItem}>
                <View style={styles.processStepNumber}>
                  <Text style={styles.processStepNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.processStepText}>{step}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );

  const getStatusColor = (status: ApplicationStatus) => {
    switch (status) {
      case ApplicationStatus.APPROVED: return colors.success;
      case ApplicationStatus.DENIED: return colors.error;
      case ApplicationStatus.UNDER_REVIEW: return colors.warning;
      case ApplicationStatus.SUBMITTED: return colors.brand.accent;
      default: return colors.text.secondary;
    }
  };

  const getStatusText = (status: ApplicationStatus) => {
    switch (status) {
      case ApplicationStatus.DRAFT: return 'Draft';
      case ApplicationStatus.SUBMITTED: return 'Submitted';
      case ApplicationStatus.UNDER_REVIEW: return 'Under Review';
      case ApplicationStatus.APPROVED: return 'Approved';
      case ApplicationStatus.DENIED: return 'Denied';
      case ApplicationStatus.FUNDED: return 'Funded';
      default: return 'Unknown';
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'home-outline' },
    { id: 'apply', label: 'Apply', icon: 'document-text-outline' },
    { id: 'applications', label: 'My Apps', icon: 'folder-outline' },
    { id: 'emergency', label: 'Emergency', icon: 'warning-outline' },
    { id: 'bezy-cares', label: 'About', icon: 'information-circle-outline' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleClose} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Creator Program</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Tab Navigation */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsContainer}
        contentContainerStyle={styles.tabsContent}
      >
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.activeTab]}
            onPress={() => setActiveTab(tab.id as TabType)}
          >
            <Ionicons
              name={tab.icon as any}
              size={20}
              color={activeTab === tab.id ? colors.brand.accent : colors.text.secondary}
            />
            <Text style={[styles.tabLabel, activeTab === tab.id && styles.activeTabLabel]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      ) : (
        <>
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'apply' && renderApply()}
          {activeTab === 'applications' && renderApplications()}
          {activeTab === 'emergency' && renderEmergency()}
          {activeTab === 'bezy-cares' && renderBezyCares()}
        </>
      )}
    </SafeAreaView>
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
  backButton: {
    padding: spacing.sm,
    marginLeft: -spacing.sm,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
  },
  placeholder: {
    width: 40,
  },
  tabsContainer: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  tabsContent: {
    paddingHorizontal: spacing.md,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    borderRadius: 20,
  },
  activeTab: {
    backgroundColor: colors.brand.accent + '20',
  },
  tabLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    marginLeft: spacing.xs,
    fontWeight: '500',
  },
  activeTabLabel: {
    color: colors.brand.accent,
    fontWeight: '600',
  },
  tabContent: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
  },

  // Overview styles
  heroSection: {
    padding: spacing.xl,
    backgroundColor: colors.background.card,
    margin: spacing.lg,
    borderRadius: 16,
  },
  heroTitle: {
    ...typography.h1,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  heroSubtitle: {
    ...typography.h4,
    color: colors.brand.accent,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  heroDescription: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 22,
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  actionCard: {
    flex: 1,
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 16,
    alignItems: 'center',
  },
  actionCardIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.background.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  actionCardTitle: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  actionCardDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  actionCardAmount: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '700',
  },
  section: {
    padding: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.lg,
  },
  sectionSubtitle: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  fundingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  fundingItem: {
    width: (width - spacing.lg * 2 - spacing.md) / 2,
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
  },
  fundingItemTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  fundingItemDesc: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  statsSection: {
    padding: spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
  },
  statNumber: {
    ...typography.h2,
    color: colors.brand.accent,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
  },

  // Apply styles
  applySection: {
    padding: spacing.lg,
  },
  processSteps: {
    marginBottom: spacing.xl,
  },
  processStep: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  stepNumberText: {
    ...typography.caption,
    color: colors.text.inverse,
    fontWeight: '600',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  stepDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  applicationTypes: {
    marginTop: spacing.xl,
  },
  applicationTypeCard: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 16,
    marginTop: spacing.md,
  },
  applicationTypeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  applicationTypeTitle: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '600',
    marginLeft: spacing.md,
  },
  applicationTypeDescription: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  applicationTypeFeatures: {
    marginBottom: spacing.lg,
  },
  featureText: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  applicationTypeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.accent,
    padding: spacing.md,
    borderRadius: 12,
  },
  buttonText: {
    ...typography.body,
    color: colors.text.inverse,
    fontWeight: '600',
    marginRight: spacing.sm,
  },

  // Applications styles
  applicationsSection: {
    padding: spacing.lg,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyStateTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyStateText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  emptyStateButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 12,
  },
  emptyStateButtonText: {
    ...typography.body,
    color: colors.text.inverse,
    fontWeight: '600',
  },
  applicationsList: {
    gap: spacing.lg,
  },
  applicationCard: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 16,
  },
  applicationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  applicationInfo: {
    flex: 1,
  },
  applicationTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  applicationAmount: {
    ...typography.h4,
    color: colors.brand.accent,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  statusText: {
    ...typography.caption,
    color: colors.text.inverse,
    fontWeight: '600',
  },
  applicationDescription: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  applicationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  applicationDate: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  viewButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  viewButtonText: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '600',
  },

  // Emergency styles
  emergencySection: {
    padding: spacing.lg,
  },
  emergencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  emergencyAlert: {
    backgroundColor: colors.error + '20',
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
  },
  emergencyAlertTitle: {
    ...typography.h4,
    color: colors.error,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  emergencyAlertText: {
    ...typography.body,
    color: colors.text.primary,
    lineHeight: 22,
  },
  emergencyInfo: {
    marginBottom: spacing.lg,
  },
  emergencyList: {
    gap: spacing.sm,
  },
  emergencyListItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  emergencyListText: {
    ...typography.body,
    color: colors.text.primary,
    flex: 1,
  },
  emergencyRequirements: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.xl,
  },
  requirementText: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  emergencyButton: {
    backgroundColor: colors.error,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
  },
  emergencyButtonText: {
    ...typography.body,
    color: colors.text.inverse,
    fontWeight: '600',
  },

  // BEZY Cares styles
  bezyCaresSection: {
    padding: spacing.lg,
  },
  bezyCaresHeader: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 16,
  },
  bezyCaresSubtitle: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '600',
    marginTop: spacing.sm,
  },
  bezyCaresEin: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  missionSection: {
    marginBottom: spacing.lg,
  },
  missionText: {
    ...typography.body,
    color: colors.text.primary,
    lineHeight: 22,
  },
  focusAreasSection: {
    marginBottom: spacing.lg,
  },
  focusAreaItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  focusAreaText: {
    ...typography.body,
    color: colors.text.primary,
    flex: 1,
  },
  criteriaSection: {
    marginBottom: spacing.lg,
  },
  criteriaCard: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
  },
  criteriaTitle: {
    ...typography.h4,
    color: colors.brand.accent,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  criteriaSubheading: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  criteriaItem: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  processSection: {},
  processTimeline: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '600',
    marginBottom: spacing.lg,
  },
  processStepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  processStepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  processStepNumberText: {
    ...typography.caption,
    color: colors.text.inverse,
    fontWeight: '600',
    fontSize: 12,
  },
  processStepText: {
    ...typography.body,
    color: colors.text.primary,
    flex: 1,
  },
});