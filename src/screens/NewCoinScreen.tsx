import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Switch,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';

const { width } = Dimensions.get('window');

interface NewCoinScreenProps {
  navigation?: any;
}

export const NewCoinScreen: React.FC<NewCoinScreenProps> = ({ navigation }) => {
  const [showAnimations, setShowAnimations] = useState(true);
  const [includeNSFW, setIncludeNSFW] = useState(false);
  const [showOwned, setShowOwned] = useState(false);

  // Sample data for tokens
  const newTokens = [
    {
      id: '1',
      title: 'SOUND MONEY TOKEN',
      creator: 'SM_Creator',
      timeAgo: '2m ago',
      replies: '12 replies',
      image: 'https://images.unsplash.com/photo-1611915387288-fd8d2f5f928b?w=200&h=200&fit=crop',
    },
    {
      id: '2',
      title: 'MUSIC ROYALTY COIN',
      creator: 'MusicDAO',
      timeAgo: '5m ago',
      replies: '8 replies',
      image: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=200&h=200&fit=crop',
    },
    {
      id: '3',
      title: 'ARTIST REWARD TOKEN',
      creator: 'ArtistCoOp',
      timeAgo: '12m ago',
      replies: '24 replies',
      image: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=200&h=200&fit=crop',
    },
  ];

  const graduatingTokens = [
    {
      id: '1',
      name: 'SOUNDX',
      marketCap: '$89.7k',
      volume: '$245.1k',
      timeAgo: '2d ago',
      progress: 0.78,
      price: '0.015 SOL',
      image: 'https://images.unsplash.com/photo-1621761191319-c6fb62004040?w=200&h=200&fit=crop',
    },
    {
      id: '2',
      name: 'MUSICX',
      marketCap: '$156.2k',
      volume: '$398.5k',
      timeAgo: '1d ago',
      progress: 0.92,
      price: '0.028 SOL',
      image: 'https://images.unsplash.com/photo-1621325357846-8434bb1c8f8e?w=200&h=200&fit=crop',
    },
  ];

  const aboutToGraduateCards = [
    {
      id: '1',
      marketCap: '$184.3k',
      volume: '$567.8k',
      timeAgo: '6h ago',
      image: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=200&h=200&fit=crop',
    },
    {
      id: '2',
      marketCap: '$203.1k',
      volume: '$689.2k',
      timeAgo: '3h ago',
      image: 'https://images.unsplash.com/photo-1639762681057-408e52192e55?w=200&h=200&fit=crop',
    },
  ];

  const TokenCard = ({ token }: any) => (
    <TouchableOpacity style={[styles.tokenCard, { backgroundColor: 'transparent' }]}>
      <Image source={{ uri: token.image }} style={styles.tokenImage} />
      <View style={styles.tokenInfo}>
        <Text style={[styles.tokenTitle, { color: colors.text.primary }]}>
          {token.title}
        </Text>
        <Text style={[styles.tokenCreator, { color: colors.text.secondary }]}>
          Created by {token.creator} • {token.timeAgo}
        </Text>
        <Text style={[styles.tokenReplies, { color: colors.brand.accent }]}>
          {token.replies}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const GraduatingTokenCard = ({ token }: any) => (
    <View style={[styles.graduatingCard, { backgroundColor: colors.background.card }]}>
      <View style={styles.graduatingHeader}>
        <Image source={{ uri: token.image }} style={styles.graduatingImage} />
        <View style={styles.graduatingInfo}>
          <Text style={[styles.graduatingName, { color: colors.text.primary }]}>
            {token.name}
          </Text>
          <Text style={[styles.graduatingTime, { color: colors.text.secondary }]}>
            {token.timeAgo}
          </Text>
        </View>
        <View style={styles.graduatingStats}>
          <Text style={[styles.graduatingPrice, { color: colors.brand.accent }]}>
            {token.price}
          </Text>
        </View>
      </View>

      <View style={styles.graduatingMetrics}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.text.secondary }]}>
            Market cap
          </Text>
          <Text style={[styles.metricValue, { color: colors.text.primary }]}>
            {token.marketCap}
          </Text>
        </View>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.text.secondary }]}>
            24h volume
          </Text>
          <Text style={[styles.metricValue, { color: colors.text.primary }]}>
            {token.volume}
          </Text>
        </View>
      </View>

      <View style={styles.progressContainer}>
        <Text style={[styles.progressLabel, { color: colors.text.secondary }]}>
          bonding curve progress: {Math.round(token.progress * 100)}%
        </Text>
        <View style={[styles.progressBar, { backgroundColor: colors.background.tertiary }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.brand.accent,
                width: `${token.progress * 100}%`
              }
            ]}
          />
        </View>
      </View>
    </View>
  );

  const AboutToGraduateCard = ({ token }: any) => (
    <View style={[styles.smallCard, { backgroundColor: colors.background.card }]}>
      <Image source={{ uri: token.image }} style={styles.smallCardImage} />
      <View style={styles.smallCardInfo}>
        <Text style={[styles.smallCardLabel, { color: colors.text.secondary }]}>
          Market cap
        </Text>
        <Text style={[styles.smallCardValue, { color: colors.text.primary }]}>
          {token.marketCap}
        </Text>
        <Text style={[styles.smallCardTime, { color: colors.text.secondary }]}>
          {token.timeAgo}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            {navigation?.goBack && (
              <TouchableOpacity style={styles.backButton} onPress={navigation.goBack}>
                <Text style={styles.backButtonText}>←</Text>
              </TouchableOpacity>
            )}
            <Text style={[styles.title, { color: colors.text.primary }]}>
              New Coins
            </Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Settings */}
          <View style={styles.settingsContainer}>
            <View style={styles.settingItem}>
              <Text style={[styles.settingLabel, { color: colors.text.primary }]}>
                Show animations
              </Text>
              <Switch
                value={showAnimations}
                onValueChange={setShowAnimations}
                trackColor={{ false: colors.background.tertiary, true: colors.brand.accent }}
                thumbColor={colors.background.primary}
              />
            </View>

            <View style={styles.settingItem}>
              <Text style={[styles.settingLabel, { color: colors.text.primary }]}>
                Include NSFW
              </Text>
              <Switch
                value={includeNSFW}
                onValueChange={setIncludeNSFW}
                trackColor={{ false: colors.background.tertiary, true: colors.brand.accent }}
                thumbColor={colors.background.primary}
              />
            </View>

            <View style={styles.settingItem}>
              <Text style={[styles.settingLabel, { color: colors.text.primary }]}>
                Show owned only
              </Text>
              <Switch
                value={showOwned}
                onValueChange={setShowOwned}
                trackColor={{ false: colors.background.tertiary, true: colors.brand.accent }}
                thumbColor={colors.background.primary}
              />
            </View>
          </View>
        </View>

        {/* New Tokens */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Latest Tokens
          </Text>
          {newTokens.map((token) => (
            <TokenCard key={token.id} token={token} />
          ))}
        </View>

        {/* Graduating Soon */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Graduating Soon
          </Text>
          {graduatingTokens.map((token) => (
            <GraduatingTokenCard key={token.id} token={token} />
          ))}
        </View>

        {/* About to Graduate */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            About to Graduate
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalScroll}
          >
            {aboutToGraduateCards.map((token) => (
              <AboutToGraduateCard key={token.id} token={token} />
            ))}
          </ScrollView>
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
    padding: spacing.lg,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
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
  headerSpacer: {
    width: 40,
  },
  title: {
    ...typography.h1,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
  },
  settingsContainer: {
    gap: spacing.md,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  settingLabel: {
    ...typography.body,
    fontWeight: '500',
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.h2,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    fontWeight: '600',
  },
  tokenCard: {
    flexDirection: 'row',
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: 12,
  },
  tokenImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: spacing.md,
  },
  tokenInfo: {
    flex: 1,
  },
  tokenTitle: {
    ...typography.h4,
    marginBottom: spacing.xs,
    fontWeight: '600',
  },
  tokenCreator: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  tokenReplies: {
    ...typography.caption,
    fontWeight: '500',
  },
  graduatingCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: 16,
    padding: spacing.lg,
  },
  graduatingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  graduatingImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: spacing.md,
  },
  graduatingInfo: {
    flex: 1,
  },
  graduatingName: {
    ...typography.h4,
    fontWeight: '600',
    marginBottom: 4,
  },
  graduatingTime: {
    ...typography.caption,
  },
  graduatingStats: {
    alignItems: 'flex-end',
  },
  graduatingPrice: {
    ...typography.h4,
    fontWeight: '700',
  },
  graduatingMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  metricItem: {
    alignItems: 'center',
  },
  metricLabel: {
    ...typography.caption,
    marginBottom: 4,
  },
  metricValue: {
    ...typography.body,
    fontWeight: '600',
  },
  progressContainer: {
    marginTop: spacing.md,
  },
  progressLabel: {
    ...typography.caption,
    marginBottom: spacing.sm,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  smallCard: {
    width: 140,
    marginRight: spacing.md,
    borderRadius: 12,
    padding: spacing.md,
  },
  smallCardImage: {
    width: '100%',
    height: 80,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  smallCardInfo: {
    alignItems: 'center',
  },
  smallCardLabel: {
    ...typography.caption,
    marginBottom: 4,
  },
  smallCardValue: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: 4,
  },
  smallCardTime: {
    ...typography.caption,
  },
  horizontalScroll: {
    paddingHorizontal: spacing.lg,
  },
});