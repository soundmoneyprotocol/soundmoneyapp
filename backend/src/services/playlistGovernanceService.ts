/**
 * Playlist Governance Service
 * Handles proposal creation, voting, and governance management for token-curated playlists
 */

import { supabase as db } from './supabase';
import { realmsGovernanceService } from './realmsGovernanceService';
import { tokenCuratedPlaylistService } from './tokenCuratedPlaylistService';
import { creatorTokenService } from './creatorTokenService';

// ============================================
// Interface Definitions
// ============================================

export interface PlaylistProposalConfig {
  playlistName: string;
  description: string;
  tokenRequirements?: string[]; // Token IDs required for voting
  minVoteThreshold?: number;
  votingPeriodHours?: number;
  payolaEnabled?: boolean;
  inclusionFee?: number;
  curatorOverride?: boolean;
  autoRanking?: boolean;
}

export interface PlaylistGovernanceProposal {
  id: string;
  proposer: string;
  realm: string;
  governance: string;
  proposalState: 'Draft' | 'Voting' | 'Approved' | 'Rejected' | 'Executed';
  configHash: string;

  // Config
  config: PlaylistProposalConfig;

  // Timing
  createdAt: number;
  startTime: number;
  votingDeadline: number;
  executionTime?: number;

  // Voting Results
  approveVotes: number;
  rejectVotes: number;
  abstainVotes: number;
  totalVotes: number;

  // Execution
  playlistId?: string;
  transactionSignature?: string;
}

export interface Vote {
  id: string;
  proposalId: string;
  voter: string;
  choice: 'approve' | 'reject' | 'abstain';
  votingPower: number;
  timestamp: number;
  reasoning?: string;
}

export interface TrackVotingProposal {
  id: string;
  playlistId: string;
  trackId: string;
  voteType: 'include' | 'exclude' | 'rank_up' | 'rank_down';
  proposer: string;

  // Timing
  createdAt: number;
  votingDeadline: number;

  // Voting
  includeVotes: number;
  excludeVotes: number;
  rankUpVotes: number;
  rankDownVotes: number;
  votesByVoter: Map<string, number>; // voter -> voting power

  // Result
  approved: boolean;
  newPosition?: number;
}

export interface PayolaProposal {
  id: string;
  playlistId: string;
  trackId: string;
  proposer: string;
  feeAmount: number; // In BEZY
  message?: string;

  // Escrow
  escrowAccount: string;
  escrowedAmount: number;

  // Timing
  createdAt: number;
  votingDeadline: number;

  // Voting
  approveVotes: number;
  rejectVotes: number;
  votesByVoter: Map<string, number>;

  // Result
  approved: boolean;
  executed: boolean;
  escrowReleaseTime?: number;
}

export interface VotingPower {
  baseVotes: number;
  tokenMultiplier: number;
  totalVotingPower: number;
  heldTokens: Array<{
    tokenId: string;
    amount: number;
    weight: number;
  }>;
}

// ============================================
// Playlist Governance Service
// ============================================

class PlaylistGovernanceService {
  private proposalStorage = new Map<string, PlaylistGovernanceProposal>();
  private voteStorage = new Map<string, Vote[]>();
  private trackVotingStorage = new Map<string, TrackVotingProposal>();
  private payolaProposalStorage = new Map<string, PayolaProposal>();

  constructor() {
    console.log('🏛️ Playlist Governance Service initialized');
  }

  // ============================================
  // Playlist Governance Proposals
  // ============================================

  async createPlaylistProposal(
    proposer: string,
    config: PlaylistProposalConfig
  ): Promise<PlaylistGovernanceProposal> {
    try {
      const proposalId = this.generateProposalId();
      const now = Math.floor(Date.now() / 1000);
      const votingPeriodSeconds = (config.votingPeriodHours || 24) * 3600;

      const proposal: PlaylistGovernanceProposal = {
        id: proposalId,
        proposer,
        realm: process.env.SOLANA_REALM_ADDRESS || '',
        governance: process.env.SOLANA_GOVERNANCE_ADDRESS || '',
        proposalState: 'Draft',
        configHash: this.hashConfig(config),
        config,
        createdAt: now,
        startTime: now + 300, // 5 minute delay
        votingDeadline: now + votingPeriodSeconds + 300,
        approveVotes: 0,
        rejectVotes: 0,
        abstainVotes: 0,
        totalVotes: 0,
      };

      this.proposalStorage.set(proposalId, proposal);
      this.voteStorage.set(proposalId, []);

      console.log('✅ Playlist governance proposal created:', proposalId);
      return proposal;
    } catch (error) {
      console.error('Error creating playlist proposal:', error);
      throw error;
    }
  }

  async getPlaylistProposal(proposalId: string): Promise<PlaylistGovernanceProposal | null> {
    return this.proposalStorage.get(proposalId) || null;
  }

  async getPlaylistProposals(
    filters?: {
      proposer?: string;
      state?: string;
      limit?: number;
    }
  ): Promise<PlaylistGovernanceProposal[]> {
    let proposals = Array.from(this.proposalStorage.values());

    if (filters?.proposer) {
      proposals = proposals.filter(p => p.proposer === filters.proposer);
    }

    if (filters?.state) {
      proposals = proposals.filter(p => p.proposalState === filters.state);
    }

    // Sort by creation date descending
    proposals.sort((a, b) => b.createdAt - a.createdAt);

    return proposals.slice(0, filters?.limit || 20);
  }

  async submitPlaylistVote(
    proposalId: string,
    voter: string,
    choice: 'approve' | 'reject' | 'abstain',
    reasoning?: string
  ): Promise<Vote> {
    try {
      const proposal = await this.getPlaylistProposal(proposalId);
      if (!proposal) {
        throw new Error('Proposal not found');
      }

      const now = Math.floor(Date.now() / 1000);
      if (now < proposal.startTime) {
        throw new Error('Voting has not started');
      }

      if (now > proposal.votingDeadline) {
        throw new Error('Voting period has ended');
      }

      // Check voting power
      const votingPower = await this.calculateVotingPower(voter, proposal);
      if (votingPower.totalVotingPower === 0) {
        throw new Error('Insufficient voting power');
      }

      // Check for duplicate vote
      const existingVotes = this.voteStorage.get(proposalId) || [];
      if (existingVotes.some(v => v.voter === voter)) {
        throw new Error('Already voted on this proposal');
      }

      // Create vote record
      const vote: Vote = {
        id: this.generateVoteId(),
        proposalId,
        voter,
        choice,
        votingPower: votingPower.totalVotingPower,
        timestamp: now,
        reasoning,
      };

      // Update vote tally
      switch (choice) {
        case 'approve':
          proposal.approveVotes += votingPower.totalVotingPower;
          break;
        case 'reject':
          proposal.rejectVotes += votingPower.totalVotingPower;
          break;
        case 'abstain':
          proposal.abstainVotes += votingPower.totalVotingPower;
          break;
      }

      proposal.totalVotes += votingPower.totalVotingPower;

      // Store vote
      existingVotes.push(vote);
      this.voteStorage.set(proposalId, existingVotes);
      this.proposalStorage.set(proposalId, proposal);

      console.log('🗳️ Vote submitted:', choice, votingPower.totalVotingPower, 'power');
      return vote;
    } catch (error) {
      console.error('Error submitting vote:', error);
      throw error;
    }
  }

  async getPlaylistProposalStats(proposalId: string): Promise<{
    totalVotes: number;
    uniqueVoters: number;
    approvalPercentage: number;
    participationRate: number;
    votingPower: {
      approve: number;
      reject: number;
      abstain: number;
    };
  }> {
    const votes = this.voteStorage.get(proposalId) || [];
    const uniqueVoters = new Set(votes.map(v => v.voter)).size;
    const totalVotingPower = votes.reduce((sum, v) => sum + v.votingPower, 0);

    const approveVotes = votes
      .filter(v => v.choice === 'approve')
      .reduce((sum, v) => sum + v.votingPower, 0);

    const rejectVotes = votes
      .filter(v => v.choice === 'reject')
      .reduce((sum, v) => sum + v.votingPower, 0);

    const abstainVotes = votes
      .filter(v => v.choice === 'abstain')
      .reduce((sum, v) => sum + v.votingPower, 0);

    return {
      totalVotes: votes.length,
      uniqueVoters,
      approvalPercentage:
        totalVotingPower > 0
          ? Math.round((approveVotes / (approveVotes + rejectVotes)) * 100)
          : 0,
      participationRate: 0.75, // Mock value
      votingPower: {
        approve: approveVotes,
        reject: rejectVotes,
        abstain: abstainVotes,
      },
    };
  }

  // ============================================
  // Track Voting Proposals
  // ============================================

  async createTrackVotingProposal(
    playlistId: string,
    trackId: string,
    voteType: 'include' | 'exclude' | 'rank_up' | 'rank_down',
    proposer: string
  ): Promise<TrackVotingProposal> {
    try {
      const proposalId = this.generateTrackVotingId();
      const now = Math.floor(Date.now() / 1000);
      const votingPeriodSeconds = 24 * 3600; // 24 hours

      const proposal: TrackVotingProposal = {
        id: proposalId,
        playlistId,
        trackId,
        voteType,
        proposer,
        createdAt: now,
        votingDeadline: now + votingPeriodSeconds,
        includeVotes: 0,
        excludeVotes: 0,
        rankUpVotes: 0,
        rankDownVotes: 0,
        votesByVoter: new Map(),
        approved: false,
      };

      this.trackVotingStorage.set(proposalId, proposal);
      console.log('📝 Track voting proposal created:', proposalId);
      return proposal;
    } catch (error) {
      console.error('Error creating track voting proposal:', error);
      throw error;
    }
  }

  async submitTrackVote(
    proposalId: string,
    voter: string,
    playlistId: string
  ): Promise<void> {
    try {
      const proposal = this.trackVotingStorage.get(proposalId);
      if (!proposal) {
        throw new Error('Track voting proposal not found');
      }

      const now = Math.floor(Date.now() / 1000);
      if (now > proposal.votingDeadline) {
        throw new Error('Voting period has ended');
      }

      // Check voting power
      const votingPower = await this.calculatePlaylistVotingPower(
        voter,
        playlistId
      );
      if (votingPower.totalVotingPower === 0) {
        throw new Error('Insufficient voting power');
      }

      // Check for duplicate vote
      if (proposal.votesByVoter.has(voter)) {
        throw new Error('Already voted on this track');
      }

      // This would be called with voteType in actual implementation
      proposal.votesByVoter.set(voter, votingPower.totalVotingPower);
      this.trackVotingStorage.set(proposalId, proposal);

      console.log('📊 Track vote recorded:', voter, votingPower.totalVotingPower);
    } catch (error) {
      console.error('Error submitting track vote:', error);
      throw error;
    }
  }

  // ============================================
  // Payola Proposals
  // ============================================

  async createPayolaProposal(
    playlistId: string,
    trackId: string,
    proposer: string,
    feeAmount: number,
    message?: string
  ): Promise<PayolaProposal> {
    try {
      const proposalId = this.generatePayolaProposalId();
      const now = Math.floor(Date.now() / 1000);
      const votingPeriodSeconds = 24 * 3600; // 24 hours

      const proposal: PayolaProposal = {
        id: proposalId,
        playlistId,
        trackId,
        proposer,
        feeAmount,
        message,
        escrowAccount: this.generateEscrowAccount(),
        escrowedAmount: 0,
        createdAt: now,
        votingDeadline: now + votingPeriodSeconds,
        approveVotes: 0,
        rejectVotes: 0,
        votesByVoter: new Map(),
        approved: false,
        executed: false,
      };

      this.payolaProposalStorage.set(proposalId, proposal);
      console.log('💰 Payola proposal created:', proposalId, feeAmount, 'BEZY');
      return proposal;
    } catch (error) {
      console.error('Error creating payola proposal:', error);
      throw error;
    }
  }

  async submitPayolaVote(
    proposalId: string,
    voter: string,
    choice: 'approve' | 'reject',
    playlistId: string
  ): Promise<void> {
    try {
      const proposal = this.payolaProposalStorage.get(proposalId);
      if (!proposal) {
        throw new Error('Payola proposal not found');
      }

      const now = Math.floor(Date.now() / 1000);
      if (now > proposal.votingDeadline) {
        throw new Error('Voting period has ended');
      }

      // Check voting power
      const votingPower = await this.calculatePlaylistVotingPower(
        voter,
        playlistId
      );
      if (votingPower.totalVotingPower === 0) {
        throw new Error('Insufficient voting power');
      }

      // Check for duplicate vote
      if (proposal.votesByVoter.has(voter)) {
        throw new Error('Already voted on this proposal');
      }

      // Record vote
      proposal.votesByVoter.set(voter, votingPower.totalVotingPower);

      if (choice === 'approve') {
        proposal.approveVotes += votingPower.totalVotingPower;
      } else {
        proposal.rejectVotes += votingPower.totalVotingPower;
      }

      this.payolaProposalStorage.set(proposalId, proposal);
      console.log('💳 Payola vote recorded:', choice, votingPower.totalVotingPower);
    } catch (error) {
      console.error('Error submitting payola vote:', error);
      throw error;
    }
  }

  // ============================================
  // Voting Power Calculation
  // ============================================

  async calculateVotingPower(
    voter: string,
    proposal: PlaylistGovernanceProposal
  ): Promise<VotingPower> {
    try {
      let baseVotes = 1;
      let tokenMultiplier = 1;
      const heldTokens: VotingPower['heldTokens'] = [];

      if (proposal.config.tokenRequirements && proposal.config.tokenRequirements.length > 0) {
        // Get user's token holdings
        // This would integrate with creatorTokenService
        const userTokens: any[] = []; // Would fetch from service

        for (const requiredTokenId of proposal.config.tokenRequirements) {
          const holding = userTokens.find(t => t.id === requiredTokenId);
          if (holding) {
            const tokenWeight = Math.min(holding.amount * 0.01, 10); // Cap at 10x
            heldTokens.push({
              tokenId: requiredTokenId,
              amount: holding.amount,
              weight: tokenWeight,
            });
            tokenMultiplier += tokenWeight;
          }
        }
      }

      return {
        baseVotes,
        tokenMultiplier,
        totalVotingPower: baseVotes * tokenMultiplier,
        heldTokens,
      };
    } catch (error) {
      console.error('Error calculating voting power:', error);
      return {
        baseVotes: 0,
        tokenMultiplier: 0,
        totalVotingPower: 0,
        heldTokens: [],
      };
    }
  }

  async calculatePlaylistVotingPower(
    voter: string,
    playlistId: string
  ): Promise<VotingPower> {
    // Similar to calculateVotingPower but for playlist-specific voting
    // For now, return base voting power
    return {
      baseVotes: 1,
      tokenMultiplier: 1,
      totalVotingPower: 1,
      heldTokens: [],
    };
  }

  // ============================================
  // Utility Methods
  // ============================================

  private hashConfig(config: PlaylistProposalConfig): string {
    // Simple hash for config
    return Buffer.from(JSON.stringify(config)).toString('base64').slice(0, 32);
  }

  private generateProposalId(): string {
    return `proposal_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  private generateVoteId(): string {
    return `vote_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  private generateTrackVotingId(): string {
    return `track_vote_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  private generatePayolaProposalId(): string {
    return `payola_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  private generateEscrowAccount(): string {
    return `escrow_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  // Cleanup
  async cleanup(): Promise<void> {
    this.proposalStorage.clear();
    this.voteStorage.clear();
    this.trackVotingStorage.clear();
    this.payolaProposalStorage.clear();
    console.log('🧹 Playlist Governance Service cleanup completed');
  }
}

export const playlistGovernanceService = new PlaylistGovernanceService();
export default playlistGovernanceService;
