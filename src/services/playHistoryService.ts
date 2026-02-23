import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PlaySession {
  id: string;
  trackId: string;
  trackTitle: string;
  artist: string;
  startTime: number; // timestamp
  endTime?: number; // timestamp
  duration: number; // in seconds
  earningsInBZY: number;
  earningsInUSD: number;
  completionPercentage: number; // 0-100
}

export interface PlayStats {
  totalTracks: number;
  totalPlayTime: number; // in seconds
  totalEarnings: number; // in BZY
  averagePlayDuration: number;
  topTracksToday: PlaySession[];
  recentPlays: PlaySession[];
}

const STORAGE_KEY = 'soundmoney_play_history';
const BZY_PER_SECOND = 0.01; // $0.01 per second as mentioned in the app
const USD_BZY_RATE = 0.50; // 1 BZY = $0.50 (can be adjusted)

class PlayHistoryService {
  /**
   * Start tracking a song play
   */
  static async startPlaySession(
    trackId: string,
    trackTitle: string,
    artist: string,
    durationInSeconds: number
  ): Promise<PlaySession> {
    const sessionId = `${trackId}_${Date.now()}`;
    const startTime = Date.now();

    const session: PlaySession = {
      id: sessionId,
      trackId,
      trackTitle,
      artist,
      startTime,
      duration: durationInSeconds,
      earningsInBZY: 0,
      earningsInUSD: 0,
      completionPercentage: 0,
    };

    return session;
  }

  /**
   * End a play session and log it
   */
  static async endPlaySession(
    session: PlaySession,
    actualPlayDurationInSeconds: number
  ): Promise<PlaySession> {
    const endTime = Date.now();
    const completionPercentage = Math.min(
      100,
      Math.round((actualPlayDurationInSeconds / session.duration) * 100)
    );

    // Calculate earnings: $0.01 per second
    const earningsInUSD = actualPlayDurationInSeconds * BZY_PER_SECOND;
    const earningsInBZY = earningsInUSD / USD_BZY_RATE;

    const completedSession: PlaySession = {
      ...session,
      endTime,
      duration: actualPlayDurationInSeconds,
      completionPercentage,
      earningsInUSD,
      earningsInBZY: Math.round(earningsInBZY * 100) / 100, // Round to 2 decimals
    };

    // Save to storage
    await this.logPlaySession(completedSession);

    return completedSession;
  }

  /**
   * Log a completed play session
   */
  private static async logPlaySession(session: PlaySession): Promise<void> {
    try {
      const history = await this.getPlayHistory();
      history.push(session);

      // Keep only last 1000 plays to avoid storage issues
      if (history.length > 1000) {
        history.shift();
      }

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(history));
      console.log('📝 Play session logged:', session.trackTitle);
    } catch (error) {
      console.error('❌ Error logging play session:', error);
    }
  }

  /**
   * Get all play history
   */
  static async getPlayHistory(): Promise<PlaySession[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('❌ Error retrieving play history:', error);
      return [];
    }
  }

  /**
   * Get play statistics
   */
  static async getPlayStats(): Promise<PlayStats> {
    try {
      const history = await this.getPlayHistory();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayTime = today.getTime();

      const totalTracks = history.length;
      const totalPlayTime = history.reduce((sum, play) => sum + play.duration, 0);
      const totalEarnings = Math.round(
        history.reduce((sum, play) => sum + play.earningsInBZY, 0) * 100
      ) / 100;
      const averagePlayDuration = totalTracks > 0 ? Math.round(totalPlayTime / totalTracks) : 0;

      // Get today's plays
      const todayPlays = history.filter(play => play.startTime >= todayTime);

      // Sort by play time descending for top tracks
      const topTracksToday = [...todayPlays]
        .sort((a, b) => b.earningsInBZY - a.earningsInBZY)
        .slice(0, 5);

      // Get recent plays (last 10)
      const recentPlays = [...history].reverse().slice(0, 10);

      return {
        totalTracks,
        totalPlayTime,
        totalEarnings,
        averagePlayDuration,
        topTracksToday,
        recentPlays,
      };
    } catch (error) {
      console.error('❌ Error calculating play stats:', error);
      return {
        totalTracks: 0,
        totalPlayTime: 0,
        totalEarnings: 0,
        averagePlayDuration: 0,
        topTracksToday: [],
        recentPlays: [],
      };
    }
  }

  /**
   * Get today's earnings
   */
  static async getTodayEarnings(): Promise<number> {
    try {
      const history = await this.getPlayHistory();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayTime = today.getTime();

      const todayEarnings = history
        .filter(play => play.startTime >= todayTime)
        .reduce((sum, play) => sum + play.earningsInBZY, 0);

      return Math.round(todayEarnings * 100) / 100;
    } catch (error) {
      console.error('❌ Error calculating today earnings:', error);
      return 0;
    }
  }

  /**
   * Get earnings for a specific period
   */
  static async getEarningsByPeriod(days: number): Promise<number> {
    try {
      const history = await this.getPlayHistory();
      const periodStart = Date.now() - days * 24 * 60 * 60 * 1000;

      const periodEarnings = history
        .filter(play => play.startTime >= periodStart)
        .reduce((sum, play) => sum + play.earningsInBZY, 0);

      return Math.round(periodEarnings * 100) / 100;
    } catch (error) {
      console.error('❌ Error calculating period earnings:', error);
      return 0;
    }
  }

  /**
   * Clear play history (for testing/reset)
   */
  static async clearHistory(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      console.log('🗑️ Play history cleared');
    } catch (error) {
      console.error('❌ Error clearing history:', error);
    }
  }

  /**
   * Format duration to readable string
   */
  static formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  }
}

export { PlayHistoryService };
