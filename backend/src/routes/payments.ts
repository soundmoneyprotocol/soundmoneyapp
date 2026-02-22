import { Router } from 'express';
import { z } from 'zod';
import { stripeService } from '../services/stripe';
import { supabase as db } from '../services/supabase';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/errorHandler';

const router = Router();

// Validation schemas
const createPaymentIntentSchema = z.object({
  amount_usd: z.number().min(1).max(10000),
  bezy_tokens: z.number().min(1),
  payment_method_id: z.string().optional(),
  save_payment_method: z.boolean().default(false),
  metadata: z.record(z.string()).optional(),
});

const confirmPaymentSchema = z.object({
  payment_intent_id: z.string(),
  payment_method_id: z.string().optional(),
});

const createSetupIntentSchema = z.object({
  payment_method_id: z.string().optional(),
});

// Create payment intent for BEZY purchase
router.post('/create-intent', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  const validatedData = createPaymentIntentSchema.parse(req.body);

  // Validate BEZY token calculation
  const expectedBezyTokens = stripeService.calculateBezyTokens(validatedData.amount_usd);
  if (validatedData.bezy_tokens !== expectedBezyTokens) {
    throw new AppError(
      `Invalid token amount. Expected ${expectedBezyTokens} BEZY for $${validatedData.amount_usd}`,
      400
    );
  }

  try {
    const paymentIntent = await stripeService.createPaymentIntent({
      amount: validatedData.amount_usd,
      userId,
      bezyTokens: validatedData.bezy_tokens,
      paymentMethodId: validatedData.payment_method_id,
      metadata: validatedData.metadata,
    });

    res.json({
      success: true,
      data: {
        payment_intent: {
          id: paymentIntent.id,
          client_secret: paymentIntent.client_secret,
          amount: paymentIntent.amount,
          currency: paymentIntent.currency,
          status: paymentIntent.status,
        },
        bezy_tokens: validatedData.bezy_tokens,
        amount_usd: validatedData.amount_usd,
      },
    });
  } catch (error) {
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to create payment intent',
      400
    );
  }
}));

// Confirm payment intent
router.post('/confirm', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  const validatedData = confirmPaymentSchema.parse(req.body);

  try {
    const paymentIntent = await stripeService.confirmPaymentIntent(
      validatedData.payment_intent_id
    );

    res.json({
      success: true,
      data: {
        payment_intent: {
          id: paymentIntent.id,
          status: paymentIntent.status,
          amount: paymentIntent.amount,
          currency: paymentIntent.currency,
        },
      },
    });
  } catch (error) {
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to confirm payment',
      400
    );
  }
}));

// Create setup intent for saving payment methods
router.post('/setup-intent', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  const validatedData = createSetupIntentSchema.parse(req.body);

  try {
    const setupIntent = await stripeService.createSetupIntent(
      userId,
      validatedData.payment_method_id
    );

    res.json({
      success: true,
      data: {
        setup_intent: {
          id: setupIntent.id,
          client_secret: setupIntent.client_secret,
          status: setupIntent.status,
        },
      },
    });
  } catch (error) {
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to create setup intent',
      400
    );
  }
}));

// Get user's payment methods
router.get('/methods', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  try {
    const paymentMethods = await db.getUserPaymentMethods(userId);

    res.json({
      success: true,
      data: {
        payment_methods: paymentMethods,
      },
    });
  } catch (error) {
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to get payment methods',
      500
    );
  }
}));

// Delete a payment method
router.delete('/methods/:id', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  const paymentMethodId = req.params.id;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  try {
    await db.deletePaymentMethod(paymentMethodId, userId);

    res.json({
      success: true,
      message: 'Payment method deleted successfully',
    });
  } catch (error) {
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to delete payment method',
      500
    );
  }
}));

// Get transaction details
router.get('/transactions/:id', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  const transactionId = req.params.id;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  try {
    const transaction = await db.getTransaction(transactionId);

    // Verify transaction belongs to user
    if (transaction.user_id !== userId) {
      throw new AppError('Transaction not found', 404);
    }

    res.json({
      success: true,
      data: {
        transaction,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to get transaction',
      500
    );
  }
}));

// Get user's transaction history
router.get('/transactions', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = parseInt(req.query.offset as string) || 0;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  if (limit > 100) {
    throw new AppError('Limit cannot exceed 100', 400);
  }

  try {
    const transactions = await db.getUserTransactions(userId, limit, offset);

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

// Calculate BEZY tokens for USD amount
router.get('/calculate', asyncHandler(async (req, res) => {
  const amountUsd = parseFloat(req.query.amount as string);

  if (!amountUsd || amountUsd <= 0 || amountUsd > 10000) {
    throw new AppError('Invalid amount. Must be between $0.01 and $10,000', 400);
  }

  const bezyTokens = stripeService.calculateBezyTokens(amountUsd);
  const exactUsdAmount = stripeService.calculateUsdAmount(bezyTokens);

  res.json({
    success: true,
    data: {
      amount_usd: amountUsd,
      bezy_tokens: bezyTokens,
      exact_usd_amount: exactUsdAmount,
      rate_per_token: stripeService.BEZY_TOKEN_PRICE_USD,
    },
  });
}));

// Refund a payment (admin only - could be moved to admin routes)
router.post('/refund', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  const { payment_intent_id, amount, reason } = req.body;

  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  // TODO: Add admin role check
  // if (req.user?.role !== 'admin') {
  //   throw new AppError('Insufficient permissions', 403);
  // }

  try {
    const refund = await stripeService.refundPayment(payment_intent_id, amount);

    // TODO: Update transaction status and user balance

    res.json({
      success: true,
      data: {
        refund: {
          id: refund.id,
          amount: refund.amount,
          status: refund.status,
          reason: refund.reason,
        },
      },
    });
  } catch (error) {
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to process refund',
      400
    );
  }
}));

export default router;
