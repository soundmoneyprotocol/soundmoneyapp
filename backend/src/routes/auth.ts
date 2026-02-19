import { Router } from 'express';
import { z } from 'zod';
import { supabase } from '../services/supabase';
import { authRateLimitMiddleware } from '../middleware/rateLimit';
import { asyncHandler, AppError } from '../middleware/errorHandler';

const router = Router();

// Apply stricter rate limiting to auth endpoints
router.use(authRateLimitMiddleware);

// Validation schemas
const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  username: z.string().min(3).max(30).optional(),
  full_name: z.string().max(100).optional(),
});

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const resetPasswordSchema = z.object({
  email: z.string().email(),
});

const updatePasswordSchema = z.object({
  password: z.string().min(6),
  access_token: z.string(),
});

// Sign up
router.post('/signup', asyncHandler(async (req, res) => {
  const validatedData = signUpSchema.parse(req.body);

  try {
    const { data, error } = await supabase.auth.signUp({
      email: validatedData.email,
      password: validatedData.password,
      options: {
        data: {
          username: validatedData.username,
          full_name: validatedData.full_name,
        },
      },
    });

    if (error) {
      throw new AppError(error.message, 400);
    }

    res.json({
      success: true,
      message: 'User created successfully. Please check your email for verification.',
      data: {
        user: {
          id: data.user?.id,
          email: data.user?.email,
          email_confirmed_at: data.user?.email_confirmed_at,
        },
        session: data.session,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to create user',
      400
    );
  }
}));

// Sign in
router.post('/signin', asyncHandler(async (req, res) => {
  const validatedData = signInSchema.parse(req.body);

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: validatedData.email,
      password: validatedData.password,
    });

    if (error) {
      throw new AppError(error.message, 400);
    }

    if (!data.user) {
      throw new AppError('Authentication failed', 401);
    }

    res.json({
      success: true,
      message: 'Signed in successfully',
      data: {
        user: {
          id: data.user.id,
          email: data.user.email,
          email_confirmed_at: data.user.email_confirmed_at,
          user_metadata: data.user.user_metadata,
        },
        session: {
          access_token: data.session?.access_token,
          refresh_token: data.session?.refresh_token,
          expires_at: data.session?.expires_at,
        },
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Authentication failed',
      401
    );
  }
}));

// Sign out
router.post('/signout', asyncHandler(async (req, res) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Access token required', 401);
  }

  const token = authHeader.substring(7);

  try {
    const { error } = await supabase.auth.signOut(token);

    if (error) {
      throw new AppError(error.message, 400);
    }

    res.json({
      success: true,
      message: 'Signed out successfully',
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Sign out failed',
      400
    );
  }
}));

// Refresh token
router.post('/refresh', asyncHandler(async (req, res) => {
  const { refresh_token } = req.body;

  if (!refresh_token) {
    throw new AppError('Refresh token required', 400);
  }

  try {
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token,
    });

    if (error) {
      throw new AppError(error.message, 401);
    }

    res.json({
      success: true,
      data: {
        session: {
          access_token: data.session?.access_token,
          refresh_token: data.session?.refresh_token,
          expires_at: data.session?.expires_at,
        },
        user: {
          id: data.user?.id,
          email: data.user?.email,
        },
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Token refresh failed',
      401
    );
  }
}));

// Reset password
router.post('/reset-password', asyncHandler(async (req, res) => {
  const validatedData = resetPasswordSchema.parse(req.body);

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(validatedData.email, {
      redirectTo: `${process.env.API_BASE_URL}/auth/reset-password-confirm`,
    });

    if (error) {
      throw new AppError(error.message, 400);
    }

    res.json({
      success: true,
      message: 'Password reset email sent successfully',
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to send reset email',
      400
    );
  }
}));

// Update password
router.post('/update-password', asyncHandler(async (req, res) => {
  const validatedData = updatePasswordSchema.parse(req.body);

  try {
    const { data, error } = await supabase.auth.updateUser({
      password: validatedData.password,
    });

    if (error) {
      throw new AppError(error.message, 400);
    }

    res.json({
      success: true,
      message: 'Password updated successfully',
      data: {
        user: {
          id: data.user?.id,
          email: data.user?.email,
        },
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to update password',
      400
    );
  }
}));

// Get current user (requires auth)
router.get('/me', asyncHandler(async (req, res) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Access token required', 401);
  }

  const token = authHeader.substring(7);

  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error) {
      throw new AppError(error.message, 401);
    }

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          email_confirmed_at: user.email_confirmed_at,
          user_metadata: user.user_metadata,
          app_metadata: user.app_metadata,
          created_at: user.created_at,
          updated_at: user.updated_at,
        },
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to get user',
      401
    );
  }
}));

export default router;