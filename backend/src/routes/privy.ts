/**
 * Privy Routes
 * Handles automatic embedded wallet creation for Ethereum & Solana
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { privyService } from '../services/privyService';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';

const router = Router();

// Validation schemas
const emailAuthSchema = z.object({
  email: z.string().email('Invalid email address'),
});

const socialAuthSchema = z.object({
  provider: z.enum(['google', 'apple']),
  token: z.string().optional(), // OAuth token if provided
});

const transactionSignSchema = z.object({
  chain_type: z.enum(['ethereum', 'solana']),
  transaction: z.object({
    to: z.string().optional(),
    from: z.string().optional(),
    value: z.string().optional(),
    data: z.string().optional(),
    // Allow additional fields
  }).passthrough(),
});

const walletExportSchema = z.object({
  chain_type: z.enum(['ethereum', 'solana']),
});

/**
 * POST /api/privy/auth/email
 * Authenticate with email via Privy
 * Automatically creates embedded wallets for Ethereum & Solana
 */
router.post(
  '/auth/email',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const validatedData = emailAuthSchema.parse(req.body);

      console.log(`🔐 Privy email auth attempt: ${validatedData.email}`);

      // Authenticate with Privy
      const result = await privyService.authenticateWithEmail(validatedData.email);

      res.json({
        success: true,
        message: 'Privy email authentication successful',
        data: {
          auth_token: result.auth_token,
          user: result.user,
          wallets: result.wallets,
        },
      });
    } catch (error) {
      console.error('Email auth error:', error);
      throw new AppError(
        error instanceof Error ? error.message : 'Email authentication failed',
        400
      );
    }
  })
);

/**
 * POST /api/privy/auth/social
 * Authenticate with OAuth provider (Google, Apple)
 * Automatically creates embedded wallets for Ethereum & Solana
 */
router.post(
  '/auth/social',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const validatedData = socialAuthSchema.parse(req.body);

      console.log(`🔗 Privy ${validatedData.provider} auth attempt`);

      // Authenticate with Privy
      const result = await privyService.authenticateWithOAuth(
        validatedData.provider,
        validatedData.token || ''
      );

      res.json({
        success: true,
        message: `Privy ${validatedData.provider} authentication successful`,
        data: {
          auth_token: result.auth_token,
          user: result.user,
          wallets: result.wallets,
        },
      });
    } catch (error) {
      console.error('Social auth error:', error);
      throw new AppError(
        error instanceof Error ? error.message : 'Social authentication failed',
        400
      );
    }
  })
);

/**
 * GET /api/privy/wallets
 * Get all embedded wallets for authenticated user
 * Requires Bearer token from email/social auth
 */
router.get(
  '/wallets',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user?.id) {
        throw new AppError('User not authenticated', 401);
      }

      console.log(`💼 Fetching wallets for user: ${req.user.id}`);

      // Get user's embedded wallets from Privy
      const wallets = await privyService.getEmbeddedWallets(req.user.id);

      res.json({
        success: true,
        message: 'Embedded wallets retrieved',
        data: {
          wallets,
        },
      });
    } catch (error) {
      console.error('Get wallets error:', error);
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to retrieve wallets',
        400
      );
    }
  })
);

/**
 * POST /api/privy/wallets/sign
 * Sign a transaction with Privy embedded wallet
 * Requires Bearer token from email/social auth
 */
router.post(
  '/wallets/sign',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user?.id) {
        throw new AppError('User not authenticated', 401);
      }

      const validatedData = transactionSignSchema.parse(req.body);

      console.log(`✍️ Signing ${validatedData.chain_type} transaction`);

      // Sign transaction with Privy
      const signature = await privyService.signTransaction(
        req.user.id,
        validatedData.chain_type,
        validatedData.transaction
      );

      res.json({
        success: true,
        message: 'Transaction signed successfully',
        data: {
          signature,
          chain_type: validatedData.chain_type,
        },
      });
    } catch (error) {
      console.error('Sign transaction error:', error);
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to sign transaction',
        400
      );
    }
  })
);

/**
 * POST /api/privy/wallets/export
 * Export wallet (private key, seed phrase, etc.)
 * SECURITY: Requires Bearer token and should ideally require additional confirmation
 */
router.post(
  '/wallets/export',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user?.id) {
        throw new AppError('User not authenticated', 401);
      }

      const validatedData = walletExportSchema.parse(req.body);

      console.log(`🔓 Exporting ${validatedData.chain_type} wallet`);

      // Export wallet
      const walletData = await privyService.exportWallet(
        req.user.id,
        validatedData.chain_type
      );

      res.json({
        success: true,
        message: 'Wallet exported successfully',
        data: walletData,
      });
    } catch (error) {
      console.error('Export wallet error:', error);
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to export wallet',
        400
      );
    }
  })
);

/**
 * POST /api/privy/auth/logout
 * Logout user and revoke session
 */
router.post(
  '/auth/logout',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user?.id) {
        throw new AppError('User not authenticated', 401);
      }

      console.log(`👋 Logging out user: ${req.user.id}`);

      // Revoke Privy session
      await privyService.logout(req.user.id);

      res.json({
        success: true,
        message: 'Logged out successfully',
      });
    } catch (error) {
      console.error('Logout error:', error);
      // Don't throw on logout errors
      res.json({
        success: true,
        message: 'Logged out',
      });
    }
  })
);

/**
 * Health check for Privy integration
 */
router.get(
  '/health',
  asyncHandler(async (req: Request, res: Response) => {
    const appId = process.env.APP_ID;
    const hasSecret = !!process.env.PRIVY_APP_SECRET;
    const hasJwks = !!process.env.JWKS_ENDPOINT;

    res.json({
      success: true,
      message: 'Privy service is healthy',
      data: {
        configured: !!(appId && hasSecret && hasJwks),
        app_id: appId ? 'configured' : 'missing',
        app_secret: hasSecret ? 'configured' : 'missing',
        jwks_endpoint: hasJwks ? 'configured' : 'missing',
      },
    });
  })
);

export default router;
