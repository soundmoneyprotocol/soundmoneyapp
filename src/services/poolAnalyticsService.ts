/**
 * Pool Analytics Service
 *
 * Tracks pool performance metrics, member activity, and historical data
 * Provides analytics dashboards and performance insights
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PoolMetrics {
  poolId: string;
  poolName: string;
  poolType: string;
  totalVolume: number;
  transactionCount: number;
  averageTransactionSize: number;
  totalMembers: number;
  activeMembers: number;
  createdAt: string;
  lastActivityAt: string;
}

export interface MemberActivity {
  memberId: string;
  memberAddress: string;
  poolId: string;
  role: string;
  joinedAt: string;
  lastActivityAt: string;
  transactionCount: number;
  totalTransacted: number;
  share: string;
}

export interface PoolPerformance {
  poolId: string;
  date: string;
  volume: number;
  transactions: number;
  newMembers: number;
  activeMembers: number;
  averageFeePercentage: number;
}

export interface AnalyticsReport {
  poolId: string;
  generatedAt: string;
  period: 'daily' | 'weekly' | 'monthly';
  metrics: PoolMetrics;
  performance: PoolPerformance[];
  topMembers: MemberActivity[];
  insights: string[];
}

export interface PoolComparison {
  poolId1: string;
  poolId2: string;
  poolName1: string;
  poolName2: string;
  volume1: number;
  volume2: number;
  members1: number;
  members2: number;
  performance1: number; // Percentage
  performance2: number; // Percentage
}

class PoolAnalyticsService {
  private poolMetrics: Map<string, PoolMetrics> = new Map();
  private memberActivities: Map<string, MemberActivity[]> = new Map();
  private performanceHistory: Map<string, PoolPerformance[]> = new Map();
  private eventLogs: Array<{
    timestamp: string;
    poolId: string;
    eventType: string;
    data: any;
  }> = [];

  constructor() {
    this.initializeAnalytics();
  }

  /**
   * Initialize analytics system
   */
  private async initializeAnalytics(): Promise<void> {
    try {
      const saved = await AsyncStorage.getItem('poolAnalytics');
      if (saved) {
        const data = JSON.parse(saved);
        this.poolMetrics = new Map(data.poolMetrics || []);
        this.memberActivities = new Map(data.memberActivities || []);
        this.performanceHistory = new Map(data.performanceHistory || []);
        this.eventLogs = data.eventLogs || [];
      }
    } catch (error) {
      console.error('Failed to load analytics:', error);
    }
  }

  /**
   * Track pool creation
   */
  trackPoolCreation(poolId: string, poolName: string, poolType: string): void {
    const metrics: PoolMetrics = {
      poolId,
      poolName,
      poolType,
      totalVolume: 0,
      transactionCount: 0,
      averageTransactionSize: 0,
      totalMembers: 1,
      activeMembers: 1,
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
    };

    this.poolMetrics.set(poolId, metrics);
    this.logEvent(poolId, 'pool_created', { poolType });
    this.saveAnalytics();
  }

  /**
   * Track member activity
   */
  trackMemberActivity(
    memberId: string,
    memberAddress: string,
    poolId: string,
    role: string,
    share: string = '0'
  ): void {
    const activity: MemberActivity = {
      memberId,
      memberAddress,
      poolId,
      role,
      joinedAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      transactionCount: 0,
      totalTransacted: 0,
      share,
    };

    const activities = this.memberActivities.get(poolId) || [];
    activities.push(activity);
    this.memberActivities.set(poolId, activities);

    // Update pool metrics
    const metrics = this.poolMetrics.get(poolId);
    if (metrics) {
      metrics.totalMembers = activities.length;
      metrics.activeMembers = activities.filter(
        (a) => new Date(a.lastActivityAt).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000
      ).length;
    }

    this.logEvent(poolId, 'member_joined', { role, memberId });
    this.saveAnalytics();
  }

  /**
   * Track transaction
   */
  trackTransaction(
    poolId: string,
    memberId: string,
    amount: number,
    type: 'send' | 'receive'
  ): void {
    const metrics = this.poolMetrics.get(poolId);
    if (metrics) {
      metrics.totalVolume += amount;
      metrics.transactionCount += 1;
      metrics.averageTransactionSize = metrics.totalVolume / metrics.transactionCount;
      metrics.lastActivityAt = new Date().toISOString();
    }

    const activities = this.memberActivities.get(poolId) || [];
    const activity = activities.find((a) => a.memberId === memberId);
    if (activity) {
      activity.transactionCount += 1;
      activity.totalTransacted += amount;
      activity.lastActivityAt = new Date().toISOString();
    }

    this.logEvent(poolId, 'transaction', { memberId, amount, type });
    this.recordDailyPerformance(poolId, amount);
    this.saveAnalytics();
  }

  /**
   * Record daily performance snapshot
   */
  private recordDailyPerformance(poolId: string, volume: number): void {
    const today = new Date().toISOString().split('T')[0];
    const history = this.performanceHistory.get(poolId) || [];

    let todayRecord = history.find((p) => p.date === today);
    if (!todayRecord) {
      const metrics = this.poolMetrics.get(poolId);
      todayRecord = {
        poolId,
        date: today,
        volume: 0,
        transactions: 0,
        newMembers: 0,
        activeMembers: metrics?.activeMembers || 0,
        averageFeePercentage: 0.5,
      };
      history.push(todayRecord);
    }

    todayRecord.volume += volume;
    todayRecord.transactions += 1;

    this.performanceHistory.set(poolId, history);
  }

  /**
   * Get pool metrics
   */
  getPoolMetrics(poolId: string): PoolMetrics | undefined {
    return this.poolMetrics.get(poolId);
  }

  /**
   * Get member activities for a pool
   */
  getMemberActivities(poolId: string): MemberActivity[] {
    return this.memberActivities.get(poolId) || [];
  }

  /**
   * Get top members by volume
   */
  getTopMembers(poolId: string, limit: number = 5): MemberActivity[] {
    const activities = this.memberActivities.get(poolId) || [];
    return activities
      .sort((a, b) => b.totalTransacted - a.totalTransacted)
      .slice(0, limit);
  }

  /**
   * Generate analytics report
   */
  generateAnalyticsReport(
    poolId: string,
    period: 'daily' | 'weekly' | 'monthly' = 'weekly'
  ): AnalyticsReport {
    const metrics = this.poolMetrics.get(poolId);
    if (!metrics) {
      throw new Error(`Pool ${poolId} not found`);
    }

    const performance = this.getPerformanceData(poolId, period);
    const topMembers = this.getTopMembers(poolId, 10);
    const insights = this.generateInsights(poolId, metrics, topMembers);

    return {
      poolId,
      generatedAt: new Date().toISOString(),
      period,
      metrics,
      performance,
      topMembers,
      insights,
    };
  }

  /**
   * Get performance data for a period
   */
  private getPerformanceData(
    poolId: string,
    period: 'daily' | 'weekly' | 'monthly'
  ): PoolPerformance[] {
    const history = this.performanceHistory.get(poolId) || [];

    const now = new Date();
    let daysToFetch = 1;

    if (period === 'weekly') daysToFetch = 7;
    if (period === 'monthly') daysToFetch = 30;

    const cutoffDate = new Date(now.getTime() - daysToFetch * 24 * 60 * 60 * 1000);

    return history.filter((p) => new Date(p.date) >= cutoffDate);
  }

  /**
   * Generate insights from analytics
   */
  private generateInsights(
    poolId: string,
    metrics: PoolMetrics,
    topMembers: MemberActivity[]
  ): string[] {
    const insights: string[] = [];

    // Growth insight
    if (metrics.transactionCount > 100) {
      insights.push(`✅ High activity: ${metrics.transactionCount} transactions`);
    }

    // Member engagement
    const engagementRate = (metrics.activeMembers / metrics.totalMembers) * 100;
    if (engagementRate > 75) {
      insights.push(`👥 Strong engagement: ${engagementRate.toFixed(1)}% active members`);
    }

    // Average transaction size
    if (metrics.averageTransactionSize > 100) {
      insights.push(
        `💰 Large transactions: Average size ${metrics.averageTransactionSize.toFixed(2)}`
      );
    }

    // Top performer
    if (topMembers.length > 0) {
      const topMember = topMembers[0];
      insights.push(
        `⭐ Top member: ${topMember.memberAddress.substring(0, 8)}... with ${topMember.transactionCount} transactions`
      );
    }

    // Activity trend
    const dailyPerformance = this.performanceHistory.get(poolId) || [];
    if (dailyPerformance.length >= 2) {
      const recent = dailyPerformance.slice(-2);
      const trend =
        recent[1].volume > recent[0].volume ? 'increasing' : 'decreasing';
      insights.push(`📈 Volume trend: ${trend}`);
    }

    return insights;
  }

  /**
   * Compare two pools
   */
  comparePoolPerformance(poolId1: string, poolId2: string): PoolComparison {
    const metrics1 = this.poolMetrics.get(poolId1);
    const metrics2 = this.poolMetrics.get(poolId2);

    if (!metrics1 || !metrics2) {
      throw new Error('One or both pools not found');
    }

    return {
      poolId1,
      poolId2,
      poolName1: metrics1.poolName,
      poolName2: metrics2.poolName,
      volume1: metrics1.totalVolume,
      volume2: metrics2.totalVolume,
      members1: metrics1.totalMembers,
      members2: metrics2.totalMembers,
      performance1: metrics1.transactionCount,
      performance2: metrics2.transactionCount,
    };
  }

  /**
   * Get all pool statistics
   */
  getAllPoolStatistics() {
    const pools = Array.from(this.poolMetrics.values());
    const totalVolume = pools.reduce((sum, p) => sum + p.totalVolume, 0);
    const totalTransactions = pools.reduce((sum, p) => sum + p.transactionCount, 0);
    const totalMembers = pools.reduce((sum, p) => sum + p.totalMembers, 0);

    return {
      totalPools: pools.length,
      totalVolume,
      totalTransactions,
      totalMembers,
      averagePoolVolume: pools.length > 0 ? totalVolume / pools.length : 0,
      averagePoolTransactions:
        pools.length > 0 ? totalTransactions / pools.length : 0,
    };
  }

  /**
   * Log event
   */
  private logEvent(poolId: string, eventType: string, data: any): void {
    this.eventLogs.push({
      timestamp: new Date().toISOString(),
      poolId,
      eventType,
      data,
    });
  }

  /**
   * Get event logs
   */
  getEventLogs(poolId?: string, limit: number = 100) {
    let logs = this.eventLogs;

    if (poolId) {
      logs = logs.filter((log) => log.poolId === poolId);
    }

    return logs.slice(-limit).reverse();
  }

  /**
   * Save analytics to storage
   */
  private async saveAnalytics(): Promise<void> {
    try {
      const data = {
        poolMetrics: Array.from(this.poolMetrics.entries()),
        memberActivities: Array.from(this.memberActivities.entries()),
        performanceHistory: Array.from(this.performanceHistory.entries()),
        eventLogs: this.eventLogs,
      };

      await AsyncStorage.setItem('poolAnalytics', JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save analytics:', error);
    }
  }

  /**
   * Clear analytics (for testing)
   */
  clearAnalytics(): void {
    this.poolMetrics.clear();
    this.memberActivities.clear();
    this.performanceHistory.clear();
    this.eventLogs = [];
  }
}

export const poolAnalyticsService = new PoolAnalyticsService();
