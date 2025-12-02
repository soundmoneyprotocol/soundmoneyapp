import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { colors, spacing, typography } from '../theme/colors';
import { Button } from '../components/Button';
import { ContentCard } from '../components/ContentCard';

export const HomeScreen = () => {
  const featuredContent = [
    {
      title: 'The Future of Music Is Here',
      subtitle: 'Discover exclusive tracks and support your favorite artists',
      tags: ['Music', 'NFT', 'Exclusive'],
      badge: 'NEW',
    },
    {
      title: 'Worldwide Community',
      subtitle: 'Join thousands of music lovers and creators',
      tags: ['Community', 'Social'],
    },
    {
      title: 'SoundMoney Entertainment',
      subtitle: 'Revolutionary music platform for the blockchain era',
      tags: ['Platform', 'Blockchain'],
      badge: 'FEATURED',
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section */}
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>SoundMoney</Text>
          <Text style={styles.heroSubtitle}>
            The Future of Music Ownership
          </Text>
          <Text style={styles.heroDescription}>
            Discover, collect, and trade music NFTs while directly supporting
            artists in the Web3 era.
          </Text>
          <View style={styles.heroButtons}>
            <Button
              title="Get Started"
              onPress={() => console.log('Get Started')}
              variant="primary"
              fullWidth
            />
            <Button
              title="Learn More"
              onPress={() => console.log('Learn More')}
              variant="outline"
              fullWidth
              style={styles.secondaryButton}
            />
          </View>
        </View>

        {/* Features Grid */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Features</Text>
          <View style={styles.featuresGrid}>
            <View style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <Text style={styles.featureEmoji}>🎵</Text>
              </View>
              <Text style={styles.featureTitle}>Stream</Text>
              <Text style={styles.featureDescription}>
                Unlimited music streaming
              </Text>
            </View>

            <View style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <Text style={styles.featureEmoji}>🏦</Text>
              </View>
              <Text style={styles.featureTitle}>Vault</Text>
              <Text style={styles.featureDescription}>
                Secure your assets
              </Text>
            </View>

            <View style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <Text style={styles.featureEmoji}>💬</Text>
              </View>
              <Text style={styles.featureTitle}>Chat</Text>
              <Text style={styles.featureDescription}>
                Connect with artists
              </Text>
            </View>

            <View style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <Text style={styles.featureEmoji}>🎁</Text>
              </View>
              <Text style={styles.featureTitle}>Perks</Text>
              <Text style={styles.featureDescription}>
                Exclusive rewards
              </Text>
            </View>
          </View>
        </View>

        {/* Featured Content */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Featured</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalScroll}
          >
            {featuredContent.map((content, index) => (
              <ContentCard key={index} {...content} />
            ))}
          </ScrollView>
        </View>

        {/* Stats Section */}
        <View style={styles.statsSection}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>10K+</Text>
            <Text style={styles.statLabel}>Active Users</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>50K+</Text>
            <Text style={styles.statLabel}>Tracks</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>$2M+</Text>
            <Text style={styles.statLabel}>Artist Earnings</Text>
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
  hero: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  heroTitle: {
    ...typography.h1,
    fontSize: 48,
    color: colors.text.primary,
    marginBottom: spacing.sm,
    fontWeight: '800',
  },
  heroSubtitle: {
    ...typography.h3,
    color: colors.brand.accent,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  heroDescription: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 24,
  },
  heroButtons: {
    width: '100%',
    maxWidth: 400,
    gap: spacing.md,
  },
  secondaryButton: {
    marginTop: spacing.sm,
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text.primary,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  featureCard: {
    flex: 1,
    minWidth: 150,
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 16,
    alignItems: 'center',
  },
  featureIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  featureEmoji: {
    fontSize: 30,
  },
  featureTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  featureDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  horizontalScroll: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  statsSection: {
    flexDirection: 'row',
    backgroundColor: colors.background.card,
    marginHorizontal: spacing.xl,
    marginTop: spacing.xl,
    padding: spacing.lg,
    borderRadius: 16,
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    ...typography.h2,
    color: colors.brand.accent,
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: colors.border.primary,
    marginHorizontal: spacing.md,
  },
});
