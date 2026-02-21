import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { bzyStakingService, StakePool, UserStakePosition, AudiusStakingPair } from '../services/bzyStakingService';

interface BZYStakingModalProps {
  visible: boolean;
  onClose: () => void;
  userAddress?: string;
  bzyBalance?: string;
}

type TabType = 'pools' | 'stake' | 'rewards' | 'audius';

export const BZYStakingModal: React.FC<BZYStakingModalProps> = ({
  visible,
  onClose,
  userAddress = '',
  bzyBalance = '0',
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('pools');
  const [selectedPool, setSelectedPool] = useState<StakePool | null>(null);
  const [stakeAmount, setStakeAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [stakePools, setStakePools] = useState<StakePool[]>([]);
  const [userPositions, setUserPositions] = useState<UserStakePosition[]>([]);
  const [audiusCoins, setAudiusCoins] = useState<AudiusStakingPair[]>([]);

  useEffect(() => {
    if (visible) {
      loadData();
    }
  }, [visible]);

  const loadData = async () => {
    try {
      setLoading(true);
      setStakePools(bzyStakingService.getStakePools());
      setAudiusCoins(bzyStakingService.getAudiusStakingPairs());
      if (userAddress) {
        setUserPositions(bzyStakingService.getUserPositions(userAddress));
      }
    } catch (error) {
      console.error('Failed to load staking data:', error);
      Alert.alert('Error', 'Failed to load staking data');
    } finally {
      setLoading(false);
    }
  };

  const handleStake = async () => {
    if (!selectedPool || !stakeAmount || !userAddress) {
      Alert.alert('Error', 'Please select a pool and enter an amount');
      return;
    }

    if (parseFloat(stakeAmount) > parseFloat(bzyBalance)) {
      Alert.alert('Insufficient Balance', `You only have ${bzyBalance} BZY available`);
      return;
    }

    try {
      setLoading(true);
      await bzyStakingService.depositToPool(userAddress, selectedPool.id, stakeAmount);
      Alert.alert('Success', `Staked ${stakeAmount} BZY in ${selectedPool.name}`);
      setStakeAmount('');
      loadData();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to stake');
    } finally {
      setLoading(false);
    }
  };

  const handleClaimRewards = async (positionId: string) => {
    if (!userAddress) return;

    try {
      setLoading(true);
      const rewards = await bzyStakingService.claimRewards(userAddress, positionId);
      Alert.alert('Success', `Claimed ${rewards} BZY in rewards`);
      loadData();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to claim rewards');
    } finally {
      setLoading(false);
    }
  };

  const renderPoolCard = (pool: StakePool) => (
    <TouchableOpacity
      key={pool.id}
      style={[
        styles.poolCard,
        { backgroundColor: colors.background.card, borderColor: selectedPool?.id === pool.id ? colors.brand.accent : colors.border.primary },
      ]}
      onPress={() => setSelectedPool(pool)}
    >
      <View style={styles.poolHeader}>
        <View style={styles.poolIcon}>
          <Text style={styles.poolIconText}>{pool.icon || '💰'}</Text>
        </View>
        <View style={styles.poolInfo}>
          <Text style={[styles.poolName, { color: colors.text.primary }]}>{pool.name}</Text>
          <Text style={[styles.poolDescription, { color: colors.text.secondary }]} numberOfLines={1}>
            {pool.description}
          </Text>
        </View>
      </View>

      <View style={styles.poolStats}>
        <View style={styles.poolStat}>
          <Text style={[styles.statLabel, { color: colors.text.secondary }]}>APY</Text>
          <Text style={[styles.statValue, { color: colors.brand.accent }]}>{pool.apy}%</Text>
        </View>
        <View style={styles.poolStat}>
          <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Total Staked</Text>
          <Text style={[styles.statValue, { color: colors.text.primary }]}>
            {parseFloat(pool.totalStaked).toLocaleString(undefined, { maximumFractionDigits: 0 })} BZY
          </Text>
        </View>
        <View style={styles.poolStat}>
          <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Fee</Text>
          <Text style={[styles.statValue, { color: colors.text.primary }]}>{(pool.fee / 100).toFixed(1)}%</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderPositionCard = (position: UserStakePosition) => {
    const pool = stakePools.find(p => p.id === position.poolId);
    const projectedRewards = pool ? bzyStakingService.calculateProjectedRewards(position, 30) : '0';

    return (
      <View key={position.id} style={[styles.positionCard, { backgroundColor: colors.background.card }]}>
        <View style={styles.positionHeader}>
          <Text style={[styles.positionTitle, { color: colors.text.primary }]}>
            {pool?.name || 'Unknown Pool'}
          </Text>
          <Text style={[styles.positionDate, { color: colors.text.secondary }]}>
            {new Date(position.createdAt).toLocaleDateString()}
          </Text>
        </View>

        <View style={styles.positionStats}>
          <View style={styles.positionStat}>
            <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Staked</Text>
            <Text style={[styles.statValue, { color: colors.brand.accent }]}>
              {parseFloat(position.stakedBZY).toFixed(4)} BZY
            </Text>
          </View>
          <View style={styles.positionStat}>
            <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Rewards (30d)</Text>
            <Text style={[styles.statValue, { color: colors.text.primary }]}>
              +{parseFloat(projectedRewards).toFixed(4)} BZY
            </Text>
          </View>
          <View style={styles.positionStat}>
            <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Earned</Text>
            <Text style={[styles.statValue, { color: colors.text.primary }]}>
              {parseFloat(position.earnedRewards).toFixed(4)} BZY
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.claimButton, { backgroundColor: colors.brand.accent }]}
          onPress={() => handleClaimRewards(position.id)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.background.primary} size="small" />
          ) : (
            <Text style={[styles.claimButtonText, { color: colors.background.primary }]}>
              Claim Rewards
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  const renderAudiusBoost = (coin: AudiusStakingPair) => (
    <View key={coin.coinId} style={[styles.auditusCard, { backgroundColor: colors.background.card }]}>
      <View style={styles.audiusHeader}>
        <Text style={[styles.audiusCoinName, { color: colors.text.primary }]}>
          {coin.coinName}
        </Text>
        <View style={[styles.boostBadge, { backgroundColor: colors.brand.accent + '20' }]}>
          <Text style={[styles.boostText, { color: colors.brand.accent }]}>
            +{coin.rewardBoost}%
          </Text>
        </View>
      </View>
      <Text style={[styles.audiusDescription, { color: colors.text.secondary }]}>
        {coin.description}
      </Text>
      <View style={styles.multiplierView}>
        <Text style={[styles.multiplierLabel, { color: colors.text.secondary }]}>
          Staking Multiplier:
        </Text>
        <Text style={[styles.multiplierValue, { color: colors.brand.orange }]}>
          {coin.stakingMultiplier}x
        </Text>
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={[styles.container, { backgroundColor: colors.background.primary }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text.primary }]}>BZY Staking</Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Tab Navigation */}
        <View style={[styles.tabBar, { borderBottomColor: colors.border.primary }]}>
          {(['pools', 'stake', 'rewards', 'audius'] as TabType[]).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tabButton,
                activeTab === tab && [styles.activeTabButton, { borderBottomColor: colors.brand.accent }],
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Text
                style={[
                  styles.tabLabel,
                  activeTab === tab ? { color: colors.text.primary, fontWeight: '700' } : { color: colors.text.secondary },
                ]}
              >
                {tab === 'pools' && '🏊'}
                {tab === 'stake' && '💰'}
                {tab === 'rewards' && '🏆'}
                {tab === 'audius' && '🎶'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Content */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {loading && activeTab === 'pools' && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color={colors.brand.accent} size="large" />
            </View>
          )}

          {/* Pools Tab */}
          {activeTab === 'pools' && !loading && (
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>Available Staking Pools</Text>
              {stakePools.map(renderPoolCard)}
            </View>
          )}

          {/* Stake Tab */}
          {activeTab === 'stake' && (
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>Stake BZY</Text>

              {selectedPool ? (
                <View>
                  <View style={[styles.selectedPoolCard, { backgroundColor: colors.background.card }]}>
                    <Text style={[styles.selectedPoolTitle, { color: colors.text.primary }]}>
                      {selectedPool.name}
                    </Text>
                    <Text style={[styles.selectedPoolAPY, { color: colors.brand.accent }]}>
                      {selectedPool.apy}% APY
                    </Text>
                  </View>

                  <View style={styles.inputGroup}>
                    <View style={styles.inputHeader}>
                      <Text style={[styles.inputLabel, { color: colors.text.secondary }]}>
                        Amount to Stake
                      </Text>
                      <Text style={[styles.maxLabel, { color: colors.brand.accent }]}>
                        Available: {parseFloat(bzyBalance).toFixed(4)} BZY
                      </Text>
                    </View>
                    <TextInput
                      style={[
                        styles.stakeInput,
                        { backgroundColor: colors.background.tertiary, color: colors.text.primary },
                      ]}
                      placeholder="0.00"
                      placeholderTextColor={colors.text.secondary}
                      keyboardType="decimal-pad"
                      value={stakeAmount}
                      onChangeText={setStakeAmount}
                    />
                  </View>

                  <View style={styles.projectionView}>
                    <Text style={[styles.projectionLabel, { color: colors.text.secondary }]}>
                      30-Day Projection:
                    </Text>
                    <Text style={[styles.projectionValue, { color: colors.brand.accent }]}>
                      +{(parseFloat(stakeAmount || '0') * (selectedPool.apy / 100) / 12).toFixed(4)} BZY
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.stakeButton, { backgroundColor: colors.brand.accent, opacity: stakeAmount ? 1 : 0.5 }]}
                    onPress={handleStake}
                    disabled={!stakeAmount || loading}
                  >
                    {loading ? (
                      <ActivityIndicator color={colors.background.primary} size="small" />
                    ) : (
                      <Text style={[styles.stakeButtonText, { color: colors.background.primary }]}>
                        Stake {stakeAmount} BZY
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <Text style={[styles.emptyText, { color: colors.text.secondary }]}>
                    👈 Select a pool from the Pools tab to start staking
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Rewards Tab */}
          {activeTab === 'rewards' && (
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>My Staking Rewards</Text>
              {userPositions.length > 0 ? (
                userPositions.map(renderPositionCard)
              ) : (
                <View style={styles.emptyState}>
                  <Text style={[styles.emptyText, { color: colors.text.secondary }]}>
                    You haven't staked BZY yet. Visit the Stake tab to get started!
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Audius Coins Tab */}
          {activeTab === 'audius' && (
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>Audius Coin Boosts</Text>
              <Text style={[styles.sectionSubtitle, { color: colors.text.secondary }]}>
                Hold these Audius coins while staking BZY to earn extra rewards
              </Text>
              {audiusCoins.map(renderAudiusBoost)}
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingTop: spacing.xl,
  },
  headerTitle: {
    ...typography.h2,
    fontWeight: '700',
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    paddingHorizontal: spacing.lg,
  },
  tabButton: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTabButton: {
    borderBottomWidth: 2,
  },
  tabLabel: {
    fontSize: 20,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
  },
  sectionTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.lg,
  },
  sectionSubtitle: {
    ...typography.body,
    marginBottom: spacing.lg,
  },
  poolCard: {
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 2,
  },
  poolHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  poolIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  poolIconText: {
    fontSize: 24,
  },
  poolInfo: {
    flex: 1,
  },
  poolName: {
    ...typography.body,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  poolDescription: {
    ...typography.caption,
  },
  poolStats: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  poolStat: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  statValue: {
    ...typography.body,
    fontWeight: '600',
  },
  positionCard: {
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  positionHeader: {
    marginBottom: spacing.md,
  },
  positionTitle: {
    ...typography.body,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  positionDate: {
    ...typography.caption,
  },
  positionStats: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  positionStat: {
    flex: 1,
  },
  claimButton: {
    borderRadius: 8,
    padding: spacing.md,
    alignItems: 'center',
  },
  claimButtonText: {
    ...typography.body,
    fontWeight: '600',
  },
  selectedPoolCard: {
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  selectedPoolTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  selectedPoolAPY: {
    ...typography.h2,
    fontWeight: '700',
  },
  inputGroup: {
    marginBottom: spacing.lg,
  },
  inputHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  inputLabel: {
    ...typography.body,
    fontWeight: '600',
  },
  maxLabel: {
    ...typography.caption,
    fontWeight: '600',
  },
  stakeInput: {
    borderRadius: 8,
    padding: spacing.lg,
    ...typography.h2,
    fontWeight: '700',
    textAlign: 'center',
  },
  projectionView: {
    backgroundColor: colors.background.card,
    borderRadius: 8,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  projectionLabel: {
    ...typography.caption,
    marginBottom: spacing.sm,
  },
  projectionValue: {
    ...typography.h3,
    fontWeight: '700',
  },
  stakeButton: {
    borderRadius: 8,
    padding: spacing.lg,
    alignItems: 'center',
  },
  stakeButtonText: {
    ...typography.body,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    ...typography.body,
    textAlign: 'center',
  },
  auditusCard: {
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  audiusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  audiusCoinName: {
    ...typography.body,
    fontWeight: '700',
  },
  boostBadge: {
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  boostText: {
    ...typography.caption,
    fontWeight: '700',
  },
  audiusDescription: {
    ...typography.caption,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  multiplierView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  multiplierLabel: {
    ...typography.caption,
  },
  multiplierValue: {
    ...typography.body,
    fontWeight: '700',
  },
});
