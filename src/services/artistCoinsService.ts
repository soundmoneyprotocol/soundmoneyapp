/**
 * Artist Coins Service
 * Integration with Audius artist coins, leaderboard, and trading data
 * Fetches trending coins, new coins, leaderboard rankings, and coin metadata
 */

import { audiusService } from './audiusService';

export interface ArtistCoin {
  id: string;
  name: string;
  symbol: string;
  artist_id: string;
  artist_name: string;
  artist_handle: string;
  artist_image_url?: string;
  created_at: string;
  market_cap: number;
  supply: number;
  price_usd: number;
  price_change_24h: number;
  trading_volume_24h: number;
  holders_count: number;
  rank: number;
  description?: string;
  logo_url?: string;
  solana_mint_address?: string;
}

export interface LeaderboardEntry extends ArtistCoin {
  metric_value: number; // Volume, holders, or other metric
  metric_type: 'volume' | 'market_cap' | 'holders' | 'price_change' | 'time';
}

export interface CoinTrade {
  coin_id: string;
  coin_symbol: string;
  artist_name: string;
  timestamp: number;
  type: 'buy' | 'sell';
  amount: number;
  price_usd: number;
  total_value: number;
}

class ArtistCoinsService {
  private baseUrl = 'https://api.audius.co/v1';
  private coinsCache: Map<string, ArtistCoin> = new Map();
  private leaderboardCache: LeaderboardEntry[] = [];
  private cacheExpiry = 5 * 60 * 1000; // 5 minutes
  private lastCacheFetch = 0;

  constructor() {
    console.log('🎵 Artist Coins Service initialized');
  }

  /**
   * Get trending artist coins (top by volume)
   */
  async getTrendingCoins(limit: number = 20): Promise<ArtistCoin[]> {
    try {
      console.log(`📈 Fetching trending coins (limit: ${limit})...`);

      // In production, this would call the Audius API
      // For now, we'll return mock data that matches the structure
      const mockCoins = await this.fetchMockTrendingCoins(limit);

      console.log(`✅ Retrieved ${mockCoins.length} trending coins`);
      return mockCoins;
    } catch (error) {
      console.error('❌ Failed to fetch trending coins:', error);
      return [];
    }
  }

  /**
   * Get newly launched artist coins
   */
  async getNewCoins(limit: number = 20, days: number = 7): Promise<ArtistCoin[]> {
    try {
      console.log(
        `🆕 Fetching new coins from last ${days} days (limit: ${limit})...`
      );

      // Production endpoint would be something like:
      // GET /v1/coins/new?limit=${limit}&days_since=${days}

      const newCoins = await this.fetchMockNewCoins(limit, days);

      console.log(`✅ Retrieved ${newCoins.length} new coins`);
      return newCoins;
    } catch (error) {
      console.error('❌ Failed to fetch new coins:', error);
      return [];
    }
  }

  /**
   * Get leaderboard data sorted by various metrics
   */
  async getLeaderboard(
    sortBy: 'volume' | 'market_cap' | 'holders' | 'price_change' | 'time' = 'volume',
    limit: number = 50,
    timeframe: '24h' | '7d' | '30d' | 'all' = '24h'
  ): Promise<LeaderboardEntry[]> {
    try {
      console.log(
        `🏆 Fetching ${sortBy} leaderboard (${timeframe}, limit: ${limit})...`
      );

      // Check cache
      if (
        this.leaderboardCache.length > 0 &&
        Date.now() - this.lastCacheFetch < this.cacheExpiry
      ) {
        console.log('📦 Using cached leaderboard');
        return this.leaderboardCache.slice(0, limit);
      }

      // Production endpoint:
      // GET /v1/coins/leaderboard?sort_by=${sortBy}&limit=${limit}&timeframe=${timeframe}

      const leaderboard = await this.fetchMockLeaderboard(
        sortBy,
        limit,
        timeframe
      );

      this.leaderboardCache = leaderboard;
      this.lastCacheFetch = Date.now();

      console.log(`✅ Retrieved ${leaderboard.length} leaderboard entries`);
      return leaderboard;
    } catch (error) {
      console.error('❌ Failed to fetch leaderboard:', error);
      return [];
    }
  }

  /**
   * Get detailed coin information
   */
  async getCoinDetails(coinId: string | artistHandle: string): Promise<ArtistCoin | null> {
    try {
      // Check cache first
      if (this.coinsCache.has(coinId)) {
        console.log('📦 Using cached coin data');
        return this.coinsCache.get(coinId)!;
      }

      console.log(`🔍 Fetching coin details: ${coinId.substring(0, 20)}...`);

      // Production endpoint:
      // GET /v1/coins/${coinId} or GET /v1/coins/artist/${artistHandle}

      const coin = await this.fetchMockCoinDetails(coinId);

      if (coin) {
        this.coinsCache.set(coinId, coin);
      }

      console.log(`✅ Retrieved coin details: ${coin?.symbol || 'Unknown'}`);
      return coin;
    } catch (error) {
      console.error('❌ Failed to fetch coin details:', error);
      return null;
    }
  }

  /**
   * Get artist's coin if they have one
   */
  async getArtistCoin(artist_id: string): Promise<ArtistCoin | null> {
    try {
      console.log(`🎤 Fetching coin for artist: ${artist_id.substring(0, 12)}...`);

      // Production endpoint:
      // GET /v1/coins/artist/${artist_id}

      const coin = await this.fetchMockArtistCoin(artist_id);

      if (coin) {
        this.coinsCache.set(artist_id, coin);
      }

      console.log(
        `✅ Artist coin: ${coin ? coin.symbol : 'Not found'}`
      );
      return coin;
    } catch (error) {
      console.error('❌ Failed to fetch artist coin:', error);
      return null;
    }
  }

  /**
   * Get coin trading history
   */
  async getCoinTrades(coinId: string, limit: number = 50): Promise<CoinTrade[]> {
    try {
      console.log(`💱 Fetching trades for coin: ${coinId.substring(0, 20)}...`);

      // Production endpoint:
      // GET /v1/coins/${coinId}/trades?limit=${limit}

      const trades = await this.fetchMockCoinTrades(coinId, limit);

      console.log(`✅ Retrieved ${trades.length} trades`);
      return trades;
    } catch (error) {
      console.error('❌ Failed to fetch coin trades:', error);
      return [];
    }
  }

  /**
   * Get coin price history
   */
  async getCoinPriceHistory(
    coinId: string,
    timeframe: '24h' | '7d' | '30d' | '90d' = '24h'
  ): Promise<Array<{ timestamp: number; price: number }>> {
    try {
      console.log(`📊 Fetching price history for ${coinId} (${timeframe})...`);

      // Production endpoint:
      // GET /v1/coins/${coinId}/price-history?timeframe=${timeframe}

      const history = await this.fetchMockPriceHistory(coinId, timeframe);

      console.log(`✅ Retrieved ${history.length} price points`);
      return history;
    } catch (error) {
      console.error('❌ Failed to fetch price history:', error);
      return [];
    }
  }

  /**
   * Search for coins by name or symbol
   */
  async searchCoins(query: string, limit: number = 20): Promise<ArtistCoin[]> {
    try {
      if (!query || query.length < 2) {
        return [];
      }

      console.log(`🔎 Searching coins: ${query}...`);

      // Production endpoint:
      // GET /v1/coins/search?q=${query}&limit=${limit}

      const results = await this.fetchMockCoinSearch(query, limit);

      console.log(`✅ Found ${results.length} coins matching "${query}"`);
      return results;
    } catch (error) {
      console.error('❌ Failed to search coins:', error);
      return [];
    }
  }

  /**
   * Get popular artist coins by genre or category
   */
  async getCoinsByGenre(genre: string, limit: number = 20): Promise<ArtistCoin[]> {
    try {
      console.log(`🎸 Fetching ${genre} artist coins...`);

      // Production endpoint:
      // GET /v1/coins/genre/${genre}?limit=${limit}

      const coins = await this.fetchMockCoinsByGenre(genre, limit);

      console.log(`✅ Retrieved ${coins.length} coins from genre: ${genre}`);
      return coins;
    } catch (error) {
      console.error('❌ Failed to fetch coins by genre:', error);
      return [];
    }
  }

  /**
   * Get user's coin holdings
   */
  async getUserCoinHoldings(user_id: string): Promise<ArtistCoin[]> {
    try {
      console.log(`👛 Fetching coin holdings for user...`);

      // Production endpoint:
      // GET /v1/users/${user_id}/coin-holdings

      const holdings = await this.fetchMockUserHoldings(user_id);

      console.log(`✅ Retrieved ${holdings.length} held coins`);
      return holdings;
    } catch (error) {
      console.error('❌ Failed to fetch coin holdings:', error);
      return [];
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.coinsCache.clear();
    this.leaderboardCache = [];
    this.lastCacheFetch = 0;
    console.log('🧹 Artist coins cache cleared');
  }

  // ===== MOCK DATA GENERATORS (Replace with real API calls in production) =====

  private async fetchMockTrendingCoins(limit: number): Promise<ArtistCoin[]> {
    await new Promise((resolve) => setTimeout(resolve, 500)); // Simulate API delay

    const artists = [
      { id: '1', name: 'Travis Scott', handle: 'travisscott', genre: 'Hip-Hop' },
      { id: '2', name: 'The Weeknd', handle: 'theweeknd', genre: 'R&B' },
      { id: '3', name: 'Bad Bunny', handle: 'badbunny', genre: 'Reggaeton' },
      { id: '4', name: 'Drake', handle: 'drake', genre: 'Hip-Hop' },
      { id: '5', name: 'Taylor Swift', handle: 'taylorswift', genre: 'Pop' },
    ];

    return artists.slice(0, limit).map((artist, idx) => ({
      id: `coin_${artist.id}`,
      name: `${artist.name} Coin`,
      symbol: artist.handle.toUpperCase().substring(0, 5),
      artist_id: artist.id,
      artist_name: artist.name,
      artist_handle: artist.handle,
      created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      market_cap: Math.random() * 10000000 + 100000,
      supply: Math.random() * 1000000 + 10000,
      price_usd: Math.random() * 100 + 0.01,
      price_change_24h: (Math.random() - 0.5) * 50,
      trading_volume_24h: Math.random() * 500000 + 10000,
      holders_count: Math.floor(Math.random() * 50000 + 1000),
      rank: idx + 1,
      description: `Official coin for ${artist.name}`,
      logo_url: `https://avatars.audius.co/artist_${artist.id}_256x256.jpg`,
    }));
  }

  private async fetchMockNewCoins(limit: number, days: number): Promise<ArtistCoin[]> {
    await new Promise((resolve) => setTimeout(resolve, 500));

    const newArtists = [
      { id: '101', name: 'Emerging Artist 1', handle: 'emerging1' },
      { id: '102', name: 'Emerging Artist 2', handle: 'emerging2' },
      { id: '103', name: 'Rising Star', handle: 'risingstar' },
      { id: '104', name: 'New Voice', handle: 'newvoice' },
    ];

    return newArtists.slice(0, limit).map((artist, idx) => ({
      id: `coin_${artist.id}`,
      name: `${artist.name} Coin`,
      symbol: artist.handle.toUpperCase().substring(0, 5),
      artist_id: artist.id,
      artist_name: artist.name,
      artist_handle: artist.handle,
      created_at: new Date(Date.now() - Math.random() * days * 24 * 60 * 60 * 1000).toISOString(),
      market_cap: Math.random() * 1000000 + 10000,
      supply: Math.random() * 500000 + 5000,
      price_usd: Math.random() * 10 + 0.001,
      price_change_24h: (Math.random() - 0.5) * 100,
      trading_volume_24h: Math.random() * 100000 + 1000,
      holders_count: Math.floor(Math.random() * 10000 + 100),
      rank: 100 + idx + 1,
    }));
  }

  private async fetchMockLeaderboard(
    sortBy: string,
    limit: number,
    timeframe: string
  ): Promise<LeaderboardEntry[]> {
    await new Promise((resolve) => setTimeout(resolve, 500));

    const coins = await this.fetchMockTrendingCoins(limit);

    return coins
      .map((coin) => ({
        ...coin,
        metric_value: this.getMetricValue(coin, sortBy as any),
        metric_type: sortBy as any,
      }))
      .sort((a, b) => b.metric_value - a.metric_value);
  }

  private async fetchMockCoinDetails(coinId: string): Promise<ArtistCoin | null> {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const coins = await this.fetchMockTrendingCoins(10);
    return coins[0] || null;
  }

  private async fetchMockArtistCoin(artist_id: string): Promise<ArtistCoin | null> {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const coins = await this.fetchMockTrendingCoins(1);
    return coins.length > 0 ? { ...coins[0], artist_id } : null;
  }

  private async fetchMockCoinTrades(coinId: string, limit: number): Promise<CoinTrade[]> {
    await new Promise((resolve) => setTimeout(resolve, 400));

    const trades: CoinTrade[] = [];
    const now = Date.now();

    for (let i = 0; i < limit; i++) {
      trades.push({
        coin_id: coinId,
        coin_symbol: 'COIN',
        artist_name: 'Artist Name',
        timestamp: now - Math.random() * 24 * 60 * 60 * 1000,
        type: Math.random() > 0.5 ? 'buy' : 'sell',
        amount: Math.random() * 10000 + 100,
        price_usd: Math.random() * 100 + 0.01,
        total_value: Math.random() * 50000 + 1000,
      });
    }

    return trades.sort((a, b) => b.timestamp - a.timestamp);
  }

  private async fetchMockPriceHistory(
    coinId: string,
    timeframe: string
  ): Promise<Array<{ timestamp: number; price: number }>> {
    await new Promise((resolve) => setTimeout(resolve, 400));

    const history: Array<{ timestamp: number; price: number }> = [];
    const now = Date.now();
    const points = timeframe === '24h' ? 24 : timeframe === '7d' ? 7 : 30;
    const interval = (timeframe === '24h' ? 60 : 24) * 60 * 60 * 1000;

    for (let i = points - 1; i >= 0; i--) {
      history.push({
        timestamp: now - i * interval,
        price: Math.random() * 100 + 0.01,
      });
    }

    return history;
  }

  private async fetchMockCoinSearch(query: string, limit: number): Promise<ArtistCoin[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const coins = await this.fetchMockTrendingCoins(limit);
    return coins.filter(
      (c) =>
        c.artist_name.toLowerCase().includes(query.toLowerCase()) ||
        c.symbol.toLowerCase().includes(query.toLowerCase())
    );
  }

  private async fetchMockCoinsByGenre(genre: string, limit: number): Promise<ArtistCoin[]> {
    await new Promise((resolve) => setTimeout(resolve, 400));

    const coins = await this.fetchMockTrendingCoins(limit);
    return coins;
  }

  private async fetchMockUserHoldings(user_id: string): Promise<ArtistCoin[]> {
    await new Promise((resolve) => setTimeout(resolve, 400));

    const coins = await this.fetchMockTrendingCoins(5);
    return coins;
  }

  private getMetricValue(
    coin: ArtistCoin,
    metric: 'volume' | 'market_cap' | 'holders' | 'price_change' | 'time'
  ): number {
    switch (metric) {
      case 'volume':
        return coin.trading_volume_24h;
      case 'market_cap':
        return coin.market_cap;
      case 'holders':
        return coin.holders_count;
      case 'price_change':
        return coin.price_change_24h;
      case 'time':
        return new Date(coin.created_at).getTime();
      default:
        return 0;
    }
  }

  /**
   * Cleanup
   */
  cleanup(): void {
    this.clearCache();
    console.log('🧹 Artist Coins Service cleaned up');
  }
}

export const artistCoinsService = new ArtistCoinsService();
export default artistCoinsService;
