import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Linking,
  Dimensions,
} from 'react-native';
import { colors, spacing, typography } from '../theme/colors';
import { Button } from '../components/Button';

const { width } = Dimensions.get('window');

interface SupportCategory {
  title: string;
  emoji: string;
  description: string;
  action: string;
}

interface FAQ {
  question: string;
  answer: string;
}

export const SupportScreen = () => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [supportMessage, setSupportMessage] = useState('');
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);

  const supportCategories: SupportCategory[] = [
    {
      title: 'Account Issues',
      emoji: '👤',
      description: 'Login, profile, or account settings help',
      action: 'Get Help',
    },
    {
      title: 'Payment & Billing',
      emoji: '💳',
      description: 'Subscription, payments, or refund questions',
      action: 'Contact Billing',
    },
    {
      title: 'Technical Support',
      emoji: '🔧',
      description: 'App crashes, bugs, or performance issues',
      action: 'Report Bug',
    },
    {
      title: 'Music & Content',
      emoji: '🎵',
      description: 'Missing songs, playlists, or content issues',
      action: 'Report Content',
    },
  ];

  const faqs: FAQ[] = [
    {
      question: 'How do I change my subscription plan?',
      answer:
        'You can change your subscription plan anytime by going to Settings > Account > Subscription. Changes will take effect at the start of your next billing cycle.',
    },
    {
      question: 'Why is my music not playing?',
      answer:
        'Check your internet connection, restart the app, or try logging out and back in. If the issue persists, contact our technical support team.',
    },
    {
      question: 'How do I earn more coins?',
      answer:
        'You can earn coins by sharing music, daily logins, inviting friends, discovering new artists, and completing challenges. Check the Coins tab for more ways to earn.',
    },
    {
      question: 'Can I use SoundMoney offline?',
      answer:
        'Yes! Premium subscribers can download music for offline listening. Downloads are available for 30 days and need periodic internet connection to verify your subscription.',
    },
    {
      question: 'How do I contact an artist directly?',
      answer:
        'You can message artists through their profile pages, tip them with coins, or join their exclusive fan communities available to subscribers.',
    },
    {
      question: 'Is my payment information secure?',
      answer:
        'Absolutely. We use industry-standard encryption and never store your payment details on our servers. All transactions are processed through secure, PCI-compliant payment processors.',
    },
  ];

  const contactMethods = [
    {
      title: 'Live Chat',
      description: 'Available 24/7 for immediate assistance',
      emoji: '💬',
      action: () => console.log('Opening live chat'),
      available: true,
    },
    {
      title: 'Email Support',
      description: 'Response within 24 hours',
      emoji: '📧',
      action: () => Linking.openURL('mailto:support@soundmoney.app'),
      available: true,
    },
    {
      title: 'Phone Support',
      description: 'Available Mon-Fri 9AM-6PM PST',
      emoji: '📞',
      action: () => Linking.openURL('tel:+1-800-SOUNDM'),
      available: false, // Example: not available right now
    },
    {
      title: 'Community Forum',
      description: 'Get help from other users',
      emoji: '🌐',
      action: () => Linking.openURL('https://community.soundmoney.app'),
      available: true,
    },
  ];

  const handleCategorySelect = (title: string) => {
    setSelectedCategory(selectedCategory === title ? null : title);
  };

  const handleSubmitMessage = () => {
    if (supportMessage.trim()) {
      console.log('Submitting support message:', supportMessage);
      setSupportMessage('');
    }
  };

  const toggleFAQ = (index: number) => {
    setExpandedFAQ(expandedFAQ === index ? null : index);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>How can we help?</Text>
          <Text style={styles.subtitle}>
            We're here to assist you with any questions or issues you might have
          </Text>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Help</Text>
          <View style={styles.categoriesGrid}>
            {supportCategories.map((category, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.categoryCard,
                  selectedCategory === category.title && styles.selectedCategory,
                ]}
                onPress={() => handleCategorySelect(category.title)}
                activeOpacity={0.7}
              >
                <Text style={styles.categoryEmoji}>{category.emoji}</Text>
                <Text style={styles.categoryTitle}>{category.title}</Text>
                <Text style={styles.categoryDescription}>
                  {category.description}
                </Text>
                <Button
                  title={category.action}
                  onPress={() => handleCategorySelect(category.title)}
                  variant="outline"
                  size="small"
                  style={styles.categoryButton}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Contact Methods */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Us</Text>
          <View style={styles.contactGrid}>
            {contactMethods.map((method, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.contactCard,
                  !method.available && styles.unavailableCard,
                ]}
                onPress={method.action}
                disabled={!method.available}
                activeOpacity={0.7}
              >
                <View style={styles.contactHeader}>
                  <Text style={styles.contactEmoji}>{method.emoji}</Text>
                  {!method.available && (
                    <View style={styles.unavailableBadge}>
                      <Text style={styles.unavailableText}>Offline</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.contactTitle}>{method.title}</Text>
                <Text style={styles.contactDescription}>
                  {method.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Send Message */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Send us a message</Text>
          <View style={styles.messageCard}>
            <TextInput
              style={styles.messageInput}
              placeholder="Describe your issue or question..."
              placeholderTextColor={colors.text.secondary}
              multiline
              numberOfLines={4}
              value={supportMessage}
              onChangeText={setSupportMessage}
              textAlignVertical="top"
            />
            <Button
              title="Send Message"
              onPress={handleSubmitMessage}
              variant="primary"
              disabled={!supportMessage.trim()}
              style={styles.sendButton}
              fullWidth
            />
          </View>
        </View>

        {/* FAQ Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
          <View style={styles.faqContainer}>
            {faqs.map((faq, index) => (
              <TouchableOpacity
                key={index}
                style={styles.faqItem}
                onPress={() => toggleFAQ(index)}
                activeOpacity={0.7}
              >
                <View style={styles.faqQuestion}>
                  <Text style={styles.faqQuestionText}>{faq.question}</Text>
                  <Text style={styles.faqToggle}>
                    {expandedFAQ === index ? '−' : '+'}
                  </Text>
                </View>
                {expandedFAQ === index && (
                  <View style={styles.faqAnswer}>
                    <Text style={styles.faqAnswerText}>{faq.answer}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* App Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Information</Text>
          <View style={styles.appInfoCard}>
            <View style={styles.appInfoRow}>
              <Text style={styles.appInfoLabel}>Version</Text>
              <Text style={styles.appInfoValue}>1.0.0</Text>
            </View>
            <View style={styles.appInfoRow}>
              <Text style={styles.appInfoLabel}>Build</Text>
              <Text style={styles.appInfoValue}>2024.12.16</Text>
            </View>
            <View style={styles.appInfoRow}>
              <Text style={styles.appInfoLabel}>Platform</Text>
              <Text style={styles.appInfoValue}>iOS 18.0+</Text>
            </View>
          </View>
        </View>

        {/* Footer Links */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.footerLink}>
            <Text style={styles.footerLinkText}>Privacy Policy</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.footerLink}>
            <Text style={styles.footerLinkText}>Terms of Service</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.footerLink}>
            <Text style={styles.footerLinkText}>Help Center</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  header: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  title: {
    ...typography.h1,
    color: colors.text.primary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text.primary,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  categoryCard: {
    flex: 1,
    minWidth: (width - spacing.lg * 2 - spacing.md) / 2,
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border.primary,
  },
  selectedCategory: {
    borderColor: colors.brand.accent,
    backgroundColor: colors.background.secondary,
  },
  categoryEmoji: {
    fontSize: 32,
    marginBottom: spacing.sm,
  },
  categoryTitle: {
    ...typography.h4,
    color: colors.text.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  categoryDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.md,
    lineHeight: 16,
  },
  categoryButton: {
    paddingHorizontal: spacing.sm,
  },
  contactGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  contactCard: {
    flex: 1,
    minWidth: (width - spacing.lg * 2 - spacing.md) / 2,
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
  },
  unavailableCard: {
    opacity: 0.6,
  },
  contactHeader: {
    position: 'relative',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  contactEmoji: {
    fontSize: 28,
  },
  unavailableBadge: {
    position: 'absolute',
    top: -8,
    right: -16,
    backgroundColor: colors.error,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  unavailableText: {
    ...typography.caption,
    color: colors.text.inverse,
    fontSize: 10,
    fontWeight: '600',
  },
  contactTitle: {
    ...typography.h4,
    color: colors.text.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  contactDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 16,
  },
  messageCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.lg,
  },
  messageInput: {
    ...typography.body,
    color: colors.text.primary,
    backgroundColor: colors.background.tertiary,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
    minHeight: 100,
  },
  sendButton: {
    marginTop: spacing.sm,
  },
  faqContainer: {
    paddingHorizontal: spacing.lg,
  },
  faqItem: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  faqQuestion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
  },
  faqQuestionText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    flex: 1,
    marginRight: spacing.md,
  },
  faqToggle: {
    ...typography.h3,
    color: colors.brand.accent,
    fontWeight: '300',
  },
  faqAnswer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  faqAnswerText: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 22,
    marginTop: spacing.sm,
  },
  appInfoCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.lg,
  },
  appInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  appInfoLabel: {
    ...typography.body,
    color: colors.text.secondary,
  },
  appInfoValue: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl,
    marginTop: spacing.lg,
  },
  footerLink: {
    paddingVertical: spacing.sm,
  },
  footerLinkText: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '600',
  },
});