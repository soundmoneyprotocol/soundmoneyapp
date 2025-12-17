import React, { useState } from 'react';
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

interface CoinPackage {
  coins: number;
  price: string;
  bonus?: number;
  bestValue?: boolean;
  emoji: string;
}

interface Transaction {
  id: string;
  type: 'earn' | 'spend';
  amount: number;
  description: string;
  date: string;
  emoji: string;
}

export const CoinsScreen = () => {
  const [currentBalance] = useState(2450);

  const coinPackages: CoinPackage[] = [
    {
      coins: 100,
      price: '$0.99',
      emoji: '🪙',
    },
    {
      coins: 500,
      price: '$4.99',
      bonus: 50,
      emoji: '💰',
    },
    {
      coins: 1000,
      price: '$8.99',
      bonus: 150,
      emoji: '🎯',
    },
    {
      coins: 2500,
      price: '$19.99',
      bonus: 500,
      bestValue: true,
      emoji: '💎',
    },
    {
      coins: 5000,
      price: '$34.99',
      bonus: 1500,
      emoji: '🚀',
    },
  ];

  const recentTransactions: Transaction[] = [
    {
      id: '1',
      type: 'earn',
      amount: 250,
      description: 'Shared playlist with friends',
      date: '2 hours ago',
      emoji: '📱',
    },
    {
      id: '2',
      type: 'spend',
      amount: -100,
      description: 'Unlocked premium track',
      date: '1 day ago',
      emoji: '🎵',
    },
    {
      id: '3',
      type: 'earn',
      amount: 150,
      description: 'Daily login bonus',
      date: '2 days ago',
      emoji: '🎁',
    },
    {
      id: '4',
      type: 'earn',
      amount: 500,
      description: 'Referred a friend',
      date: '3 days ago',
      emoji: '👥',
    },
    {
      id: '5',
      type: 'spend',
      amount: -200,
      description: 'Artist tip',
      date: '4 days ago',
      emoji: '🎤',
    },
  ];

  const handlePurchase = (pkg: CoinPackage) => {
    console.log(`Purchasing ${pkg.coins} coins for ${pkg.price}`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Balance Header */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceContent}>
            <Text style={styles.balanceLabel}>Your Balance</Text>
            <View style={styles.balanceRow}>
              <Text style={styles.balanceAmount}>
                {currentBalance.toLocaleString()}
              </Text>
              <Text style={styles.coinEmoji}>🪙</Text>
            </View>
            <Text style={styles.balanceSubtext}>
              Coins can be used for premium features, tips, and exclusive content
            </Text>
          </View>
        </View>

        {/* Coin Packages */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Buy Coins</Text>
          <View style={styles.packagesGrid}>
            {coinPackages.map((pkg, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.packageCard,
                  pkg.bestValue && styles.bestValueCard,
                ]}
                onPress={() => handlePurchase(pkg)}
                activeOpacity={0.8}
              >
                {pkg.bestValue && (
                  <View style={styles.bestValueBadge}>
                    <Text style={styles.bestValueText}>BEST VALUE</Text>
                  </View>
                )}

                <Text style={styles.packageEmoji}>{pkg.emoji}</Text>
                <Text style={styles.packageCoins}>
                  {pkg.coins.toLocaleString()}
                </Text>
                {pkg.bonus && (
                  <Text style={styles.packageBonus}>
                    +{pkg.bonus} bonus
                  </Text>
                )}
                <Text style={styles.packagePrice}>{pkg.price}</Text>

                <Button
                  title="Buy Now"
                  onPress={() => handlePurchase(pkg)}
                  variant={pkg.bestValue ? 'primary' : 'outline'}
                  size="small"
                  style={styles.buyButton}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Ways to Earn */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ways to Earn Coins</Text>
          <View style={styles.earnGrid}>
            <View style={styles.earnCard}>
              <Text style={styles.earnEmoji}>📱</Text>
              <Text style={styles.earnTitle}>Share Music</Text>
              <Text style={styles.earnDescription}>
                Earn 25-100 coins for sharing tracks
              </Text>
            </View>

            <View style={styles.earnCard}>
              <Text style={styles.earnEmoji}>🎯</Text>
              <Text style={styles.earnTitle}>Daily Login</Text>
              <Text style={styles.earnDescription}>
                Get 50 coins every day you log in
              </Text>
            </View>

            <View style={styles.earnCard}>
              <Text style={styles.earnEmoji}>👥</Text>
              <Text style={styles.earnTitle}>Invite Friends</Text>
              <Text style={styles.earnDescription}>
                Earn 500 coins for each friend
              </Text>
            </View>

            <View style={styles.earnCard}>
              <Text style={styles.earnEmoji}>🎵</Text>
              <Text style={styles.earnTitle}>Discover Music</Text>
              <Text style={styles.earnDescription}>
                Get rewarded for finding new artists
              </Text>
            </View>
          </View>
        </View>

        {/* Transaction History */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Transactions</Text>
            <TouchableOpacity>
              <Text style={styles.viewAllButton}>View All</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.transactionsList}>
            {recentTransactions.map((transaction) => (
              <View key={transaction.id} style={styles.transactionItem}>
                <View style={styles.transactionIcon}>
                  <Text style={styles.transactionEmoji}>
                    {transaction.emoji}
                  </Text>
                </View>

                <View style={styles.transactionDetails}>
                  <Text style={styles.transactionDescription}>
                    {transaction.description}
                  </Text>
                  <Text style={styles.transactionDate}>
                    {transaction.date}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.transactionAmount,
                    {
                      color:
                        transaction.type === 'earn'
                          ? colors.success
                          : colors.error,
                    },
                  ]}
                >
                  {transaction.amount > 0 ? '+' : ''}
                  {transaction.amount}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Coin Uses */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>What You Can Do With Coins</Text>
          <View style={styles.usesContainer}>
            <View style={styles.useItem}>
              <Text style={styles.useEmoji}>🎵</Text>
              <View style={styles.useDetails}>
                <Text style={styles.useTitle}>Unlock Premium Tracks</Text>
                <Text style={styles.useDescription}>
                  Access exclusive music and unreleased songs
                </Text>
              </View>
              <Text style={styles.usePrice}>50-200 🪙</Text>
            </View>

            <View style={styles.useItem}>
              <Text style={styles.useEmoji}>🎤</Text>
              <View style={styles.useDetails}>
                <Text style={styles.useTitle}>Tip Artists</Text>
                <Text style={styles.useDescription}>
                  Show appreciation and support your favorite creators
                </Text>
              </View>
              <Text style={styles.usePrice}>Any amount</Text>
            </View>

            <View style={styles.useItem}>
              <Text style={styles.useEmoji}>⚡</Text>
              <View style={styles.useDetails}>
                <Text style={styles.useTitle}>Boost Your Content</Text>
                <Text style={styles.useDescription}>
                  Promote your playlists to reach more people
                </Text>
              </View>
              <Text style={styles.usePrice}>100-500 🪙</Text>
            </View>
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
  balanceCard: {
    margin: spacing.lg,
    backgroundColor: colors.brand.accent,
    borderRadius: 20,
    padding: spacing.xl,
  },
  balanceContent: {
    alignItems: 'center',
  },
  balanceLabel: {
    ...typography.body,
    color: colors.text.inverse,
    opacity: 0.9,
    marginBottom: spacing.sm,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  balanceAmount: {
    ...typography.h1,
    fontSize: 36,
    color: colors.text.inverse,
    fontWeight: '800',
  },
  coinEmoji: {
    fontSize: 28,
    marginLeft: spacing.sm,
  },
  balanceSubtext: {
    ...typography.caption,
    color: colors.text.inverse,
    opacity: 0.8,
    textAlign: 'center',
    lineHeight: 18,
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text.primary,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  viewAllButton: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '600',
  },
  packagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  packageCard: {
    flex: 1,
    minWidth: (width - spacing.lg * 2 - spacing.md * 2) / 3,
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border.primary,
    position: 'relative',
  },
  bestValueCard: {
    borderColor: colors.brand.accent,
    backgroundColor: colors.background.secondary,
  },
  bestValueBadge: {
    position: 'absolute',
    top: -8,
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  bestValueText: {
    ...typography.caption,
    color: colors.text.inverse,
    fontSize: 10,
    fontWeight: '700',
  },
  packageEmoji: {
    fontSize: 28,
    marginBottom: spacing.sm,
  },
  packageCoins: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
  },
  packageBonus: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '600',
    marginTop: 2,
  },
  packagePrice: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  buyButton: {
    paddingHorizontal: spacing.md,
  },
  earnGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  earnCard: {
    flex: 1,
    minWidth: (width - spacing.lg * 2 - spacing.md) / 2,
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
  },
  earnEmoji: {
    fontSize: 32,
    marginBottom: spacing.sm,
  },
  earnTitle: {
    ...typography.h4,
    color: colors.text.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  earnDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 16,
  },
  transactionsList: {
    paddingHorizontal: spacing.lg,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.sm,
  },
  transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  transactionEmoji: {
    fontSize: 20,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionDescription: {
    ...typography.body,
    color: colors.text.primary,
    marginBottom: 4,
  },
  transactionDate: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  transactionAmount: {
    ...typography.h4,
    fontWeight: '600',
  },
  usesContainer: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  useItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 16,
  },
  useEmoji: {
    fontSize: 24,
    marginRight: spacing.md,
  },
  useDetails: {
    flex: 1,
  },
  useTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: 4,
  },
  useDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  usePrice: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '600',
  },
});