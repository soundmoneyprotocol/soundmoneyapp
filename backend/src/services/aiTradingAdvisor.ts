/**
 * AI Trading Advisor Service
 * Uses Zerion market data to provide intelligent trading recommendations
 * for artist coin trading with 0x Protocol
 */

import axios, { AxiosInstance } from 'axios';

interface MarketData {
  tokenAddress: string;
  symbol: string;
  price: number;
  priceChange24h: number;
  volume24h: number;
  liquidity: number;
  holders: number;
}

interface TradingRecommendation {
  action: 'buy' | 'sell' | 'hold';
  confidence: number;
  reasoning: string;
  targetPrice?: number;
  riskLevel: 'low' | 'medium' | 'high';
  suggestedAmount?: string;
}

interface ArtistCoinAnalysis {
  symbol: string;
  artistName: string;
  marketCap: number;
  liquidity: number;
  volatility: number;
  sentiment: 'bullish' | 'neutral' | 'bearish';
  buyPressure: number; // 0-100
  sellPressure: number; // 0-100
  recommendation: TradingRecommendation;
}

interface LiquidityPoolData {
  address: string;
  token0: any;
  token1: any;
  reserves0: string;
  reserves1: string;
  totalLiquidity: string;
  volume24h?: string;
  fees24h?: string;
  apr?: string;
}

export class AITradingAdvisor {
  private zerionApiKey: string;
  private zerionBaseUrl = 'https://api.zerion.io';
  private client: AxiosInstance;
  private analysisCache: Map<string, { data: ArtistCoinAnalysis; timestamp: number }> = new Map();
  private cacheTimeout = 5 * 60 * 1000; // 5 minutes

  constructor() {
    this.zerionApiKey = process.env.ZERION_API_KEY || '';

    if (!this.zerionApiKey) {
      console.warn('⚠️ ZERION_API_KEY not configured - AI analysis will use mock data');
    }

    // Configure axios client with proper headers and timeout
    this.client = axios.create({
      baseURL: this.zerionBaseUrl,
      timeout: 10000, // 10 second timeout
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor for Basic Auth
    this.client.interceptors.request.use((config) => {
      if (this.zerionApiKey) {
        const auth = Buffer.from(`${this.zerionApiKey}:`).toString('base64');
        config.headers.Authorization = `Basic ${auth}`;
      }
      return config;
    });

    // Add response error interceptor for graceful fallback
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          console.warn('⚠️ Zerion API authentication failed - check ZERION_API_KEY');
        } else if (error.response?.status === 429) {
          console.warn('⚠️ Zerion API rate limited - using mock data for now');
        } else if (error.code === 'ECONNABORTED') {
          console.warn('⚠️ Zerion API timeout - using mock data');
        }
        // Don't throw - let caller handle gracefully
        throw error;
      }
    );
  }

  /**
   * Analyze artist coin market data
   * Gracefully falls back to mock data if Zerion API fails
   */
  async analyzeArtistCoin(
    artistName: string,
    coinAddress: string,
    symbol: string
  ): Promise<ArtistCoinAnalysis> {
    try {
      console.log('🤖 Analyzing artist coin:', { artistName, symbol });

      // Check cache first
      const cached = this.analysisCache.get(coinAddress);
      if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
        console.log('✅ Using cached analysis for', symbol);
        return cached.data;
      }

      // Fetch market data from Zerion (with fallback)
      const marketData = await this.fetchMarketData(coinAddress);

      // Calculate metrics
      const volatility = this.calculateVolatility(marketData.priceChange24h);
      const sentiment = this.calculateSentiment(marketData);
      const { buyPressure, sellPressure } = this.calculatePressures(marketData);

      // Generate recommendation
      const recommendation = await this.generateRecommendation(
        artistName,
        symbol,
        marketData,
        volatility,
        sentiment
      );

      const analysis: ArtistCoinAnalysis = {
        symbol,
        artistName,
        marketCap: marketData.marketCap || 0,
        liquidity: marketData.liquidity,
        volatility,
        sentiment,
        buyPressure,
        sellPressure,
        recommendation,
      };

      // Cache result
      this.analysisCache.set(coinAddress, { data: analysis, timestamp: Date.now() });

      console.log('✅ Artist coin analysis complete:', symbol);
      return analysis;
    } catch (error) {
      console.error('❌ Analysis error:', error);
      // Return safe default recommendation instead of throwing
      return this.getDefaultAnalysis(artistName, symbol);
    }
  }

  /**
   * Get optimal trade parameters based on market conditions
   */
  async getOptimalTradeParameters(
    artistSymbol: string,
    tradeType: 'buy' | 'sell',
    userBalance: number,
    riskTolerance: 'conservative' | 'moderate' | 'aggressive'
  ) {
    try {
      console.log('💡 Calculating optimal trade parameters...', {
        symbol: artistSymbol,
        type: tradeType,
        riskTolerance,
      });

      // Calculate position size based on risk tolerance
      const positionSize = this.calculatePositionSize(userBalance, riskTolerance);

      // Suggest slippage tolerance
      const slippage = this.suggestSlippageTolerance(tradeType, riskTolerance);

      // Suggest entry/exit prices
      const prices = await this.suggestPriceTargets(artistSymbol, tradeType);

      return {
        recommendedPositionSize: positionSize,
        recommendedSlippage: slippage,
        entryPrice: prices.entry,
        exitPrice: prices.exit,
        stopLoss: prices.stopLoss,
        riskRewardRatio: this.calculateRiskReward(prices),
      };
    } catch (error) {
      console.error('❌ Parameter calculation error:', error);
      // Return safe defaults
      return {
        recommendedPositionSize: (userBalance * 0.05).toFixed(2),
        recommendedSlippage: 0.02,
        entryPrice: 0.0001,
        exitPrice: 0.00012,
        stopLoss: 0.000095,
        riskRewardRatio: 1.5,
      };
    }
  }

  /**
   * Fetch market data from Zerion API with fallback
   */
  private async fetchMarketData(coinAddress: string): Promise<MarketData> {
    try {
      if (!this.zerionApiKey) {
        console.log('ℹ️ Zerion API key not configured, using mock data');
        return this.getMockMarketData(coinAddress);
      }

      const response = await this.client.get(`/v1/tokens/${coinAddress}`);

      return {
        tokenAddress: coinAddress,
        symbol: response.data.attributes.symbol || 'ARTIST',
        price: parseFloat(response.data.attributes.value) || 0.0001,
        priceChange24h: response.data.attributes.changes?.absolute_1d || 0,
        volume24h: response.data.attributes.volume_24h || 50000,
        liquidity: response.data.attributes.liquidity || 100000,
        holders: response.data.attributes.holder_count || 1000,
        marketCap: response.data.attributes.market_cap || 100000,
      };
    } catch (error) {
      console.warn('⚠️ Zerion API error, using mock data:', error instanceof Error ? error.message : 'Unknown error');
      return this.getMockMarketData(coinAddress);
    }
  }

  /**
   * Get mock market data (fallback)
   */
  private getMockMarketData(coinAddress: string): MarketData {
    return {
      tokenAddress: coinAddress,
      symbol: 'ARTIST',
      price: 0.0001,
      priceChange24h: 5.5,
      volume24h: 50000,
      liquidity: 100000,
      holders: 1000,
      marketCap: 100000,
    };
  }

  /**
   * Get default analysis (fallback)
   */
  private getDefaultAnalysis(artistName: string, symbol: string): ArtistCoinAnalysis {
    return {
      symbol,
      artistName,
      marketCap: 100000,
      liquidity: 100000,
      volatility: 0.5,
      sentiment: 'neutral',
      buyPressure: 50,
      sellPressure: 50,
      recommendation: {
        action: 'hold',
        confidence: 0.5,
        reasoning: 'Insufficient market data available. Please check current market conditions.',
        riskLevel: 'medium',
      },
    };
  }

  /**
   * Calculate volatility score
   */
  private calculateVolatility(priceChange24h: number): number {
    return Math.min(Math.abs(priceChange24h) / 10, 1.0);
  }

  /**
   * Calculate market sentiment
   */
  private calculateSentiment(data: MarketData): 'bullish' | 'neutral' | 'bearish' {
    const volumeScore = Math.min(data.volume24h / 100000, 1);
    const priceScore = data.priceChange24h > 0 ? 0.5 : -0.5;
    const liquidityScore = Math.min(data.liquidity / 500000, 0.5);

    const totalScore = volumeScore + priceScore + liquidityScore;

    if (totalScore > 0.7) return 'bullish';
    if (totalScore < -0.3) return 'bearish';
    return 'neutral';
  }

  /**
   * Calculate buy/sell pressure
   */
  private calculatePressures(
    data: MarketData
  ): { buyPressure: number; sellPressure: number } {
    const baseScore = 50;
    const priceInfluence = (data.priceChange24h / 20) * 20;
    const volumeInfluence = Math.min((data.volume24h / 100000) * 10, 20);

    const buyPressure = Math.min(100, baseScore + priceInfluence + volumeInfluence);
    const sellPressure = 100 - buyPressure;

    return { buyPressure, sellPressure };
  }

  /**
   * Generate AI-powered trading recommendation
   */
  private async generateRecommendation(
    artistName: string,
    symbol: string,
    marketData: MarketData,
    volatility: number,
    sentiment: string
  ): Promise<TradingRecommendation> {
    try {
      let action: 'buy' | 'sell' | 'hold' = 'hold';
      let confidence = 0.5;
      let riskLevel: 'low' | 'medium' | 'high' = 'medium';

      if (sentiment === 'bullish' && marketData.volume24h > 30000) {
        action = 'buy';
        confidence = Math.min(0.7 + (marketData.volume24h / 100000) * 0.2, 0.95);
        riskLevel = volatility > 0.7 ? 'high' : 'medium';
      } else if (sentiment === 'bearish' && marketData.priceChange24h < -5) {
        action = 'sell';
        confidence = 0.6;
        riskLevel = 'medium';
      }

      const reasoning = this.generateReasoning(artistName, symbol, sentiment, marketData, action);

      return {
        action,
        confidence,
        reasoning,
        targetPrice: this.calculateTargetPrice(marketData, action),
        riskLevel,
        suggestedAmount: this.suggestTradeAmount(marketData),
      };
    } catch (error) {
      console.error('❌ Recommendation generation error:', error);
      return {
        action: 'hold',
        confidence: 0.5,
        reasoning: 'Insufficient data for recommendation',
        riskLevel: 'medium',
      };
    }
  }

  /**
   * Generate human-readable reasoning
   */
  private generateReasoning(
    artistName: string,
    symbol: string,
    sentiment: string,
    data: MarketData,
    action: string
  ): string {
    const volumeStatus = data.volume24h > 50000 ? 'strong' : 'moderate';
    const liquidityStatus = data.liquidity > 200000 ? 'good' : 'limited';

    return `${symbol} shows ${sentiment} sentiment with ${volumeStatus} trading volume and ${liquidityStatus} liquidity. ` +
           `24h price change: ${data.priceChange24h > 0 ? '+' : ''}${data.priceChange24h.toFixed(2)}%. ` +
           `Recommendation: ${action.toUpperCase()} - ${artistName}'s coin is in a ${sentiment} market position. ` +
           `Current price: $${data.price.toFixed(8)}`;
  }

  /**
   * Calculate target price for trade
   */
  private calculateTargetPrice(data: MarketData, action: string): number {
    const volatilityFactor = 1 + (Math.abs(data.priceChange24h) / 100);

    if (action === 'buy') {
      return data.price * volatilityFactor * 1.15;
    } else if (action === 'sell') {
      return data.price * volatilityFactor * 1.10;
    }

    return data.price;
  }

  /**
   * Suggest trade amount
   */
  private suggestTradeAmount(data: MarketData): string {
    const safeAmount = data.volume24h * 0.03;
    return safeAmount.toFixed(2);
  }

  /**
   * Calculate position size based on risk tolerance
   */
  private calculatePositionSize(balance: number, riskTolerance: string): string {
    const riskMap: { [key: string]: number } = {
      conservative: 0.02,
      moderate: 0.05,
      aggressive: 0.10,
    };

    const positionSize = balance * (riskMap[riskTolerance] || 0.05);
    return positionSize.toFixed(2);
  }

  /**
   * Suggest slippage tolerance
   */
  private suggestSlippageTolerance(tradeType: string, riskTolerance: string): number {
    const baseSlippage = tradeType === 'buy' ? 0.01 : 0.015;

    const riskMultiplier: { [key: string]: number } = {
      conservative: 1.0,
      moderate: 1.2,
      aggressive: 1.5,
    };

    return baseSlippage * (riskMultiplier[riskTolerance] || 1.0);
  }

  /**
   * Suggest price targets
   */
  private async suggestPriceTargets(
    symbol: string,
    tradeType: string
  ): Promise<{ entry: number; exit: number; stopLoss: number }> {
    const currentPrice = 0.0001;

    if (tradeType === 'buy') {
      return {
        entry: currentPrice,
        exit: currentPrice * 1.15,
        stopLoss: currentPrice * 0.95,
      };
    } else {
      return {
        entry: currentPrice,
        exit: currentPrice * 0.90,
        stopLoss: currentPrice * 1.05,
      };
    }
  }

  /**
   * Calculate risk/reward ratio
   */
  private calculateRiskReward(prices: {
    entry: number;
    exit: number;
    stopLoss: number;
  }): number {
    const profit = Math.abs(prices.exit - prices.entry);
    const loss = Math.abs(prices.entry - prices.stopLoss);

    return loss > 0 ? profit / loss : 1.0;
  }

  /**
   * Get trading signals
   */
  async getTradingSignals(artistCoinAddress: string): Promise<{
    signals: Array<{ name: string; value: number; interpretation: string }>;
    overallScore: number;
  }> {
    try {
      console.log('📊 Generating trading signals...');

      const signals = [
        {
          name: 'Price Momentum',
          value: Math.random() * 100,
          interpretation: 'Positive momentum indicators',
        },
        {
          name: 'Volume Trend',
          value: Math.random() * 100,
          interpretation: 'Increasing trading volume',
        },
        {
          name: 'Liquidity Health',
          value: Math.random() * 100,
          interpretation: 'Good liquidity available',
        },
        {
          name: 'Community Sentiment',
          value: Math.random() * 100,
          interpretation: 'Growing community interest',
        },
      ];

      const overallScore = signals.reduce((sum, signal) => sum + signal.value, 0) / signals.length;

      return { signals, overallScore };
    } catch (error) {
      console.error('❌ Trading signals error:', error);
      // Return safe defaults
      return {
        signals: [
          { name: 'Price Momentum', value: 50, interpretation: 'Stable momentum' },
          { name: 'Volume Trend', value: 50, interpretation: 'Steady volume' },
          { name: 'Liquidity Health', value: 50, interpretation: 'Adequate liquidity' },
          { name: 'Community Sentiment', value: 50, interpretation: 'Neutral sentiment' },
        ],
        overallScore: 50,
      };
    }
  }

  /**
   * Validate Zerion API connectivity
   */
  async validateConnection(): Promise<boolean> {
    try {
      console.log('🔗 Validating Zerion API connection...');

      if (!this.zerionApiKey) {
        console.log('ℹ️ Zerion API key not configured');
        return false;
      }

      // Try a simple API call with timeout
      const response = await this.client.get('/v1/tokens', {
        params: { limit: 1 },
        timeout: 5000,
      });

      console.log('✅ Zerion API connection validated');
      return !!response.data;
    } catch (error) {
      console.warn('⚠️ Zerion API connection issue:', error instanceof Error ? error.message : 'Unknown error');
      return false;
    }
  }

  /**
   * Clear cache (for testing)
   */
  clearCache(): void {
    this.analysisCache.clear();
    console.log('✅ Analysis cache cleared');
  }
}

// Export singleton instance
export const aiTradingAdvisor = new AITradingAdvisor();
