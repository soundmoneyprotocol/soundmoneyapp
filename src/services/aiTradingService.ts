/**
 * AI Trading Service (Frontend)
 * Client-side service for AI-powered trading recommendations
 */

import axios from 'axios';

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:3000/api';

export interface TradingRecommendation {
  action: 'buy' | 'sell' | 'hold';
  confidence: number;
  reasoning: string;
  targetPrice?: number;
  riskLevel: 'low' | 'medium' | 'high';
  suggestedAmount?: string;
}

export interface ArtistCoinAnalysis {
  symbol: string;
  artistName: string;
  marketCap: number;
  liquidity: number;
  volatility: number;
  sentiment: 'bullish' | 'neutral' | 'bearish';
  buyPressure: number;
  sellPressure: number;
  recommendation: TradingRecommendation;
}

export interface TradeParameters {
  recommendedPositionSize: string;
  recommendedSlippage: number;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  riskRewardRatio: number;
}

export interface TradingSignal {
  name: string;
  value: number;
  interpretation: string;
}

export interface TradingSignals {
  signals: TradingSignal[];
  overallScore: number;
}

export interface ComprehensiveRecommendation {
  analysis: ArtistCoinAnalysis;
  parameters: TradeParameters | null;
  signals: TradingSignals;
  timestamp: string;
}

class AITradingService {
  /**
   * Analyze an artist coin
   */
  async analyzeArtistCoin(
    artistName: string,
    coinAddress: string,
    symbol: string
  ): Promise<ArtistCoinAnalysis> {
    try {
      console.log('🤖 Analyzing artist coin:', symbol);

      const response = await axios.post(`${API_BASE}/ai-trading/analyze`, {
        artistName,
        coinAddress,
        symbol,
      });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Analysis failed');
      }

      console.log('✅ Analysis complete');
      return response.data.data;
    } catch (error) {
      console.error('❌ Analysis error:', error);
      throw error;
    }
  }

  /**
   * Get optimal trade parameters
   */
  async getTradeParameters(
    artistSymbol: string,
    tradeType: 'buy' | 'sell',
    userBalance: number,
    riskTolerance: 'conservative' | 'moderate' | 'aggressive'
  ): Promise<TradeParameters> {
    try {
      console.log('💡 Getting optimal trade parameters...', {
        symbol: artistSymbol,
        type: tradeType,
        riskTolerance,
      });

      const response = await axios.post(`${API_BASE}/ai-trading/trade-parameters`, {
        artistSymbol,
        tradeType,
        userBalance,
        riskTolerance,
      });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to get parameters');
      }

      console.log('✅ Trade parameters calculated');
      return response.data.data;
    } catch (error) {
      console.error('❌ Parameter error:', error);
      throw error;
    }
  }

  /**
   * Get trading signals for a coin
   */
  async getTradingSignals(coinAddress: string): Promise<TradingSignals> {
    try {
      console.log('📊 Fetching trading signals...');

      const response = await axios.get(`${API_BASE}/ai-trading/signals/${coinAddress}`);

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to get signals');
      }

      console.log('✅ Trading signals retrieved');
      return response.data.data;
    } catch (error) {
      console.error('❌ Signals error:', error);
      throw error;
    }
  }

  /**
   * Get comprehensive recommendation
   */
  async getComprehensiveRecommendation(
    artistName: string,
    coinAddress: string,
    symbol: string,
    userBalance?: number,
    riskTolerance?: 'conservative' | 'moderate' | 'aggressive'
  ): Promise<ComprehensiveRecommendation> {
    try {
      console.log('🎯 Getting comprehensive recommendation...');

      const response = await axios.post(`${API_BASE}/ai-trading/recommendation`, {
        artistName,
        coinAddress,
        symbol,
        userBalance,
        riskTolerance,
      });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to get recommendation');
      }

      console.log('✅ Comprehensive recommendation ready');
      return response.data.data;
    } catch (error) {
      console.error('❌ Recommendation error:', error);
      throw error;
    }
  }

  /**
   * Get sentiment color
   */
  getSentimentColor(sentiment: string): string {
    switch (sentiment) {
      case 'bullish':
        return '#00D9FF'; // Cyan
      case 'bearish':
        return '#FF6B6B'; // Red
      default:
        return '#FFB800'; // Yellow
    }
  }

  /**
   * Get risk level color
   */
  getRiskColor(riskLevel: string): string {
    switch (riskLevel) {
      case 'low':
        return '#00D9FF'; // Cyan
      case 'medium':
        return '#FFB800'; // Yellow
      case 'high':
        return '#FF6B6B'; // Red
      default:
        return '#FFFFFF';
    }
  }

  /**
   * Format confidence as percentage
   */
  formatConfidence(confidence: number): string {
    return `${Math.round(confidence * 100)}%`;
  }

  /**
   * Get action emoji
   */
  getActionEmoji(action: string): string {
    switch (action) {
      case 'buy':
        return '📈';
      case 'sell':
        return '📉';
      default:
        return '➡️';
    }
  }
}

export const aiTradingService = new AITradingService();
