import { Request, Response, NextFunction } from 'express';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const store: RateLimitStore = {};

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (req: Request) => string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

export const createRateLimit = (options: RateLimitOptions) => {
  const {
    windowMs = 15 * 60 * 1000, // 15 minutes
    maxRequests = 100,
    keyGenerator = (req: Request) => req.ip || 'anonymous',
    skipSuccessfulRequests = false,
    skipFailedRequests = false,
  } = options;

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = keyGenerator(req);
    const now = Date.now();
    const windowStart = now - windowMs;

    // Clean up old entries
    if (store[key] && store[key].resetTime < windowStart) {
      delete store[key];
    }

    // Initialize or update store entry
    if (!store[key]) {
      store[key] = {
        count: 0,
        resetTime: now + windowMs,
      };
    }

    // Check if rate limit exceeded
    if (store[key].count >= maxRequests) {
      const resetTime = new Date(store[key].resetTime);

      res.set({
        'X-RateLimit-Limit': maxRequests.toString(),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': resetTime.toISOString(),
        'Retry-After': Math.ceil((store[key].resetTime - now) / 1000).toString(),
      });

      return res.status(429).json({
        success: false,
        error: {
          message: 'Too many requests, please try again later',
          type: 'RATE_LIMIT_EXCEEDED',
          retryAfter: Math.ceil((store[key].resetTime - now) / 1000),
        },
        timestamp: new Date().toISOString(),
      });
    }

    // Increment request count
    store[key].count++;

    // Set rate limit headers
    res.set({
      'X-RateLimit-Limit': maxRequests.toString(),
      'X-RateLimit-Remaining': (maxRequests - store[key].count).toString(),
      'X-RateLimit-Reset': new Date(store[key].resetTime).toISOString(),
    });

    // Handle response to potentially decrement counter for skipped requests
    const originalSend = res.send;
    res.send = function(body) {
      const statusCode = res.statusCode;

      if (
        (skipSuccessfulRequests && statusCode < 400) ||
        (skipFailedRequests && statusCode >= 400)
      ) {
        store[key].count--;
      }

      return originalSend.call(this, body);
    };

    next();
  };
};

// Default rate limit middleware
export const rateLimitMiddleware = createRateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  keyGenerator: (req: Request) => {
    // Use user ID if authenticated, otherwise IP
    const authHeader = req.headers.authorization;
    if (authHeader) {
      return `user:${authHeader}`;
    }
    return `ip:${req.ip}`;
  },
});

// Stricter rate limit for auth endpoints
export const authRateLimitMiddleware = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 10, // More strict for auth
  keyGenerator: (req: Request) => `auth:${req.ip}`,
});

// Webhook rate limit
export const webhookRateLimitMiddleware = createRateLimit({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 50, // High limit for webhooks
  keyGenerator: () => 'webhooks', // Single bucket for all webhooks
});