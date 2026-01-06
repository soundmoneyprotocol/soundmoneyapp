import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';

interface GuidelineSection {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  content: GuidelineItem[];
  isExpanded: boolean;
}

interface GuidelineItem {
  title: string;
  description: string;
  privacyLevel: 'high' | 'medium' | 'low';
  userType: 'artist' | 'fan' | 'both';
}

interface ContentCommunityGuidelinesScreenProps {
  navigation?: any;
}

export const ContentCommunityGuidelinesScreen: React.FC<ContentCommunityGuidelinesScreenProps> = ({ navigation }) => {
  const [guidelineSections, setGuidelineSections] = useState<GuidelineSection[]>([
    {
      id: 'artist_privacy',
      title: 'Artist Privacy & Content Control',
      icon: 'shield-checkmark',
      color: colors.brand.accent,
      isExpanded: false,
      content: [
        {
          title: 'Earnings Data Privacy',
          description: 'You control who sees your BEZY earnings, fan counts, and revenue metrics. Set visibility to private, fans only, or public.',
          privacyLevel: 'high',
          userType: 'artist'
        },
        {
          title: 'Social Media Connection Control',
          description: 'Choose which connected social accounts are visible to fans. You can link accounts for verification while keeping handles private.',
          privacyLevel: 'high',
          userType: 'artist'
        },
        {
          title: 'Content Ownership Rights',
          description: 'All content you upload remains your intellectual property. SoundMoney does not claim ownership of your music, art, or creative works.',
          privacyLevel: 'high',
          userType: 'artist'
        },
        {
          title: 'Fan Interaction Boundaries',
          description: 'Set comfortable limits for direct messages, comments, and fan engagement. Block or restrict users who violate your boundaries.',
          privacyLevel: 'medium',
          userType: 'artist'
        },
        {
          title: 'Data Sharing Preferences',
          description: 'Control how your performance metrics are shared with record labels, collaborators, or business partners through our platform.',
          privacyLevel: 'high',
          userType: 'artist'
        }
      ]
    },
    {
      id: 'fan_privacy',
      title: 'Fan Privacy & Engagement Protection',
      icon: 'people',
      color: colors.brand.primary,
      isExpanded: false,
      content: [
        {
          title: 'Financial Privacy',
          description: 'Your BEZY spending, tips, and payments to artists are private by default. Choose if you want to share support levels publicly.',
          privacyLevel: 'high',
          userType: 'fan'
        },
        {
          title: 'Engagement Tracking Control',
          description: 'Control what listening habits, interaction data, and preferences are shared with artists or used for recommendations.',
          privacyLevel: 'high',
          userType: 'fan'
        },
        {
          title: 'Profile Visibility Options',
          description: 'Set your profile to private, friends only, or public. Control who can see your followed artists and community activity.',
          privacyLevel: 'medium',
          userType: 'fan'
        },
        {
          title: 'Location & Personal Data',
          description: 'SoundMoney respects your location privacy. Geographic data is only used for regional content recommendations with your consent.',
          privacyLevel: 'high',
          userType: 'fan'
        },
        {
          title: 'Communication Preferences',
          description: 'Control notifications from artists, promotional messages, and community updates. Unsubscribe anytime without penalty.',
          privacyLevel: 'medium',
          userType: 'fan'
        }
      ]
    },
    {
      id: 'community_standards',
      title: 'Community Standards & Safety',
      icon: 'heart',
      color: colors.brand.secondary,
      isExpanded: false,
      content: [
        {
          title: 'Respectful Interaction Policy',
          description: 'Treat all community members with respect. Harassment, hate speech, or discriminatory behavior will result in immediate action.',
          privacyLevel: 'low',
          userType: 'both'
        },
        {
          title: 'Content Authenticity',
          description: 'Share only original content or properly credited work. Respect copyright laws and artist rights when posting or sharing.',
          privacyLevel: 'medium',
          userType: 'both'
        },
        {
          title: 'Safe Space Commitment',
          description: 'SoundMoney is committed to being an inclusive space for all music lovers regardless of genre preference, background, or identity.',
          privacyLevel: 'low',
          userType: 'both'
        },
        {
          title: 'Spam & Self-Promotion Limits',
          description: 'Meaningful engagement is valued over promotional spam. Use designated channels for self-promotion and respect community guidelines.',
          privacyLevel: 'low',
          userType: 'both'
        },
        {
          title: 'Reporting & Support System',
          description: 'Report violations confidentially through in-app tools. Our team investigates all reports within 24 hours while protecting reporter identity.',
          privacyLevel: 'medium',
          userType: 'both'
        }
      ]
    },
    {
      id: 'monetization_transparency',
      title: 'Monetization & Financial Transparency',
      icon: 'cash',
      color: colors.brand.orange,
      isExpanded: false,
      content: [
        {
          title: 'BEZY Token Transparency',
          description: 'All BEZY token transactions are recorded on blockchain for transparency. Personal wallet addresses remain private unless shared.',
          privacyLevel: 'medium',
          userType: 'both'
        },
        {
          title: 'Revenue Sharing Clarity',
          description: 'Understand exactly how earnings are calculated and distributed. No hidden fees or surprise deductions from your income.',
          privacyLevel: 'medium',
          userType: 'artist'
        },
        {
          title: 'Fan Support Visibility',
          description: 'Fans can choose to support artists anonymously or publicly. Artists see aggregate support levels, not individual spending unless disclosed.',
          privacyLevel: 'high',
          userType: 'both'
        },
        {
          title: 'Tax & Legal Compliance',
          description: 'SoundMoney provides necessary tax documents and earnings reports. We comply with financial regulations to protect your legal interests.',
          privacyLevel: 'medium',
          userType: 'artist'
        },
        {
          title: 'Emergency Fund Privacy',
          description: 'BEZY CARES funding applications are confidential. Only authorized staff review applications, and approval status is private.',
          privacyLevel: 'high',
          userType: 'artist'
        }
      ]
    },
    {
      id: 'data_protection',
      title: 'Data Protection & User Rights',
      icon: 'lock-closed',
      color: colors.brand.yellow,
      isExpanded: false,
      content: [
        {
          title: 'Data Minimization Principle',
          description: 'We collect only the data necessary to provide services. No unnecessary tracking, data harvesting, or invasive analytics.',
          privacyLevel: 'high',
          userType: 'both'
        },
        {
          title: 'Right to Data Portability',
          description: 'Export your data, earnings history, and content at any time. Leave the platform while keeping your creative work and financial records.',
          privacyLevel: 'high',
          userType: 'both'
        },
        {
          title: 'Deletion & Forgetting Rights',
          description: 'Request complete account deletion with data purging. We respect your right to be forgotten while preserving blockchain transaction integrity.',
          privacyLevel: 'high',
          userType: 'both'
        },
        {
          title: 'Third-Party Data Sharing',
          description: 'Your data is never sold to third parties. Limited sharing only occurs for payment processing, security, or with explicit consent.',
          privacyLevel: 'high',
          userType: 'both'
        },
        {
          title: 'Security & Breach Protection',
          description: 'Enterprise-grade security protects your data. Any security incidents are reported immediately with full transparency about impact.',
          privacyLevel: 'high',
          userType: 'both'
        }
      ]
    },
    {
      id: 'platform_values',
      title: 'Platform Values & Ethical Commitment',
      icon: 'star',
      color: colors.success.primary,
      isExpanded: false,
      content: [
        {
          title: 'Creator-First Philosophy',
          description: 'Artists and creators are the heart of SoundMoney. Platform decisions prioritize creator welfare, fair compensation, and artistic freedom.',
          privacyLevel: 'low',
          userType: 'both'
        },
        {
          title: 'Algorithmic Transparency',
          description: 'Our recommendation algorithms are designed to promote discovery, not addiction. No hidden manipulation or engagement exploitation.',
          privacyLevel: 'medium',
          userType: 'both'
        },
        {
          title: 'Environmental Responsibility',
          description: 'We use eco-friendly blockchain solutions and carbon-offset programs to minimize environmental impact of our platform operations.',
          privacyLevel: 'low',
          userType: 'both'
        },
        {
          title: 'Fair Market Practices',
          description: 'No pay-to-play schemes or preferential treatment for major labels. Equal opportunity for discovery based on quality and fan engagement.',
          privacyLevel: 'low',
          userType: 'both'
        },
        {
          title: 'Community Governance',
          description: 'Major platform changes are discussed with the community. Creator and fan feedback shapes policy decisions and feature development.',
          privacyLevel: 'low',
          userType: 'both'
        }
      ]
    }
  ]);

  const toggleSection = (sectionId: string) => {
    setGuidelineSections(prev =>
      prev.map(section =>
        section.id === sectionId
          ? { ...section, isExpanded: !section.isExpanded }
          : section
      )
    );
  };

  const getPrivacyLevelColor = (level: string) => {
    switch (level) {
      case 'high': return colors.error.primary;
      case 'medium': return colors.brand.orange;
      case 'low': return colors.success.primary;
      default: return colors.text.secondary;
    }
  };

  const getPrivacyLevelText = (level: string) => {
    switch (level) {
      case 'high': return 'High Privacy';
      case 'medium': return 'Medium Privacy';
      case 'low': return 'Public Info';
      default: return level;
    }
  };

  const getUserTypeIcon = (userType: string) => {
    switch (userType) {
      case 'artist': return 'musical-notes';
      case 'fan': return 'heart';
      case 'both': return 'people';
      default: return 'person';
    }
  };

  const renderGuidelineSection = (section: GuidelineSection) => (
    <View key={section.id} style={[styles.sectionCard, { backgroundColor: colors.background.card }]}>
      <TouchableOpacity
        style={styles.sectionHeader}
        onPress={() => toggleSection(section.id)}
      >
        <View style={styles.sectionTitleContainer}>
          <View style={[styles.sectionIcon, { backgroundColor: section.color + '20' }]}>
            <Ionicons name={section.icon} size={24} color={section.color} />
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            {section.title}
          </Text>
        </View>
        <Ionicons
          name={section.isExpanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={colors.text.secondary}
        />
      </TouchableOpacity>

      {section.isExpanded && (
        <View style={styles.sectionContent}>
          {section.content.map((item, index) => (
            <View key={index} style={styles.guidelineItem}>
              <View style={styles.guidelineHeader}>
                <View style={styles.guidelineTitleRow}>
                  <Ionicons
                    name={getUserTypeIcon(item.userType) as any}
                    size={16}
                    color={section.color}
                    style={styles.userTypeIcon}
                  />
                  <Text style={[styles.guidelineTitle, { color: colors.text.primary }]}>
                    {item.title}
                  </Text>
                </View>
                <View style={[styles.privacyBadge, { backgroundColor: getPrivacyLevelColor(item.privacyLevel) + '20' }]}>
                  <Text style={[styles.privacyText, { color: getPrivacyLevelColor(item.privacyLevel) }]}>
                    {getPrivacyLevelText(item.privacyLevel)}
                  </Text>
                </View>
              </View>
              <Text style={[styles.guidelineDescription, { color: colors.text.secondary }]}>
                {item.description}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background.primary} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
          Content & Community Guidelines
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>

        {/* Introduction */}
        <View style={styles.introSection}>
          <Text style={[styles.introTitle, { color: colors.text.primary }]}>
            Privacy-First Community
          </Text>
          <Text style={[styles.introText, { color: colors.text.secondary }]}>
            SoundMoney is built on privacy, respect, and empowerment for both artists and fans. These guidelines ensure a safe, transparent, and supportive environment for all community members.
          </Text>
        </View>

        {/* Privacy Promise */}
        <View style={[styles.promiseCard, { backgroundColor: colors.brand.accent + '10' }]}>
          <View style={styles.promiseHeader}>
            <Ionicons name="shield-checkmark" size={32} color={colors.brand.accent} />
            <Text style={[styles.promiseTitle, { color: colors.brand.accent }]}>
              Our Privacy Promise
            </Text>
          </View>
          <Text style={[styles.promiseText, { color: colors.text.primary }]}>
            • Your data is never sold to third parties{'\n'}
            • You control what information is shared{'\n'}
            • Transparent earnings and financial processes{'\n'}
            • Right to data portability and deletion{'\n'}
            • Community-driven policy decisions
          </Text>
        </View>

        {/* Guidelines Sections */}
        <View style={styles.guidelinesContainer}>
          {guidelineSections.map(renderGuidelineSection)}
        </View>

        {/* Quick Privacy Controls */}
        <View style={styles.quickControlsSection}>
          <Text style={[styles.quickControlsTitle, { color: colors.text.primary }]}>
            Quick Privacy Controls
          </Text>

          <TouchableOpacity style={[styles.quickControlButton, { backgroundColor: colors.background.card }]}>
            <Ionicons name="settings" size={20} color={colors.brand.accent} />
            <Text style={[styles.quickControlText, { color: colors.text.primary }]}>
              Manage Privacy Settings
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.text.secondary} />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.quickControlButton, { backgroundColor: colors.background.card }]}>
            <Ionicons name="eye-off" size={20} color={colors.brand.primary} />
            <Text style={[styles.quickControlText, { color: colors.text.primary }]}>
              Control Data Sharing
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.text.secondary} />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.quickControlButton, { backgroundColor: colors.background.card }]}>
            <Ionicons name="download" size={20} color={colors.success.primary} />
            <Text style={[styles.quickControlText, { color: colors.text.primary }]}>
              Export My Data
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.text.secondary} />
          </TouchableOpacity>
        </View>

        {/* Support Footer */}
        <View style={styles.supportFooter}>
          <Text style={[styles.supportTitle, { color: colors.text.primary }]}>
            Questions or Concerns?
          </Text>
          <Text style={[styles.supportText, { color: colors.text.secondary }]}>
            Our privacy team is available 24/7 to help with any questions about these guidelines or your data rights.
          </Text>
          <TouchableOpacity style={[styles.supportButton, { backgroundColor: colors.brand.secondary }]}>
            <Text style={[styles.supportButtonText, { color: colors.text.inverse }]}>
              Contact Privacy Team
            </Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    ...typography.h3,
    fontWeight: '600',
    textAlign: 'center',
    flex: 1,
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  introSection: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  introTitle: {
    ...typography.h2,
    fontWeight: '700',
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  introText: {
    ...typography.body,
    textAlign: 'center',
    lineHeight: 22,
  },
  promiseCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.xl,
    borderRadius: 16,
    marginBottom: spacing.xl,
  },
  promiseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  promiseTitle: {
    ...typography.h3,
    fontWeight: '600',
  },
  promiseText: {
    ...typography.body,
    lineHeight: 24,
  },
  guidelinesContainer: {
    paddingHorizontal: spacing.lg,
  },
  sectionCard: {
    marginBottom: spacing.md,
    borderRadius: 16,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.md,
  },
  sectionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    ...typography.body,
    fontWeight: '600',
    flex: 1,
  },
  sectionContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  guidelineItem: {
    marginBottom: spacing.lg,
  },
  guidelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  guidelineTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userTypeIcon: {
    marginRight: spacing.sm,
  },
  guidelineTitle: {
    ...typography.body,
    fontWeight: '600',
    flex: 1,
  },
  privacyBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
    marginLeft: spacing.sm,
  },
  privacyText: {
    ...typography.small,
    fontWeight: '600',
  },
  guidelineDescription: {
    ...typography.body,
    lineHeight: 20,
  },
  quickControlsSection: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  quickControlsTitle: {
    ...typography.h3,
    fontWeight: '600',
    marginBottom: spacing.lg,
  },
  quickControlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  quickControlText: {
    ...typography.body,
    fontWeight: '500',
    flex: 1,
  },
  supportFooter: {
    alignItems: 'center',
    padding: spacing.xl,
    marginTop: spacing.lg,
  },
  supportTitle: {
    ...typography.h3,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  supportText: {
    ...typography.body,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  supportButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
  },
  supportButtonText: {
    ...typography.body,
    fontWeight: '600',
  },
});