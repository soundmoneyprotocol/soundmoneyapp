/**
 * Burn/Airdrop API Routes
 * Handles BEZY token burn on SAGA and airdrop on Solana
 */

import { Router } from 'express';
import { z } from 'zod';
import { supabase as db } from '../services/supabase';
import { sagaService } from '../services/sagaService';
import { solanaTokenService } from '../services/solanaTokenService';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/errorHandler';

const router = Router();

// Validation schemas
const initiateBurnAirdropSchema = z.object({
  saga_wallet_address: z.string().min(1, 'SAGA wallet address required'),
  solana_wallet_address: z.string().min(1, 'Solana wallet address required'),
  burn_amount: z.number().min(1).default(4000),
  airdrop_amount: z.number().min(1).default(40000),
});

const confirmBurnSchema = z.object({
  session_id: z.string().uuid('Invalid session ID'),
  saga_tx_hash: z.string().min(1, 'SAGA transaction hash required'),
});

const executeBurnSchema = z.object({
  saga_wallet_address: z.string().min(1, 'SAGA wallet address required'),
  amount: z.number().min(1000, 'Minimum burn amount is 1000 BEZY'),
  user_signature: z.string().optional(),
});

const executeAirdropSchema = z.object({
  solana_wallet_address: z.string().min(1, 'Solana wallet address required'),
  amount: z.number().min(1, 'Airdrop amount must be positive'),
  saga_tx_hash: z.string().min(1, 'SAGA burn transaction hash required'),
});

// 1. Initiate burn/airdrop session
router.post('/initiate', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  const validatedData = initiateBurnAirdropSchema.parse(req.body);

  try {
    // Create burn/airdrop session
    const session = await db.createBurnAirdropSession({
      user_id: userId,
      saga_wallet_address: validatedData.saga_wallet_address,
      solana_wallet_address: validatedData.solana_wallet_address,
      status: 'initiated',
      burn_amount: validatedData.burn_amount,
      airdrop_amount: validatedData.airdrop_amount,
      session_data: {
        initiated_at: new Date().toISOString(),
        ip_address: req.ip,
        user_agent: req.get('User-Agent'),
      },
    });

    console.log(`🚀 Burn/Airdrop session initiated for user ${userId}:`, session.id);

    res.json({
      success: true,
      data: {
        session,
        next_steps: [
          '1. Check burn eligibility on SAGA',
          '2. Execute burn transaction',
          '3. Confirm burn completion',
          '4. Execute airdrop on Solana'
        ]
      },
    });
  } catch (error) {
    console.error('❌ Failed to initiate burn/airdrop session:', error);
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to initiate session',
      500
    );
  }
}));

// 2. Check burn eligibility
router.get('/burn/eligibility/:walletAddress', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { walletAddress } = req.params;

  if (!walletAddress) {
    throw new AppError('Wallet address required', 400);
  }

  try {
    const eligibility = await sagaService.checkBurnEligibility(walletAddress);

    res.json({
      success: true,
      data: eligibility,
    });
  } catch (error) {
    console.error('❌ Failed to check burn eligibility:', error);
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to check eligibility',
      500
    );
  }
}));

// 3. Execute burn transaction
router.post('/burn/execute', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  const validatedData = executeBurnSchema.parse(req.body);

  try {
    // Check eligibility first
    const eligibility = await sagaService.checkBurnEligibility(validatedData.saga_wallet_address);
    if (!eligibility.eligible) {
      throw new AppError(`Burn not eligible: ${eligibility.message}`, 400);
    }

    // Execute burn transaction
    const burnResult = await sagaService.burnBezyTokens(
      validatedData.saga_wallet_address,
      validatedData.amount,
      validatedData.user_signature
    );

    // Create burn transaction record
    const burnTransaction = await db.createBurnTransaction({
      user_id: userId,
      saga_wallet_address: validatedData.saga_wallet_address,
      saga_tx_hash: burnResult.hash,
      burn_amount: validatedData.amount,
      status: 'pending',
      block_number: burnResult.blockNumber,
      gas_used: burnResult.gasUsed,
    });

    console.log(`🔥 Burn transaction executed for user ${userId}:`, burnTransaction.id);

    res.json({
      success: true,
      data: {
        burn_transaction: burnTransaction,
        saga_tx_hash: burnResult.hash,
        message: 'Burn transaction initiated successfully'
      },
    });
  } catch (error) {
    console.error('❌ Failed to execute burn:', error);
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to execute burn',
      500
    );
  }
}));

// 4. Confirm burn transaction
router.post('/burn/confirm', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  const validatedData = confirmBurnSchema.parse(req.body);

  try {
    // Get session
    const session = await db.getBurnAirdropSession(validatedData.session_id);
    if (!session || session.user_id !== userId) {
      throw new AppError('Session not found or unauthorized', 404);
    }

    // Get transaction details from SAGA
    const txDetails = await sagaService.getTransactionDetails(validatedData.saga_tx_hash);
    if (!txDetails.confirmed) {
      throw new AppError('Transaction not yet confirmed on SAGA blockchain', 400);
    }

    // Update burn transaction status
    const burnTransaction = await db.getBurnTransactionByHash(validatedData.saga_tx_hash);
    if (burnTransaction) {
      await db.updateBurnTransaction(burnTransaction.id, {
        status: 'confirmed',
        verified_at: new Date().toISOString(),
      });
    }

    // Update session status
    await db.updateBurnAirdropSession(validatedData.session_id, {
      status: 'burn_confirmed',
      burn_transaction_id: burnTransaction?.id,
    });

    console.log(`✅ Burn transaction confirmed for session ${validatedData.session_id}`);

    res.json({
      success: true,
      data: {
        message: 'Burn transaction confirmed',
        saga_tx_hash: validatedData.saga_tx_hash,
        session_status: 'burn_confirmed',
        next_step: 'Ready for airdrop execution'
      },
    });
  } catch (error) {
    console.error('❌ Failed to confirm burn:', error);
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to confirm burn',
      500
    );
  }
}));

// 5. Check airdrop eligibility
router.get('/airdrop/eligibility/:walletAddress', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { walletAddress } = req.params;
  const { saga_tx_hash } = req.query;

  if (!walletAddress) {
    throw new AppError('Wallet address required', 400);
  }

  try {
    const eligibility = await solanaTokenService.checkAirdropEligibility(
      walletAddress,
      saga_tx_hash as string
    );

    res.json({
      success: true,
      data: eligibility,
    });
  } catch (error) {
    console.error('❌ Failed to check airdrop eligibility:', error);
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to check eligibility',
      500
    );
  }
}));

// 6. Execute airdrop transaction
router.post('/airdrop/execute', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  const validatedData = executeAirdropSchema.parse(req.body);

  try {
    // Verify burn transaction exists and is confirmed
    const burnTransaction = await db.getBurnTransactionByHash(validatedData.saga_tx_hash);
    if (!burnTransaction || burnTransaction.status !== 'confirmed') {
      throw new AppError('Valid confirmed burn transaction required', 400);
    }

    // Check if airdrop already exists for this burn
    const existingAirdrop = await db.getUserAirdropTransactions(userId, 1);
    const burnAlreadyAirdropped = existingAirdrop.find(
      a => a.burn_transaction_id === burnTransaction.id
    );

    if (burnAlreadyAirdropped) {
      throw new AppError('Airdrop already executed for this burn transaction', 400);
    }

    // Execute airdrop
    const airdropResult = await solanaTokenService.executeAirdrop(
      validatedData.solana_wallet_address,
      validatedData.amount,
      validatedData.saga_tx_hash
    );

    if (!airdropResult.success) {
      throw new AppError(`Airdrop failed: ${airdropResult.error}`, 500);
    }

    // Create airdrop transaction record
    const airdropTransaction = await db.createAirdropTransaction({
      user_id: userId,
      burn_transaction_id: burnTransaction.id,
      solana_wallet_address: validatedData.solana_wallet_address,
      solana_tx_signature: airdropResult.transaction?.signature,
      airdrop_amount: validatedData.amount,
      status: airdropResult.transaction ? 'completed' : 'failed',
      fees_paid: airdropResult.transaction?.fees,
      executed_at: new Date().toISOString(),
    });

    // Update session if exists
    const sessions = await db.getUserBurnAirdropSessions(userId, 1);
    const activeSession = sessions.find(s => s.burn_transaction_id === burnTransaction.id);
    if (activeSession) {
      await db.updateBurnAirdropSession(activeSession.id, {
        status: 'completed',
        airdrop_transaction_id: airdropTransaction.id,
        completed_at: new Date().toISOString(),
      });
    }

    console.log(`🪂 Airdrop executed for user ${userId}:`, airdropTransaction.id);

    res.json({
      success: true,
      data: {
        airdrop_transaction: airdropTransaction,
        solana_tx_signature: airdropResult.transaction?.signature,
        message: 'Airdrop executed successfully'
      },
    });
  } catch (error) {
    console.error('❌ Failed to execute airdrop:', error);
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to execute airdrop',
      500
    );
  }
}));

// 7. Get session status
router.get('/session/:sessionId', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  const { sessionId } = req.params;

  try {
    const session = await db.getBurnAirdropSession(sessionId);
    if (!session || session.user_id !== userId) {
      throw new AppError('Session not found or unauthorized', 404);
    }

    // Get related transactions
    const burnTransaction = session.burn_transaction_id
      ? await db.getBurnTransaction(session.burn_transaction_id)
      : null;

    const airdropTransaction = session.airdrop_transaction_id
      ? await db.getAirdropTransaction(session.airdrop_transaction_id)
      : null;

    res.json({
      success: true,
      data: {
        session,
        burn_transaction: burnTransaction,
        airdrop_transaction: airdropTransaction,
      },
    });
  } catch (error) {
    console.error('❌ Failed to get session:', error);
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to get session',
      500
    );
  }
}));

// 8. Get user's burn/airdrop history
router.get('/history', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    throw new AppError('User not authenticated', 401);
  }

  const limit = parseInt(req.query.limit as string) || 10;

  try {
    const [sessions, burnTransactions, airdropTransactions] = await Promise.all([
      db.getUserBurnAirdropSessions(userId, limit),
      db.getUserBurnTransactions(userId, limit),
      db.getUserAirdropTransactions(userId, limit),
    ]);

    res.json({
      success: true,
      data: {
        sessions,
        burn_transactions: burnTransactions,
        airdrop_transactions: airdropTransactions,
      },
    });
  } catch (error) {
    console.error('❌ Failed to get history:', error);
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to get history',
      500
    );
  }
}));

// 9. Get network info (public endpoint)
router.get('/network/info', asyncHandler(async (_req, res) => {
  try {
    const [sagaNetwork, solanaNetwork] = await Promise.all([
      sagaService.getNetworkInfo(),
      solanaTokenService.getNetworkInfo(),
    ]);

    res.json({
      success: true,
      data: {
        saga: sagaNetwork,
        solana: solanaNetwork,
      },
    });
  } catch (error) {
    console.error('❌ Failed to get network info:', error);
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to get network info',
      500
    );
  }
}));

// 10. Get gas/fee estimates
router.get('/fees/estimate', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { saga_wallet, solana_wallet, burn_amount } = req.query;

  if (!saga_wallet || !solana_wallet || !burn_amount) {
    throw new AppError('Missing required parameters', 400);
  }

  try {
    const [sagaFees, solanaFees] = await Promise.all([
      sagaService.estimateBurnGas(saga_wallet as string, parseInt(burn_amount as string)),
      solanaTokenService.estimateAirdropFees(solana_wallet as string),
    ]);

    res.json({
      success: true,
      data: {
        saga_burn_fees: sagaFees,
        solana_airdrop_fees: solanaFees,
      },
    });
  } catch (error) {
    console.error('❌ Failed to estimate fees:', error);
    throw new AppError(
      error instanceof Error ? error.message : 'Failed to estimate fees',
      500
    );
  }
}));

export default router;