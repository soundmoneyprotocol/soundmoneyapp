import { Router, Request, Response } from 'express';
import { stripeService } from '../services/stripe';
import { webhookRateLimitMiddleware } from '../middleware/rateLimit';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// Apply rate limiting to webhooks
router.use(webhookRateLimitMiddleware);

// Stripe webhook endpoint
router.post('/stripe', asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers['stripe-signature'] as string;

  if (!signature) {
    return res.status(400).json({
      success: false,
      error: 'Missing Stripe signature',
    });
  }

  try {
    // Validate webhook signature and parse event
    const event = stripeService.validateWebhookSignature(req.body, signature);

    console.log(`🪝 Received Stripe webhook: ${event.type}`);

    // Handle different event types
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentIntentSucceeded(event);
        break;

      case 'payment_intent.payment_failed':
        await handlePaymentIntentFailed(event);
        break;

      case 'payment_intent.canceled':
        await handlePaymentIntentCanceled(event);
        break;

      case 'payment_method.attached':
        await handlePaymentMethodAttached(event);
        break;

      case 'setup_intent.succeeded':
        await handleSetupIntentSucceeded(event);
        break;

      case 'customer.created':
        await handleCustomerCreated(event);
        break;

      case 'charge.dispute.created':
        await handleChargeDisputeCreated(event);
        break;

      default:
        console.log(`🤷‍♂️ Unhandled webhook event type: ${event.type}`);
    }

    res.json({
      success: true,
      message: 'Webhook processed successfully',
      eventType: event.type,
      eventId: event.id,
    });

  } catch (error) {
    console.error('❌ Webhook processing failed:', error);

    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Webhook processing failed',
    });
  }
}));

// Handler for successful payment intent
async function handlePaymentIntentSucceeded(event: any) {
  const paymentIntent = event.data.object;

  console.log(`✅ Payment succeeded: ${paymentIntent.id}`);

  try {
    await stripeService.processSuccessfulPayment(paymentIntent.id);

    // If this was a BEZY purchase, log the details
    if (paymentIntent.metadata?.type === 'bezy_purchase') {
      console.log(`🪙 BEZY Purchase completed:`, {
        userId: paymentIntent.metadata.userId,
        amount: paymentIntent.amount / 100,
        bezyTokens: paymentIntent.metadata.bezyTokens,
        transactionId: paymentIntent.metadata.transactionId,
      });
    }
  } catch (error) {
    console.error('Error processing successful payment:', error);
    // Note: We don't throw here to avoid webhook retry loops
  }
}

// Handler for failed payment intent
async function handlePaymentIntentFailed(event: any) {
  const paymentIntent = event.data.object;

  console.log(`❌ Payment failed: ${paymentIntent.id}`);

  try {
    const errorMessage = paymentIntent.last_payment_error?.message || 'Payment failed';
    await stripeService.processFailedPayment(paymentIntent.id, errorMessage);

    console.log(`💸 BEZY Purchase failed:`, {
      userId: paymentIntent.metadata?.userId,
      amount: paymentIntent.amount / 100,
      error: errorMessage,
    });
  } catch (error) {
    console.error('Error processing failed payment:', error);
  }
}

// Handler for canceled payment intent
async function handlePaymentIntentCanceled(event: any) {
  const paymentIntent = event.data.object;

  console.log(`🚫 Payment canceled: ${paymentIntent.id}`);

  try {
    await stripeService.processFailedPayment(paymentIntent.id, 'Payment canceled');
  } catch (error) {
    console.error('Error processing canceled payment:', error);
  }
}

// Handler for payment method attached
async function handlePaymentMethodAttached(event: any) {
  const paymentMethod = event.data.object;

  console.log(`💳 Payment method attached: ${paymentMethod.id}`);

  try {
    // Extract user ID from customer metadata if available
    if (paymentMethod.customer) {
      // We might want to update our records here
      console.log(`Payment method ${paymentMethod.id} attached to customer ${paymentMethod.customer}`);
    }
  } catch (error) {
    console.error('Error handling payment method attached:', error);
  }
}

// Handler for setup intent succeeded
async function handleSetupIntentSucceeded(event: any) {
  const setupIntent = event.data.object;

  console.log(`🔧 Setup intent succeeded: ${setupIntent.id}`);

  try {
    if (setupIntent.metadata?.userId && setupIntent.payment_method) {
      await stripeService.savePaymentMethod(
        setupIntent.metadata.userId,
        setupIntent.payment_method
      );
    }
  } catch (error) {
    console.error('Error handling setup intent succeeded:', error);
  }
}

// Handler for customer created
async function handleCustomerCreated(event: any) {
  const customer = event.data.object;

  console.log(`👤 Customer created: ${customer.id}`);

  // Log customer creation for debugging
  console.log(`New Stripe customer:`, {
    customerId: customer.id,
    email: customer.email,
    userId: customer.metadata?.userId,
  });
}

// Handler for charge dispute created
async function handleChargeDisputeCreated(event: any) {
  const dispute = event.data.object;

  console.log(`⚠️ Charge dispute created: ${dispute.id}`);

  // Log dispute for manual review
  console.log(`Dispute details:`, {
    disputeId: dispute.id,
    chargeId: dispute.charge,
    amount: dispute.amount / 100,
    reason: dispute.reason,
    status: dispute.status,
  });

  // TODO: Implement dispute handling logic
  // - Notify admin
  // - Lock related user account if necessary
  // - Update transaction status
}

// Test webhook endpoint (for development)
if (process.env.NODE_ENV === 'development') {
  router.post('/test', asyncHandler(async (req: Request, res: Response) => {
    console.log('🧪 Test webhook called:', {
      headers: req.headers,
      body: req.body,
    });

    res.json({
      success: true,
      message: 'Test webhook received',
      timestamp: new Date().toISOString(),
    });
  }));
}

export default router;