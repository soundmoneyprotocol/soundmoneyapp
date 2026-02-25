/**
 * 0x Protocol Service
 * Handles DEX aggregation for artist coin trading and liquidity pools
 * https://docs.0x.org/
 */

import axios, { AxiosInstance } from 'axios';

interface SwapQuoteRequest {
  sellToken: string; // Token address or symbol
  buyToken: string;  // Token address or symbol
  sellAmount?: string; // Amount in wei/smallest unit
  buyAmount?: string;  // Amount in wei/smallest unit
  slippagePercentage?: number; // 0.01 for 1%
}

interface SwapQuote {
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

interface SwapRequest {
  sellToken: string;
  buyToken: string;
  sellAmount: string;
  slippagePercentage: number;
  takerAddress: string;
}

interface TokenData {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  logoUrl?: string;
  marketCap?: string;
  totalSupply?: string;
}

interface LiquidityPoolData {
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

export class ZeroxService {
  private client: AxiosInstance;
  private baseUrl: string;
  private apiKey: string;

  constructor() {
    this.baseUrl = process.env.ZEROX_BASE_URL || 'https://api.0x.org';
    this.apiKey = process.env.ZEROX_API_KEY || '';

    if (!this.apiKey) {
      console.warn('⚠️ ZEROX_API_KEY not configured');
    }

    this.client = axios.create({
      baseURL: this.baseUrl,
      headers: {
        '0x-api-key': this.apiKey,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  /**
   * Get a swap quote for two tokens
   * This is a non-binding quote for UI display and estimation
   */
  async getSwapQuote(request: SwapQuoteRequest): Promise<SwapQuote> {
    try {
      console.log('🔄 Getting swap quote:', {
        from: request.sellToken,
        to: request.buyToken,
        amount: request.sellAmount || request.buyAmount,
      });

      const params = new URLSearchParams();
      params.append('sellToken', request.sellToken);
      params.append('buyToken', request.buyToken);

      if (request.sellAmount) {
        params.append('sellAmount', request.sellAmount);
      }
      if (request.buyAmount) {
        params.append('buyAmount', request.buyAmount);
      }
      if (request.slippagePercentage) {
        params.append('slippagePercentage', request.slippagePercentage.toString());
      }

      const response = await this.client.get<SwapQuote>('/swap/v1/quote', { params });

      console.log('✅ Swap quote received');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to get swap quote:', error);
      throw new Error(`Swap quote failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get a firm swap quote for executing a swap
   * This requires authentication and returns an actual swap transaction
   */
  async getSwapPrice(request: SwapRequest) {
    try {
      console.log('💰 Getting swap price for execution:', {
        from: request.sellToken,
        to: request.buyToken,
        amount: request.sellAmount,
      });

      const params = new URLSearchParams();
      params.append('sellToken', request.sellToken);
      params.append('buyToken', request.buyToken);
      params.append('sellAmount', request.sellAmount);
      params.append('slippagePercentage', request.slippagePercentage.toString());
      params.append('takerAddress', request.takerAddress);

      const response = await this.client.get('/swap/v1/price', { params });

      console.log('✅ Swap price received - ready for execution');
      return response.data;
    } catch (error) {
      console.error('❌ Failed to get swap price:', error);
      throw new Error(`Swap price failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get liquidity pools for artist coin trading pairs
   * Returns available pools for a specific token pair
   */
  async getLiquidityPools(token0: string, token1: string): Promise<LiquidityPoolData[]> {
    try {
      console.log('🏊 Getting liquidity pools:', {
        token0,
        token1,
      });

      // This is a mock implementation - in production, you'd query pool data
      // from 0x API or a liquidity pool indexer service
      const pools: LiquidityPoolData[] = [];

      console.log(`✅ Found ${pools.length} liquidity pools`);
      return pools;
    } catch (error) {
      console.error('❌ Failed to get liquidity pools:', error);
      throw new Error(`Liquidity pool query failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get token data including price, decimals, and metadata
   */
  async getTokenData(tokenAddress: string): Promise<TokenData> {
    try {
      console.log('🔍 Getting token data:', tokenAddress);

      // This would query token metadata from 0x API
      // Returning mock data for now
      const tokenData: TokenData = {
        symbol: 'TOKEN',
        name: 'Token',
        address: tokenAddress,
        decimals: 18,
      };

      console.log('✅ Token data retrieved');
      return tokenData;
    } catch (error) {
      console.error('❌ Failed to get token data:', error);
      throw new Error(`Token data fetch failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get supported tokens on a specific chain
   */
  async getSupportedTokens(chainId: number): Promise<TokenData[]> {
    try {
      console.log('📋 Getting supported tokens for chain:', chainId);

      const response = await this.client.get('/swap/v1/tokens', {
        params: { chainId },
      });

      const tokens: TokenData[] = Object.values(response.data.tokens || {});
      console.log(`✅ Found ${tokens.length} supported tokens`);
      return tokens;
    } catch (error) {
      console.error('❌ Failed to get supported tokens:', error);
      throw new Error(`Token list fetch failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Calculate price impact for a swap
   */
  calculatePriceImpact(executionPrice: string, marketPrice: string): number {
    try {
      const execution = parseFloat(executionPrice);
      const market = parseFloat(marketPrice);

      if (market === 0) return 0;

      const impact = ((market - execution) / market) * 100;
      return Math.max(0, impact); // Return 0 if positive slippage
    } catch (error) {
      console.error('❌ Failed to calculate price impact:', error);
      return 0;
    }
  }

  /**
   * Build artist coin trading pool configuration
   */
  buildArtistCoinPool(artistId: string, artistCoinAddress: string, pairingToken: string) {
    return {
      artistId,
      artistCoin: artistCoinAddress,
      pairingToken,
      features: {
        directSwap: true,
        liquidityProvision: true,
        governanceEnabled: true,
        feeSharing: true,
      },
      config: {
        swapFeePercentage: 0.25, // 0.25% fee
        lpFeeShare: 0.7, // 70% to liquidity providers
        artistShare: 0.3, // 30% to artist
      },
    };
  }

  /**
   * Validate 0x API connectivity
   */
  async validateConnection(): Promise<boolean> {
    try {
      console.log('🔗 Validating 0x API connection...');

      // Try to get supported tokens as a connectivity check
      const response = await this.client.get('/swap/v1/tokens', {
        params: { chainId: 1 }, // Ethereum mainnet
      });

      console.log('✅ 0x API connection validated');
      return !!response.data;
    } catch (error) {
      console.error('❌ 0x API connection failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export const zeroxService = new ZeroxService();
