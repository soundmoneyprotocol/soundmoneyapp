/**
 * Pool Management Dashboard
 *
 * Displays all created pools, pool statistics, member management,
 * and pool lifecycle management (view, edit, delete).
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  ActivityIndicator,
  Clipboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { poolAddressService, PoolAddress, MemberInfo } from '../services/poolAddressService';

export const PoolManagementScreen: React.FC<{ navigation?: any }> = ({ navigation }) => {
  const [pools, setPools] = useState<PoolAddress[]>([]);
  const [selectedPool, setSelectedPool] = useState<PoolAddress | null>(null);
  const [poolMembers, setPoolMembers] = useState<MemberInfo[]>([]);
  const [showPoolDetails, setShowPoolDetails] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'streaming' | 'staking' | 'liquidity'>('all');
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    loadPools();
  }, []);

  const loadPools = () => {
    setLoading(true);
    try {
      const allPools = poolAddressService.getAllPools();
      setPools(allPools);
    } catch (error) {
      console.error('Failed to load pools:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPool = (pool: PoolAddress) => {
    setSelectedPool(pool);
    const members = poolAddressService.getPoolMembers(pool.id);
    setPoolMembers(members);
    setShowPoolDetails(true);
  };

  const handleCopyAddress = async (address: string, type: 'pool' | 'member') => {
    try {
      await Clipboard.setString(address);
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
    } catch (error) {
      Alert.alert('Error', 'Failed to copy address');
    }
  };

  const handleAddMember = () => {
    if (!selectedPool) return;

    try {
      const newMember = poolAddressService.addMemberToPool(selectedPool.id, 'participant');
      const updatedMembers = poolAddressService.getPoolMembers(selectedPool.id);
      setPoolMembers(updatedMembers);
      Alert.alert('Success', '✅ New member added to pool');
    } catch (error) {
      Alert.alert('Error', `Failed to add member: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleChangePoolStatus = (newStatus: 'active' | 'inactive' | 'pending') => {
    if (!selectedPool) return;

    try {
      poolAddressService.updatePoolStatus(selectedPool.id, newStatus);
      const updatedPool = poolAddressService.getPoolById(selectedPool.id);
      if (updatedPool) {
        setSelectedPool(updatedPool);
        loadPools();
        Alert.alert('Success', `✅ Pool status changed to ${newStatus}`);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update pool status');
    }
  };

  const getFilteredPools = () => {
    if (activeTab === 'all') return pools;
    return poolAddressService.getPoolsByType(activeTab);
  };

  const getPoolStats = () => {
    return poolAddressService.getPoolStats();
  };

  const stats = getPoolStats();
  const filteredPools = getFilteredPools();

  const getPoolIcon = (type: string) => {
    switch (type) {
      case 'streaming':
        return '🌊';
      case 'staking':
        return '📍';
      case 'liquidity':
        return '💧';
      default:
        return '🏊';
    }
  };

  const getTokenProgramLabel = (program: string) => {
    return program === 'token-2022' ? '⭐ Token-2022' : '💰 SPL';
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation?.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pool Management</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Statistics Overview */}
        <TouchableOpacity
          style={[styles.statCard, { backgroundColor: colors.background.card }]}
          onPress={() => setShowStats(!showStats)}
        >
          <View style={styles.statHeader}>
            <Text style={[styles.statTitle, { color: colors.text.primary }]}>📊 Pool Statistics</Text>
            <Ionicons
              name={showStats ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={colors.text.secondary}
            />
          </View>

          {showStats && (
            <View style={styles.statGrid}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.brand.accent }]}>{stats.totalPools}</Text>
                <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Total Pools</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.brand.primary }]}>{stats.streamingPools}</Text>
                <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Streaming</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.brand.secondary }]}>{stats.stakingPools}</Text>
                <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Staking</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.brand.orange }]}>{stats.liquidityPools}</Text>
                <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Liquidity</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.brand.success }]}>{stats.totalMembers}</Text>
                <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Total Members</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.brand.accent }]}>{stats.token2022Pools}</Text>
                <Text style={[styles.statLabel, { color: colors.text.secondary }]}>Token-2022</Text>
              </View>
            </View>
          )}
        </TouchableOpacity>

        {/* Filter Tabs */}
        <View style={styles.tabContainer}>
          {(['all', 'streaming', 'staking', 'liquidity'] as const).map(tab => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tab,
                activeTab === tab && { backgroundColor: colors.brand.accent },
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab && { color: colors.background.primary },
                ]}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Pools List */}
        <View style={styles.poolsContainer}>
          {loading ? (
            <ActivityIndicator size="large" color={colors.brand.accent} style={{ marginVertical: spacing.xl }} />
          ) : filteredPools.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyIcon, { fontSize: 48 }]}>🏊</Text>
              <Text style={[styles.emptyTitle, { color: colors.text.primary }]}>No Pools Yet</Text>
              <Text style={[styles.emptyDescription, { color: colors.text.secondary }]}>
                Create a pool using the Launch Pool button
              </Text>
            </View>
          ) : (
            filteredPools.map(pool => (
              <TouchableOpacity
                key={pool.id}
                style={[styles.poolCard, { backgroundColor: colors.background.card }]}
                onPress={() => handleSelectPool(pool)}
              >
                <View style={styles.poolCardHeader}>
                  <View style={styles.poolCardTitle}>
                    <Text style={styles.poolIcon}>{getPoolIcon(pool.type)}</Text>
                    <View>
                      <Text style={[styles.poolName, { color: colors.text.primary }]}>{pool.name}</Text>
                      <Text style={[styles.poolType, { color: colors.text.secondary }]}>
                        {pool.type.charAt(0).toUpperCase() + pool.type.slice(1)} • {getTokenProgramLabel(pool.tokenProgram)}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: pool.status === 'active' ? colors.brand.success + '20' : colors.brand.orange + '20' }]}>
                    <Text style={[styles.statusText, { color: pool.status === 'active' ? colors.brand.success : colors.brand.orange }]}>
                      {pool.status}
                    </Text>
                  </View>
                </View>

                <View style={styles.poolCardDetails}>
                  <View style={styles.poolDetail}>
                    <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>ID:</Text>
                    <Text style={[styles.detailValue, { color: colors.text.primary }]}>
                      {pool.id.substring(0, 16)}...
                    </Text>
                  </View>
                  <View style={styles.poolDetail}>
                    <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>Members:</Text>
                    <Text style={[styles.detailValue, { color: colors.text.primary }]}>
                      {poolAddressService.getPoolMembers(pool.id).length}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* Pool Details Modal */}
      <Modal
        visible={showPoolDetails}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPoolDetails(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={[styles.modalHeader, { backgroundColor: colors.background.card }]}>
            <TouchableOpacity onPress={() => setShowPoolDetails(false)}>
              <Ionicons name="close" size={24} color={colors.text.primary} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.text.primary }]}>Pool Details</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView style={styles.modalContent}>
            {selectedPool && (
              <>
                {/* Pool Info Card */}
                <View style={[styles.infoCard, { backgroundColor: colors.background.card }]}>
                  <Text style={[styles.infoCardTitle, { color: colors.text.primary }]}>🏊 {selectedPool.name}</Text>
                  <Text style={[styles.infoCardSubtitle, { color: colors.text.secondary }]}>
                    {selectedPool.type.charAt(0).toUpperCase() + selectedPool.type.slice(1)} Pool
                  </Text>
                </View>

                {/* Pool Address */}
                <View style={[styles.addressCard, { backgroundColor: colors.background.card, marginTop: spacing.md }]}>
                  <View style={styles.addressHeader}>
                    <Text style={[styles.addressLabel, { color: colors.text.secondary }]}>Pool Address</Text>
                    <TouchableOpacity
                      style={[
                        styles.copyButtonSmall,
                        { backgroundColor: copied === 'pool' ? colors.brand.success : colors.brand.accent },
                      ]}
                      onPress={() => handleCopyAddress(selectedPool.address, 'pool')}
                    >
                      <Ionicons
                        name={copied === 'pool' ? 'checkmark' : 'copy'}
                        size={14}
                        color={colors.background.primary}
                      />
                    </TouchableOpacity>
                  </View>
                  <Text style={[styles.addressText, { color: colors.text.primary }]} selectable>
                    {selectedPool.address}
                  </Text>
                </View>

                {/* Member Address */}
                <View style={[styles.addressCard, { backgroundColor: colors.background.card }]}>
                  <View style={styles.addressHeader}>
                    <Text style={[styles.addressLabel, { color: colors.text.secondary }]}>Member Address</Text>
                    <TouchableOpacity
                      style={[
                        styles.copyButtonSmall,
                        { backgroundColor: copied === 'member' ? colors.brand.success : colors.brand.secondary },
                      ]}
                      onPress={() => handleCopyAddress(selectedPool.memberAddress, 'member')}
                    >
                      <Ionicons
                        name={copied === 'member' ? 'checkmark' : 'copy'}
                        size={14}
                        color={colors.background.primary}
                      />
                    </TouchableOpacity>
                  </View>
                  <Text style={[styles.addressText, { color: colors.text.primary }]} selectable>
                    {selectedPool.memberAddress}
                  </Text>
                </View>

                {/* Pool Metadata */}
                <View style={[styles.metadataCard, { backgroundColor: colors.background.card }]}>
                  <Text style={[styles.metadataTitle, { color: colors.text.primary }]}>Metadata</Text>

                  <View style={styles.metadataItem}>
                    <Text style={[styles.metadataLabel, { color: colors.text.secondary }]}>Type</Text>
                    <Text style={[styles.metadataValue, { color: colors.text.primary }]}>
                      {selectedPool.type.charAt(0).toUpperCase() + selectedPool.type.slice(1)}
                    </Text>
                  </View>

                  <View style={styles.metadataItem}>
                    <Text style={[styles.metadataLabel, { color: colors.text.secondary }]}>Token Program</Text>
                    <Text style={[styles.metadataValue, { color: colors.text.primary }]}>
                      {getTokenProgramLabel(selectedPool.tokenProgram)}
                    </Text>
                  </View>

                  <View style={styles.metadataItem}>
                    <Text style={[styles.metadataLabel, { color: colors.text.secondary }]}>Status</Text>
                    <View style={styles.statusSelector}>
                      {(['active', 'inactive', 'pending'] as const).map(status => (
                        <TouchableOpacity
                          key={status}
                          style={[
                            styles.statusOption,
                            selectedPool.status === status && { backgroundColor: colors.brand.accent },
                          ]}
                          onPress={() => handleChangePoolStatus(status)}
                        >
                          <Text
                            style={[
                              styles.statusOptionText,
                              selectedPool.status === status && { color: colors.background.primary },
                            ]}
                          >
                            {status}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.metadataItem}>
                    <Text style={[styles.metadataLabel, { color: colors.text.secondary }]}>Created</Text>
                    <Text style={[styles.metadataValue, { color: colors.text.primary }]}>
                      {new Date(selectedPool.createdAt).toLocaleDateString()}
                    </Text>
                  </View>

                  {selectedPool.tokenA && (
                    <View style={styles.metadataItem}>
                      <Text style={[styles.metadataLabel, { color: colors.text.secondary }]}>Token A</Text>
                      <Text style={[styles.metadataValue, { color: colors.text.primary }]} numberOfLines={1}>
                        {selectedPool.tokenA}
                      </Text>
                    </View>
                  )}

                  {selectedPool.tokenB && (
                    <View style={styles.metadataItem}>
                      <Text style={[styles.metadataLabel, { color: colors.text.secondary }]}>Token B</Text>
                      <Text style={[styles.metadataValue, { color: colors.text.primary }]} numberOfLines={1}>
                        {selectedPool.tokenB}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Members Section */}
                <View style={[styles.membersCard, { backgroundColor: colors.background.card }]}>
                  <View style={styles.memberHeader}>
                    <Text style={[styles.memberTitle, { color: colors.text.primary }]}>
                      👥 Members ({poolMembers.length})
                    </Text>
                    <TouchableOpacity
                      style={[styles.addMemberButton, { backgroundColor: colors.brand.accent }]}
                      onPress={handleAddMember}
                    >
                      <Ionicons name="add" size={16} color={colors.background.primary} />
                    </TouchableOpacity>
                  </View>

                  {poolMembers.map((member, index) => (
                    <View key={index} style={styles.memberItem}>
                      <View>
                        <Text style={[styles.memberRole, { color: colors.text.primary }]}>
                          {member.role === 'creator' ? '👤 Creator' : '👥 ' + member.role.replace('_', ' ')}
                        </Text>
                        <Text style={[styles.memberAddress, { color: colors.text.secondary }]} numberOfLines={1}>
                          {member.address.substring(0, 20)}...
                        </Text>
                        <Text style={[styles.memberJoined, { color: colors.text.secondary }]}>
                          Joined: {new Date(member.joinedAt).toLocaleDateString()}
                        </Text>
                      </View>
                      {member.share && (
                        <Text style={[styles.memberShare, { color: colors.brand.accent }]}>{member.share}%</Text>
                      )}
                    </View>
                  ))}
                </View>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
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
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  statCard: {
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statTitle: {
    ...typography.body,
    fontWeight: '700',
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  statItem: {
    width: '48%',
    backgroundColor: colors.background.tertiary,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  statValue: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    textAlign: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
  },
  tabText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  poolsContainer: {
    marginBottom: spacing.xl,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
  },
  emptyIcon: {
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  emptyDescription: {
    ...typography.body,
  },
  poolCard: {
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  poolCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  poolCardTitle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  poolIcon: {
    fontSize: 32,
    marginRight: spacing.md,
  },
  poolName: {
    ...typography.body,
    fontWeight: '700',
  },
  poolType: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  statusText: {
    ...typography.caption,
    fontWeight: '600',
  },
  poolCardDetails: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  poolDetail: {
    flex: 1,
  },
  detailLabel: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  detailValue: {
    ...typography.body,
    fontWeight: '600',
    fontSize: 12,
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  modalTitle: {
    ...typography.h3,
    fontWeight: '700',
  },
  modalContent: {
    flex: 1,
    padding: spacing.lg,
  },
  infoCard: {
    borderRadius: 12,
    padding: spacing.lg,
  },
  infoCardTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  infoCardSubtitle: {
    ...typography.body,
  },
  addressCard: {
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  addressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  addressLabel: {
    ...typography.caption,
    fontWeight: '600',
  },
  copyButtonSmall: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressText: {
    ...typography.body,
    fontFamily: 'monospace',
    fontSize: 11,
    backgroundColor: colors.background.tertiary,
    padding: spacing.md,
    borderRadius: 6,
  },
  metadataCard: {
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  metadataTitle: {
    ...typography.body,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  metadataItem: {
    marginBottom: spacing.md,
  },
  metadataLabel: {
    ...typography.caption,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  metadataValue: {
    ...typography.body,
    fontWeight: '500',
  },
  statusSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statusOption: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 6,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
  },
  statusOptionText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  membersCard: {
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  memberHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  memberTitle: {
    ...typography.body,
    fontWeight: '700',
  },
  addMemberButton: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  memberRole: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  memberAddress: {
    ...typography.caption,
    fontFamily: 'monospace',
    marginBottom: spacing.xs,
  },
  memberJoined: {
    ...typography.caption,
    fontSize: 10,
  },
  memberShare: {
    ...typography.body,
    fontWeight: '700',
  },
});
