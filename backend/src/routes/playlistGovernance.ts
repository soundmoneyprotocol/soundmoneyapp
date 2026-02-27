/**
 * Playlist Governance Routes
 * API endpoints for playlist governance proposals, voting, and management
 */

import { Router } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { playlistGovernanceService } from '../services/playlistGovernanceService';

const router = Router();

// ============================================
// Validation Schemas
// ============================================

const PlaylistProposalConfigSchema = z.object({
  playlistName: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  tokenRequirements: z.array(z.string()).optional(),
  minVoteThreshold: z.number().min(1).optional(),
  votingPeriodHours: z.number().min(1).max(168).optional(), // Max 1 week
  payolaEnabled: z.boolean().optional(),
  inclusionFee: z.number().min(0).optional(),
  curatorOverride: z.boolean().optional(),
  autoRanking: z.boolean().optional(),
});

const SubmitVoteSchema = z.object({
  choice: z.enum(['approve', 'reject', 'abstain']),
  reasoning: z.string().max(500).optional(),
});

const TrackVoteSchema = z.object({
  voteType: z.enum(['include', 'exclude', 'rank_up', 'rank_down']),
});

const PayolaProposalSchema = z.object({
  trackId: z.string(),
  feeAmount: z.number().min(1),
  message: z.string().max(500).optional(),
});

const PayolaVoteSchema = z.object({
  choice: z.enum(['approve', 'reject']),
});

// ============================================
// Playlist Governance Proposals
// ============================================

/**
 * POST /api/playlists/governance/create-proposal
 * Create a new playlist governance proposal
 */
router.post(
  '/create-proposal',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError('User not authenticated', 401);
    }

    // Validate request body
    const body = PlaylistProposalConfigSchema.parse(req.body);

    try {
      const proposal = await playlistGovernanceService.createPlaylistProposal(
        userId,
        body
      );

      res.status(201).json({
        success: true,
        data: {
          proposal: {
            id: proposal.id,
            playlistName: proposal.config.playlistName,
            proposer: proposal.proposer,
            state: proposal.proposalState,
            votingDeadline: proposal.votingDeadline,
            approveVotes: proposal.approveVotes,
            rejectVotes: proposal.rejectVotes,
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
 * GET /api/playlists/governance/proposals
 * Get playlist governance proposals
 */
router.get(
  '/proposals',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const state = req.query.state as string;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const proposer = req.query.proposer as string;

    try {
      const proposals = await playlistGovernanceService.getPlaylistProposals({
        state,
        limit,
        proposer,
      });

      res.json({
        success: true,
        data: {
          proposals: proposals.map(p => ({
            id: p.id,
            playlistName: p.config.playlistName,
            proposer: p.proposer,
            state: p.proposalState,
            createdAt: p.createdAt,
            votingDeadline: p.votingDeadline,
            approveVotes: p.approveVotes,
            rejectVotes: p.rejectVotes,
            totalVotes: p.totalVotes,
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

/**
 * GET /api/playlists/governance/:proposalId
 * Get a specific playlist governance proposal
 */
router.get(
  '/:proposalId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { proposalId } = req.params;

    try {
      const proposal = await playlistGovernanceService.getPlaylistProposal(
        proposalId
      );

      if (!proposal) {
        throw new AppError('Proposal not found', 404);
      }

      const stats = await playlistGovernanceService.getPlaylistProposalStats(
        proposalId
      );

      res.json({
        success: true,
        data: {
          proposal: {
            id: proposal.id,
            config: proposal.config,
            proposer: proposal.proposer,
            state: proposal.proposalState,
            createdAt: proposal.createdAt,
            votingDeadline: proposal.votingDeadline,
            voting: {
              approveVotes: proposal.approveVotes,
              rejectVotes: proposal.rejectVotes,
              abstainVotes: proposal.abstainVotes,
              totalVotes: proposal.totalVotes,
            },
            stats,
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
 * POST /api/playlists/governance/:proposalId/vote
 * Submit a vote on a playlist governance proposal
 */
router.post(
  '/:proposalId/vote',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError('User not authenticated', 401);
    }

    const { proposalId } = req.params;
    const body = SubmitVoteSchema.parse(req.body);

    try {
      const vote = await playlistGovernanceService.submitPlaylistVote(
        proposalId,
        userId,
        body.choice,
        body.reasoning
      );

      const stats = await playlistGovernanceService.getPlaylistProposalStats(
        proposalId
      );

      res.status(201).json({
        success: true,
        data: {
          vote: {
            id: vote.id,
            choice: vote.choice,
            votingPower: vote.votingPower,
            timestamp: vote.timestamp,
          },
          stats,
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
 * GET /api/playlists/governance/:proposalId/stats
 * Get voting statistics for a proposal
 */
router.get(
  '/:proposalId/stats',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { proposalId } = req.params;

    try {
      const stats = await playlistGovernanceService.getPlaylistProposalStats(
        proposalId
      );

      res.json({
        success: true,
        data: { stats },
      });
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to fetch stats',
        500
      );
    }
  })
);

// ============================================
// Track Voting
// ============================================

/**
 * POST /api/playlists/:playlistId/tracks/vote
 * Create a track voting proposal
 */
router.post(
  '/:playlistId/tracks/vote',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError('User not authenticated', 401);
    }

    const { playlistId } = req.params;
    const body = TrackVoteSchema.merge(
      z.object({
        trackId: z.string(),
      })
    ).parse(req.body);

    try {
      const proposal = await playlistGovernanceService.createTrackVotingProposal(
        playlistId,
        body.trackId,
        body.voteType,
        userId
      );

      res.status(201).json({
        success: true,
        data: {
          proposal: {
            id: proposal.id,
            playlistId: proposal.playlistId,
            trackId: proposal.trackId,
            voteType: proposal.voteType,
            votingDeadline: proposal.votingDeadline,
          },
        },
      });
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to create track voting',
        400
      );
    }
  })
);

/**
 * POST /api/playlists/:playlistId/tracks/:trackId/vote
 * Submit a vote on a track
 */
router.post(
  '/:playlistId/tracks/:trackId/vote',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError('User not authenticated', 401);
    }

    const { playlistId, trackId } = req.params;
    const body = TrackVoteSchema.parse(req.body);

    try {
      // For now, just acknowledge the vote
      res.status(201).json({
        success: true,
        data: {
          vote: {
            voter: userId,
            playlistId,
            trackId,
            voteType: body.voteType,
            timestamp: Math.floor(Date.now() / 1000),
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
 * GET /api/playlists/:playlistId/tracks/proposals
 * Get pending track voting proposals
 */
router.get(
  '/:playlistId/tracks/proposals',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    // This would fetch pending track voting proposals
    res.json({
      success: true,
      data: {
        proposals: [],
      },
    });
  })
);

// ============================================
// Payola Governance
// ============================================

/**
 * POST /api/playlists/:playlistId/payola/propose
 * Create a payola proposal
 */
router.post(
  '/:playlistId/payola/propose',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError('User not authenticated', 401);
    }

    const { playlistId } = req.params;
    const body = PayolaProposalSchema.parse(req.body);

    try {
      const proposal = await playlistGovernanceService.createPayolaProposal(
        playlistId,
        body.trackId,
        userId,
        body.feeAmount,
        body.message
      );

      res.status(201).json({
        success: true,
        data: {
          proposal: {
            id: proposal.id,
            playlistId: proposal.playlistId,
            trackId: proposal.trackId,
            feeAmount: proposal.feeAmount,
            escrowAccount: proposal.escrowAccount,
            votingDeadline: proposal.votingDeadline,
          },
        },
      });
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : 'Failed to create payola proposal',
        400
      );
    }
  })
);

/**
 * POST /api/playlists/:playlistId/payola/:proposalId/vote
 * Vote on a payola proposal
 */
router.post(
  '/:playlistId/payola/:proposalId/vote',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError('User not authenticated', 401);
    }

    const { playlistId, proposalId } = req.params;
    const body = PayolaVoteSchema.parse(req.body);

    try {
      await playlistGovernanceService.submitPayolaVote(
        proposalId,
        userId,
        body.choice,
        playlistId
      );

      res.status(201).json({
        success: true,
        data: {
          vote: {
            proposalId,
            choice: body.choice,
            voter: userId,
            timestamp: Math.floor(Date.now() / 1000),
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
 * GET /api/playlists/:playlistId/payola/proposals
 * Get pending payola proposals
 */
router.get(
  '/:playlistId/payola/proposals',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    // This would fetch pending payola proposals for the playlist
    res.json({
      success: true,
      data: {
        proposals: [],
      },
    });
  })
);

// ============================================
// Voting Power
// ============================================

/**
 * GET /api/playlists/:playlistId/voting-power
 * Get user's voting power for a playlist
 */
router.get(
  '/:playlistId/voting-power',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError('User not authenticated', 401);
    }

    const { playlistId } = req.params;

    try {
      const votingPower = await playlistGovernanceService.calculatePlaylistVotingPower(
        userId,
        playlistId
      );

      res.json({
        success: true,
        data: {
          votingPower: {
            baseVotes: votingPower.baseVotes,
            tokenMultiplier: votingPower.tokenMultiplier,
            totalVotingPower: votingPower.totalVotingPower,
            heldTokens: votingPower.heldTokens,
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
