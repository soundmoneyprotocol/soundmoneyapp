import { Router } from 'express';
import { z } from 'zod';
import { supabase as db } from '../services/supabase';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/errorHandler';

const router = Router();

// Get user's BEZY balance
router.get('/balance', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  try {
    const balance = await db.getBezyBalance(userId);

    res.json({
      success: true,
      data: {
        balance,
      },
    });
  } catch (error) {
    if (error.message?.includes('No rows')) {
      // Create initial balance if it doesn't exist
      try {
        const newBalance = await db.createBezyBalance(userId);
        res.json({
          success: true,
          data: {
            balance: newBalance,
          },
        });
      } catch (createError) {
        throw new AppError('Failed to initialize balance', 500);
      }
    } else {
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to get balance',
        500
      );
    }
  }
}));

// Get BEZY transaction history
router.get('/transactions', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = parseInt(req.query.offset as string) || 0;
  const type = req.query.type as string;
  const status = req.query.status as string;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  if (limit > 100) {
    throw new AppError('Limit cannot exceed 100', 400);
  }

  try {
    let query = db.supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Apply filters
    if (type) {
      query = query.eq('transaction_type', type);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data: transactions, error } = await query;

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          limit,
          offset,
          count: transactions.length,
        },
      },
    });
  } catch (error) {
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to get transactions',
      500
    );
  }
}));

// Get streaming sessions
router.get('/streaming', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  const limit = parseInt(req.query.limit as string) || 20;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  try {
    const sessions = await db.getUserStreamingSessions(userId, limit);

    // Calculate total streaming stats
    const totalStreamed = sessions.reduce((sum, session) => sum + session.total_streamed, 0);
    const totalDuration = sessions.reduce((sum, session) => sum + session.session_duration, 0);

    res.json({
      success: true,
      data: {
        sessions,
        stats: {
          total_sessions: sessions.length,
          total_streamed: totalStreamed,
          total_duration: totalDuration,
        },
      },
    });
  } catch (error) {
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to get streaming sessions',
      500
    );
  }
}));

// Start a streaming session
router.post('/streaming/start', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  const schema = z.object({
    artist_id: z.string().uuid().optional(),
    track_id: z.string(),
    track_name: z.string(),
    artist_name: z.string(),
    stream_rate_per_second: z.number().positive(),
  });

  const validatedData = schema.parse(req.body);

  try {
    const session = await db.createStreamingSession({
      user_id: userId,
      artist_id: validatedData.artist_id,
      track_id: validatedData.track_id,
      track_name: validatedData.track_name,
      artist_name: validatedData.artist_name,
      stream_rate_per_second: validatedData.stream_rate_per_second,
      total_streamed: 0,
      session_duration: 0,
      status: 'active',
      started_at: new Date().toISOString(),
    });

    res.json({
      success: true,
      message: 'Streaming session started',
      data: {
        session,
      },
    });
  } catch (error) {
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to start streaming session',
      500
    );
  }
}));

// End a streaming session
router.put('/streaming/:sessionId/end', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  const sessionId = req.params.sessionId;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  const schema = z.object({
    total_streamed: z.number().positive(),
    session_duration: z.number().positive(),
  });

  const validatedData = schema.parse(req.body);

  try {
    // First, verify the session belongs to the user
    const { data: existingSession, error: fetchError } = await db.supabase
      .from('streaming_sessions')
      .select('*')
      .eq('id', sessionId)
      .eq('user_id', userId)
      .single();

    if (fetchError || !existingSession) {
      throw new AppError('Streaming session not found', 404);
    }

    if (existingSession.status !== 'active') {
      throw new AppError('Streaming session is not active', 400);
    }

    // Update the session
    const updatedSession = await db.updateStreamingSession(sessionId, {
      total_streamed: validatedData.total_streamed,
      session_duration: validatedData.session_duration,
      status: 'completed',
      ended_at: new Date().toISOString(),
    });

    // Create a reward transaction for the streamed amount
    if (validatedData.total_streamed > 0) {
      await db.createTransaction({
        user_id: userId,
        amount_usd: validatedData.total_streamed,
        bezy_tokens: Math.floor(validatedData.total_streamed * 100), // Convert to BEZY (1 USDC = 100 BEZY for streaming)
        status: 'completed',
        transaction_type: 'reward',
        metadata: {
          streaming_session_id: sessionId,
          track_name: existingSession.track_name,
          artist_name: existingSession.artist_name,
          duration: validatedData.session_duration,
        },
      });
    }

    res.json({
      success: true,
      message: 'Streaming session ended',
      data: {
        session: updatedSession,
        rewards: {
          amount_streamed: validatedData.total_streamed,
          bezy_earned: Math.floor(validatedData.total_streamed * 100),
        },
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to end streaming session',
      500
    );
  }
}));

// Get BEZY price info
router.get('/price', asyncHandler(async (req, res) => {
  const priceUsd = 0.10; // $0.10 per BEZY

  res.json({
    success: true,
    data: {
      price_usd: priceUsd,
      currency: 'USD',
      last_updated: new Date().toISOString(),
    },
  });
}));

// Get leaderboard (top BEZY holders)
router.get('/leaderboard', asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit as string) || 10;

  if (limit > 50) {
    throw new AppError('Limit cannot exceed 50', 400);
  }

  try {
    const { data: leaderboard, error } = await db.supabase
      .from('user_stats')
      .select('username, total_earned, balance')
      .order('total_earned', { ascending: false })
      .limit(limit);

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      data: {
        leaderboard,
        updated_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to get leaderboard',
      500
    );
  }
}));

export default router;
