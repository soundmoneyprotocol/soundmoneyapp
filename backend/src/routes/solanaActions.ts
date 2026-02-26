/**
 * Solana Actions Routes
 * Implements the Solana Actions spec for artist coin trading blinks
 * https://solana.com/docs/clients/javascript#actions
 */

import { Router, Request, Response } from 'express';
import { solanaBlinkService } from '../services/solanaBlinkService';

const router = Router();

/**
 * GET /api/solana-actions/buy
 * Get buy blink metadata
 */
router.get('/buy', async (req: Request, res: Response) => {
  try {
    const { artistId, artistName, coinAddress, symbol } = req.query;

    if (!artistId || !artistName) {
      return res.status(400).json({
        error: 'Missing required parameters: artistId, artistName',
      });
    }

    const metadata = solanaBlinkService.generateBuyBlinkMetadata(
      String(artistId),
      String(artistName),
      String(coinAddress || ''),
      String(symbol || 'ARTIST')
    );

    return res.json(metadata);
  } catch (error) {
    console.error('❌ Buy blink error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate buy blink',
    });
  }
});

/**
 * POST /api/solana-actions/buy
 * Create unsigned buy transaction
 */
router.post('/buy', async (req: Request, res: Response) => {
  try {
    const { account, artistId, amount } = req.body;

    if (!account || !artistId || !amount) {
      return res.status(400).json({
        error: 'Missing required fields: account, artistId, amount',
      });
    }

    if (!solanaBlinkService.isValidSolanaAddress(account)) {
      return res.status(400).json({
        error: 'Invalid Solana wallet address',
      });
    }

    const transaction = await solanaBlinkService.buildBuyTransaction(
      account,
      artistId,
      parseFloat(amount),
      'artist_coin_address' // Would come from DB in production
    );

    return res.json({
      transaction,
      message: `Successfully created transaction to buy ${amount} artist tokens`,
    });
  } catch (error) {
    console.error('❌ Buy transaction error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to create transaction',
    });
  }
});

/**
 * GET /api/solana-actions/sell
 * Get sell blink metadata
 */
router.get('/sell', async (req: Request, res: Response) => {
  try {
    const { artistId, artistName, coinAddress, symbol } = req.query;

    if (!artistId || !artistName) {
      return res.status(400).json({
        error: 'Missing required parameters: artistId, artistName',
      });
    }

    const metadata = solanaBlinkService.generateSellBlinkMetadata(
      String(artistId),
      String(artistName),
      String(coinAddress || ''),
      String(symbol || 'ARTIST')
    );

    return res.json(metadata);
  } catch (error) {
    console.error('❌ Sell blink error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate sell blink',
    });
  }
});

/**
 * POST /api/solana-actions/sell
 * Create unsigned sell transaction
 */
router.post('/sell', async (req: Request, res: Response) => {
  try {
    const { account, artistId, amount } = req.body;

    if (!account || !artistId) {
      return res.status(400).json({
        error: 'Missing required fields: account, artistId',
      });
    }

    if (!solanaBlinkService.isValidSolanaAddress(account)) {
      return res.status(400).json({
        error: 'Invalid Solana wallet address',
      });
    }

    const transaction = await solanaBlinkService.buildSellTransaction(
      account,
      artistId,
      amount === 'all' ? 'all' : parseFloat(amount || '0'),
      'artist_coin_address'
    );

    return res.json({
      transaction,
      message: `Successfully created transaction to sell ${amount === 'all' ? 'all' : amount} artist tokens`,
    });
  } catch (error) {
    console.error('❌ Sell transaction error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to create transaction',
    });
  }
});

/**
 * GET /api/solana-actions/tip
 * Get tip blink metadata
 */
router.get('/tip', async (req: Request, res: Response) => {
  try {
    const { artistId, artistName, artistWallet } = req.query;

    if (!artistId || !artistName || !artistWallet) {
      return res.status(400).json({
        error: 'Missing required parameters: artistId, artistName, artistWallet',
      });
    }

    const metadata = solanaBlinkService.generateTipBlinkMetadata(
      String(artistId),
      String(artistName),
      String(artistWallet)
    );

    return res.json(metadata);
  } catch (error) {
    console.error('❌ Tip blink error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate tip blink',
    });
  }
});

/**
 * POST /api/solana-actions/tip
 * Create unsigned tip transaction
 */
router.post('/tip', async (req: Request, res: Response) => {
  try {
    const { account, artistId, artistWallet, amount } = req.body;

    if (!account || !artistId || !artistWallet || !amount) {
      return res.status(400).json({
        error: 'Missing required fields: account, artistId, artistWallet, amount',
      });
    }

    if (!solanaBlinkService.isValidSolanaAddress(account)) {
      return res.status(400).json({
        error: 'Invalid Solana wallet address',
      });
    }

    const transaction = await solanaBlinkService.buildTipTransaction(
      account,
      artistId,
      artistWallet,
      parseFloat(amount)
    );

    return res.json({
      transaction,
      message: `Successfully created transaction to tip ${amount} SOL`,
    });
  } catch (error) {
    console.error('❌ Tip transaction error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to create transaction',
    });
  }
});

/**
 * GET /api/solana-actions/swap
 * Get swap blink metadata
 */
router.get('/swap', async (req: Request, res: Response) => {
  try {
    const { artistId } = req.query;

    if (!artistId) {
      return res.status(400).json({
        error: 'Missing required parameter: artistId',
      });
    }

    return res.json({
      title: 'Swap Tokens',
      icon: '🔄',
      description: 'Swap between tokens on Solana instantly',
      label: 'Swap',
      links: {
        actions: [
          {
            label: 'Swap',
            href: `/api/solana-actions/swap?artistId=${artistId}&fromToken={fromToken}&toToken={toToken}&amount={amount}`,
          },
        ],
      },
    });
  } catch (error) {
    console.error('❌ Swap blink error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate swap blink',
    });
  }
});

/**
 * POST /api/solana-actions/swap
 * Create unsigned swap transaction
 */
router.post('/swap', async (req: Request, res: Response) => {
  try {
    const { account, artistId, fromToken, toToken, amount } = req.body;

    if (!account || !artistId || !fromToken || !toToken || !amount) {
      return res.status(400).json({
        error: 'Missing required fields: account, artistId, fromToken, toToken, amount',
      });
    }

    if (!solanaBlinkService.isValidSolanaAddress(account)) {
      return res.status(400).json({
        error: 'Invalid Solana wallet address',
      });
    }

    const transaction = await solanaBlinkService.buildSwapTransaction(
      account,
      artistId,
      fromToken,
      toToken,
      parseFloat(amount)
    );

    return res.json({
      transaction,
      message: `Successfully created transaction to swap ${amount} ${fromToken} for ${toToken}`,
    });
  } catch (error) {
    console.error('❌ Swap transaction error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to create transaction',
    });
  }
});

/**
 * GET /api/solana-actions/share-url
 * Generate a shareable blink URL
 */
router.get('/share-url', async (req: Request, res: Response) => {
  try {
    const { action, artistId, artistName } = req.query;

    if (!action || !artistId) {
      return res.status(400).json({
        error: 'Missing required parameters: action, artistId',
      });
    }

    const blinkUrl = solanaBlinkService.generateBlinkUrl(
      action as 'buy' | 'sell' | 'tip' | 'swap',
      String(artistId)
    );

    const shareMessage = solanaBlinkService.formatBlinkShare(
      String(artistName || 'Artist'),
      action as 'buy' | 'sell' | 'tip',
      blinkUrl
    );

    return res.json({
      success: true,
      data: {
        blinkUrl,
        shareMessage,
        shortUrl: blinkUrl.substring(0, 50) + '...',
      },
    });
  } catch (error) {
    console.error('❌ Share URL error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate share URL',
    });
  }
});

export default router;
