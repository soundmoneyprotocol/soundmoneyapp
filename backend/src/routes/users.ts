import { Router } from 'express';
import { z } from 'zod';
import { supabase as db } from '../services/supabase';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/errorHandler';

const router = Router();

// Validation schemas
const updateProfileSchema = z.object({
  username: z.string().min(3).max(30).optional(),
  full_name: z.string().max(100).optional(),
  bio: z.string().max(500).optional(),
  website: z.string().url().optional(),
  avatar_url: z.string().url().optional(),
  social_links: z.record(z.string()).optional(),
  preferences: z.record(z.any()).optional(),
});

// Get current user profile
router.get('/profile', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  try {
    const user = await db.getUser(userId);

    res.json({
      success: true,
      data: {
        profile: user,
      },
    });
  } catch (error) {
    if (error.message?.includes('No rows')) {
      throw new AppError('User profile not found', 404);
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to get profile',
      500
    );
  }
}));

// Update user profile
router.put('/profile', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  const validatedData = updateProfileSchema.parse(req.body);

  try {
    const updatedUser = await db.updateUser(userId, validatedData);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        profile: updatedUser,
      },
    });
  } catch (error) {
    if (error.message?.includes('duplicate') && error.message?.includes('username')) {
      throw new AppError('Username already exists', 400);
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to update profile',
      500
    );
  }
}));

// Get user stats
router.get('/stats', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  try {
    const stats = await db.getUserStats(userId);

    res.json({
      success: true,
      data: {
        stats,
      },
    });
  } catch (error) {
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to get user stats',
      500
    );
  }
}));

// Get public profile by username
router.get('/profile/:username', asyncHandler(async (req, res) => {
  const { username } = req.params;

  if (!username) {
    throw new AppError('Username required', 400);
  }

  try {
    const { data, error } = await db.supabase
      .from('users')
      .select('id, username, full_name, bio, avatar_url, website, created_at')
      .eq('username', username)
      .single();

    if (error) {
      throw new AppError('User not found', 404);
    }

    // Get public stats
    const stats = await db.getUserStats(data.id);

    res.json({
      success: true,
      data: {
        profile: data,
        stats: {
          total_earned: stats?.total_earned || 0,
          total_transactions: stats?.total_transactions || 0,
          // Don't expose sensitive data like balance
        },
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to get profile',
      500
    );
  }
}));

// Update wallet address
router.put('/wallet', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  const { wallet_address } = req.body;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  if (!wallet_address || typeof wallet_address !== 'string') {
    throw new AppError('Valid wallet address required', 400);
  }

  // Basic validation for Ethereum-like addresses
  if (!/^0x[a-fA-F0-9]{40}$/.test(wallet_address)) {
    throw new AppError('Invalid wallet address format', 400);
  }

  try {
    const updatedUser = await db.updateUser(userId, { wallet_address });

    res.json({
      success: true,
      message: 'Wallet address updated successfully',
      data: {
        wallet_address: updatedUser.wallet_address,
      },
    });
  } catch (error) {
    if (error.message?.includes('duplicate') && error.message?.includes('wallet_address')) {
      throw new AppError('Wallet address already associated with another account', 400);
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to update wallet address',
      500
    );
  }
}));

// Delete user account
router.delete('/account', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  try {
    // Check if user has any pending transactions
    const pendingTransactions = await db.getUserTransactions(userId, 10);
    const hasPending = pendingTransactions.some(
      tx => tx.status === 'pending' || tx.status === 'processing'
    );

    if (hasPending) {
      throw new AppError(
        'Cannot delete account with pending transactions. Please wait for completion or contact support.',
        400
      );
    }

    // In a real implementation, you'd want to:
    // 1. Mark account for deletion
    // 2. Handle data retention policies
    // 3. Process any remaining balances
    // 4. Clean up associated data

    // For now, just mark the user as deleted
    await db.updateUser(userId, {
      preferences: {
        ...{},
        account_deleted: true,
        deleted_at: new Date().toISOString(),
      },
    });

    res.json({
      success: true,
      message: 'Account deletion initiated. Your data will be processed according to our retention policy.',
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to delete account',
      500
    );
  }
}));

export default router;
