import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';

const { width } = Dimensions.get('window');

interface ArticleTile {
  id: string;
  title: string;
}

interface ExpandableSection {
  id: string;
  title: string;
  content: string;
  isExpanded: boolean;
}

interface SupportScreenProps {
  navigation?: any;
}

export const SupportScreen: React.FC<SupportScreenProps> = ({ navigation }) => {
  const [expandableSections, setExpandableSections] = useState<ExpandableSection[]>([
    {
      id: 'earn',
      title: 'How to Earn with SoundMoney',
      content: 'SoundMoney offers multiple ways to earn: streaming subscriptions, content creation rewards, referral bonuses, and staking rewards. Create quality content, engage with your audience, and participate in our community to maximize your earnings.',
      isExpanded: false
    },
    {
      id: 'rewards',
      title: 'Understanding the Reward System',
      content: 'Our reward system is powered by real-time streams and distributed every second. Creators earn through subscriptions, fans earn through engagement, and stakeholders earn through revenue sharing.',
      isExpanded: false
    },
    {
      id: 'getting-started',
      title: 'Getting Started Guide',
      content: 'Start by setting up your profile, connecting your social media accounts, and exploring the platform. Follow creators you like, engage with content, and begin building your own audience.',
      isExpanded: false
    }
  ]);

  const relatedArticles: ArticleTile[] = [
    { id: '1', title: 'Maximizing Your Earnings with SoundMoney: Tips and Strategies' },
    { id: '2', title: 'How to Grow Your Audience on SoundMoney and Increase Your Rewards' },
    { id: '3', title: 'Understanding SoundMoney\'s Reward System: A Deep Dive into Spotlight and More' },
    { id: '4', title: 'The Role of Content Creators in SoundMoney\'s Ecosystem' },
    { id: '5', title: 'How to Stay Compliant with SoundMoney\'s Content Guidelines' },
    { id: '6', title: 'Exploring the Benefits of SoundMoney\'s Exclusive Features for Top Creators' },
  ];

  const supportCategories = [
    {
      id: '1',
      title: 'Streaming Payments',
      description: 'Manage streaming token metadata, pools, and real-time payment flows',
      icon: 'water',
      color: colors.brand.primary,
    },
    {
      id: '2',
      title: 'Payments & Earnings',
      description: 'Questions about payments, withdrawals, and earning calculations',
      icon: 'card',
      color: colors.brand.accent,
    },
    {
      id: '3',
      title: 'Content & Community',
      description: 'Guidelines for content creation and community interaction',
      icon: 'musical-notes',
      color: colors.brand.secondary,
    },
    {
      id: '4',
      title: 'Technical Support',
      description: 'App issues, bugs, and technical troubleshooting',
      icon: 'settings',
      color: colors.brand.orange,
    },
  ];

  const toggleSection = (id: string) => {
    setExpandableSections(prev =>
      prev.map(section =>
        section.id === id
          ? { ...section, isExpanded: !section.isExpanded }
          : section
      )
    );
  };

  const handleCategoryPress = (categoryId: string) => {
    if (categoryId === '1') { // Streaming Payments
      navigation?.navigate('StreamingPayments');
    } else if (categoryId === '2') { // Payments & Earnings
      navigation?.navigate('Earn');
    } else if (categoryId === '3') { // Content & Community
      navigation?.navigate('ContentCommunityGuidelines');
    } else if (categoryId === '4') { // Technical Support
      navigation?.navigate('TechnicalSupport');
    }
  };

  const renderSupportCategory = (category: any) => (
    <TouchableOpacity
      key={category.id}
      style={[styles.categoryCard, { backgroundColor: colors.background.card }]}
      onPress={() => handleCategoryPress(category.id)}
    >
      <View style={[styles.categoryIcon, { backgroundColor: category.color }]}>
        <Ionicons name={category.icon as any} size={24} color={colors.background.primary} />
      </View>
      <View style={styles.categoryInfo}>
        <Text style={[styles.categoryTitle, { color: colors.text.primary }]}>
          {category.title}
        </Text>
        <Text style={[styles.categoryDescription, { color: colors.text.secondary }]}>
          {category.description}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />
    </TouchableOpacity>
  );

  const renderExpandableSection = (section: ExpandableSection) => (
    <View key={section.id} style={[styles.expandableCard, { backgroundColor: colors.background.card }]}>
      <TouchableOpacity
        style={styles.expandableHeader}
        onPress={() => toggleSection(section.id)}
      >
        <Text style={[styles.expandableTitle, { color: colors.text.primary }]}>
          {section.title}
        </Text>
        <Ionicons
          name={section.isExpanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={colors.text.secondary}
        />
      </TouchableOpacity>

      {section.isExpanded && (
        <View style={styles.expandableContent}>
          <Text style={[styles.expandableText, { color: colors.text.secondary }]}>
            {section.content}
          </Text>
        </View>
      )}
    </View>
  );

  const renderArticleTile = (article: ArticleTile) => (
    <TouchableOpacity
      key={article.id}
      style={[styles.articleTile, { backgroundColor: colors.background.card }]}
    >
      <View style={styles.articleContent}>
        <Text style={[styles.articleTitle, { color: colors.text.primary }]} numberOfLines={2}>
          {article.title}
        </Text>
        <View style={styles.articleMeta}>
          <Ionicons name="document-text" size={16} color={colors.brand.accent} />
          <Text style={[styles.articleLabel, { color: colors.brand.accent }]}>
            Article
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.text.secondary} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background.primary} />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
            Support Center
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.text.secondary }]}>
            Get help and learn how to make the most of SoundMoney
          </Text>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.quickActionButton, { backgroundColor: colors.brand.accent }]}
            onPress={() => navigation?.navigate('LiveChat')}
          >
            <Ionicons name="chatbubble-ellipses" size={20} color={colors.background.primary} />
            <Text style={[styles.quickActionText, { color: colors.background.primary }]}>
              Live Chat
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickActionButton, { backgroundColor: colors.background.card, borderWidth: 1, borderColor: colors.border.primary }]}
            onPress={() => navigation?.navigate('LiveChatInbox')}
          >
            <Ionicons name="mail" size={20} color={colors.text.primary} />
            <Text style={[styles.quickActionText, { color: colors.text.primary }]}>
              Email Us
            </Text>
          </TouchableOpacity>
        </View>

        {/* Support Categories */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Browse by Category
          </Text>
          {supportCategories.map(renderSupportCategory)}
        </View>

        {/* FAQ Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Frequently Asked Questions
          </Text>
          {expandableSections.map(renderExpandableSection)}
        </View>

        {/* Video Tutorial */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Getting Started Video
          </Text>
          <TouchableOpacity style={[styles.videoCard, { backgroundColor: colors.background.card }]}>
            <View style={styles.videoThumbnail}>
              <View style={[styles.playButton, { backgroundColor: colors.brand.accent }]}>
                <Ionicons name="play" size={24} color={colors.background.primary} />
              </View>
            </View>
            <View style={styles.videoInfo}>
              <Text style={[styles.videoTitle, { color: colors.text.primary }]}>
                Welcome to SoundMoney
              </Text>
              <Text style={[styles.videoDuration, { color: colors.text.secondary }]}>
                5:30 min • Tutorial
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Related Articles */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Popular Articles
          </Text>
          {relatedArticles.map(renderArticleTile)}
        </View>

        {/* Contact Footer */}
        <View style={styles.contactFooter}>
          <Text style={[styles.contactTitle, { color: colors.text.primary }]}>
            Still need help?
          </Text>
          <Text style={[styles.contactDescription, { color: colors.text.secondary }]}>
            Our support team is available 24/7 to assist you with any questions or issues.
          </Text>
          <TouchableOpacity style={[styles.contactButton, { backgroundColor: colors.brand.primary }]}>
            <Text style={[styles.contactButtonText, { color: colors.background.primary }]}>
              Contact Support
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
  scrollView: {
    flex: 1,
  },
  header: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h1,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  headerSubtitle: {
    ...typography.body,
    textAlign: 'center',
    lineHeight: 22,
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  quickActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 12,
    gap: spacing.sm,
  },
  quickActionText: {
    ...typography.body,
    fontWeight: '600',
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.h2,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.lg,
    fontWeight: '600',
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    borderRadius: 16,
    gap: spacing.md,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryInfo: {
    flex: 1,
  },
  categoryTitle: {
    ...typography.h4,
    fontWeight: '600',
    marginBottom: 4,
  },
  categoryDescription: {
    ...typography.caption,
    lineHeight: 18,
  },
  expandableCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    borderRadius: 16,
    overflow: 'hidden',
  },
  expandableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
  },
  expandableTitle: {
    ...typography.body,
    fontWeight: '600',
    flex: 1,
  },
  expandableContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  expandableText: {
    ...typography.body,
    lineHeight: 22,
    marginTop: spacing.sm,
  },
  videoCard: {
    marginHorizontal: spacing.lg,
    borderRadius: 16,
    overflow: 'hidden',
  },
  videoThumbnail: {
    height: 200,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoInfo: {
    padding: spacing.lg,
  },
  videoTitle: {
    ...typography.h3,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  videoDuration: {
    ...typography.caption,
  },
  articleTile: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    borderRadius: 12,
    gap: spacing.md,
  },
  articleContent: {
    flex: 1,
  },
  articleTitle: {
    ...typography.body,
    fontWeight: '500',
    marginBottom: spacing.xs,
    lineHeight: 20,
  },
  articleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  articleLabel: {
    ...typography.caption,
    fontWeight: '500',
  },
  contactFooter: {
    alignItems: 'center',
    padding: spacing.xl,
    marginTop: spacing.lg,
  },
  contactTitle: {
    ...typography.h3,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  contactDescription: {
    ...typography.body,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  contactButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
  },
  contactButtonText: {
    ...typography.body,
    fontWeight: '600',
  },
});