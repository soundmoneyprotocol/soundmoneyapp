import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { colors, spacing, typography, borderRadius } from '../theme/colors';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';

export const VaultScreen = () => {
  const [selectedTab, setSelectedTab] = useState<'assets' | 'nfts'>('assets');
  const { signOut, user } = useAuth();

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out');
            }
          },
        },
      ]
    );
  };

  const assets = [
    { symbol: 'ETH', name: 'Ethereum', amount: '2.5', value: '$4,250', change: 5.2 },
    { symbol: 'USDC', name: 'USD Coin', amount: '1,500', value: '$1,500', change: 0.1 },
    { symbol: 'SOUND', name: 'SoundMoney', amount: '10,000', value: '$2,300', change: 12.5 },
  ];

  const nfts = [
    { title: 'Electric Dreams #042', artist: 'Luna', value: '0.5 ETH' },
    { title: 'Summer Vibes #123', artist: 'DJ Solar', value: '0.3 ETH' },
    { title: 'Midnight Session #007', artist: 'Nova', value: '0.8 ETH' },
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
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.title}>Vault</Text>
              <Text style={styles.subtitle}>Manage your digital assets</Text>
            </View>
            <TouchableOpacity onPress={handleSignOut} style={styles.signOutButton}>
              <Text style={styles.signOutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
          {user && (
            <View style={styles.userInfo}>
              <Text style={styles.welcomeText}>Welcome back, {user.name}!</Text>
            </View>
          )}
        </View>

        {/* Total Balance */}
        <View style={styles.section}>
          <Card variant="elevated">
            <View style={styles.balanceCard}>
              <Text style={styles.balanceLabel}>Total Balance</Text>
              <Text style={styles.balanceValue}>$8,050.00</Text>
              <View style={styles.balanceChange}>
                <Text style={styles.balanceChangeText}>↗ +$425 (5.6%)</Text>
              </View>
              <View style={styles.balanceActions}>
                <Button
                  title="Send"
                  onPress={() => console.log('Send')}
                  variant="primary"
                  size="small"
                  style={styles.actionButton}
                />
                <Button
                  title="Receive"
                  onPress={() => console.log('Receive')}
                  variant="outline"
                  size="small"
                  style={styles.actionButton}
                />
                <Button
                  title="Swap"
                  onPress={() => console.log('Swap')}
                  variant="outline"
                  size="small"
                  style={styles.actionButton}
                />
              </View>
            </View>
          </Card>
        </View>

        {/* Tabs */}
        <View style={styles.section}>
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, selectedTab === 'assets' && styles.tabActive]}
              onPress={() => setSelectedTab('assets')}
            >
              <Text
                style={[
                  styles.tabText,
                  selectedTab === 'assets' && styles.tabTextActive,
                ]}
              >
                Assets
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, selectedTab === 'nfts' && styles.tabActive]}
              onPress={() => setSelectedTab('nfts')}
            >
              <Text
                style={[
                  styles.tabText,
                  selectedTab === 'nfts' && styles.tabTextActive,
                ]}
              >
                NFTs
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Assets List */}
        {selectedTab === 'assets' && (
          <View style={styles.section}>
            <View style={styles.assetsList}>
              {assets.map((asset, index) => (
                <TouchableOpacity key={index} style={styles.assetItem}>
                  <View style={styles.assetIcon}>
                    <Text style={styles.assetSymbol}>
                      {asset.symbol[0]}
                    </Text>
                  </View>
                  <View style={styles.assetInfo}>
                    <Text style={styles.assetName}>{asset.name}</Text>
                    <Text style={styles.assetAmount}>{asset.amount} {asset.symbol}</Text>
                  </View>
                  <View style={styles.assetValue}>
                    <Text style={styles.assetValueText}>{asset.value}</Text>
                    <Text
                      style={[
                        styles.assetChange,
                        asset.change >= 0 ? styles.positive : styles.negative,
                      ]}
                    >
                      {asset.change >= 0 ? '+' : ''}{asset.change}%
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* NFTs Grid */}
        {selectedTab === 'nfts' && (
          <View style={styles.section}>
            <View style={styles.nftsGrid}>
              {nfts.map((nft, index) => (
                <TouchableOpacity key={index} style={styles.nftCard}>
                  <View style={styles.nftImage}>
                    <Text style={styles.nftEmoji}>🎵</Text>
                  </View>
                  <Text style={styles.nftTitle} numberOfLines={1}>
                    {nft.title}
                  </Text>
                  <Text style={styles.nftArtist}>{nft.artist}</Text>
                  <View style={styles.nftFooter}>
                    <Text style={styles.nftValue}>{nft.value}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Recent Transactions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <Card variant="elevated">
            <View style={styles.transactionsList}>
              {[
                { type: 'Received', asset: 'ETH', amount: '+0.5', time: '2h ago' },
                { type: 'Sent', asset: 'USDC', amount: '-100', time: '5h ago' },
                { type: 'Swapped', asset: 'SOUND', amount: '+500', time: '1d ago' },
              ].map((tx, index) => (
                <View key={index} style={styles.transactionItem}>
                  <View style={styles.transactionIcon}>
                    <Text style={styles.transactionEmoji}>
                      {tx.type === 'Received' ? '↓' : tx.type === 'Sent' ? '↑' : '⇄'}
                    </Text>
                  </View>
                  <View style={styles.transactionInfo}>
                    <Text style={styles.transactionType}>{tx.type}</Text>
                    <Text style={styles.transactionTime}>{tx.time}</Text>
                  </View>
                  <Text
                    style={[
                      styles.transactionAmount,
                      tx.amount.startsWith('+') ? styles.positive : styles.negative,
                    ]}
                  >
                    {tx.amount} {tx.asset}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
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
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h1,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.text.secondary,
  },
  signOutButton: {
    backgroundColor: colors.error + '20',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.sm,
  },
  signOutText: {
    ...typography.body,
    color: colors.error,
    fontWeight: '600',
  },
  userInfo: {
    backgroundColor: colors.brand.accent + '10',
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  welcomeText: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '600',
  },
  section: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  balanceCard: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  balanceLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  balanceValue: {
    ...typography.h1,
    fontSize: 48,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  balanceChange: {
    backgroundColor: colors.success + '20',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.lg,
  },
  balanceChangeText: {
    ...typography.body,
    color: colors.success,
    fontWeight: '600',
  },
  balanceActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
  },
  actionButton: {
    flex: 1,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.md,
    padding: spacing.xs,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  tabActive: {
    backgroundColor: colors.brand.accent,
  },
  tabText: {
    ...typography.bodyBold,
    color: colors.text.secondary,
  },
  tabTextActive: {
    color: colors.background.primary,
  },
  assetsList: {
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.md,
  },
  assetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background.secondary,
    borderRadius: borderRadius.md,
  },
  assetIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.brand.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  assetSymbol: {
    ...typography.h3,
    color: colors.brand.accent,
  },
  assetInfo: {
    flex: 1,
  },
  assetName: {
    ...typography.bodyBold,
    color: colors.text.primary,
    marginBottom: spacing.xs / 2,
  },
  assetAmount: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  assetValue: {
    alignItems: 'flex-end',
  },
  assetValueText: {
    ...typography.bodyBold,
    color: colors.text.primary,
    marginBottom: spacing.xs / 2,
  },
  assetChange: {
    ...typography.caption,
    fontWeight: '600',
  },
  positive: {
    color: colors.success,
  },
  negative: {
    color: colors.error,
  },
  nftsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  nftCard: {
    flex: 1,
    minWidth: 150,
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  nftImage: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.background.tertiary,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  nftEmoji: {
    fontSize: 48,
  },
  nftTitle: {
    ...typography.bodyBold,
    color: colors.text.primary,
    marginBottom: spacing.xs / 2,
  },
  nftArtist: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  nftFooter: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  nftValue: {
    ...typography.bodyBold,
    color: colors.brand.accent,
  },
  transactionsList: {
    gap: spacing.md,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  transactionEmoji: {
    fontSize: 20,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionType: {
    ...typography.body,
    color: colors.text.primary,
    marginBottom: spacing.xs / 2,
  },
  transactionTime: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  transactionAmount: {
    ...typography.bodyBold,
  },
});
