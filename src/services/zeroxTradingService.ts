/**
 * 0x Protocol Trading Service (Frontend)
 * Client-side service for artist coin trading and liquidity management
 */

import axios from 'axios';

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:3000/api';

export interface SwapQuoteData {
  price: string;
  grossPrice: string;
  sellTokenAddress: string;
  buyTokenAddress: string;
  allowanceTarget: string;
  sellAmount: string;
  buyAmount: string;
  sources: Array<{
    name: string;
    proportion: string;
  }>;
  gas: string;
  gasPrice: string;
  estimatedGas: string;
  estimatedGasUSD: string;
}

export interface SwapPriceData {
  price: string;
  guaranteedPrice: string;
  to: string;
  data: string;
  value: string;
  gas: string;
  gasPrice: string;
  protocolFees: {
    [key: string]: {
      amount: string;
      token: string;
      type: string;
    };
  };
  minimumProtocolFees: {
    [key: string]: {
      amount: string;
      token: string;
      type: string;
    };
  };
  buyTokenAddress: string;
  sellTokenAddress: string;
  buyAmount: string;
  sellAmount: string;
}

export interface TokenData {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  logoUrl?: string;
  marketCap?: string;
  totalSupply?: string;
}

export interface LiquidityPoolData {
  address: string;
  token0: TokenData;
  token1: TokenData;
  reserves0: string;
  reserves1: string;
  totalLiquidity: string;
  volume24h?: string;
  fees24h?: string;
  apr?: string;
}

export interface ArtistCoinPool {
  artistId: string;
  artistCoin: string;
  pairingToken: string;
  features: {
    directSwap: boolean;
    liquidityProvision: boolean;
    governanceEnabled: boolean;
    feeSharing: boolean;
  };
  config: {
    swapFeePercentage: number;
    lpFeeShare: number;
    artistShare: number;
  };
}

class ZeroxTradingService {
  /**
   * Get a swap quote for display
   */
  async getSwapQuote(
    sellToken: string,
    buyToken: string,
    sellAmount?: string,
    buyAmount?: string,
    slippagePercentage: number = 0.01
  ): Promise<SwapQuoteData> {
    try {
      console.log('🔄 Fetching swap quote:', {
        from: sellToken,
        to: buyToken,
        amount: sellAmount || buyAmount,
      });

      const params = new URLSearchParams({
        sellToken,
        buyToken,
        slippagePercentage: slippagePercentage.toString(),
      });

      if (sellAmount) params.append('sellAmount', sellAmount);
      if (buyAmount) params.append('buyAmount', buyAmount);

      const response = await axios.get(`${API_BASE}/zerox/quote?${params}`);

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to get quote');
      }

      console.log('✅ Swap quote received');
      return response.data.data;
    } catch (error) {
      console.error('❌ Swap quote error:', error);
      throw error;
    }
  }

  /**
   * Get a firm swap price for execution
   */
  async getSwapPrice(
    sellToken: string,
    buyToken: string,
    sellAmount: string,
    takerAddress: string,
    slippagePercentage: number = 0.01
  ): Promise<SwapPriceData> {
    try {
      console.log('💰 Fetching swap price:', {
        from: sellToken,
        to: buyToken,
        amount: sellAmount,
      });

      const params = new URLSearchParams({
        sellToken,
        buyToken,
        sellAmount,
        takerAddress,
        slippagePercentage: slippagePercentage.toString(),
      });

      const response = await axios.get(`${API_BASE}/zerox/price?${params}`);

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to get price');
      }

      console.log('✅ Swap price received - ready for execution');
      return response.data.data;
    } catch (error) {
      console.error('❌ Swap price error:', error);
      throw error;
    }
  }

  /**
   * Get list of supported tokens
   */
  async getSupportedTokens(chainId: number = 1): Promise<TokenData[]> {
    try {
      console.log('📋 Fetching supported tokens for chain:', chainId);

      const response = await axios.get(`${API_BASE}/zerox/tokens?chainId=${chainId}`);

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to get tokens');
      }

      console.log(`✅ Found ${response.data.count} supported tokens`);
      return response.data.data;
    } catch (error) {
      console.error('❌ Supported tokens error:', error);
      throw error;
    }
  }

  /**
   * Get token metadata
   */
  async getTokenData(address: string): Promise<TokenData> {
    try {
      console.log('🔍 Fetching token data:', address);

      const response = await axios.get(`${API_BASE}/zerox/token/${address}`);

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to get token data');
      }

      console.log('✅ Token data retrieved');
      return response.data.data;
    } catch (error) {
      console.error('❌ Token data error:', error);
      throw error;
    }
  }

  /**
   * Get liquidity pools for a token pair
   */
  async getLiquidityPools(token0: string, token1: string): Promise<LiquidityPoolData[]> {
    try {
      console.log('🏊 Fetching liquidity pools:', { token0, token1 });

      const response = await axios.get(`${API_BASE}/zerox/pools?token0=${token0}&token1=${token1}`);

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to get pools');
      }

      console.log(`✅ Found ${response.data.count} pools`);
      return response.data.data;
    } catch (error) {
      console.error('❌ Liquidity pools error:', error);
      throw error;
    }
  }

  /**
   * Create an artist coin trading pool
   */
  async createArtistCoinPool(
    artistId: string,
    artistCoinAddress: string,
    pairingToken: string
  ): Promise<ArtistCoinPool> {
    try {
      console.log('🎨 Creating artist coin pool:', {
        artistId,
        artistCoinAddress,
        pairingToken,
      });

      const response = await axios.post(`${API_BASE}/zerox/pools/create`, {
        artistId,
        artistCoinAddress,
        pairingToken,
      });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to create pool');
      }

      console.log('✅ Artist coin pool created');
      return response.data.data;
    } catch (error) {
      console.error('❌ Pool creation error:', error);
      throw error;
    }
  }

  /**
   * Calculate price impact
   */
  async calculatePriceImpact(
    executionPrice: string,
    marketPrice: string
  ): Promise<{ priceImpactPercentage: string; executionPrice: string; marketPrice: string }> {
    try {
      console.log('📊 Calculating price impact');

      const response = await axios.post(`${API_BASE}/zerox/price-impact`, {
        executionPrice,
        marketPrice,
      });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to calculate impact');
      }

      return response.data.data;
    } catch (error) {
      console.error('❌ Price impact error:', error);
      throw error;
    }
  }

  /**
   * Check 0x API connectivity
   */
  async checkConnectivity(): Promise<boolean> {
    try {
      console.log('🔗 Checking 0x API connectivity...');

      const response = await axios.get(`${API_BASE}/zerox/health`);

      const isConnected = response.data.data?.connected || false;
      console.log(isConnected ? '✅ Connected to 0x API' : '⚠️ 0x API disconnected');

      return isConnected;
    } catch (error) {
      console.error('❌ Connectivity check failed:', error);
      return false;
    }
  }

  /**
   * Format token amount for display
   */
  formatTokenAmount(amount: string, decimals: number): string {
    try {
      const num = parseFloat(amount) / Math.pow(10, decimals);
      return num.toFixed(decimals > 6 ? 6 : decimals);
    } catch {
      return amount;
    }
  }

  /**
   * Parse token amount from display to wei
   */
  parseTokenAmount(amount: string, decimals: number): string {
    try {
      const num = parseFloat(amount) * Math.pow(10, decimals);
      return Math.floor(num).toString();
    } catch {
      return '0';
    }
  }
}

export const zeroxTradingService = new ZeroxTradingService();
