/**
 * BEZY Devnet Routes
 * Endpoints for BEZY token management on Solana Devnet
 */

import { Router, Request, Response } from 'express';
import { bezyDevnetService } from '../services/bezyDevnetService';

const router = Router();

/**
 * GET /api/devnet-bezy/health
 * Check devnet connection
 */
router.get('/health', async (req: Request, res: Response) => {
  try {
    const isConnected = await bezyDevnetService.checkConnection();

    return res.json({
      success: true,
      data: {
        connected: isConnected,
        network: 'devnet',
        endpoint: 'https://api.devnet.solana.com',
      },
    });
  } catch (error) {
    console.error('❌ Health check error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Health check failed',
    });
  }
});

/**
 * GET /api/devnet-bezy/token-info
 * Get BEZY token information
 */
router.get('/token-info', async (req: Request, res: Response) => {
  try {
    const tokenInfo = await bezyDevnetService.getBezyTokenInfo();

    if (!tokenInfo) {
      return res.status(404).json({
        error: 'BEZY token not found on devnet',
      });
    }

    return res.json({
      success: true,
      data: tokenInfo,
    });
  } catch (error) {
    console.error('❌ Token info error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get token info',
    });
  }
});

/**
 * GET /api/devnet-bezy/allocation
 * Get token allocation breakdown
 */
router.get('/allocation', async (req: Request, res: Response) => {
  try {
    const allocation = bezyDevnetService.getAllocationAmounts();

    return res.json({
      success: true,
      data: {
        totalSupply: 1_000_000_000,
        allocations: {
          COMMUNITY: {
            amount: allocation.COMMUNITY,
            percentage: 20,
            description: 'Community distribution',
          },
          ARTISTS: {
            amount: allocation.ARTISTS,
            percentage: 30,
            description: 'Artist rewards and payouts',
          },
          LIQUIDITY: {
            amount: allocation.LIQUIDITY,
            percentage: 20,
            description: 'Liquidity pool seeding',
          },
          TREASURY: {
            amount: allocation.TREASURY,
            percentage: 15,
            description: 'Protocol treasury',
          },
          REWARDS: {
            amount: allocation.REWARDS,
            percentage: 15,
            description: 'Ecosystem rewards',
          },
        },
      },
    });
  } catch (error) {
    console.error('❌ Allocation error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get allocation',
    });
  }
});

/**
 * GET /api/devnet-bezy/metadata
 * Get token metadata
 */
router.get('/metadata', async (req: Request, res: Response) => {
  try {
    const metadata = bezyDevnetService.generateTokenMetadata();

    return res.json({
      success: true,
      data: metadata,
    });
  } catch (error) {
    console.error('❌ Metadata error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get metadata',
    });
  }
});

/**
 * POST /api/devnet-bezy/pool-config
 * Generate liquidity pool configuration
 */
router.post('/pool-config', async (req: Request, res: Response) => {
  try {
    const { pairedToken, bezyAmount, pairedAmount, poolType = 'CPMM' } = req.body;

    if (!pairedToken || typeof bezyAmount !== 'number' || typeof pairedAmount !== 'number') {
      return res.status(400).json({
        error: 'Missing required fields: pairedToken, bezyAmount, pairedAmount',
      });
    }

    if (!bezyDevnetService.isValidTokenAddress(pairedToken)) {
      return res.status(400).json({
        error: 'Invalid paired token address',
      });
    }

    const poolConfig = bezyDevnetService.buildLiquidityPoolConfig(
      pairedToken,
      bezyAmount,
      pairedAmount,
      poolType
    );

    const ratios = bezyDevnetService.calculatePoolRatios(bezyAmount, pairedAmount);

    return res.json({
      success: true,
      data: {
        poolConfig,
        ratios,
        raydiumProgram: bezyDevnetService.getRaydiumProgramAddress(poolType),
        estimatedSwap: bezyDevnetService.estimateSwap(
          1000000, // 1 BEZY
          'BEZY',
          bezyAmount,
          pairedAmount
        ),
      },
    });
  } catch (error) {
    console.error('❌ Pool config error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate pool config',
    });
  }
});

/**
 * POST /api/devnet-bezy/estimate-swap
 * Estimate swap output amounts
 */
router.post('/estimate-swap', async (req: Request, res: Response) => {
  try {
    const { inputAmount, inputToken, reserveBezy, reservePaired } = req.body;

    if (!inputAmount || !inputToken || !reserveBezy || !reservePaired) {
      return res.status(400).json({
        error: 'Missing required fields: inputAmount, inputToken, reserveBezy, reservePaired',
      });
    }

    if (!['BEZY', 'PAIRED'].includes(inputToken)) {
      return res.status(400).json({
        error: 'Invalid inputToken (must be BEZY or PAIRED)',
      });
    }

    const swapEstimate = bezyDevnetService.estimateSwap(
      inputAmount,
      inputToken,
      reserveBezy,
      reservePaired
    );

    return res.json({
      success: true,
      data: swapEstimate,
    });
  } catch (error) {
    console.error('❌ Swap estimation error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to estimate swap',
    });
  }
});

/**
 * GET /api/devnet-bezy/deployment-guide
 * Get deployment instructions
 */
router.get('/deployment-guide', async (req: Request, res: Response) => {
  try {
    const guide = bezyDevnetService.generateDeploymentInstructions();

    return res.json({
      success: true,
      data: {
        guide,
        raydiumAddresses: {
          CPMM: 'DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb',
          LEGACY_AMM: 'DRaya7Kj3aMWQSy19kSjvmuwq9docCHofyP9kanQGaav',
          STABLE_SWAP: 'DRayDdXc1NZQ9C3hRWmoSf8zK4iapgMnjdNZWrfwsP8m',
          CLMM: 'DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH',
        },
        documentation: 'https://docs.raydium.io/raydium/for-developers/program-addresses#devnet',
      },
    });
  } catch (error) {
    console.error('❌ Deployment guide error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get deployment guide',
    });
  }
});

/**
 * GET /api/devnet-bezy/faucets
 * Get devnet faucet information
 */
router.get('/faucets', async (req: Request, res: Response) => {
  try {
    const faucets = bezyDevnetService.getDevnetFaucetInfo();

    return res.json({
      success: true,
      data: faucets,
    });
  } catch (error) {
    console.error('❌ Faucet info error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get faucet info',
    });
  }
});

/**
 * POST /api/devnet-bezy/format-amount
 * Format token amount for display
 */
router.post('/format-amount', async (req: Request, res: Response) => {
  try {
    const { amount, decimals = 6 } = req.body;

    if (typeof amount !== 'number') {
      return res.status(400).json({
        error: 'Invalid amount (must be number)',
      });
    }

    const formatted = bezyDevnetService.formatAmount(amount, decimals);

    return res.json({
      success: true,
      data: {
        raw: amount,
        formatted,
        decimals,
      },
    });
  } catch (error) {
    console.error('❌ Format amount error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to format amount',
    });
  }
});

/**
 * POST /api/devnet-bezy/parse-amount
 * Parse display amount to token amount
 */
router.post('/parse-amount', async (req: Request, res: Response) => {
  try {
    const { displayAmount, decimals = 6 } = req.body;

    if (typeof displayAmount !== 'string') {
      return res.status(400).json({
        error: 'Invalid displayAmount (must be string)',
      });
    }

    const parsed = bezyDevnetService.parseAmount(displayAmount, decimals);

    return res.json({
      success: true,
      data: {
        displayAmount,
        parsed,
        decimals,
      },
    });
  } catch (error) {
    console.error('❌ Parse amount error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to parse amount',
    });
  }
});

export default router;
