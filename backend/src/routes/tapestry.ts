/**
 * Tapestry Social Protocol Routes
 * Endpoints for creating profiles and managing social interactions
 */

import { Router, Request, Response } from 'express';
import { tapestryService, TapestryProfile } from '../services/tapestryService';

const router = Router();

/**
 * POST /api/tapestry/profile/create
 * Create a new user profile on Tapestry
 */
router.post('/profile/create', async (req: Request, res: Response) => {
  try {
    const { walletAddress, username, bio, avatar } = req.body;

    if (!walletAddress || !username) {
      return res.status(400).json({
        error: 'Missing required fields: walletAddress, username',
      });
    }

    const profile: TapestryProfile = {
      walletAddress,
      username,
      bio: bio || '',
      avatar: avatar || '',
      blockchain: 'SOLANA',
      execution: 'FAST_UNCONFIRMED',
    };

    const result = await tapestryService.createProfile(profile);

    if (!result.success) {
      return res.status(400).json({
        error: result.error || 'Failed to create profile',
      });
    }

    return res.json({
      success: true,
      data: result.data,
      message: 'Profile created successfully on Tapestry',
    });
  } catch (error) {
    console.error('❌ Profile creation error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to create profile',
    });
  }
});

/**
 * GET /api/tapestry/profile/:walletAddress
 * Get user profile information
 */
router.get('/profile/:walletAddress', async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.params;

    if (!walletAddress) {
      return res.status(400).json({
        error: 'Wallet address is required',
      });
    }

    const result = await tapestryService.getProfile(walletAddress);

    if (!result.success) {
      return res.status(404).json({
        error: result.error || 'Profile not found',
      });
    }

    return res.json({
      success: true,
      data: result.data,
    });
  } catch (error) {
    console.error('❌ Get profile error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get profile',
    });
  }
});

/**
 * PATCH /api/tapestry/profile/:walletAddress
 * Update user profile
 */
router.patch('/profile/:walletAddress', async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.params;
    const updates = req.body;

    if (!walletAddress) {
      return res.status(400).json({
        error: 'Wallet address is required',
      });
    }

    const result = await tapestryService.updateProfile(walletAddress, updates);

    if (!result.success) {
      return res.status(400).json({
        error: result.error || 'Failed to update profile',
      });
    }

    return res.json({
      success: true,
      data: result.data,
      message: 'Profile updated successfully',
    });
  } catch (error) {
    console.error('❌ Update profile error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to update profile',
    });
  }
});

/**
 * POST /api/tapestry/follow
 * Follow another user
 */
router.post('/follow', async (req: Request, res: Response) => {
  try {
    const { followerAddress, followingAddress } = req.body;

    if (!followerAddress || !followingAddress) {
      return res.status(400).json({
        error: 'Missing required fields: followerAddress, followingAddress',
      });
    }

    const result = await tapestryService.followUser(followerAddress, followingAddress);

    if (!result.success) {
      return res.status(400).json({
        error: result.error || 'Failed to follow user',
      });
    }

    return res.json({
      success: true,
      data: result.data,
      message: 'Successfully followed user',
    });
  } catch (error) {
    console.error('❌ Follow error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to follow user',
    });
  }
});

/**
 * POST /api/tapestry/unfollow
 * Unfollow a user
 */
router.post('/unfollow', async (req: Request, res: Response) => {
  try {
    const { followerAddress, followingAddress } = req.body;

    if (!followerAddress || !followingAddress) {
      return res.status(400).json({
        error: 'Missing required fields: followerAddress, followingAddress',
      });
    }

    const result = await tapestryService.unfollowUser(followerAddress, followingAddress);

    if (!result.success) {
      return res.status(400).json({
        error: result.error || 'Failed to unfollow user',
      });
    }

    return res.json({
      success: true,
      data: result.data,
      message: 'Successfully unfollowed user',
    });
  } catch (error) {
    console.error('❌ Unfollow error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to unfollow user',
    });
  }
});

/**
 * POST /api/tapestry/like
 * Like a profile or content
 */
router.post('/like', async (req: Request, res: Response) => {
  try {
    const { userAddress, targetAddress } = req.body;

    if (!userAddress || !targetAddress) {
      return res.status(400).json({
        error: 'Missing required fields: userAddress, targetAddress',
      });
    }

    const result = await tapestryService.likeTarget(userAddress, targetAddress);

    if (!result.success) {
      return res.status(400).json({
        error: result.error || 'Failed to like',
      });
    }

    return res.json({
      success: true,
      data: result.data,
      message: 'Successfully liked',
    });
  } catch (error) {
    console.error('❌ Like error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to like',
    });
  }
});

/**
 * POST /api/tapestry/unlike
 * Unlike a profile or content
 */
router.post('/unlike', async (req: Request, res: Response) => {
  try {
    const { userAddress, targetAddress } = req.body;

    if (!userAddress || !targetAddress) {
      return res.status(400).json({
        error: 'Missing required fields: userAddress, targetAddress',
      });
    }

    const result = await tapestryService.unlikeTarget(userAddress, targetAddress);

    if (!result.success) {
      return res.status(400).json({
        error: result.error || 'Failed to unlike',
      });
    }

    return res.json({
      success: true,
      data: result.data,
      message: 'Successfully unliked',
    });
  } catch (error) {
    console.error('❌ Unlike error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to unlike',
    });
  }
});

/**
 * GET /api/tapestry/followers/:walletAddress
 * Get followers list
 */
router.get('/followers/:walletAddress', async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.params;

    if (!walletAddress) {
      return res.status(400).json({
        error: 'Wallet address is required',
      });
    }

    const result = await tapestryService.getFollowers(walletAddress);

    if (!result.success) {
      return res.status(400).json({
        error: result.error || 'Failed to get followers',
      });
    }

    return res.json({
      success: true,
      data: result.data,
      count: result.data?.length || 0,
    });
  } catch (error) {
    console.error('❌ Get followers error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get followers',
    });
  }
});

/**
 * GET /api/tapestry/following/:walletAddress
 * Get following list
 */
router.get('/following/:walletAddress', async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.params;

    if (!walletAddress) {
      return res.status(400).json({
        error: 'Wallet address is required',
      });
    }

    const result = await tapestryService.getFollowing(walletAddress);

    if (!result.success) {
      return res.status(400).json({
        error: result.error || 'Failed to get following list',
      });
    }

    return res.json({
      success: true,
      data: result.data,
      count: result.data?.length || 0,
    });
  } catch (error) {
    console.error('❌ Get following error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get following list',
    });
  }
});

/**
 * GET /api/tapestry/health
 * Check Tapestry API connectivity
 */
router.get('/health', async (req: Request, res: Response) => {
  try {
    const isConnected = await tapestryService.checkConnection();

    return res.json({
      success: isConnected,
      status: isConnected ? 'connected' : 'disconnected',
      service: 'Tapestry Social Protocol',
    });
  } catch (error) {
    console.error('❌ Health check error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Health check failed',
    });
  }
});

export default router;
