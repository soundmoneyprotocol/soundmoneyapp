import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ImageBackground,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography } from '../theme/colors';

interface EarnScreenProps {
  navigation?: any;
}

export const EarnScreen: React.FC<EarnScreenProps> = ({ navigation }) => {

  const earningSections = [
    {
      id: 'turn-sound',
      title: 'Turn Sound into Assets',
      subtitle: 'Forget free - It\'s pay-per-moment.',
      description: 'On SoundMoney, every second fans listen to your content, the money flows directly into your wallet. With our innovative streaming model, you can literally turn your sound into NFTs 28ms and collect, sell, and support real artists at the same time.',
      isLarge: false
    },
    {
      id: 'create-publish',
      title: 'Create. Publish. Earn',
      description: 'Everything you create becomes your basic while it\'s a payable, money-first album and a social media presence to build on-stream. Whether you\'re streaming and responding IRL, you have earning as your first priority.',
      isLarge: false
    },
    {
      id: 'spotlight',
      title: 'Join Spotlight Events',
      subtitle: 'Play exclusive shows hosted by top music Spotlight.',
      description: 'Drive exclusive at any show and event. This year, we\'re introducing artist and management opportunities through streaming and engagement events.',
      isLarge: false
    },
    {
      id: 'build-network',
      title: 'Build Your Sound Money Network',
      subtitle: 'Monetization is just about the music - it\'s about movement.',
      description: 'When you build Sound Money fans and listeners through authentic audio posts, the more you make per time-unit, you can encourage audio posts, the more simplified our track file, the more money artists experience.',
      isLarge: false
    }
  ];

  const quickStartSteps = [
    {
      step: 1,
      title: 'Sign up and create your artist profile',
      description: 'Set up your profile, add bio, and connect your music portfolio.'
    },
    {
      step: 2,
      title: 'Upload content and start building your audience',
      description: 'Share your music, engage fans, and build your community.'
    },
    {
      step: 3,
      title: 'Mint as NFTs, selling your own brand and crypto monthly',
      description: 'Turn your content into valuable digital assets and earn consistently.'
    },
    {
      step: 4,
      title: 'Activate auto-splits for your personal playlist',
      description: 'Set up automatic revenue distribution for collaborative works.'
    },
    {
      step: 5,
      title: 'Set goals integrate streams, sales, live and streams',
      description: 'Maximize earnings across all revenue streams and platforms.'
    },
    {
      step: 6,
      title: 'Earn with ease',
      description: 'Watch your earnings grow as fans engage with your content.'
    }
  ];

  const relatedArticles = [
    'Maximizing Your Earnings with SoundMoney: Tips and Strategies',
    'How to Grow Your Audience on SoundMoney and Increase Your Rewards',
    'Understanding SoundMoney\'s Reward System: A Deep Dive into Spotlight and More',
    'The Role of Content Creators in SoundMoney\'s Ecosystem',
    'How to Stay Compliant with SoundMoney\'s Content Guidelines',
    'Exploring the Benefits of SoundMoney\'s Exclusive Features for Top Creators'
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation?.goBack()}
          >
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>How to Earn with SoundMoney</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Text style={styles.heroTitle}>How to Earn with SoundMoney</Text>
          <Text style={styles.heroDescription}>
            At SoundMoney, we created something new - live connections create power streams with our automated payouts for the next era. Whether you're streaming and responding, creating and building an engaged audience, you're not just releasing - you're earning. Contact us to know the most uploading possible so you feel like a sound and money's biggest business.
          </Text>

          {/* Main Visual */}
          <View style={styles.visualCard}>
            <LinearGradient
              colors={['rgba(255,0,255,0.8)', 'rgba(255,107,53,0.6)', 'rgba(0,255,136,0.4)']}
              style={styles.visualGradient}
            >
              <View style={styles.visualContent}>
                <Text style={styles.visualEmoji}>🎵</Text>
                <Text style={styles.visualText}>Turn Sound into Assets</Text>
              </View>
            </LinearGradient>
          </View>
        </View>

        {/* Earning Sections */}
        {earningSections.map((section, index) => (
          <View key={section.id} style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            {section.subtitle && (
              <Text style={styles.sectionSubtitle}>{section.subtitle}</Text>
            )}
            <Text style={styles.sectionDescription}>{section.description}</Text>
          </View>
        ))}

        {/* Quick Start Section */}
        <View style={styles.quickStartSection}>
          <Text style={styles.quickStartTitle}>Quick Start: Earning on SoundMoney in 6 Steps</Text>

          {quickStartSteps.map((step) => (
            <View key={step.step} style={styles.stepCard}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{step.step}</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepDescription}>{step.description}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Related Articles */}
        <View style={styles.relatedSection}>
          <Text style={styles.relatedTitle}>Related Articles</Text>
          {relatedArticles.map((article, index) => (
            <TouchableOpacity key={index} style={styles.articleCard}>
              <Text style={styles.articleTitle}>{article}</Text>
              <Text style={styles.articleArrow}>→</Text>
            </TouchableOpacity>
          ))}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 20,
    color: colors.text.primary,
    fontWeight: '600',
  },
  headerTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  headerSpacer: {
    width: 40,
  },
  heroSection: {
    padding: spacing.xl,
  },
  heroTitle: {
    ...typography.h1,
    color: colors.text.primary,
    fontWeight: '800',
    marginBottom: spacing.md,
  },
  heroDescription: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  visualCard: {
    height: 200,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  visualGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visualContent: {
    alignItems: 'center',
  },
  visualEmoji: {
    fontSize: 40,
    marginBottom: spacing.sm,
  },
  visualText: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
    textAlign: 'center',
  },
  sectionCard: {
    backgroundColor: colors.background.card,
    margin: spacing.lg,
    borderRadius: 16,
    padding: spacing.xl,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  sectionSubtitle: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  sectionDescription: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 22,
  },
  quickStartSection: {
    padding: spacing.xl,
    backgroundColor: colors.background.card,
    margin: spacing.lg,
    borderRadius: 16,
  },
  quickStartTitle: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.xl,
  },
  stepCard: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
    alignItems: 'flex-start',
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    marginTop: 2,
  },
  stepNumberText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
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
  relatedSection: {
    padding: spacing.xl,
  },
  relatedTitle: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.lg,
  },
  articleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.sm,
  },
  articleTitle: {
    ...typography.body,
    color: colors.text.primary,
    flex: 1,
    lineHeight: 20,
  },
  articleArrow: {
    ...typography.body,
    color: colors.text.secondary,
    marginLeft: spacing.sm,
  },
});