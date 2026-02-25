/**
 * BEZY Token Devnet Service
 * Manages BEZY ($BZY) token deployment and liquidity pools on Solana Devnet
 * Integrates with Raydium for AMM trading
 */

import { PublicKey, Connection } from '@solana/web3.js';

// Raydium Devnet Program Addresses
export const RAYDIUM_DEVNET = {
  CPMM: 'DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb', // Constant Product MM
  LEGACY_AMM_V4: 'DRaya7Kj3aMWQSy19kSjvmuwq9docCHofyP9kanQGaav',
  STABLE_SWAP: 'DRayDdXc1NZQ9C3hRWmoSf8zK4iapgMnjdNZWrfwsP8m',
  CLMM: 'DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH', // Concentrated Liquidity
  ROUTING: 'DRaybByLpbUL57LJARs3j8BitTxVfzBg351EaMr5UTCd',
  STAKING: 'DRayWyrLmEW5KEeqs8kdTMMaBabapqagaBC7KWpGtJeZ',
  FARM_STAKING: 'DRayiCGSZgku1GTK6rXD6mVDdingXy6APAH1R6R5L2LC',
};

// BEZY Token Configuration
export const BEZY_CONFIG = {
  // Devnet Token Mint (will be created during deployment)
  MINT_ADDRESS: process.env.BEZY_DEVNET_MINT || '',
  NAME: 'BEZY',
  SYMBOL: '$BZY',
  DECIMALS: 6,
  TOTAL_SUPPLY: 1_000_000_000, // 1 billion

  // Token allocation (in percentages)
  ALLOCATION: {
    COMMUNITY: 0.20,     // 20%
    ARTISTS: 0.30,       // 30%
    LIQUIDITY: 0.20,     // 20%
    TREASURY: 0.15,      // 15%
    REWARDS: 0.15,       // 15%
  },

  // Devnet RPC
  RPC_ENDPOINT: 'https://api.devnet.solana.com',
  COMMITMENT: 'processed' as const,
};

// Paired tokens on devnet (for liquidity pools)
export const PAIRED_TOKENS = {
  USDC_DEVNET: 'EPjFWaLb3odcccccccccccccccccccccccccccccccccccccccccccccccccccccccc', // USDC devnet
  SOL: '11111111111111111111111111111111', // Native SOL
  USDT_DEVNET: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
};

export interface TokenMetadata {
  name: string;
  symbol: string;
  uri: string;
  image: string;
  description: string;
}

export interface LiquidityPoolConfig {
  tokenA: string;
  tokenB: string;
  amountA: number;
  amountB: number;
  poolType: 'CPMM' | 'STABLE' | 'CLMM';
  feeTier?: number; // For CLMM: 100, 500, 3000, 10000 (bps)
}

export interface DevnetTokenInfo {
  mint: string;
  name: string;
  symbol: string;
  decimals: number;
  totalSupply: number;
  uri: string;
  image: string;
}

export class BezyDevnetService {
  private connection: Connection;

  constructor(rpcEndpoint: string = BEZY_CONFIG.RPC_ENDPOINT) {
    this.connection = new Connection(rpcEndpoint, BEZY_CONFIG.COMMITMENT);
  }

  /**
   * Check devnet connection
   */
  async checkConnection(): Promise<boolean> {
    try {
      const slot = await this.connection.getSlot();
      console.log(`✅ Connected to Solana Devnet (slot: ${slot})`);
      return true;
    } catch (error) {
      console.error('❌ Failed to connect to Solana Devnet:', error);
      return false;
    }
  }

  /**
   * Get BEZY token info
   */
  async getBezyTokenInfo(): Promise<DevnetTokenInfo | null> {
    try {
      if (!BEZY_CONFIG.MINT_ADDRESS) {
        console.warn('⚠️ BEZY_DEVNET_MINT not configured');
        return null;
      }

      const mint = new PublicKey(BEZY_CONFIG.MINT_ADDRESS);
      const info = await this.connection.getParsedAccountInfo(mint);

      if (!info || !info.value) {
        console.error('❌ Token not found on devnet');
        return null;
      }

      const data = info.value.data;
      if (!('parsed' in data)) {
        console.error('❌ Invalid token data');
        return null;
      }

      return {
        mint: BEZY_CONFIG.MINT_ADDRESS,
        name: BEZY_CONFIG.NAME,
        symbol: BEZY_CONFIG.SYMBOL,
        decimals: BEZY_CONFIG.DECIMALS,
        totalSupply: BEZY_CONFIG.TOTAL_SUPPLY,
        uri: '', // Would come from metadata
        image: '', // Would come from metadata
      };
    } catch (error) {
      console.error('❌ Failed to get token info:', error);
      return null;
    }
  }

  /**
   * Get token allocation amounts
   */
  getAllocationAmounts(): { [key: string]: number } {
    const totalSupply = BEZY_CONFIG.TOTAL_SUPPLY;
    return {
      COMMUNITY: totalSupply * BEZY_CONFIG.ALLOCATION.COMMUNITY,
      ARTISTS: totalSupply * BEZY_CONFIG.ALLOCATION.ARTISTS,
      LIQUIDITY: totalSupply * BEZY_CONFIG.ALLOCATION.LIQUIDITY,
      TREASURY: totalSupply * BEZY_CONFIG.ALLOCATION.TREASURY,
      REWARDS: totalSupply * BEZY_CONFIG.ALLOCATION.REWARDS,
    };
  }

  /**
   * Build liquidity pool configuration
   */
  buildLiquidityPoolConfig(
    pairedToken: string,
    bezyAmount: number,
    pairedAmount: number,
    poolType: 'CPMM' | 'STABLE' | 'CLMM' = 'CPMM'
  ): LiquidityPoolConfig {
    return {
      tokenA: BEZY_CONFIG.MINT_ADDRESS,
      tokenB: pairedToken,
      amountA: bezyAmount,
      amountB: pairedAmount,
      poolType,
      feeTier: poolType === 'CLMM' ? 3000 : undefined, // 0.3% fee tier
    };
  }

  /**
   * Generate token metadata JSON
   */
  generateTokenMetadata(): TokenMetadata {
    return {
      name: BEZY_CONFIG.NAME,
      symbol: BEZY_CONFIG.SYMBOL,
      uri: 'https://soundmoneyprotocol.xyz/bezy-metadata.json',
      image: 'https://soundmoneyprotocol.xyz/bezy-logo.png',
      description:
        'BEZY ($BZY) - SoundMoney Protocol native token for music streaming, creator monetization, and artist coin trading.',
    };
  }

  /**
   * Calculate liquidity pool ratios
   */
  calculatePoolRatios(tokenAAmount: number, tokenBAmount: number) {
    const ratio = tokenAAmount / tokenBAmount;
    const spotPrice = tokenBAmount / tokenAAmount;

    return {
      ratio,
      spotPrice,
      tokenAPerTokenB: spotPrice,
      tokenBPerTokenA: 1 / spotPrice,
    };
  }

  /**
   * Estimate swap amounts
   */
  estimateSwap(
    inputAmount: number,
    inputToken: 'BEZY' | 'PAIRED',
    reserveBezy: number,
    reservePaired: number,
    feeBps: number = 25 // 0.25% fee
  ): {
    outputAmount: number;
    fee: number;
    priceImpact: number;
  } {
    // Constant Product Formula: x * y = k
    // (x + Δx) * (y - Δy) = x * y
    // Δy = y * Δx / (x + Δx) - fee

    const fee = (inputAmount * feeBps) / 10000;
    const amountMinusFee = inputAmount - fee;

    let outputAmount: number;
    let impactReserveA: number;
    let impactReserveB: number;

    if (inputToken === 'BEZY') {
      outputAmount = (reservePaired * amountMinusFee) / (reserveBezy + amountMinusFee);
      impactReserveA = reserveBezy + inputAmount;
      impactReserveB = reservePaired - outputAmount;
    } else {
      outputAmount = (reserveBezy * amountMinusFee) / (reservePaired + amountMinusFee);
      impactReserveA = reserveBezy - outputAmount;
      impactReserveB = reservePaired + inputAmount;
    }

    // Price impact = (spotPrice - executionPrice) / spotPrice
    const spotPrice = reservePaired / reserveBezy;
    const executionPrice = inputToken === 'BEZY' ? outputAmount / inputAmount : inputAmount / outputAmount;
    const priceImpact = Math.abs((spotPrice - executionPrice) / spotPrice);

    return {
      outputAmount: Math.floor(outputAmount),
      fee: Math.floor(fee),
      priceImpact: priceImpact * 100, // as percentage
    };
  }

  /**
   * Get Raydium program address by pool type
   */
  getRaydiumProgramAddress(poolType: 'CPMM' | 'STABLE' | 'CLMM' = 'CPMM'): string {
    const addresses: { [key: string]: string } = {
      CPMM: RAYDIUM_DEVNET.CPMM,
      STABLE: RAYDIUM_DEVNET.STABLE_SWAP,
      CLMM: RAYDIUM_DEVNET.CLMM,
    };
    return addresses[poolType];
  }

  /**
   * Format token amount for display
   */
  formatAmount(amount: number, decimals: number = BEZY_CONFIG.DECIMALS): string {
    return (amount / Math.pow(10, decimals)).toFixed(decimals);
  }

  /**
   * Parse token amount from display value
   */
  parseAmount(displayAmount: string, decimals: number = BEZY_CONFIG.DECIMALS): number {
    return Math.floor(parseFloat(displayAmount) * Math.pow(10, decimals));
  }

  /**
   * Validate token address
   */
  isValidTokenAddress(address: string): boolean {
    try {
      new PublicKey(address);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generate devnet token deployment instructions
   */
  generateDeploymentInstructions(): string {
    const allocation = this.getAllocationAmounts();
    const metadata = this.generateTokenMetadata();

    return `
📋 BEZY Token Devnet Deployment Instructions

1. CREATE TOKEN MINT:
   spl-token create-token --programId TokenkegQfeZyiNwAJsyFbPVwwQQforrMSvzhdBoq4 --decimals ${BEZY_CONFIG.DECIMALS}

2. MINT TOKENS:
   Total Supply: ${BEZY_CONFIG.TOTAL_SUPPLY.toLocaleString()} BZY

   Allocations:
   - Community (20%): ${allocation.COMMUNITY.toLocaleString()}
   - Artists (30%): ${allocation.ARTISTS.toLocaleString()}
   - Liquidity (20%): ${allocation.LIQUIDITY.toLocaleString()}
   - Treasury (15%): ${allocation.TREASURY.toLocaleString()}
   - Rewards (15%): ${allocation.REWARDS.toLocaleString()}

3. CREATE TOKEN METADATA:
   Name: ${metadata.name}
   Symbol: ${metadata.symbol}
   URI: ${metadata.uri}
   Image: ${metadata.image}

4. CREATE LIQUIDITY POOL ON RAYDIUM:
   Program: ${RAYDIUM_DEVNET.CPMM} (CPMM)
   Token A: BEZY (${BEZY_CONFIG.MINT_ADDRESS})
   Token B: USDC or SOL
   Initial Liquidity Tier: Standard (0.25% fee)

5. VERIFY DEPLOYMENT:
   - Check token on devnet explorer
   - Verify metadata
   - Test swaps on Raydium
   - Monitor liquidity pool
    `;
  }

  /**
   * Get devnet faucet links for testing tokens
   */
  getDevnetFaucetInfo(): {
    [key: string]: { name: string; url: string; description: string };
  } {
    return {
      solana: {
        name: 'SOL Devnet Faucet',
        url: 'https://faucet.solana.com/',
        description: 'Get SOL for gas fees',
      },
      usdc: {
        name: 'USDC Devnet Faucet',
        url: 'https://spl-token-faucet.com/devnet',
        description: 'Get USDC for testing',
      },
      bezy: {
        name: 'BEZY Devnet Distribution',
        url: 'https://soundmoneyprotocol.xyz/devnet/claim-bezy',
        description: 'Claim BEZY tokens for testing',
      },
    };
  }
}

export const bezyDevnetService = new BezyDevnetService();
