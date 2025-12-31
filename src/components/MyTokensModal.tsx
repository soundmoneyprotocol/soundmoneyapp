import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { creatorTokenService, UserEligibility, CreatorToken } from '../services/creatorTokenService';

interface MyTokensModalProps {
  visible: boolean;
  onClose: () => void;
}

interface TokenInvestment {
  id: string;
  token: CreatorToken;
  amount_invested: number;
  tokens_owned: number;
  current_value: number;
  profit_loss: number;
  profit_loss_percentage: number;
  purchase_date: string;
}

export const MyTokensModal: React.FC<MyTokensModalProps> = ({
  visible,
  onClose,
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'portfolio' | 'created' | 'invested' | 'discover'>('portfolio');

  // Real data from token service
  const [userEligibility, setUserEligibility] = useState<UserEligibility | null>(null);
  const [createdTokens, setCreatedTokens] = useState<CreatorToken[]>([]);
  const [discoveryTokens, setDiscoveryTokens] = useState<CreatorToken[]>([]);

  const [investments] = useState<TokenInvestment[]>([
    // Mock investment data - would be fetched from API
    {
      id: '1',
      token: {
        id: 'aurora_token',
        creator_id: 'aurora_123',
        name: 'Aurora Beats',
        symbol: 'AURORA',
        description: 'Electronic music token',
        current_price: 2.45,
        total_supply: 1000000,
        initial_price: 2.0,
        market_cap: 2450000,
        price_change_24h: 12.5,
        linked_content_count: 23,
        launch_date: '2024-10-15',
        is_active: true,
        metadata: {}
      },
      amount_invested: 500,
      tokens_owned: 204.08,
      current_value: 622.85,
      profit_loss: 122.85,
      profit_loss_percentage: 24.57,
      purchase_date: '2024-11-15',
    }
  ]);

  // Data fetching effect
  useEffect(() => {
    if (!user?.id || !visible) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [eligibility, userTokens, discovery] = await Promise.all([
          creatorTokenService.checkUserEligibility(user.id),
          creatorTokenService.getUserTokens(user.id),
          creatorTokenService.getDiscoverableTokens(10)
        ]);

        setUserEligibility(eligibility);
        setCreatedTokens(userTokens);
        setDiscoveryTokens(discovery);
      } catch (error) {
        console.error('Error fetching token data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user?.id, visible]);

  const totalPortfolioValue = investments.reduce((sum, inv) => sum + inv.current_value, 0);
  const totalInvested = investments.reduce((sum, inv) => sum + inv.amount_invested, 0);
  const totalProfitLoss = totalPortfolioValue - totalInvested;
  const totalProfitLossPercentage = totalInvested > 0 ? (totalProfitLoss / totalInvested) * 100 : 0;

  const handleLaunchToken = () => {
    if (!userEligibility?.is_eligible_for_token) {
      const missingFollowers = 1000 - (userEligibility?.follower_count || 0);
      Alert.alert(
        'Not Eligible Yet',
        `You need ${missingFollowers} more followers to launch your token. Keep creating great content!`,
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }
    Alert.alert(
      'Launch Token',
      'Ready to launch your creator token! This will navigate to the token creation wizard.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Launch', onPress: () => console.log('Navigate to token creation') }
      ]
    );
  };

  const handleInvestInToken = async (token: CreatorToken) => {
    if (!user?.id) return;

    Alert.alert(
      'Invest in Token',
      `Would you like to invest in ${token.name} (${token.symbol})?\nCurrent price: $${token.current_price}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Invest',
          onPress: async () => {
            try {
              await creatorTokenService.investInToken(user.id, token.id, 100); // $100 investment
              Alert.alert('Success', `Investment in ${token.symbol} confirmed!`);
            } catch (error) {
              Alert.alert('Error', 'Investment failed. Please try again.');
            }
          }
        }
      ]
    );
  };

  const formatCurrency = (amount: number): string => {
    return `$${amount.toFixed(2)}`;
  };

  const formatPercentage = (percentage: number): string => {
    return `${percentage > 0 ? '+' : ''}${percentage.toFixed(2)}%`;
  };

  const renderTabButton = (tabKey: typeof activeTab, label: string, icon: string) => (
    <TouchableOpacity
      style={[styles.tabButton, activeTab === tabKey && styles.activeTab]}
      onPress={() => setActiveTab(tabKey)}
    >
      <Ionicons
        name={icon as any}
        size={20}
        color={activeTab === tabKey ? colors.background.primary : colors.text.secondary}
      />
      <Text style={[
        styles.tabText,
        activeTab === tabKey && styles.activeTabText
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderPortfolioOverview = () => (
    <View style={styles.portfolioSection}>
      <Text style={styles.sectionTitle}>Portfolio Overview</Text>

      {/* Total Value Card */}
      <View style={styles.valueCard}>
        <Text style={styles.totalValueLabel}>Total Portfolio Value</Text>
        <Text style={styles.totalValue}>{formatCurrency(totalPortfolioValue)}</Text>
        <View style={styles.profitLossContainer}>
          <Text style={[
            styles.profitLoss,
            { color: totalProfitLoss >= 0 ? colors.brand.success : colors.brand.error }
          ]}>
            {formatCurrency(totalProfitLoss)} ({formatPercentage(totalProfitLossPercentage)})
          </Text>
        </View>
      </View>

      {/* Eligibility Banner */}
      {userEligibility && (
        <View style={[
          styles.eligibilityBanner,
          { backgroundColor: userEligibility.is_eligible_for_token ? colors.brand.success + '20' : colors.brand.orange + '20' }
        ]}>
          <Ionicons
            name={userEligibility.is_eligible_for_token ? 'checkmark-circle' : 'time'}
            size={24}
            color={userEligibility.is_eligible_for_token ? colors.brand.success : colors.brand.orange}
          />
          <View style={styles.eligibilityInfo}>
            <Text style={styles.eligibilityTitle}>
              {userEligibility.is_eligible_for_token ? 'Token Launch Ready!' : 'Token Launch Progress'}
            </Text>
            <Text style={styles.eligibilityText}>
              {userEligibility.is_eligible_for_token
                ? 'You can now launch your creator token!'
                : `${userEligibility.follower_count}/1000 followers (${1000 - userEligibility.follower_count} to go)`
              }
            </Text>
          </View>
          {userEligibility.is_eligible_for_token && (
            <TouchableOpacity style={styles.launchButton} onPress={handleLaunchToken}>
              <Text style={styles.launchButtonText}>Launch</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Quick Stats */}
      <View style={styles.quickStats}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{createdTokens.length}</Text>
          <Text style={styles.statLabel}>Created</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{investments.length}</Text>
          <Text style={styles.statLabel}>Invested</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{userEligibility?.follower_count || 0}</Text>
          <Text style={styles.statLabel}>Followers</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{formatCurrency(totalInvested)}</Text>
          <Text style={styles.statLabel}>Total Invested</Text>
        </View>
      </View>
    </View>
  );

  const renderTokenCard = (token: CreatorToken, isInvestment: boolean = false, investment?: TokenInvestment) => (
    <TouchableOpacity
      key={token.id}
      style={styles.tokenCard}
      onPress={() => isInvestment ? console.log(`View ${token.symbol} details`) : handleInvestInToken(token)}
    >
      <View style={styles.tokenHeader}>
        <View style={styles.tokenIcon}>
          <Text style={styles.tokenSymbol}>{token.symbol.slice(0, 2)}</Text>
        </View>
        <View style={styles.tokenInfo}>
          <Text style={styles.tokenName}>{token.name}</Text>
          <Text style={styles.creatorName}>Creator Token</Text>
        </View>
        <View style={styles.tokenPrice}>
          <Text style={styles.priceValue}>{formatCurrency(token.current_price)}</Text>
          <Text style={[
            styles.priceChange,
            { color: token.price_change_24h >= 0 ? colors.brand.success : colors.brand.error }
          ]}>
            {formatPercentage(token.price_change_24h)}
          </Text>
        </View>
      </View>

      {isInvestment && investment && (
        <View style={styles.investmentDetails}>
          <View style={styles.investmentRow}>
            <Text style={styles.investmentLabel}>Tokens Owned:</Text>
            <Text style={styles.investmentValue}>{investment.tokens_owned.toFixed(2)}</Text>
          </View>
          <View style={styles.investmentRow}>
            <Text style={styles.investmentLabel}>Current Value:</Text>
            <Text style={styles.investmentValue}>{formatCurrency(investment.current_value)}</Text>
          </View>
          <View style={styles.investmentRow}>
            <Text style={styles.investmentLabel}>P&L:</Text>
            <Text style={[
              styles.investmentValue,
              { color: investment.profit_loss >= 0 ? colors.brand.success : colors.brand.error }
            ]}>
              {formatCurrency(investment.profit_loss)} ({formatPercentage(investment.profit_loss_percentage)})
            </Text>
          </View>
        </View>
      )}

      <View style={styles.tokenMetrics}>
        <Text style={styles.metricText}>{token.linked_content_count} songs</Text>
        <Text style={styles.metricText}>Market Cap: {formatCurrency(token.market_cap)}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'portfolio':
        return renderPortfolioOverview();

      case 'created':
        return (
          <View style={styles.tabContent}>
            <View style={styles.tabHeader}>
              <Text style={styles.sectionTitle}>Your Tokens</Text>
              <TouchableOpacity style={styles.createButton} onPress={handleLaunchToken}>
                <Ionicons name="add" size={20} color={colors.background.primary} />
                <Text style={styles.createButtonText}>Launch Token</Text>
              </TouchableOpacity>
            </View>
            {createdTokens.length > 0 ? (
              <FlatList
                data={createdTokens}
                renderItem={({ item }) => renderTokenCard(item)}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="logo-bitcoin" size={64} color={colors.text.secondary} />
                <Text style={styles.emptyTitle}>No Tokens Created</Text>
                <Text style={styles.emptyText}>
                  {userEligibility?.is_eligible_for_token
                    ? 'Launch your first creator token to start monetizing your content!'
                    : `Gain ${1000 - (userEligibility?.follower_count || 0)} more followers to unlock token creation.`
                  }
                </Text>
              </View>
            )}
          </View>
        );

      case 'invested':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Your Investments</Text>
            {investments.length > 0 ? (
              <FlatList
                data={investments}
                renderItem={({ item }) => renderTokenCard(item.token, true, item)}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="trending-up" size={64} color={colors.text.secondary} />
                <Text style={styles.emptyTitle}>No Investments Yet</Text>
                <Text style={styles.emptyText}>
                  Discover and invest in creator tokens to support artists and potentially earn returns.
                </Text>
              </View>
            )}
          </View>
        );

      case 'discover':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Discover Tokens</Text>
            <Text style={styles.discoverSubtitle}>
              Invest in rising creator tokens and support your favorite artists
            </Text>
            <FlatList
              data={discoveryTokens}
              renderItem={({ item }) => renderTokenCard(item)}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
            />
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>My Tokens</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          {renderTabButton('portfolio', 'Portfolio', 'pie-chart')}
          {renderTabButton('created', 'Created', 'create')}
          {renderTabButton('invested', 'Invested', 'trending-up')}
          {renderTabButton('discover', 'Discover', 'search')}
        </View>

        {/* Tab Content */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {loading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator size="large" color={colors.brand.accent} />
              <Text style={styles.loadingText}>Loading your tokens...</Text>
            </View>
          ) : (
            renderTabContent()
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  title: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
  },
  closeButton: {
    padding: spacing.sm,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.background.secondary,
    margin: spacing.lg,
    borderRadius: 12,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 8,
    gap: spacing.xs,
  },
  activeTab: {
    backgroundColor: colors.brand.accent,
  },
  tabText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  activeTabText: {
    color: colors.background.primary,
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    padding: spacing.lg,
  },
  tabHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    gap: spacing.xs,
  },
  createButtonText: {
    ...typography.caption,
    color: colors.background.primary,
    fontWeight: '600',
  },
  portfolioSection: {
    padding: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.lg,
  },
  discoverSubtitle: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  valueCard: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  totalValueLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  totalValue: {
    ...typography.h1,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  profitLossContainer: {
    alignItems: 'center',
  },
  profitLoss: {
    ...typography.body,
    fontWeight: '600',
  },
  eligibilityBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  eligibilityInfo: {
    flex: 1,
  },
  eligibilityTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  eligibilityText: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  launchButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  launchButtonText: {
    ...typography.caption,
    color: colors.background.primary,
    fontWeight: '700',
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    ...typography.h4,
    color: colors.brand.accent,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  tokenCard: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  tokenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  tokenIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  tokenSymbol: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
  },
  tokenInfo: {
    flex: 1,
  },
  tokenName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  creatorName: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  tokenPrice: {
    alignItems: 'flex-end',
  },
  priceValue: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: 2,
  },
  priceChange: {
    ...typography.caption,
    fontWeight: '600',
  },
  investmentDetails: {
    backgroundColor: colors.background.tertiary,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  investmentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  investmentLabel: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  investmentValue: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '600',
  },
  tokenMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricText: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
    paddingHorizontal: spacing.lg,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  loadingState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl * 2,
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.md,
  },
});