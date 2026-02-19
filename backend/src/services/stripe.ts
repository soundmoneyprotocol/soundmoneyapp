import Stripe from 'stripe';
import { db } from './supabase';
import { AppError } from '../middleware/errorHandler';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

if (!stripeSecretKey) {
  throw new Error('STRIPE_SECRET_KEY is required');
}

export const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2024-12-18.acacia',
  typescript: true,
});

export const BEZY_TOKEN_PRICE_USD = 0.10; // $0.10 per BEZY token

export interface CreatePaymentIntentParams {
  amount: number; // Amount in USD
  currency?: string;
  userId: string;
  bezyTokens: number;
  paymentMethodId?: string;
  automaticPaymentMethods?: boolean;
  metadata?: Record<string, string>;
}

export interface ProcessPaymentParams {
  paymentIntentId: string;
  userId: string;
  bezyTokens: number;
  amountUsd: number;
}

export class StripeService {
  // Create payment intent for BEZY token purchase
  async createPaymentIntent(params: CreatePaymentIntentParams): Promise<Stripe.PaymentIntent> {
    const {
      amount,
      currency = 'usd',
      userId,
      bezyTokens,
      paymentMethodId,
      automaticPaymentMethods = true,
      metadata = {},
    } = params;

    try {
      // Create transaction record first
      const transaction = await db.createTransaction({
        user_id: userId,
        amount_usd: amount,
        bezy_tokens: bezyTokens,
        status: 'pending',
        transaction_type: 'purchase',
        metadata: {
          payment_method_id: paymentMethodId,
          ...metadata,
        },
      });

      // Create Stripe payment intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency,
        payment_method: paymentMethodId,
        confirmation_method: 'manual',
        confirm: false,
        automatic_payment_methods: automaticPaymentMethods ? {
          enabled: true,
        } : undefined,
        metadata: {
          userId,
          transactionId: transaction.id,
          bezyTokens: bezyTokens.toString(),
          type: 'bezy_purchase',
          ...metadata,
        },
      });

      // Update transaction with Stripe payment intent ID
      await db.updateTransaction(transaction.id, {
        stripe_payment_intent_id: paymentIntent.id,
        status: 'processing',
      });

      return paymentIntent;
    } catch (error) {
      console.error('Error creating payment intent:', error);
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to create payment intent',
        400
      );
    }
  }

  // Confirm payment intent
  async confirmPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
    try {
      const paymentIntent = await stripe.paymentIntents.confirm(paymentIntentId);
      return paymentIntent;
    } catch (error) {
      console.error('Error confirming payment intent:', error);
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to confirm payment',
        400
      );
    }
  }

  // Process successful payment
  async processSuccessfulPayment(paymentIntentId: string): Promise<void> {
    try {
      // Get transaction by Stripe payment intent ID
      const transaction = await db.getTransactionByStripeId(paymentIntentId);

      if (!transaction) {
        console.log(`⚠️ No transaction found for payment intent ${paymentIntentId} (likely a test webhook)`);
        return;
      }

      // Update transaction status
      await db.updateTransaction(transaction.id, {
        status: 'completed',
        processed_at: new Date().toISOString(),
      });

      // Update user's BEZY balance
      const currentBalance = await db.getBezyBalance(transaction.user_id);

      if (currentBalance) {
        await db.updateBezyBalance(transaction.user_id, {
          balance: currentBalance.balance + transaction.bezy_tokens,
          total_earned: currentBalance.total_earned + transaction.bezy_tokens,
          last_updated: new Date().toISOString(),
        });
      }

      console.log(`✅ Payment processed successfully for user ${transaction.user_id}: ${transaction.bezy_tokens} BEZY tokens`);
    } catch (error) {
      console.error('Error processing successful payment:', error);
      throw error;
    }
  }

  // Process failed payment
  async processFailedPayment(paymentIntentId: string, errorMessage?: string): Promise<void> {
    try {
      const transaction = await db.getTransactionByStripeId(paymentIntentId);

      if (!transaction) {
        throw new AppError('Transaction not found', 404);
      }

      await db.updateTransaction(transaction.id, {
        status: 'failed',
        error_message: errorMessage,
        processed_at: new Date().toISOString(),
      });

      console.log(`❌ Payment failed for user ${transaction.user_id}: ${errorMessage || 'Unknown error'}`);
    } catch (error) {
      console.error('Error processing failed payment:', error);
      throw error;
    }
  }

  // Create setup intent for saving payment methods
  async createSetupIntent(userId: string, paymentMethodId?: string): Promise<Stripe.SetupIntent> {
    try {
      const setupIntent = await stripe.setupIntents.create({
        customer: await this.getOrCreateCustomer(userId),
        payment_method: paymentMethodId,
        usage: 'off_session',
        metadata: {
          userId,
        },
      });

      return setupIntent;
    } catch (error) {
      console.error('Error creating setup intent:', error);
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to create setup intent',
        400
      );
    }
  }

  // Get or create Stripe customer
  async getOrCreateCustomer(userId: string): Promise<string> {
    try {
      // Check if user already has a Stripe customer ID
      const user = await db.getUser(userId);

      if (user.metadata?.stripe_customer_id) {
        return user.metadata.stripe_customer_id;
      }

      // Create new Stripe customer
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: {
          userId,
        },
      });

      // Save customer ID to user record
      await db.updateUser(userId, {
        preferences: {
          ...user.preferences,
          stripe_customer_id: customer.id,
        },
      });

      return customer.id;
    } catch (error) {
      console.error('Error getting/creating customer:', error);
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to get customer',
        400
      );
    }
  }

  // Save payment method
  async savePaymentMethod(userId: string, paymentMethodId: string): Promise<void> {
    try {
      const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);

      if (!paymentMethod.card) {
        throw new AppError('Only card payment methods are supported', 400);
      }

      // Save to database
      await db.createPaymentMethod({
        user_id: userId,
        stripe_payment_method_id: paymentMethodId,
        type: paymentMethod.type,
        last_four: paymentMethod.card.last4,
        brand: paymentMethod.card.brand,
        exp_month: paymentMethod.card.exp_month,
        exp_year: paymentMethod.card.exp_year,
        is_default: false,
      });

      console.log(`💳 Payment method saved for user ${userId}`);
    } catch (error) {
      console.error('Error saving payment method:', error);
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to save payment method',
        400
      );
    }
  }

  // Calculate BEZY tokens for USD amount
  calculateBezyTokens(usdAmount: number): number {
    return Math.floor(usdAmount / BEZY_TOKEN_PRICE_USD);
  }

  // Calculate USD amount for BEZY tokens
  calculateUsdAmount(bezyTokens: number): number {
    return bezyTokens * BEZY_TOKEN_PRICE_USD;
  }

  // Validate webhook signature
  validateWebhookSignature(payload: string | Buffer, signature: string): Stripe.Event {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      throw new AppError('Webhook secret not configured', 500);
    }

    try {
      return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    } catch (error) {
      console.error('Webhook signature verification failed:', error);
      throw new AppError('Invalid webhook signature', 400);
    }
  }

  // Get payment method details
  async getPaymentMethod(paymentMethodId: string): Promise<Stripe.PaymentMethod> {
    try {
      return await stripe.paymentMethods.retrieve(paymentMethodId);
    } catch (error) {
      console.error('Error retrieving payment method:', error);
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to retrieve payment method',
        400
      );
    }
  }

  // Refund payment
  async refundPayment(paymentIntentId: string, amount?: number): Promise<Stripe.Refund> {
    try {
      const refund = await stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: amount ? Math.round(amount * 100) : undefined,
      });

      return refund;
    } catch (error) {
      console.error('Error creating refund:', error);
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to create refund',
        400
      );
    }
  }
}

export const stripeService = new StripeService();