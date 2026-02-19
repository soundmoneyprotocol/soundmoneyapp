import axios, { AxiosResponse } from 'axios';

// CoinGecko API base URL
const COINGECKO_BASE_URL = 'https://api.coingecko.com/api/v3';

// Rate limiting: CoinGecko free tier allows 5-50 calls/minute
const RATE_LIMIT_DELAY = 1200; // 1.2 seconds between calls

interface CoinGeckoPrice {
  [key: string]: {
    usd: number;
    usd_24h_change: number;
    usd_market_cap?: number;
    usd_24h_vol?: number;
    last_updated_at: number;
  };
}

interface CoinGeckoMarketData {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  fully_diluted_valuation?: number;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  price_change_24h: number;
  price_change_percentage_24h: number;
  market_cap_change_24h: number;
  market_cap_change_percentage_24h: number;
  circulating_supply: number;
  total_supply?: number;
  max_supply?: number;
  ath: number;
  ath_change_percentage: number;
  ath_date: string;
  atl: number;
  atl_change_percentage: number;
  atl_date: string;
  last_updated: string;
}

interface CoinGeckoHistoricalData {
  prices: [number, number][];
  market_caps: [number, number][];
  total_volumes: [number, number][];
}

interface TrendingCoin {
  id: string;
  name: string;
  symbol: string;
  market_cap_rank: number;
  thumb: string;
  small: string;
  large: string;
  slug: string;
  price_btc: number;
  score: number;
}

interface GlobalMarketData {
  active_cryptocurrencies: number;
  upcoming_icos: number;
  ongoing_icos: number;
  ended_icos: number;
  markets: number;
  total_market_cap: { [key: string]: number };
  total_volume: { [key: string]: number };
  market_cap_percentage: { [key: string]: number };
  market_cap_change_percentage_24h_usd: number;
  updated_at: number;
}

class MarketDataService {
  private static instance: MarketDataService;
  private lastCallTime: number = 0;

  static getInstance(): MarketDataService {
    if (!MarketDataService.instance) {
      MarketDataService.instance = new MarketDataService();
    }
    return MarketDataService.instance;
  }

  private async rateLimitedRequest<T>(url: string): Promise<AxiosResponse<T>> {
    const now = Date.now();
    const timeSinceLastCall = now - this.lastCallTime;

    if (timeSinceLastCall < RATE_LIMIT_DELAY) {
      await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_DELAY - timeSinceLastCall));
    }

    this.lastCallTime = Date.now();

    try {
      const response = await axios.get<T>(url, {
        timeout: 10000,
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'SoundMoney-App/1.0'
        }
      });
      return response;
    } catch (error) {
      console.error('CoinGecko API error:', error);
      throw new Error(`Failed to fetch market data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get simple price data for specific coins
  async getSimplePrice(coinIds: string[], vsCurrencies: string[] = ['usd']): Promise<CoinGeckoPrice> {
    const coins = coinIds.join(',');
    const currencies = vsCurrencies.join(',');
    const url = `${COINGECKO_BASE_URL}/simple/price?ids=${coins}&vs_currencies=${currencies}&include_market_cap=true&include_24hr_vol=true&include_24hr_change=true&include_last_updated_at=true`;

    const response = await this.rateLimitedRequest<CoinGeckoPrice>(url);
    return response.data;
  }

  // Get BEZY token price (assuming it's listed on CoinGecko)
  async getBezyPrice(): Promise<{
    price: number;
    priceChange24h: number;
    marketCap?: number;
    volume24h?: number;
    lastUpdated: number;
  }> {
    try {
      // Replace 'bezy' with actual CoinGecko ID when available
      const data = await this.getSimplePrice(['ethereum', 'solana']); // Fallback to ETH/SOL for now

      // Mock BEZY data based on SOL price for demonstration
      const solData = data.solana;
      if (!solData) {
        throw new Error('Unable to fetch reference price data');
      }

      // Mock BEZY price calculation (replace with actual when listed)
      const mockBezyPrice = solData.usd * 0.001; // Mock: BEZY = 0.1% of SOL price

      return {
        price: mockBezyPrice,
        priceChange24h: solData.usd_24h_change || 0,
        marketCap: solData.usd_market_cap ? solData.usd_market_cap * 0.0001 : undefined,
        volume24h: solData.usd_24h_vol ? solData.usd_24h_vol * 0.01 : undefined,
        lastUpdated: solData.last_updated_at
      };
    } catch (error) {
      console.error('Error fetching BEZY price:', error);
      // Return mock data if API fails
      return {
        price: 0.12,
        priceChange24h: 2.5,
        marketCap: 1250000,
        volume24h: 85000,
        lastUpdated: Date.now() / 1000
      };
    }
  }

  // Get detailed market data for specific coins
  async getCoinsMarketData(
    coinIds: string[] = [],
    vsCurrency: string = 'usd',
    perPage: number = 100,
    page: number = 1
  ): Promise<CoinGeckoMarketData[]> {
    let url = `${COINGECKO_BASE_URL}/coins/markets?vs_currency=${vsCurrency}&order=market_cap_desc&per_page=${perPage}&page=${page}&sparkline=false&price_change_percentage=24h`;

    if (coinIds.length > 0) {
      url += `&ids=${coinIds.join(',')}`;
    }

    const response = await this.rateLimitedRequest<CoinGeckoMarketData[]>(url);
    return response.data;
  }

  // Get historical data for a specific coin
  async getHistoricalData(
    coinId: string,
    vsCurrency: string = 'usd',
    days: number = 7
  ): Promise<CoinGeckoHistoricalData> {
    const url = `${COINGECKO_BASE_URL}/coins/${coinId}/market_chart?vs_currency=${vsCurrency}&days=${days}`;

    const response = await this.rateLimitedRequest<CoinGeckoHistoricalData>(url);
    return response.data;
  }

  // Get trending coins
  async getTrendingCoins(): Promise<TrendingCoin[]> {
    const url = `${COINGECKO_BASE_URL}/search/trending`;

    const response = await this.rateLimitedRequest<{ coins: { item: TrendingCoin }[] }>(url);
    return response.data.coins.map(coin => coin.item);
  }

  // Get global cryptocurrency market data
  async getGlobalMarketData(): Promise<GlobalMarketData> {
    const url = `${COINGECKO_BASE_URL}/global`;

    const response = await this.rateLimitedRequest<{ data: GlobalMarketData }>(url);
    return response.data.data;
  }

  // Get top cryptocurrencies by market cap
  async getTopCoins(limit: number = 10): Promise<CoinGeckoMarketData[]> {
    return this.getCoinsMarketData([], 'usd', limit, 1);
  }

  // Search for coins
  async searchCoins(query: string): Promise<{
    coins: Array<{
      id: string;
      name: string;
      symbol: string;
      market_cap_rank: number;
      thumb: string;
      large: string;
    }>;
  }> {
    const url = `${COINGECKO_BASE_URL}/search?query=${encodeURIComponent(query)}`;

    const response = await this.rateLimitedRequest<{
      coins: Array<{
        id: string;
        name: string;
        symbol: string;
        market_cap_rank: number;
        thumb: string;
        large: string;
      }>;
    }>(url);

    return response.data;
  }

  // Get DeFi protocols data
  async getDefiProtocols(): Promise<Array<{
    id: string;
    name: string;
    symbol: string;
    current_price: number;
    price_change_percentage_24h: number;
    market_cap: number;
  }>> {
    const defiCoins = [
      'uniswap', 'chainlink', 'aave', 'maker', 'compound-governance-token',
      'yearn-finance', 'curve-dao-token', 'synthetix-network-token', '1inch',
      'the-graph', 'pancakeswap-token', 'sushiswap'
    ];

    const data = await this.getCoinsMarketData(defiCoins);
    return data.map(coin => ({
      id: coin.id,
      name: coin.name,
      symbol: coin.symbol,
      current_price: coin.current_price,
      price_change_percentage_24h: coin.price_change_percentage_24h,
      market_cap: coin.market_cap
    }));
  }

  // Get market data for music/creator economy tokens
  async getMusicCreatorTokens(): Promise<CoinGeckoMarketData[]> {
    const musicTokens = [
      'audius', 'livepeer', 'theta-token', 'basic-attention-token',
      'enjincoin', 'chiliz', 'flow', 'immutable-x'
    ];

    return this.getCoinsMarketData(musicTokens);
  }

  // Get formatted market summary for dashboard
  async getMarketSummary(): Promise<{
    totalMarketCap: number;
    totalVolume: number;
    marketCapChange24h: number;
    dominance: { [key: string]: number };
    trending: TrendingCoin[];
    topCoins: Array<{
      symbol: string;
      name: string;
      price: number;
      change24h: number;
    }>;
  }> {
    try {
      const [globalData, trendingData, topCoins] = await Promise.all([
        this.getGlobalMarketData(),
        this.getTrendingCoins(),
        this.getTopCoins(5)
      ]);

      return {
        totalMarketCap: globalData.total_market_cap.usd,
        totalVolume: globalData.total_volume.usd,
        marketCapChange24h: globalData.market_cap_change_percentage_24h_usd,
        dominance: globalData.market_cap_percentage,
        trending: trendingData.slice(0, 5),
        topCoins: topCoins.map(coin => ({
          symbol: coin.symbol.toUpperCase(),
          name: coin.name,
          price: coin.current_price,
          change24h: coin.price_change_percentage_24h
        }))
      };
    } catch (error) {
      console.error('Error fetching market summary:', error);
      throw error;
    }
  }
}

export default MarketDataService.getInstance();