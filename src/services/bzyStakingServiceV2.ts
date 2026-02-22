/**
 * BZY Staking Service V2
 *
 * Enhanced version supporting both SPL Token and Token-2022.
 * Features:
 * - Automatic token program detection
 * - Support for Token-2022 extensions (transfer fees, confidential balances)
 * - Dual pool support (SPL and Token-2022)
 * - Transfer fee handling for Token-2022 pools
 * - Unified API for both token types
 */

import {
  tokenProgramService,
  TokenProgramType,
  TokenMintInfo,
  TokenAccountInfo,
  TransferWithFeeConfig,
} from './tokenProgramService';

export interface StakePoolV2 {
  id: string;
  name: string;
  address: string;
  tokenProgram: TokenProgramType; // 'spl-token' or 'token-2022'
  tokenMint: string; // BZY or other token mint address
  totalStaked: string;
  validators: string[];
  apy: number;
  fee: number; // Basis points
  poolTokens: string;
  reserve: string;
  description: string;
  icon?: string;
  // Token-2022 specific
  transferFeeConfig?: TransferWithFeeConfig;
  extensions?: {
    hasTransferFee: boolean;
    hasConfidentialBalance: boolean;
    hasCustomHooks: boolean;
  };
}

export interface UserStakePositionV2 {
  id: string;
  poolId: string;
  userAddress: string;
  tokenProgram: TokenProgramType;
  stakedAmount: string; // Amount staked in decimals
  poolTokens: string; // Fractional ownership
  earnedRewards: string;
  createdAt: string;
  lastClaimTime: string;
  // Token-2022 specific
  transferFeeWithheld?: string; // Fees collected
}

export interface StakingTransaction {
  id: string;
  type: 'deposit' | 'withdraw' | 'claim' | 'transfer';
  poolId: string;
  amount: string;
  fee?: string; // Transfer fee if Token-2022
  timestamp: string;
  status: 'pending' | 'confirmed' | 'failed';
  signature?: string;
}

class BZYStakingServiceV2 {
  private stakePools: StakePoolV2[] = [];
  private userPositions: UserStakePositionV2[] = [];
  private transactions: StakingTransaction[] = [];

  constructor() {
    this.initializePools();
  }

  /**
   * Initialize dual-token stake pools
   */
  private initializePools() {
    // SPL Token Pool
    this.stakePools.push({
      id: 'pool-spl-1',
      name: 'SoundMoney Classic Staking',
      address: 'SPLStake1111111111111111111111111111111111',
      tokenProgram: 'spl-token',
      tokenMint: 'BZYTokenMint111111111111111111111111111111',
      totalStaked: '1500000',
      validators: ['Val1111111111111111111111111111111111111111'],
      apy: 12.5,
      fee: 300,
      poolTokens: '1500000',
      reserve: '150000',
      description: 'Standard SPL Token staking pool',
      icon: '🎵',
      extensions: {
        hasTransferFee: false,
        hasConfidentialBalance: false,
        hasCustomHooks: false,
      },
    });

    // Token-2022 Pool with Transfer Fees
    this.stakePools.push({
      id: 'pool-t22-1',
      name: 'SoundMoney Premium Staking (Token-2022)',
      address: 'T22Stake11111111111111111111111111111111111',
      tokenProgram: 'token-2022',
      tokenMint: 'BZYTokenMint222222222222222222222222222222',
      totalStaked: '2000000',
      validators: [
        'Val2222222222222222222222222222222222222222',
        'Val3333333333333333333333333333333333333333',
      ],
      apy: 14.0,
      fee: 250,
      poolTokens: '2000000',
      reserve: '200000',
      description: 'Enhanced Token-2022 pool with transfer fees',
      icon: '⭐',
      transferFeeConfig: {
        baseFee: 50, // 0.5% transfer fee
        maxFee: '1000', // Max 1000 tokens per transfer
        transferFeeAccount: 'FeeCollector1111111111111111111111111111111',
      },
      extensions: {
        hasTransferFee: true,
        hasConfidentialBalance: false,
        hasCustomHooks: false,
      },
    });

    // Token-2022 Pool with Confidential Balances
    this.stakePools.push({
      id: 'pool-t22-private',
      name: 'SoundMoney Private Staking',
      address: 'T22Private11111111111111111111111111111111',
      tokenProgram: 'token-2022',
      tokenMint: 'BZYTokenMint333333333333333333333333333333',
      totalStaked: '800000',
      validators: ['Val4444444444444444444444444444444444444444'],
      apy: 16.0,
      fee: 400,
      poolTokens: '800000',
      reserve: '80000',
      description: 'Private staking with encrypted balances',
      icon: '🔒',
      extensions: {
        hasTransferFee: false,
        hasConfidentialBalance: true,
        hasCustomHooks: false,
      },
    });
  }

  /**
   * Get all available pools
   */
  getStakePools(): StakePoolV2[] {
    return this.stakePools;
  }

  /**
   * Get pools by token program type
   */
  getPoolsByProgram(program: TokenProgramType): StakePoolV2[] {
    return this.stakePools.filter(p => p.tokenProgram === program);
  }

  /**
   * Get specific pool with full details
   */
  async getPoolDetails(poolId: string): Promise<StakePoolV2 | null> {
    const pool = this.stakePools.find(p => p.id === poolId);
    if (!pool) return null;

    // In production, would fetch on-chain data and parse with tokenProgramService
    return pool;
  }

  /**
   * Deposit tokens into a pool
   * Handles both SPL Token and Token-2022 with automatic fee calculation
   */
  async depositToPool(
    userAddress: string,
    poolId: string,
    amount: string
  ): Promise<UserStakePositionV2> {
    const pool = this.stakePools.find(p => p.id === poolId);
    if (!pool) {
      throw new Error('Pool not found');
    }

    const amountNum = parseFloat(amount);
    if (amountNum <= 0) {
      throw new Error('Amount must be greater than 0');
    }

    // Calculate transfer fee if Token-2022 with transfer fees
    let transferFee = '0';
    if (pool.tokenProgram === 'token-2022' && pool.transferFeeConfig) {
      transferFee = tokenProgramService.calculateTransferFee(amount, pool.transferFeeConfig);
    }

    // Calculate pool tokens to mint
    const totalStakedNum = parseFloat(pool.totalStaked);
    const totalPoolTokensNum = parseFloat(pool.poolTokens);
    const poolTokensToMint = (amountNum / totalStakedNum) * totalPoolTokensNum;

    // Create position
    const position: UserStakePositionV2 = {
      id: `pos-${Date.now()}`,
      poolId,
      userAddress,
      tokenProgram: pool.tokenProgram,
      stakedAmount: amount,
      poolTokens: poolTokensToMint.toFixed(8),
      earnedRewards: '0',
      createdAt: new Date().toISOString(),
      lastClaimTime: new Date().toISOString(),
      transferFeeWithheld: transferFee,
    };

    this.userPositions.push(position);

    // Record transaction
    this.recordTransaction({
      id: `tx-${Date.now()}`,
      type: 'deposit',
      poolId,
      amount,
      fee: transferFee,
      timestamp: new Date().toISOString(),
      status: 'confirmed',
    });

    // Update pool
    pool.totalStaked = (totalStakedNum + amountNum).toFixed(8);
    pool.poolTokens = (totalPoolTokensNum + poolTokensToMint).toFixed(8);

    return position;
  }

  /**
   * Withdraw tokens from pool
   * Automatically calculates fees based on token program
   */
  async withdrawFromPool(
    userAddress: string,
    positionId: string
  ): Promise<{
    amount: string;
    fee: string;
    netAmount: string;
    transactionId: string;
  }> {
    const position = this.userPositions.find(p => p.id === positionId && p.userAddress === userAddress);
    if (!position) {
      throw new Error('Position not found');
    }

    const pool = this.stakePools.find(p => p.id === position.poolId);
    if (!pool) {
      throw new Error('Pool not found');
    }

    const poolTokensNum = parseFloat(position.poolTokens);
    const totalPoolTokensNum = parseFloat(pool.poolTokens);
    const totalStakedNum = parseFloat(pool.totalStaked);

    // Calculate amount to return
    const amountToReturn = (poolTokensNum / totalPoolTokensNum) * totalStakedNum;

    // Calculate withdrawal fee if Token-2022
    let withdrawalFee = '0';
    if (pool.tokenProgram === 'token-2022' && pool.transferFeeConfig) {
      withdrawalFee = tokenProgramService.calculateTransferFee(
        amountToReturn.toFixed(8),
        pool.transferFeeConfig
      );
    }

    const netAmount = (amountToReturn - parseFloat(withdrawalFee)).toFixed(8);

    // Update pool
    pool.totalStaked = (totalStakedNum - amountToReturn).toFixed(8);
    pool.poolTokens = (totalPoolTokensNum - poolTokensNum).toFixed(8);

    // Remove position
    this.userPositions = this.userPositions.filter(p => p.id !== positionId);

    const txId = `tx-${Date.now()}`;

    // Record transaction
    this.recordTransaction({
      id: txId,
      type: 'withdraw',
      poolId: position.poolId,
      amount: amountToReturn.toFixed(8),
      fee: withdrawalFee,
      timestamp: new Date().toISOString(),
      status: 'confirmed',
    });

    return {
      amount: amountToReturn.toFixed(8),
      fee: withdrawalFee,
      netAmount,
      transactionId: txId,
    };
  }

  /**
   * Get user positions across all programs
   */
  getUserPositions(userAddress: string): UserStakePositionV2[] {
    return this.userPositions.filter(p => p.userAddress === userAddress);
  }

  /**
   * Get user positions filtered by token program
   */
  getUserPositionsByProgram(userAddress: string, program: TokenProgramType): UserStakePositionV2[] {
    return this.userPositions.filter(p => p.userAddress === userAddress && p.tokenProgram === program);
  }

  /**
   * Calculate projected rewards with token program awareness
   */
  calculateProjectedRewards(position: UserStakePositionV2, daysStaked: number = 365): string {
    const pool = this.stakePools.find(p => p.id === position.poolId);
    if (!pool) return '0';

    const stakedNum = parseFloat(position.stakedAmount);
    const apyDecimal = pool.apy / 100;
    const dailyRate = apyDecimal / 365;
    let rewards = stakedNum * dailyRate * daysStaked;

    // Token-2022 with transfer fees: apply fee reduction to rewards
    if (pool.tokenProgram === 'token-2022' && pool.transferFeeConfig) {
      const feeReduction =
        (parseFloat(position.transferFeeWithheld || '0') / stakedNum) * rewards;
      rewards -= feeReduction;
    }

    return rewards.toFixed(8);
  }

  /**
   * Claim rewards with fee handling
   */
  async claimRewards(userAddress: string, positionId: string): Promise<string> {
    const position = this.userPositions.find(p => p.id === positionId && p.userAddress === userAddress);
    if (!position) {
      throw new Error('Position not found');
    }

    const pool = this.stakePools.find(p => p.id === position.poolId);
    if (!pool) {
      throw new Error('Pool not found');
    }

    const lastClaim = new Date(position.lastClaimTime);
    const now = new Date();
    const secondsElapsed = (now.getTime() - lastClaim.getTime()) / 1000;
    const daysElapsed = secondsElapsed / (24 * 3600);

    const stakedNum = parseFloat(position.stakedAmount);
    const apyDecimal = pool.apy / 100;
    const dailyRate = apyDecimal / 365;
    const rewardsEarned = stakedNum * dailyRate * daysElapsed;

    // Calculate claim fee if Token-2022
    let claimFee = '0';
    if (pool.tokenProgram === 'token-2022' && pool.transferFeeConfig) {
      claimFee = tokenProgramService.calculateTransferFee(
        rewardsEarned.toFixed(8),
        pool.transferFeeConfig
      );
    }

    position.earnedRewards = (parseFloat(position.earnedRewards) + rewardsEarned).toFixed(8);
    position.lastClaimTime = now.toISOString();

    const txId = `tx-claim-${Date.now()}`;

    this.recordTransaction({
      id: txId,
      type: 'claim',
      poolId: position.poolId,
      amount: rewardsEarned.toFixed(8),
      fee: claimFee,
      timestamp: now.toISOString(),
      status: 'confirmed',
    });

    return rewardsEarned.toFixed(8);
  }

  /**
   * Get transaction history
   */
  getTransactionHistory(userAddress: string, poolId?: string): StakingTransaction[] {
    let txs = this.transactions;

    if (poolId) {
      txs = txs.filter(tx => tx.poolId === poolId);
    }

    return txs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  /**
   * Record transaction
   */
  private recordTransaction(tx: StakingTransaction) {
    this.transactions.push(tx);
  }

  /**
   * Get staking statistics by program
   */
  getStakingStatsByProgram(program: TokenProgramType): {
    totalStaked: string;
    totalPoolTokens: string;
    averageAPY: number;
    participantCount: number;
    totalTransferFees: string;
  } {
    const pools = this.stakePools.filter(p => p.tokenProgram === program);
    const positions = this.userPositions.filter(p => p.tokenProgram === program);

    const totalStaked = pools.reduce((sum, p) => sum + parseFloat(p.totalStaked), 0);
    const totalPoolTokens = pools.reduce((sum, p) => sum + parseFloat(p.poolTokens), 0);
    const avgAPY =
      pools.length > 0 ? pools.reduce((sum, p) => sum + p.apy, 0) / pools.length : 0;
    const totalTransferFees = positions.reduce(
      (sum, p) => sum + parseFloat(p.transferFeeWithheld || '0'),
      0
    );

    return {
      totalStaked: totalStaked.toFixed(8),
      totalPoolTokens: totalPoolTokens.toFixed(8),
      averageAPY: parseFloat(avgAPY.toFixed(2)),
      participantCount: new Set(positions.map(p => p.userAddress)).size,
      totalTransferFees: totalTransferFees.toFixed(8),
    };
  }

  /**
   * Get combined statistics across all programs
   */
  getAllStakingStats(): {
    totalStaked: string;
    totalByProgram: Record<TokenProgramType, string>;
    averageAPY: number;
    participantCount: number;
    totalFees: string;
  } {
    const splStats = this.getStakingStatsByProgram('spl-token');
    const t22Stats = this.getStakingStatsByProgram('token-2022');

    const totalStaked =
      (parseFloat(splStats.totalStaked) + parseFloat(t22Stats.totalStaked)).toFixed(8);
    const totalFees =
      (parseFloat(splStats.totalTransferFees) + parseFloat(t22Stats.totalTransferFees)).toFixed(8);

    return {
      totalStaked,
      totalByProgram: {
        'spl-token': splStats.totalStaked,
        'token-2022': t22Stats.totalStaked,
      },
      averageAPY: parseFloat(
        (
          (parseFloat(splStats.totalStaked) * splStats.averageAPY +
            parseFloat(t22Stats.totalStaked) * t22Stats.averageAPY) /
          parseFloat(totalStaked)
        ).toFixed(2)
      ),
      participantCount: splStats.participantCount + t22Stats.participantCount,
      totalFees,
    };
  }

  /**
   * Get token program service for advanced operations
   */
  getTokenProgramService() {
    return tokenProgramService;
  }
}

export const bzyStakingServiceV2 = new BZYStakingServiceV2();
