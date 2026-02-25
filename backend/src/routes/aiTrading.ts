/**
 * AI Trading Routes
 * Endpoints for AI-powered trading recommendations and analysis
 */

import { Router, Request, Response } from 'express';
import { aiTradingAdvisor } from '../services/aiTradingAdvisor';

const router = Router();

/**
 * POST /api/ai-trading/analyze
 * Analyze an artist coin with AI
 */
router.post('/analyze', async (req: Request, res: Response) => {
  try {
    const { artistName, coinAddress, symbol } = req.body;

    if (!artistName || !coinAddress || !symbol) {
      return res.status(400).json({
        error: 'Missing required fields: artistName, coinAddress, symbol',
      });
    }

    const analysis = await aiTradingAdvisor.analyzeArtistCoin(artistName, coinAddress, symbol);

    return res.json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    console.error('❌ Analysis error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to analyze artist coin',
    });
  }
});

/**
 * POST /api/ai-trading/trade-parameters
 * Get optimal trade parameters based on market conditions
 */
router.post('/trade-parameters', async (req: Request, res: Response) => {
  try {
    const { artistSymbol, tradeType, userBalance, riskTolerance } = req.body;

    if (!artistSymbol || !tradeType || typeof userBalance !== 'number' || !riskTolerance) {
      return res.status(400).json({
        error: 'Missing required fields: artistSymbol, tradeType, userBalance, riskTolerance',
      });
    }

    const parameters = await aiTradingAdvisor.getOptimalTradeParameters(
      artistSymbol,
      tradeType,
      userBalance,
      riskTolerance
    );

    return res.json({
      success: true,
      data: parameters,
    });
  } catch (error) {
    console.error('❌ Parameter error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to calculate parameters',
    });
  }
});

/**
 * GET /api/ai-trading/signals/:coinAddress
 * Get trading signals for a coin
 */
router.get('/signals/:coinAddress', async (req: Request, res: Response) => {
  try {
    const { coinAddress } = req.params;

    if (!coinAddress) {
      return res.status(400).json({
        error: 'Missing coin address',
      });
    }

    const signals = await aiTradingAdvisor.getTradingSignals(coinAddress);

    return res.json({
      success: true,
      data: signals,
    });
  } catch (error) {
    console.error('❌ Signals error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get trading signals',
    });
  }
});

/**
 * POST /api/ai-trading/recommendation
 * Get a trading recommendation (combined with analysis)
 */
router.post('/recommendation', async (req: Request, res: Response) => {
  try {
    const { artistName, coinAddress, symbol, userBalance, riskTolerance } = req.body;

    if (!artistName || !coinAddress || !symbol) {
      return res.status(400).json({
        error: 'Missing required fields: artistName, coinAddress, symbol',
      });
    }

    // Get analysis
    const analysis = await aiTradingAdvisor.analyzeArtistCoin(artistName, coinAddress, symbol);

    // Get trade parameters if balance provided
    const parameters = userBalance
      ? await aiTradingAdvisor.getOptimalTradeParameters(
          symbol,
          analysis.recommendation.action === 'buy' ? 'buy' : 'sell',
          userBalance,
          riskTolerance || 'moderate'
        )
      : null;

    // Get signals
    const signals = await aiTradingAdvisor.getTradingSignals(coinAddress);

    return res.json({
      success: true,
      data: {
        analysis,
        parameters,
        signals,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('❌ Recommendation error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate recommendation',
    });
  }
});

export default router;
