import axios, { AxiosResponse } from 'axios';

// CoinMarketCap API base URL
const CMC_BASE_URL = 'https://pro-api.coinmarketcap.com/v1';
const CMC_SANDBOX_BASE_URL = 'https://sandbox-api.coinmarketcap.com/v1';

// Rate limiting: CoinMarketCap Basic plan allows 333 calls/day (roughly 1 call every 4 minutes)
const RATE_LIMIT_DELAY = 240000; // 4 minutes between calls for safety

interface CMCQuote {
  price: number;
  volume_24h: number;
  volume_change_24h: number;
  percent_change_1h: number;
  percent_change_24h: number;
  percent_change_7d: number;
  percent_change_30d: number;
  percent_change_60d: number;
  percent_change_90d: number;
  market_cap: number;
  market_cap_dominance: number;
  fully_diluted_market_cap: number;
  tvl: number | null;
  last_updated: string;
}

interface CMCCryptocurrency {
  id: number;
  name: string;
  symbol: string;
  slug: string;
  num_market_pairs: number;
  date_added: string;
  tags: string[];
  max_supply: number | null;
  circulating_supply: number;
  total_supply: number;
  platform: any;
  is_active: number;
  cmc_rank: number;
  is_fiat: number;
  self_reported_circulating_supply: number | null;
  self_reported_market_cap: number | null;
  tvl_ratio: number | null;
  last_updated: string;
  quote: {
    USD: CMCQuote;
  };
}

interface CMCListingsResponse {
  status: {
    timestamp: string;
    error_code: number;
    error_message: string | null;
    elapsed: number;
    credit_count: number;
    notice: string | null;
  };
  data: CMCCryptocurrency[];
}

interface CMCQuotesResponse {
  status: {
    timestamp: string;
    error_code: number;
    error_message: string | null;
    elapsed: number;
    credit_count: number;
    notice: string | null;
  };
  data: {
    [key: string]: CMCCryptocurrency;
  };
}

interface CMCGlobalMetrics {
  active_cryptocurrencies: number;
  total_cryptocurrencies: number;
  active_market_pairs: number;
  active_exchanges: number;
  total_exchanges: number;
  eth_dominance: number;
  btc_dominance: number;
  eth_dominance_yesterday: number;
  btc_dominance_yesterday: number;
  eth_dominance_24h_percentage_change: number;
  btc_dominance_24h_percentage_change: number;
  defi_volume_24h: number;
  defi_volume_24h_reported: number;
  defi_market_cap: number;
  defi_24h_percentage_change: number;
  stablecoin_volume_24h: number;
  stablecoin_volume_24h_reported: number;
  stablecoin_market_cap: number;
  stablecoin_24h_percentage_change: number;
  derivatives_volume_24h: number;
  derivatives_volume_24h_reported: number;
  derivatives_24h_percentage_change: number;
  quote: {
    USD: {
      total_market_cap: number;
      total_volume_24h: number;
      total_volume_24h_reported: number;
      altcoin_volume_24h: number;
      altcoin_volume_24h_reported: number;
      altcoin_market_cap: number;
      defi_volume_24h: number;
      defi_volume_24h_reported: number;
      defi_24h_percentage_change: number;
      defi_market_cap: number;
      stablecoin_volume_24h: number;
      stablecoin_volume_24h_reported: number;
      stablecoin_24h_percentage_change: number;
      stablecoin_market_cap: number;
      derivatives_volume_24h: number;
      derivatives_volume_24h_reported: number;
      derivatives_24h_percentage_change: number;
      total_market_cap_yesterday: number;
      total_volume_24h_yesterday: number;
      total_market_cap_yesterday_percentage_change: number;
      total_volume_24h_yesterday_percentage_change: number;
      last_updated: string;
    };
  };
}

interface CMCGlobalResponse {
  status: {
    timestamp: string;
    error_code: number;
    error_message: string | null;
    elapsed: number;
    credit_count: number;
    notice: string | null;
  };
  data: CMCGlobalMetrics;
}

class CoinMarketCapService {
  private static instance: CoinMarketCapService;
  private lastCallTime: number = 0;
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.COINMARKETCAP_API_KEY || '';
    // Use sandbox for development/testing if no API key provided
    this.baseUrl = this.apiKey ? CMC_BASE_URL : CMC_SANDBOX_BASE_URL;

    if (!this.apiKey && this.baseUrl === CMC_BASE_URL) {
      console.warn('⚠️ CoinMarketCap: No API key found, using mock data');
    }
  }

  static getInstance(): CoinMarketCapService {
    if (!CoinMarketCapService.instance) {
      CoinMarketCapService.instance = new CoinMarketCapService();
    }
    return CoinMarketCapService.instance;
  }

  private async rateLimitedRequest<T>(url: string, params: any = {}): Promise<AxiosResponse<T>> {
    const now = Date.now();
    const timeSinceLastCall = now - this.lastCallTime;

    if (timeSinceLastCall < RATE_LIMIT_DELAY) {
      await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_DELAY - timeSinceLastCall));
    }

    this.lastCallTime = Date.now();

    try {
      const headers: any = {
        'Accept': 'application/json',
        'Accept-Encoding': 'deflate, gzip',
      };

      if (this.apiKey) {
        headers['X-CMC_PRO_API_KEY'] = this.apiKey;
      }

      const response = await axios.get<T>(url, {
        timeout: 15000,
        headers,
        params
      });

      return response;
    } catch (error) {
      console.error('CoinMarketCap API error:', error);
      throw new Error(`Failed to fetch CoinMarketCap data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get cryptocurrency quotes by symbol or ID
  async getQuotes(symbols?: string[], ids?: number[]): Promise<CMCQuotesResponse['data']> {
    try {
      const params: any = {
        convert: 'USD'
      };

      if (symbols && symbols.length > 0) {
        params.symbol = symbols.join(',');
      } else if (ids && ids.length > 0) {
        params.id = ids.join(',');
      } else {
        // Default to popular cryptocurrencies
        params.symbol = 'BTC,ETH,SOL,ADA,DOT';
      }

      const url = `${this.baseUrl}/cryptocurrency/quotes/latest`;
      const response = await this.rateLimitedRequest<CMCQuotesResponse>(url, params);

      return response.data.data;
    } catch (error) {
      console.error('Error fetching CMC quotes:', error);
      // Return mock data if API fails
      return this.getMockQuotesData();
    }
  }

  // Get top cryptocurrencies by market cap
  async getListings(start: number = 1, limit: number = 100): Promise<CMCCryptocurrency[]> {
    try {
      const params = {
        start,
        limit,
        convert: 'USD',
        sort: 'market_cap',
        sort_dir: 'desc',
        cryptocurrency_type: 'all',
        tag: 'all'
      };

      const url = `${this.baseUrl}/cryptocurrency/listings/latest`;
      const response = await this.rateLimitedRequest<CMCListingsResponse>(url, params);

      return response.data.data;
    } catch (error) {
      console.error('Error fetching CMC listings:', error);
      // Return mock data if API fails
      return this.getMockListingsData();
    }
  }

  // Get BEZY token data (mock implementation since BEZY isn't listed on CMC yet)
  async getBezyData(): Promise<{
    price: number;
    priceChange24h: number;
    marketCap?: number;
    volume24h?: number;
    lastUpdated: string;
  }> {
    try {
      // Try to get reference data from major cryptocurrencies for BEZY calculation
      const quotes = await this.getQuotes(['SOL', 'ETH']);
      const solData = quotes['SOL'];

      if (solData) {
        // Mock BEZY price calculation based on SOL (replace with actual when listed)
        const mockBezyPrice = solData.quote.USD.price * 0.001; // Mock: BEZY = 0.1% of SOL price

        return {
          price: mockBezyPrice,
          priceChange24h: solData.quote.USD.percent_change_24h,
          marketCap: solData.quote.USD.market_cap * 0.0001, // Mock market cap
          volume24h: solData.quote.USD.volume_24h * 0.01, // Mock volume
          lastUpdated: solData.quote.USD.last_updated
        };
      }
    } catch (error) {
      console.error('Error calculating BEZY data from CMC:', error);
    }

    // Fallback mock data
    return {
      price: 0.125,
      priceChange24h: 3.2,
      marketCap: 1500000,
      volume24h: 95000,
      lastUpdated: new Date().toISOString()
    };
  }

  // Get global cryptocurrency market metrics
  async getGlobalMetrics(): Promise<CMCGlobalMetrics> {
    try {
      const params = {
        convert: 'USD'
      };

      const url = `${this.baseUrl}/global-metrics/quotes/latest`;
      const response = await this.rateLimitedRequest<CMCGlobalResponse>(url, params);

      return response.data.data;
    } catch (error) {
      console.error('Error fetching CMC global metrics:', error);
      // Return mock data if API fails
      return this.getMockGlobalMetrics();
    }
  }

  // Get trending cryptocurrencies (using top gainers as a proxy)
  async getTrending(): Promise<CMCCryptocurrency[]> {
    try {
      const params = {
        start: 1,
        limit: 10,
        convert: 'USD',
        sort: 'percent_change_24h',
        sort_dir: 'desc',
        cryptocurrency_type: 'all',
        tag: 'all'
      };

      const url = `${this.baseUrl}/cryptocurrency/listings/latest`;
      const response = await this.rateLimitedRequest<CMCListingsResponse>(url, params);

      return response.data.data.slice(0, 10);
    } catch (error) {
      console.error('Error fetching CMC trending:', error);
      // Return mock data if API fails
      return this.getMockListingsData().slice(0, 10);
    }
  }

  // Get DeFi tokens
  async getDefiTokens(): Promise<CMCCryptocurrency[]> {
    try {
      const symbols = ['UNI', 'LINK', 'AAVE', 'MKR', 'COMP', 'YFI', 'CRV', 'SNX', '1INCH', 'GRT'];
      const quotes = await this.getQuotes(symbols);

      return Object.values(quotes);
    } catch (error) {
      console.error('Error fetching CMC DeFi tokens:', error);
      return [];
    }
  }

  // Get music/entertainment tokens
  async getMusicTokens(): Promise<CMCCryptocurrency[]> {
    try {
      const symbols = ['AUD', 'LPT', 'THETA', 'BAT', 'ENJ', 'CHZ'];
      const quotes = await this.getQuotes(symbols);

      return Object.values(quotes);
    } catch (error) {
      console.error('Error fetching CMC music tokens:', error);
      return [];
    }
  }

  // Mock data methods for fallback
  private getMockQuotesData(): CMCQuotesResponse['data'] {
    return {
      'BTC': {
        id: 1,
        name: 'Bitcoin',
        symbol: 'BTC',
        slug: 'bitcoin',
        num_market_pairs: 500,
        date_added: '2013-04-28T00:00:00.000Z',
        tags: ['mineable'],
        max_supply: 21000000,
        circulating_supply: 19500000,
        total_supply: 19500000,
        platform: null,
        is_active: 1,
        cmc_rank: 1,
        is_fiat: 0,
        self_reported_circulating_supply: null,
        self_reported_market_cap: null,
        tvl_ratio: null,
        last_updated: new Date().toISOString(),
        quote: {
          USD: {
            price: 43000,
            volume_24h: 25000000000,
            volume_change_24h: 5.2,
            percent_change_1h: 0.5,
            percent_change_24h: 2.1,
            percent_change_7d: -1.8,
            percent_change_30d: 8.5,
            percent_change_60d: 15.2,
            percent_change_90d: 22.1,
            market_cap: 838500000000,
            market_cap_dominance: 52.1,
            fully_diluted_market_cap: 903000000000,
            tvl: null,
            last_updated: new Date().toISOString()
          }
        }
      }
    };
  }

  private getMockListingsData(): CMCCryptocurrency[] {
    const mockQuotes = this.getMockQuotesData();
    return Object.values(mockQuotes);
  }

  private getMockGlobalMetrics(): CMCGlobalMetrics {
    return {
      active_cryptocurrencies: 8500,
      total_cryptocurrencies: 22000,
      active_market_pairs: 65000,
      active_exchanges: 750,
      total_exchanges: 1200,
      eth_dominance: 18.5,
      btc_dominance: 52.1,
      eth_dominance_yesterday: 18.3,
      btc_dominance_yesterday: 52.3,
      eth_dominance_24h_percentage_change: 1.1,
      btc_dominance_24h_percentage_change: -0.4,
      defi_volume_24h: 3500000000,
      defi_volume_24h_reported: 3500000000,
      defi_market_cap: 85000000000,
      defi_24h_percentage_change: 2.8,
      stablecoin_volume_24h: 45000000000,
      stablecoin_volume_24h_reported: 45000000000,
      stablecoin_market_cap: 150000000000,
      stablecoin_24h_percentage_change: 0.1,
      derivatives_volume_24h: 125000000000,
      derivatives_volume_24h_reported: 125000000000,
      derivatives_24h_percentage_change: 8.5,
      quote: {
        USD: {
          total_market_cap: 1600000000000,
          total_volume_24h: 85000000000,
          total_volume_24h_reported: 85000000000,
          altcoin_volume_24h: 45000000000,
          altcoin_volume_24h_reported: 45000000000,
          altcoin_market_cap: 765000000000,
          defi_volume_24h: 3500000000,
          defi_volume_24h_reported: 3500000000,
          defi_24h_percentage_change: 2.8,
          defi_market_cap: 85000000000,
          stablecoin_volume_24h: 45000000000,
          stablecoin_volume_24h_reported: 45000000000,
          stablecoin_24h_percentage_change: 0.1,
          stablecoin_market_cap: 150000000000,
          derivatives_volume_24h: 125000000000,
          derivatives_volume_24h_reported: 125000000000,
          derivatives_24h_percentage_change: 8.5,
          total_market_cap_yesterday: 1580000000000,
          total_volume_24h_yesterday: 78000000000,
          total_market_cap_yesterday_percentage_change: 1.3,
          total_volume_24h_yesterday_percentage_change: 9.0,
          last_updated: new Date().toISOString()
        }
      }
    };
  }
}

export default CoinMarketCapService.getInstance();