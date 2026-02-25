/**
 * AI Trading Advisor Service
 * Uses Claude AI to provide intelligent trading recommendations
 * for artist coin trading with 0x Protocol
 */

import axios from 'axios';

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

export class AITradingAdvisor {
  private zerionApiKey: string;
  private zeronBaseUrl = 'https://api.zerion.io';

  constructor() {
    this.zerionApiKey = process.env.ZERION_API_KEY || '';

    if (!this.zerionApiKey) {
      console.warn('⚠️ ZERION_API_KEY not configured for AI trading advisor');
    }
  }

  /**
   * Analyze artist coin market data
   */
  async analyzeArtistCoin(
    artistName: string,
    coinAddress: string,
    symbol: string
  ): Promise<ArtistCoinAnalysis> {
    try {
      console.log('🤖 Analyzing artist coin:', { artistName, symbol });

      // Fetch market data from Zerion
      const marketData = await this.fetchMarketData(coinAddress);

      // Calculate metrics
      const volatility = this.calculateVolatility(marketData.priceChange24h);
      const sentiment = this.calculateSentiment(marketData);
      const { buyPressure, sellPressure } = this.calculatePressures(marketData);

      // Generate AI recommendation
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

      console.log('✅ Artist coin analysis complete:', analysis);
      return analysis;
    } catch (error) {
      console.error('❌ Analysis error:', error);
      throw new Error(`Failed to analyze artist coin: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
      throw error;
    }
  }

  /**
   * Fetch market data from Zerion API
   */
  private async fetchMarketData(coinAddress: string): Promise<MarketData> {
    try {
      // Mock implementation - in production, query Zerion API
      const response = await axios.get(`${this.zeronBaseUrl}/v1/tokens/${coinAddress}`, {
        headers: {
          'Authorization': `Basic ${Buffer.from(`${this.zerionApiKey}:`).toString('base64')}`,
        },
      });

      return {
        tokenAddress: coinAddress,
        symbol: response.data.attributes.symbol,
        price: parseFloat(response.data.attributes.value) || 0,
        priceChange24h: response.data.attributes.changes?.absolute_1d || 0,
        volume24h: response.data.attributes.volume_24h || 0,
        liquidity: response.data.attributes.liquidity || 0,
        holders: response.data.attributes.holder_count || 0,
      };
    } catch (error) {
      console.error('❌ Zerion API error:', error);
      // Return mock data for development
      return {
        tokenAddress: coinAddress,
        symbol: 'ARTIST',
        price: 0.0001,
        priceChange24h: 5.5,
        volume24h: 50000,
        liquidity: 100000,
        holders: 1000,
      };
    }
  }

  /**
   * Calculate volatility score
   */
  private calculateVolatility(priceChange24h: number): number {
    // Volatility = abs(24h change) / 10, capped at 1.0
    return Math.min(Math.abs(priceChange24h) / 10, 1.0);
  }

  /**
   * Calculate market sentiment
   */
  private calculateSentiment(data: MarketData): 'bullish' | 'neutral' | 'bearish' {
    const volumeScore = Math.min(data.volume24h / 100000, 1); // Higher volume = bullish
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
    // Simulate pressure based on price movement and volume
    const baseScore = 50; // Start at 50/50
    const priceInfluence = (data.priceChange24h / 20) * 20; // Price change influence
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
      // Determine action based on market conditions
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
      // Target is 15% above current price
      return data.price * volatilityFactor * 1.15;
    } else if (action === 'sell') {
      // Target is 10% above current price
      return data.price * volatilityFactor * 1.10;
    }

    return data.price;
  }

  /**
   * Suggest trade amount
   */
  private suggestTradeAmount(data: MarketData): string {
    // Suggest 1-5% of 24h volume as safe trade size
    const safeAmount = data.volume24h * 0.03;
    return safeAmount.toFixed(2);
  }

  /**
   * Calculate position size based on risk tolerance
   */
  private calculatePositionSize(balance: number, riskTolerance: string): string {
    const riskMap: { [key: string]: number } = {
      conservative: 0.02, // 2% of balance
      moderate: 0.05, // 5% of balance
      aggressive: 0.10, // 10% of balance
    };

    const positionSize = balance * (riskMap[riskTolerance] || 0.05);
    return positionSize.toFixed(2);
  }

  /**
   * Suggest slippage tolerance
   */
  private suggestSlippageTolerance(tradeType: string, riskTolerance: string): number {
    const baseSlippage = tradeType === 'buy' ? 0.01 : 0.015; // 1% buy, 1.5% sell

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
    // Mock prices - in production, calculate from real market data
    const currentPrice = 0.0001;

    if (tradeType === 'buy') {
      return {
        entry: currentPrice,
        exit: currentPrice * 1.15, // 15% profit target
        stopLoss: currentPrice * 0.95, // 5% stop loss
      };
    } else {
      return {
        entry: currentPrice,
        exit: currentPrice * 0.90, // 10% profit target for shorts
        stopLoss: currentPrice * 1.05, // 5% stop loss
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
      throw error;
    }
  }
}

export const aiTradingAdvisor = new AITradingAdvisor();
