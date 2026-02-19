import { Request, Response, NextFunction } from 'express';
import { supabase } from '../services/supabase';
import { AppError } from './errorHandler';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email?: string;
    role?: string;
  };
}

export const authMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Access token is required', 401);
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    if (!token) {
      throw new AppError('Access token is required', 401);
    }

    // Verify token with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error) {
      console.error('Auth error:', error);
      throw new AppError('Invalid or expired token', 401);
    }

    if (!user) {
      throw new AppError('User not found', 401);
    }

    // Attach user to request object
    req.user = {
      id: user.id,
      email: user.email,
      role: user.user_metadata?.role || 'user',
    };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
    } else {
      next(new AppError('Authentication failed', 401));
    }
  }
};

export const optionalAuthMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);

      if (token) {
        const { data: { user } } = await supabase.auth.getUser(token);

        if (user) {
          req.user = {
            id: user.id,
            email: user.email,
            role: user.user_metadata?.role || 'user',
          };
        }
      }
    }

    next();
  } catch (error) {
    // For optional auth, we don't throw errors
    console.warn('Optional auth failed:', error);
    next();
  }
};

export const requireRole = (roles: string | string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    const userRole = req.user.role || 'user';

    if (!allowedRoles.includes(userRole)) {
      throw new AppError('Insufficient permissions', 403);
    }

    next();
  };
};

export const requireApiKey = (req: Request, res: Response, next: NextFunction): void => {
  const apiKey = req.headers['x-api-key'] || req.query.apiKey;
  const expectedApiKey = process.env.API_KEY;

  if (!expectedApiKey) {
    throw new AppError('API key not configured', 500);
  }

  if (!apiKey || apiKey !== expectedApiKey) {
    throw new AppError('Invalid API key', 401);
  }

  next();
};