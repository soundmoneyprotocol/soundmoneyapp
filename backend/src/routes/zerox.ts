/**
 * 0x Protocol Routes
 * Endpoints for artist coin trading and liquidity management
 */

import { Router, Request, Response } from 'express';
import { zeroxService } from '../services/zeroxService';

const router = Router();

/**
 * GET /api/zerox/quote
 * Get a non-binding swap quote
 */
router.get('/quote', async (req: Request, res: Response) => {
  try {
    const { sellToken, buyToken, sellAmount, buyAmount, slippagePercentage } = req.query;

    if (!sellToken || !buyToken) {
      return res.status(400).json({
        error: 'Missing required parameters: sellToken, buyToken',
      });
    }

    const quote = await zeroxService.getSwapQuote({
      sellToken: String(sellToken),
      buyToken: String(buyToken),
      sellAmount: sellAmount ? String(sellAmount) : undefined,
      buyAmount: buyAmount ? String(buyAmount) : undefined,
      slippagePercentage: slippagePercentage ? parseFloat(String(slippagePercentage)) : 0.01,
    });

    return res.json({
      success: true,
      data: quote,
    });
  } catch (error) {
    console.error('❌ Quote error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get swap quote',
    });
  }
});

/**
 * GET /api/zerox/price
 * Get a firm swap price for execution
 */
router.get('/price', async (req: Request, res: Response) => {
  try {
    const { sellToken, buyToken, sellAmount, slippagePercentage, takerAddress } = req.query;

    if (!sellToken || !buyToken || !sellAmount || !takerAddress) {
      return res.status(400).json({
        error: 'Missing required parameters: sellToken, buyToken, sellAmount, takerAddress',
      });
    }

    const price = await zeroxService.getSwapPrice({
      sellToken: String(sellToken),
      buyToken: String(buyToken),
      sellAmount: String(sellAmount),
      slippagePercentage: slippagePercentage ? parseFloat(String(slippagePercentage)) : 0.01,
      takerAddress: String(takerAddress),
    });

    return res.json({
      success: true,
      data: price,
    });
  } catch (error) {
    console.error('❌ Price error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get swap price',
    });
  }
});

/**
 * GET /api/zerox/tokens
 * Get list of supported tokens for a chain
 */
router.get('/tokens', async (req: Request, res: Response) => {
  try {
    const { chainId = 1 } = req.query;

    const tokens = await zeroxService.getSupportedTokens(parseInt(String(chainId)));

    return res.json({
      success: true,
      data: tokens,
      count: tokens.length,
    });
  } catch (error) {
    console.error('❌ Token list error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get token list',
    });
  }
});

/**
 * GET /api/zerox/token/:address
 * Get token metadata
 */
router.get('/token/:address', async (req: Request, res: Response) => {
  try {
    const { address } = req.params;

    if (!address) {
      return res.status(400).json({
        error: 'Missing token address',
      });
    }

    const token = await zeroxService.getTokenData(address);

    return res.json({
      success: true,
      data: token,
    });
  } catch (error) {
    console.error('❌ Token data error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get token data',
    });
  }
});

/**
 * GET /api/zerox/pools
 * Get liquidity pools for artist coin pairs
 */
router.get('/pools', async (req: Request, res: Response) => {
  try {
    const { token0, token1 } = req.query;

    if (!token0 || !token1) {
      return res.status(400).json({
        error: 'Missing required parameters: token0, token1',
      });
    }

    const pools = await zeroxService.getLiquidityPools(String(token0), String(token1));

    return res.json({
      success: true,
      data: pools,
      count: pools.length,
    });
  } catch (error) {
    console.error('❌ Pool error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get pools',
    });
  }
});

/**
 * POST /api/zerox/pools/create
 * Create an artist coin trading pool
 */
router.post('/pools/create', async (req: Request, res: Response) => {
  try {
    const { artistId, artistCoinAddress, pairingToken } = req.body;

    if (!artistId || !artistCoinAddress || !pairingToken) {
      return res.status(400).json({
        error: 'Missing required fields: artistId, artistCoinAddress, pairingToken',
      });
    }

    const poolConfig = zeroxService.buildArtistCoinPool(
      artistId,
      artistCoinAddress,
      pairingToken
    );

    console.log('✅ Artist coin pool created:', poolConfig);

    return res.json({
      success: true,
      data: poolConfig,
      message: 'Artist coin trading pool configured',
    });
  } catch (error) {
    console.error('❌ Pool creation error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to create pool',
    });
  }
});

/**
 * POST /api/zerox/price-impact
 * Calculate price impact for a swap
 */
router.post('/price-impact', async (req: Request, res: Response) => {
  try {
    const { executionPrice, marketPrice } = req.body;

    if (!executionPrice || !marketPrice) {
      return res.status(400).json({
        error: 'Missing required fields: executionPrice, marketPrice',
      });
    }

    const impact = zeroxService.calculatePriceImpact(executionPrice, marketPrice);

    return res.json({
      success: true,
      data: {
        priceImpactPercentage: impact.toFixed(2),
        executionPrice,
        marketPrice,
      },
    });
  } catch (error) {
    console.error('❌ Price impact error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to calculate price impact',
    });
  }
});

/**
 * GET /api/zerox/health
 * Check 0x API connectivity
 */
router.get('/health', async (req: Request, res: Response) => {
  try {
    const isConnected = await zeroxService.validateConnection();

    return res.json({
      success: true,
      data: {
        connected: isConnected,
        apiKey: process.env.ZEROX_API_KEY ? '✅ Configured' : '⚠️ Missing',
        baseUrl: process.env.ZEROX_BASE_URL || 'https://api.0x.org',
      },
    });
  } catch (error) {
    console.error('❌ Health check error:', error);
    return res.status(500).json({
      success: false,
      error: 'Health check failed',
    });
  }
});

export default router;
