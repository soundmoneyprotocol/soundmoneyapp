import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { colors, spacing, typography, borderRadius } from '../theme/colors';
import { ContentCard } from '../components/ContentCard';
import { Card } from '../components/Card';
import Svg, { Circle, G } from 'react-native-svg';

export const DashboardScreen = () => {
  const renderColorfulCircle = (size: number, colors: string[]) => {
    const segments = colors.length;
    const angleStep = 360 / segments;

    return (
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <G>
          {colors.map((color, index) => {
            const startAngle = (angleStep * index - 90) * (Math.PI / 180);
            const endAngle = (angleStep * (index + 1) - 90) * (Math.PI / 180);
            const radius = size / 2;
            const centerX = size / 2;
            const centerY = size / 2;

            return (
              <Circle
                key={index}
                cx={centerX}
                cy={centerY}
                r={radius * 0.4}
                fill={color}
                opacity={0.3 + (index * 0.1)}
              />
            );
          })}
        </G>
      </Svg>
    );
  };

  const dashboardItems = [
    {
      title: 'New Releases',
      description: 'Fresh tracks from your favorite artists',
      icon: '🎵',
      color: colors.brand.accent,
    },
    {
      title: 'Trending Now',
      description: "What's hot in the community",
      icon: '🔥',
      color: colors.brand.orange,
    },
    {
      title: 'Your Collection',
      description: 'Browse your NFT music library',
      icon: '💎',
      color: colors.brand.primary,
    },
    {
      title: 'Discover',
      description: 'Explore new genres and artists',
      icon: '🌟',
      color: colors.brand.yellow,
    },
  ];

  const recentActivity = [
    {
      title: 'Summer Vibes Collection',
      subtitle: 'Featured playlist',
      tags: ['Playlist', 'Summer'],
      badge: 'HOT',
    },
    {
      title: 'Artist Spotlight: Luna',
      subtitle: 'Exclusive interview',
      tags: ['Interview', 'Featured'],
    },
    {
      title: 'NFT Drop: Electric Dreams',
      subtitle: 'Limited edition',
      tags: ['NFT', 'Limited'],
      badge: 'LIVE',
    },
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
          <View>
            <Text style={styles.greeting}>Welcome back! 👋</Text>
            <Text style={styles.username}>@soundmoney</Text>
          </View>
          <TouchableOpacity style={styles.notificationButton}>
            <Text style={styles.notificationIcon}>🔔</Text>
            <View style={styles.notificationBadge} />
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <View style={styles.quickActions}>
            {dashboardItems.map((item, index) => (
              <TouchableOpacity key={index} style={styles.quickActionCard}>
                <View
                  style={[
                    styles.quickActionIcon,
                    { backgroundColor: item.color + '20' },
                  ]}
                >
                  <Text style={styles.quickActionEmoji}>{item.icon}</Text>
                </View>
                <Text style={styles.quickActionTitle}>{item.title}</Text>
                <Text style={styles.quickActionDescription}>
                  {item.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Colorful Stats Card */}
        <View style={styles.section}>
          <Card variant="elevated">
            <View style={styles.statsCard}>
              <View style={styles.statsContent}>
                <Text style={styles.statsTitle}>Your Impact</Text>
                <Text style={styles.statsValue}>$12,450</Text>
                <Text style={styles.statsSubtitle}>
                  Total earnings this month
                </Text>
                <View style={styles.statsChange}>
                  <Text style={styles.statsChangeText}>↗ +23.5%</Text>
                </View>
              </View>
              <View style={styles.statsVisual}>
                {renderColorfulCircle(120, [
                  colors.brand.accent,
                  colors.brand.primary,
                  colors.brand.pink,
                  colors.brand.yellow,
                  colors.brand.orange,
                  colors.brand.purple,
                ])}
              </View>
            </View>
          </Card>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalScroll}
          >
            {recentActivity.map((item, index) => (
              <ContentCard key={index} {...item} />
            ))}
          </ScrollView>
        </View>

        {/* Trending Categories */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trending Categories</Text>
          <View style={styles.categoriesGrid}>
            {[
              { name: 'Electronic', count: '2.3K', emoji: '⚡' },
              { name: 'Hip Hop', count: '1.8K', emoji: '🎤' },
              { name: 'Rock', count: '1.5K', emoji: '🎸' },
              { name: 'Pop', count: '3.1K', emoji: '🎧' },
            ].map((category, index) => (
              <TouchableOpacity key={index} style={styles.categoryCard}>
                <Text style={styles.categoryEmoji}>{category.emoji}</Text>
                <Text style={styles.categoryName}>{category.name}</Text>
                <Text style={styles.categoryCount}>{category.count} tracks</Text>
              </TouchableOpacity>
            ))}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.xl,
  },
  greeting: {
    ...typography.h2,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  username: {
    ...typography.body,
    color: colors.brand.accent,
  },
  notificationButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.background.card,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationIcon: {
    fontSize: 24,
  },
  notificationBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.error,
  },
  section: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text.primary,
  },
  seeAll: {
    ...typography.body,
    color: colors.brand.accent,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  quickActionCard: {
    flex: 1,
    minWidth: 150,
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  quickActionEmoji: {
    fontSize: 28,
  },
  quickActionTitle: {
    ...typography.bodyBold,
    color: colors.text.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  quickActionDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsContent: {
    flex: 1,
  },
  statsTitle: {
    ...typography.caption,
    color: colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  statsValue: {
    ...typography.h1,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  statsSubtitle: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  statsChange: {
    backgroundColor: colors.success + '20',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  statsChangeText: {
    ...typography.small,
    color: colors.success,
    fontWeight: '600',
  },
  statsVisual: {
    marginLeft: spacing.md,
  },
  horizontalScroll: {
    gap: spacing.md,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  categoryCard: {
    flex: 1,
    minWidth: 150,
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  categoryEmoji: {
    fontSize: 40,
    marginBottom: spacing.sm,
  },
  categoryName: {
    ...typography.bodyBold,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  categoryCount: {
    ...typography.caption,
    color: colors.text.secondary,
  },
});
