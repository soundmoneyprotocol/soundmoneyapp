/**
 * Realms Integration Routes
 * API endpoints for on-chain Solana Realms governance
 */

import { Router } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { realmsIntegrationService } from '../services/realmsIntegrationService';
import { playlistGovernanceService } from '../services/playlistGovernanceService';

const router = Router();

// ============================================
// Validation Schemas
// ============================================

const InitializeRealmSchema = z.object({
  playlistId: z.string(),
  playlistName: z.string().min(1).max(100),
});

const CreateProposalSchema = z.object({
  governance: z.string(),
  proposalName: z.string().min(1).max(100),
  description: z.string().max(500),
  proposer: z.string(),
});

const SubmitVoteSchema = z.object({
  proposalAddress: z.string(),
  choice: z.enum(['yes', 'no', 'abstain']),
});

const ExecuteProposalSchema = z.object({
  proposalAddress: z.string(),
});

// ============================================
// Health & Connection
// ============================================

/**
 * GET /api/realms/health
 * Check Realms integration health and Solana connection
 */
router.get(
  '/health',
  asyncHandler(async (req, res) => {
    try {
      const networkInfo = await realmsIntegrationService.getNetworkInfo();
      const isConnected = await realmsIntegrationService.checkConnection();

      res.json({
        success: true,
        data: {
          status: isConnected ? 'healthy' : 'disconnected',
          network: networkInfo,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : 'Health check failed',
        503
      );
    }
  })
);

/**
 * GET /api/realms/network-info
 * Get network and configuration information
 */
router.get(
  '/network-info',
  asyncHandler(async (req, res) => {
    try {
      const networkInfo = await realmsIntegrationService.getNetworkInfo();

      res.json({
        success: true,
        data: {
          network: networkInfo,
        },
      });
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to fetch network info',
        500
      );
    }
  })
);

// ============================================
// Realm Initialization
// ============================================

/**
 * POST /api/realms/initialize
 * Initialize a Realms governance account for a playlist
 */
router.post(
  '/initialize',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError('User not authenticated', 401);
    }

    const body = InitializeRealmSchema.parse(req.body);

    try {
      const accountInfo = await realmsIntegrationService.initializePlaylistRealm(
        body.playlistId,
        body.playlistName
      );

      res.status(201).json({
        success: true,
        data: {
          realm: {
            playlistId: body.playlistId,
            playlistName: body.playlistName,
            realmAddress: accountInfo.realm,
            governanceAddress: accountInfo.governance,
            proposingMint: accountInfo.proposingMint,
            votingPeriod: accountInfo.votingPeriod,
            state: accountInfo.state,
          },
        },
      });
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to initialize realm',
        400
      );
    }
  })
);

// ============================================
// Proposal Management
// ============================================

/**
 * POST /api/realms/proposals/create
 * Create an on-chain proposal
 */
router.post(
  '/proposals/create',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError('User not authenticated', 401);
    }

    const body = CreateProposalSchema.parse(req.body);

    try {
      const proposal = await realmsIntegrationService.createProposal(
        body.governance,
        body.proposalName,
        body.description,
        userId
      );

      res.status(201).json({
        success: true,
        data: {
          proposal: {
            address: proposal.publicKey,
            name: proposal.name,
            description: proposal.description,
            governance: proposal.governance,
            proposer: proposal.proposer,
            state: proposal.state,
            startTime: proposal.startTime,
            votingDeadline: proposal.votingDeadline,
          },
        },
      });
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to create proposal',
        400
      );
    }
  })
);

/**
 * GET /api/realms/proposals/:proposalAddress
 * Get proposal details from on-chain
 */
router.get(
  '/proposals/:proposalAddress',
  asyncHandler(async (req, res) => {
    const { proposalAddress } = req.params;

    try {
      const proposal = await realmsIntegrationService.getProposal(proposalAddress);

      if (!proposal) {
        throw new AppError('Proposal not found', 404);
      }

      const votes = await realmsIntegrationService.getVotes(proposalAddress);

      res.json({
        success: true,
        data: {
          proposal: {
            address: proposal.publicKey,
            name: proposal.name,
            description: proposal.description,
            state: proposal.state,
            governance: proposal.governance,
            proposer: proposal.proposer,
            startTime: proposal.startTime,
            votingDeadline: proposal.votingDeadline,
            voting: {
              yes: votes.yes,
              no: votes.no,
              abstain: votes.abstain,
              totalWeight: votes.totalWeight,
            },
          },
        },
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to fetch proposal',
        500
      );
    }
  })
);

/**
 * GET /api/realms/proposals
 * List proposals for a governance account
 */
router.get(
  '/proposals',
  asyncHandler(async (req, res) => {
    const governance = req.query.governance as string;
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);

    if (!governance) {
      throw new AppError('governance query parameter required', 400);
    }

    try {
      const proposals = await realmsIntegrationService.listProposals(governance, limit);

      res.json({
        success: true,
        data: {
          proposals: proposals.map(p => ({
            address: p.publicKey,
            name: p.name,
            state: p.state,
            startTime: p.startTime,
            votingDeadline: p.votingDeadline,
            proposer: p.proposer,
          })),
        },
      });
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to fetch proposals',
        500
      );
    }
  })
);

// ============================================
// Voting
// ============================================

/**
 * POST /api/realms/vote
 * Submit a vote on a proposal (on-chain)
 */
router.post(
  '/vote',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError('User not authenticated', 401);
    }

    const body = SubmitVoteSchema.parse(req.body);

    try {
      const vote = await realmsIntegrationService.submitVote(
        body.proposalAddress,
        userId,
        body.choice
      );

      res.status(201).json({
        success: true,
        data: {
          vote: {
            address: vote.publicKey,
            choice: body.choice,
            voterWeight: vote.voterWeight,
            timestamp: vote.timestamp,
            transactionSignature: vote.transactionSignature,
          },
        },
      });
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to submit vote',
        400
      );
    }
  })
);

/**
 * GET /api/realms/proposals/:proposalAddress/votes
 * Get votes for a proposal
 */
router.get(
  '/proposals/:proposalAddress/votes',
  asyncHandler(async (req, res) => {
    const { proposalAddress } = req.params;

    try {
      const votes = await realmsIntegrationService.getVotes(proposalAddress);

      res.json({
        success: true,
        data: {
          votes: {
            yes: votes.yes,
            no: votes.no,
            abstain: votes.abstain,
            totalWeight: votes.totalWeight,
            yesPercentage: votes.totalWeight > 0
              ? Math.round((votes.yes / votes.totalWeight) * 100)
              : 0,
          },
        },
      });
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to fetch votes',
        500
      );
    }
  })
);

// ============================================
// Proposal Execution
// ============================================

/**
 * POST /api/realms/execute
 * Execute a proposal (must pass voting first)
 */
router.post(
  '/execute',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError('User not authenticated', 401);
    }

    const body = ExecuteProposalSchema.parse(req.body);

    try {
      const signature = await realmsIntegrationService.executeProposal(
        body.proposalAddress
      );

      res.json({
        success: true,
        data: {
          execution: {
            proposalAddress: body.proposalAddress,
            executedBy: userId,
            transactionSignature: signature,
            timestamp: Math.floor(Date.now() / 1000),
          },
        },
      });
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to execute proposal',
        400
      );
    }
  })
);

// ============================================
// Voting Power
// ============================================

/**
 * GET /api/realms/voting-power/:wallet
 * Get voting power for a wallet
 */
router.get(
  '/voting-power/:wallet',
  asyncHandler(async (req, res) => {
    const { wallet } = req.params;
    const mint = req.query.mint as string;

    try {
      const votingPower = await realmsIntegrationService.getVotingPower(
        wallet,
        mint
      );

      res.json({
        success: true,
        data: {
          votingPower: {
            wallet,
            baseWeight: votingPower.baseWeight,
            tokenWeight: votingPower.tokenWeight,
            totalWeight: votingPower.totalWeight,
          },
        },
      });
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to calculate voting power',
        500
      );
    }
  })
);

export default router;
