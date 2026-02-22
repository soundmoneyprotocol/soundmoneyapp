/**
 * Artist Coins Service V2
 *
 * Enhanced service supporting both SPL Token and Token-2022 for Audius artist coins.
 * Features:
 * - Tokenized coin trading on both SPL and Token-2022
 * - Liquidity pool integration for both token types
 * - Transfer fee handling for Token-2022 coins
 * - Unified API across token programs
 */

import { TokenProgramType } from './tokenProgramService';

export interface ArtistCoin {
  id: string;
  name: string;
  symbol: string;
  artistAddress: string;
  artistName: string;
  tokenProgram: TokenProgramType;
  mintAddress: string;
  supply: string;
  price: string; // Current price in USD
  marketCap: string;
  volume24h: string;
  change24h: number; // Percentage
  holders: number;
  description: string;
  avatar?: string;
  // Token-2022 specific
  hasTransferFee?: boolean;
  transferFee?: number; // Basis points
  extensions?: string[]; // List of extensions enabled
}

export interface CoinPosition {
  id: string;
  userAddress: string;
  coinId: string;
  amount: string;
  entryPrice: string;
  currentValue: string;
  unrealizedGain: string;
  percentageGain: number;
  acquiredAt: string;
  tokenProgram: TokenProgramType;
}

export interface CoinTrade {
  id: string;
  type: 'buy' | 'sell';
  coinId: string;
  amount: string;
  price: string;
  totalValue: string;
  fee: string; // May include transfer fees for Token-2022
  feeProgram: TokenProgramType;
  timestamp: string;
  status: 'pending' | 'confirmed' | 'failed';
}

export interface LiquidityPool {
  id: string;
  coinId: string;
  tokenA: string; // e.g., BZY
  tokenB: string; // Artist coin
  tokenProgram: TokenProgramType;
  reserveA: string;
  reserveB: string;
  totalShares: string;
  fee: number; // 0.3% typical
  // Token-2022 specific
  hasTransferFees?: boolean;
}

class ArtistCoinsServiceV2 {
  private coins: ArtistCoin[] = [];
  private positions: CoinPosition[] = [];
  private trades: CoinTrade[] = [];
  private pools: LiquidityPool[] = [];

  constructor() {
    this.initializeCoins();
    this.initializePools();
  }

  /**
   * Initialize artist coins on both token programs
   */
  private initializeCoins() {
    // SPL Token Coins
    this.coins.push(
      {
        id: 'audio-spl',
        name: 'Audius',
        symbol: 'AUDIO',
        artistAddress: 'Audius1111111111111111111111111111111111111111',
        artistName: 'Audius Team',
        tokenProgram: 'spl-token',
        mintAddress: 'AudiusMintSPL1111111111111111111111111111111',
        supply: '1000000000',
        price: '0.85',
        marketCap: '850000000',
        volume24h: '2500000',
        change24h: 2.5,
        holders: 125000,
        description: 'Native Audius token on SPL Token program',
        avatar: '🎵',
        extensions: [],
      },
      {
        id: 'coin-artist-1-spl',
        name: 'DJ Sonic Beats',
        symbol: 'SONIC',
        artistAddress: 'DJSonic1111111111111111111111111111111111111111',
        artistName: 'DJ Sonic',
        tokenProgram: 'spl-token',
        mintAddress: 'SonicMintSPL1111111111111111111111111111111',
        supply: '100000000',
        price: '0.02',
        marketCap: '2000000',
        volume24h: '45000',
        change24h: 1.2,
        holders: 8500,
        description: 'Artist coin for DJ Sonic on SPL Token',
        avatar: '🎧',
        extensions: [],
      }
    );

    // Token-2022 Coins with Transfer Fees
    this.coins.push(
      {
        id: 'audio-t22',
        name: 'Audius Premium',
        symbol: 'AUDIO-P',
        artistAddress: 'Audius2222222222222222222222222222222222222222',
        artistName: 'Audius DAO',
        tokenProgram: 'token-2022',
        mintAddress: 'AudiusMintT222222222222222222222222222222',
        supply: '1000000000',
        price: '0.88',
        marketCap: '880000000',
        volume24h: '3500000',
        change24h: 3.1,
        holders: 145000,
        description: 'Premium Audius token on Token-2022 with transfer fees',
        avatar: '⭐',
        hasTransferFee: true,
        transferFee: 50, // 0.5%
        extensions: ['transfer_fee', 'confidential_balance'],
      },
      {
        id: 'coin-artist-2-t22',
        name: 'Luna Wave',
        symbol: 'WAVE',
        artistAddress: 'Luna2222222222222222222222222222222222222222',
        artistName: 'Luna Wave',
        tokenProgram: 'token-2022',
        mintAddress: 'WaveMintT22222222222222222222222222222222',
        supply: '50000000',
        price: '0.15',
        marketCap: '7500000',
        volume24h: '150000',
        change24h: 5.8,
        holders: 12000,
        description: 'Artist coin on Token-2022 with confidential balances',
        avatar: '🌊',
        hasTransferFee: true,
        transferFee: 30, // 0.3%
        extensions: ['transfer_fee', 'confidential_balance', 'custom_hooks'],
      },
      {
        id: 'coin-artist-3-t22',
        name: 'Rhythm Collective',
        symbol: 'RHYTHM',
        artistAddress: 'Rhythm3333333333333333333333333333333333333',
        artistName: 'Rhythm Collective',
        tokenProgram: 'token-2022',
        mintAddress: 'RhythmMintT22222222222222222222222222222',
        supply: '75000000',
        price: '0.10',
        marketCap: '7500000',
        volume24h: '120000',
        change24h: -1.2,
        holders: 9800,
        description: 'Collective artist token with custom transfer hooks',
        avatar: '🎶',
        hasTransferFee: true,
        transferFee: 25, // 0.25%
        extensions: ['transfer_fee', 'custom_hooks'],
      }
    );
  }

  /**
   * Initialize liquidity pools
   */
  private initializePools() {
    // SPL Token Pool
    this.pools.push({
      id: 'pool-spl-1',
      coinId: 'audio-spl',
      tokenA: 'BZYTokenMint111111111111111111111111111111',
      tokenB: 'AudiusMintSPL1111111111111111111111111111111',
      tokenProgram: 'spl-token',
      reserveA: '1000000',
      reserveB: '50000000',
      totalShares: '7071067',
      fee: 0.3,
      hasTransferFees: false,
    });

    // Token-2022 Pool with Transfer Fees
    this.pools.push({
      id: 'pool-t22-1',
      coinId: 'audio-t22',
      tokenA: 'BZYTokenMint222222222222222222222222222222',
      tokenB: 'AudiusMintT222222222222222222222222222222',
      tokenProgram: 'token-2022',
      reserveA: '1500000',
      reserveB: '55000000',
      totalShares: '9090908',
      fee: 0.3,
      hasTransferFees: true,
    });

    this.pools.push({
      id: 'pool-t22-2',
      coinId: 'coin-artist-2-t22',
      tokenA: 'BZYTokenMint222222222222222222222222222222',
      tokenB: 'WaveMintT22222222222222222222222222222222',
      tokenProgram: 'token-2022',
      reserveA: '500000',
      reserveB: '3000000',
      totalShares: '1224744',
      fee: 0.3,
      hasTransferFees: true,
    });
  }

  /**
   * Get all coins
   */
  getAllCoins(): ArtistCoin[] {
    return this.coins;
  }

  /**
   * Get coins by token program
   */
  getCoinsByProgram(program: TokenProgramType): ArtistCoin[] {
    return this.coins.filter(c => c.tokenProgram === program);
  }

  /**
   * Get trending coins
   */
  getTrendingCoins(limit: number = 10): ArtistCoin[] {
    return [...this.coins]
      .sort((a, b) => parseFloat(b.volume24h) - parseFloat(a.volume24h))
      .slice(0, limit);
  }

  /**
   * Get new coins
   */
  getNewCoins(limit: number = 5): ArtistCoin[] {
    return [...this.coins].slice(-limit).reverse();
  }

  /**
   * Get top gainers
   */
  getTopGainers(limit: number = 5): ArtistCoin[] {
    return [...this.coins]
      .sort((a, b) => b.change24h - a.change24h)
      .slice(0, limit);
  }

  /**
   * Get coin details
   */
  getCoinDetails(coinId: string): ArtistCoin | null {
    return this.coins.find(c => c.id === coinId) || null;
  }

  /**
   * Buy artist coin with fee handling
   */
  async buyCoin(
    userAddress: string,
    coinId: string,
    amount: string,
    maxPrice: string
  ): Promise<CoinTrade> {
    const coin = this.coins.find(c => c.id === coinId);
    if (!coin) {
      throw new Error('Coin not found');
    }

    const amountNum = parseFloat(amount);
    const priceNum = parseFloat(coin.price);

    if (priceNum > parseFloat(maxPrice)) {
      throw new Error('Price exceeded maximum');
    }

    const totalValue = (amountNum * priceNum).toFixed(8);

    // Calculate fee based on token program
    let fee = '0';
    if (coin.tokenProgram === 'token-2022' && coin.hasTransferFee) {
      const feePercent = (coin.transferFee || 0) / 10000;
      fee = (amountNum * feePercent).toFixed(8);
    }

    const trade: CoinTrade = {
      id: `trade-${Date.now()}`,
      type: 'buy',
      coinId,
      amount,
      price: coin.price,
      totalValue,
      fee,
      feeProgram: coin.tokenProgram,
      timestamp: new Date().toISOString(),
      status: 'confirmed',
    };

    this.trades.push(trade);

    // Create position
    const existingPosition = this.positions.find(p => p.userAddress === userAddress && p.coinId === coinId);

    if (existingPosition) {
      // Update existing position
      const newAmount = parseFloat(existingPosition.amount) + amountNum;
      const newEntryPrice = (
        (parseFloat(existingPosition.entryPrice) * parseFloat(existingPosition.amount) +
          priceNum * amountNum) /
        newAmount
      ).toFixed(8);

      existingPosition.amount = newAmount.toFixed(8);
      existingPosition.entryPrice = newEntryPrice;
      existingPosition.currentValue = (newAmount * priceNum).toFixed(8);
    } else {
      // Create new position
      this.positions.push({
        id: `pos-${Date.now()}`,
        userAddress,
        coinId,
        amount,
        entryPrice: coin.price,
        currentValue: totalValue,
        unrealizedGain: '0',
        percentageGain: 0,
        acquiredAt: new Date().toISOString(),
        tokenProgram: coin.tokenProgram,
      });
    }

    return trade;
  }

  /**
   * Sell artist coin
   */
  async sellCoin(userAddress: string, coinId: string, amount: string): Promise<CoinTrade> {
    const coin = this.coins.find(c => c.id === coinId);
    if (!coin) {
      throw new Error('Coin not found');
    }

    const position = this.positions.find(p => p.userAddress === userAddress && p.coinId === coinId);
    if (!position || parseFloat(position.amount) < parseFloat(amount)) {
      throw new Error('Insufficient balance');
    }

    const amountNum = parseFloat(amount);
    const priceNum = parseFloat(coin.price);
    const totalValue = (amountNum * priceNum).toFixed(8);

    // Calculate fee
    let fee = '0';
    if (coin.tokenProgram === 'token-2022' && coin.hasTransferFee) {
      const feePercent = (coin.transferFee || 0) / 10000;
      fee = (amountNum * feePercent).toFixed(8);
    }

    const trade: CoinTrade = {
      id: `trade-${Date.now()}`,
      type: 'sell',
      coinId,
      amount,
      price: coin.price,
      totalValue,
      fee,
      feeProgram: coin.tokenProgram,
      timestamp: new Date().toISOString(),
      status: 'confirmed',
    };

    this.trades.push(trade);

    // Update position
    position.amount = (parseFloat(position.amount) - amountNum).toFixed(8);

    if (parseFloat(position.amount) === 0) {
      this.positions = this.positions.filter(p => p.id !== position.id);
    }

    return trade;
  }

  /**
   * Get user positions
   */
  getUserPositions(userAddress: string): CoinPosition[] {
    return this.positions.filter(p => p.userAddress === userAddress);
  }

  /**
   * Get user positions by token program
   */
  getUserPositionsByProgram(userAddress: string, program: TokenProgramType): CoinPosition[] {
    return this.positions.filter(p => p.userAddress === userAddress && p.tokenProgram === program);
  }

  /**
   * Get liquidity pool for coin pair
   */
  getLiquidityPool(coinId: string): LiquidityPool | null {
    return this.pools.find(p => p.coinId === coinId) || null;
  }

  /**
   * Get all pools by token program
   */
  getPoolsByProgram(program: TokenProgramType): LiquidityPool[] {
    return this.pools.filter(p => p.tokenProgram === program);
  }

  /**
   * Calculate swap amount with fee handling
   */
  calculateSwapAmount(
    poolId: string,
    inputAmount: string,
    isExactInput: boolean = true
  ): { outputAmount: string; fee: string; impactPercent: number } {
    const pool = this.pools.find(p => p.id === poolId);
    if (!pool) {
      throw new Error('Pool not found');
    }

    const inputNum = parseFloat(inputAmount);
    const reserveANum = parseFloat(pool.reserveA);
    const reserveBNum = parseFloat(pool.reserveB);
    const feePercent = pool.fee / 100;

    let outputAmount: number;
    let fee: string;

    if (isExactInput) {
      // (x + x')*y' = x*y
      fee = (inputNum * feePercent).toFixed(8);
      const amountAfterFee = inputNum - parseFloat(fee);
      outputAmount = (reserveBNum * amountAfterFee) / (reserveANum + amountAfterFee);
    } else {
      outputAmount = (reserveBNum * inputNum) / (reserveANum + inputNum);
      fee = (outputAmount * feePercent).toFixed(8);
    }

    // Price impact
    const executionPrice = outputAmount / inputNum;
    const spotPrice = reserveBNum / reserveANum;
    const impactPercent = ((1 - executionPrice / spotPrice) * 100);

    return {
      outputAmount: outputAmount.toFixed(8),
      fee,
      impactPercent,
    };
  }

  /**
   * Get market statistics
   */
  getMarketStats(): {
    totalCoins: number;
    totalMarketCap: string;
    coinsOnSPL: number;
    coinsOnT22: number;
    avgTransferFee: number;
  } {
    const splCoins = this.coins.filter(c => c.tokenProgram === 'spl-token');
    const t22Coins = this.coins.filter(c => c.tokenProgram === 'token-2022');

    const totalMarketCap = this.coins
      .reduce((sum, c) => sum + parseFloat(c.marketCap), 0)
      .toFixed(8);

    const avgTransferFee =
      t22Coins.length > 0
        ? t22Coins.reduce((sum, c) => sum + (c.transferFee || 0), 0) / t22Coins.length
        : 0;

    return {
      totalCoins: this.coins.length,
      totalMarketCap,
      coinsOnSPL: splCoins.length,
      coinsOnT22: t22Coins.length,
      avgTransferFee,
    };
  }
}

export const artistCoinsServiceV2 = new ArtistCoinsServiceV2();
