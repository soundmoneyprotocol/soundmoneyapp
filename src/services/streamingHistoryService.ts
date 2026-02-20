/**
 * Streaming History Service
 * Tracks and stores BZY streaming payments for music and live events
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface StreamRecord {
  id: string;
  userId: string;
  type: 'music' | 'live_event'; // Type of stream
  contentId: string; // Track ID or Event ID
  contentTitle: string; // Track title or Event name
  artist: string; // Artist or creator name
  amount: string; // BZY amount streamed
  flowRate: string; // BZY per second
  duration: number; // Duration in seconds
  startTime: string; // ISO timestamp
  endTime: string; // ISO timestamp
  recipient: string; // Artist/Creator wallet address
  status: 'completed' | 'cancelled'; // Stream status
}

export interface StreamingStats {
  totalBZYStreamed: string;
  totalStreamingTime: number; // in seconds
  totalStreams: number;
  averageStreamAmount: string;
}

class StreamingHistoryService {
  private readonly STORAGE_KEY = 'streaming_history';
  private readonly STATS_KEY = 'streaming_stats';
  private streamRecords: Map<string, StreamRecord> = new Map();
  private streamingStats: Map<string, StreamingStats> = new Map();
  private initializePromise: Promise<void>;
  private isReady = false;

  constructor() {
    this.initializePromise = this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      console.log('📊 Streaming History Service - Starting initialization...');
      await this.loadStreamRecords();
      await this.loadStreamingStats();
      this.isReady = true;
      console.log('📊 Streaming History Service - Initialization complete');
    } catch (error) {
      console.error('Failed to initialize streaming history:', error);
      this.isReady = false;
    }
  }

  /**
   * Ensure service is ready before operating
   */
  private async ensureReady(): Promise<void> {
    if (!this.isReady) {
      console.log('📊 Streaming History Service - Waiting for initialization...');
      await this.initializePromise;
    }
  }

  /**
   * Record a completed stream
   */
  async recordStream(
    userId: string,
    type: 'music' | 'live_event',
    contentId: string,
    contentTitle: string,
    artist: string,
    amount: string,
    flowRate: string,
    duration: number,
    recipient: string
  ): Promise<void> {
    try {
      await this.ensureReady();

      const streamId = `stream_${userId}_${Date.now()}`;
      const now = new Date();
      const endTime = new Date(now.getTime() + duration * 1000);

      const record: StreamRecord = {
        id: streamId,
        userId,
        type,
        contentId,
        contentTitle,
        artist,
        amount,
        flowRate,
        duration,
        startTime: now.toISOString(),
        endTime: endTime.toISOString(),
        recipient,
        status: 'completed',
      };

      this.streamRecords.set(streamId, record);
      await this.saveStreamRecords();
      await this.updateStreamingStats(userId, amount, duration);

      console.log(`✅ Stream recorded: ${contentTitle} - ${amount} BZY`);
    } catch (error) {
      console.error('Failed to record stream:', error);
      throw error;
    }
  }

  /**
   * Get all streams for a user
   */
  async getUserStreams(userId: string): Promise<StreamRecord[]> {
    try {
      await this.ensureReady();

      const userStreams = Array.from(this.streamRecords.values()).filter(
        record => record.userId === userId
      );

      const sorted = userStreams.sort(
        (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
      );

      console.log(`📂 Retrieved ${sorted.length} streams for user ${userId}`);
      return sorted;
    } catch (error) {
      console.error('Failed to get user streams:', error);
      return [];
    }
  }

  /**
   * Get streams filtered by type
   */
  async getUserStreamsByType(
    userId: string,
    type: 'music' | 'live_event'
  ): Promise<StreamRecord[]> {
    try {
      await this.ensureReady();

      const userStreams = await this.getUserStreams(userId);
      return userStreams.filter(stream => stream.type === type);
    } catch (error) {
      console.error('Failed to get user streams by type:', error);
      return [];
    }
  }

  /**
   * Get streaming statistics for a user
   */
  async getUserStreamingStats(userId: string): Promise<StreamingStats | null> {
    try {
      await this.ensureReady();

      return this.streamingStats.get(userId) || null;
    } catch (error) {
      console.error('Failed to get user streaming stats:', error);
      return null;
    }
  }

  /**
   * Get total BZY spent streaming
   */
  async getTotalBZYStreamed(userId: string): Promise<string> {
    try {
      await this.ensureReady();

      const stats = await this.getUserStreamingStats(userId);
      return stats?.totalBZYStreamed || '0';
    } catch (error) {
      console.error('Failed to get total BZY streamed:', error);
      return '0';
    }
  }

  /**
   * Get streaming history for dashboard
   */
  async getDashboardStats(userId: string): Promise<{
    totalBZY: string;
    totalStreams: number;
    totalMinutes: number;
    recentStreams: StreamRecord[];
  }> {
    try {
      await this.ensureReady();

      const stats = await this.getUserStreamingStats(userId);
      const recentStreams = (await this.getUserStreams(userId)).slice(0, 5);

      return {
        totalBZY: stats?.totalBZYStreamed || '0',
        totalStreams: stats?.totalStreams || 0,
        totalMinutes: Math.floor((stats?.totalStreamingTime || 0) / 60),
        recentStreams,
      };
    } catch (error) {
      console.error('Failed to get dashboard stats:', error);
      return {
        totalBZY: '0',
        totalStreams: 0,
        totalMinutes: 0,
        recentStreams: [],
      };
    }
  }

  /**
   * Update streaming statistics
   */
  private async updateStreamingStats(
    userId: string,
    amount: string,
    duration: number
  ): Promise<void> {
    try {
      const currentStats = this.streamingStats.get(userId) || {
        totalBZYStreamed: '0',
        totalStreamingTime: 0,
        totalStreams: 0,
        averageStreamAmount: '0',
      };

      const newTotal = (parseFloat(currentStats.totalBZYStreamed) + parseFloat(amount)).toFixed(6);
      const newStreamingTime = currentStats.totalStreamingTime + duration;
      const newStreamCount = currentStats.totalStreams + 1;
      const newAverage = (parseFloat(newTotal) / newStreamCount).toFixed(6);

      const updatedStats: StreamingStats = {
        totalBZYStreamed: newTotal,
        totalStreamingTime: newStreamingTime,
        totalStreams: newStreamCount,
        averageStreamAmount: newAverage,
      };

      this.streamingStats.set(userId, updatedStats);
      await this.saveStreamingStats();

      console.log(`📊 Stats updated for ${userId}: ${newTotal} BZY total, ${newStreamCount} streams`);
    } catch (error) {
      console.error('Failed to update streaming stats:', error);
    }
  }

  /**
   * Clear all streaming history (for testing)
   */
  async clearHistory(userId: string): Promise<void> {
    try {
      await this.ensureReady();

      const remainingRecords = Array.from(this.streamRecords.values()).filter(
        record => record.userId !== userId
      );

      this.streamRecords.clear();
      remainingRecords.forEach(record => this.streamRecords.set(record.id, record));

      this.streamingStats.delete(userId);

      await this.saveStreamRecords();
      await this.saveStreamingStats();

      console.log(`🗑️ Streaming history cleared for ${userId}`);
    } catch (error) {
      console.error('Failed to clear history:', error);
    }
  }

  /**
   * Storage Methods
   */
  private async loadStreamRecords(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const records: StreamRecord[] = JSON.parse(stored);
        this.streamRecords.clear();
        records.forEach(record => this.streamRecords.set(record.id, record));
        console.log(`📂 Loaded ${records.length} stream records from storage`);
      } else {
        console.log('📂 No stream records found in storage');
      }
    } catch (error) {
      console.error('Failed to load stream records:', error);
    }
  }

  private async saveStreamRecords(): Promise<void> {
    try {
      const records = Array.from(this.streamRecords.values());
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(records));
      console.log(`💾 Saved ${records.length} stream records to storage`);
    } catch (error) {
      console.error('Failed to save stream records:', error);
    }
  }

  private async loadStreamingStats(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.STATS_KEY);
      if (stored) {
        const stats: Record<string, StreamingStats> = JSON.parse(stored);
        this.streamingStats.clear();
        Object.entries(stats).forEach(([userId, stat]) => {
          this.streamingStats.set(userId, stat);
        });
        console.log(`📊 Loaded streaming stats for ${Object.keys(stats).length} users`);
      } else {
        console.log('📊 No streaming stats found in storage');
      }
    } catch (error) {
      console.error('Failed to load streaming stats:', error);
    }
  }

  private async saveStreamingStats(): Promise<void> {
    try {
      const stats: Record<string, StreamingStats> = {};
      this.streamingStats.forEach((stat, userId) => {
        stats[userId] = stat;
      });
      await AsyncStorage.setItem(this.STATS_KEY, JSON.stringify(stats));
      console.log(`💾 Saved streaming stats for ${Object.keys(stats).length} users`);
    } catch (error) {
      console.error('Failed to save streaming stats:', error);
    }
  }
}

export const streamingHistoryService = new StreamingHistoryService();
