import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { colors, spacing, typography } from '../theme/colors';
import { Button } from '../components/Button';

const { width } = Dimensions.get('window');

interface SubscriptionPlan {
  name: string;
  price: string;
  period: string;
  features: string[];
  recommended?: boolean;
  color: string;
  emoji: string;
}

export const SubscribeScreen = () => {
  const plans: SubscriptionPlan[] = [
    {
      name: 'Basic',
      price: '$4.99',
      period: 'per month',
      emoji: '🎵',
      color: colors.brand.secondary,
      features: [
        'Unlimited music streaming',
        'Basic music discovery',
        'Standard audio quality',
        'Mobile app access',
      ],
    },
    {
      name: 'Premium',
      price: '$9.99',
      period: 'per month',
      emoji: '⭐',
      color: colors.brand.accent,
      recommended: true,
      features: [
        'Everything in Basic',
        'High-quality audio streaming',
        'Offline downloads',
        'Advanced music discovery',
        'Exclusive content access',
        'Early access to new releases',
      ],
    },
    {
      name: 'Creator',
      price: '$19.99',
      period: 'per month',
      emoji: '🚀',
      color: colors.brand.primary,
      features: [
        'Everything in Premium',
        'Music creation tools',
        'Direct artist collaboration',
        'Revenue sharing program',
        'Priority customer support',
        'Analytics dashboard',
        'Custom profile features',
      ],
    },
  ];

  const handleSubscribe = (plan: SubscriptionPlan) => {
    console.log(`Subscribing to ${plan.name} plan`);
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
          <Text style={styles.title}>Choose Your Plan</Text>
          <Text style={styles.subtitle}>
            Unlock the full SoundMoney experience with premium features
          </Text>
        </View>

        {/* Plans Grid */}
        <View style={styles.plansContainer}>
          {plans.map((plan, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.planCard,
                plan.recommended && styles.recommendedCard,
              ]}
              onPress={() => handleSubscribe(plan)}
              activeOpacity={0.9}
            >
              {plan.recommended && (
                <View style={styles.recommendedBadge}>
                  <Text style={styles.recommendedText}>MOST POPULAR</Text>
                </View>
              )}

              <View style={styles.planHeader}>
                <Text style={styles.planEmoji}>{plan.emoji}</Text>
                <Text style={styles.planName}>{plan.name}</Text>
                <View style={styles.priceContainer}>
                  <Text style={[styles.planPrice, { color: plan.color }]}>
                    {plan.price}
                  </Text>
                  <Text style={styles.planPeriod}>{plan.period}</Text>
                </View>
              </View>

              <View style={styles.featuresContainer}>
                {plan.features.map((feature, featureIndex) => (
                  <View key={featureIndex} style={styles.featureItem}>
                    <Text style={styles.featureIcon}>✓</Text>
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>

              <Button
                title={`Choose ${plan.name}`}
                onPress={() => handleSubscribe(plan)}
                variant={plan.recommended ? 'primary' : 'outline'}
                style={[
                  styles.subscribeButton,
                  plan.recommended && { backgroundColor: plan.color }
                ]}
                fullWidth
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Features Highlight */}
        <View style={styles.featuresSection}>
          <Text style={styles.featuresTitle}>Why Subscribe?</Text>
          <View style={styles.highlightGrid}>
            <View style={styles.highlightCard}>
              <Text style={styles.highlightEmoji}>🎧</Text>
              <Text style={styles.highlightTitle}>Premium Audio</Text>
              <Text style={styles.highlightDescription}>
                High-quality streaming with crystal clear sound
              </Text>
            </View>

            <View style={styles.highlightCard}>
              <Text style={styles.highlightEmoji}>📱</Text>
              <Text style={styles.highlightTitle}>Offline Access</Text>
              <Text style={styles.highlightDescription}>
                Download and listen anywhere, anytime
              </Text>
            </View>

            <View style={styles.highlightCard}>
              <Text style={styles.highlightEmoji}>🎤</Text>
              <Text style={styles.highlightTitle}>Exclusive Content</Text>
              <Text style={styles.highlightDescription}>
                Access to artist exclusives and early releases
              </Text>
            </View>

            <View style={styles.highlightCard}>
              <Text style={styles.highlightEmoji}>💰</Text>
              <Text style={styles.highlightTitle}>Earn Rewards</Text>
              <Text style={styles.highlightDescription}>
                Get paid for discovering and promoting music
              </Text>
            </View>
          </View>
        </View>

        {/* FAQ Section */}
        <View style={styles.faqSection}>
          <Text style={styles.faqTitle}>Frequently Asked Questions</Text>
          <View style={styles.faqItem}>
            <Text style={styles.faqQuestion}>Can I cancel anytime?</Text>
            <Text style={styles.faqAnswer}>
              Yes, you can cancel your subscription at any time with no cancellation fees.
            </Text>
          </View>
          <View style={styles.faqItem}>
            <Text style={styles.faqQuestion}>What payment methods do you accept?</Text>
            <Text style={styles.faqAnswer}>
              We accept all major credit cards, PayPal, and cryptocurrency payments.
            </Text>
          </View>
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
  plansContainer: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  planCard: {
    backgroundColor: colors.background.card,
    borderRadius: 20,
    padding: spacing.xl,
    borderWidth: 2,
    borderColor: colors.border.primary,
    position: 'relative',
  },
  recommendedCard: {
    borderColor: colors.brand.accent,
    backgroundColor: colors.background.secondary,
    transform: [{ scale: 1.02 }],
  },
  recommendedBadge: {
    position: 'absolute',
    top: -12,
    alignSelf: 'center',
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 16,
  },
  recommendedText: {
    ...typography.caption,
    color: colors.text.inverse,
    fontWeight: '700',
    fontSize: 10,
  },
  planHeader: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  planEmoji: {
    fontSize: 40,
    marginBottom: spacing.sm,
  },
  planName: {
    ...typography.h2,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  priceContainer: {
    alignItems: 'center',
  },
  planPrice: {
    ...typography.h1,
    fontSize: 32,
    fontWeight: '800',
  },
  planPeriod: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  featuresContainer: {
    marginBottom: spacing.xl,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  featureIcon: {
    color: colors.brand.accent,
    fontSize: 16,
    fontWeight: '700',
    marginRight: spacing.sm,
  },
  featureText: {
    ...typography.body,
    color: colors.text.primary,
    flex: 1,
  },
  subscribeButton: {
    marginTop: spacing.md,
  },
  featuresSection: {
    marginTop: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  featuresTitle: {
    ...typography.h2,
    color: colors.text.primary,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  highlightGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  highlightCard: {
    flex: 1,
    minWidth: (width - spacing.xl * 2 - spacing.md) / 2,
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 16,
    alignItems: 'center',
  },
  highlightEmoji: {
    fontSize: 32,
    marginBottom: spacing.sm,
  },
  highlightTitle: {
    ...typography.h4,
    color: colors.text.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  highlightDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  faqSection: {
    marginTop: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  faqTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.lg,
  },
  faqItem: {
    marginBottom: spacing.lg,
  },
  faqQuestion: {
    ...typography.h4,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  faqAnswer: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 22,
  },
});