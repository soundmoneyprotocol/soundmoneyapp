/**
 * Realms Governance Service
 * High-level service for managing SPL Governance operations
 * Intelligently switches between Realms API and SDK with fallback support
 */

import { realmsAPIService, RealmDAO, RealmProposal, UserGovernanceInfo } from './realmsAPIService';
import { realmsSDKService } from './realmsSDKService';

export interface GovernanceDAO {
  realmPk: string;
  name: string;
  description?: string;
  authority: string;
  tokenMint: string;
  communityToken: string;
  votingProposalCount: number;
  logoUrl?: string;
  websiteUrl?: string;
  source: 'api' | 'onchain';
}

export interface GovernanceProposal {
  proposalPk: string;
  realmPk: string;
  name: string;
  description: string;
  proposer: string;
  state: string;
  startTime: number;
  votingEndTime: number;
  voteStats: {
    yes: number;
    no: number;
    abstain: number;
    total: number;
  };
  timeRemaining: number; // milliseconds
  isActive: boolean;
  source: 'api' | 'onchain';
}

export interface UserGovernanceStats {
  walletAddress: string;
  votingPower: number;
  proposalsCreated: number;
  proposalsVotedOn: number;
  delegatingTo?: string;
  delegatedTokens: number;
  source: 'api' | 'onchain';
}

class RealmsGovernanceService {
  private useAPI = false;

  /**
   * Initialize with Realms API key
   * If no API key provided, will fall back to on-chain queries
   */
  initialize(apiKey?: string, apiBaseUrl?: string) {
    if (apiKey) {
      realmsAPIService.initialize(apiKey, apiBaseUrl);
      this.useAPI = realmsAPIService.isReady();
      console.log('🌐 Using Realms API for governance data');
    } else {
      console.log('⛓️ Using on-chain SDK for governance data (API not configured)');
    }
  }

  /**
   * Get list of all DAOs
   */
  async getDAOs(options?: {
    limit?: number;
    offset?: number;
    search?: string;
  }): Promise<GovernanceDAO[]> {
    try {
      if (this.useAPI) {
        const result = await realmsAPIService.listDAOs(options);
        return result.daos.map(dao => ({
          realmPk: dao.realmPk,
          name: dao.name,
          description: dao.shortDescription,
          authority: dao.authority,
          tokenMint: dao.tokenMintAddress,
          communityToken: dao.communityTokenAddress,
          votingProposalCount: 0,
          logoUrl: dao.logoUrl,
          websiteUrl: dao.websiteUrl,
          source: 'api' as const,
        }));
      } else {
        console.log('ℹ️ On-chain DAO queries not yet implemented');
        return [];
      }
    } catch (error) {
      console.error('❌ Failed to get DAOs:', error);
      throw error;
    }
  }

  /**
   * Get specific DAO details
   */
  async getDAO(realmPk: string): Promise<GovernanceDAO> {
    try {
      if (this.useAPI) {
        const result = await realmsAPIService.getDAO(realmPk);
        return {
          realmPk: result.dao.realmPk,
          name: result.dao.name,
          description: result.dao.shortDescription,
          authority: result.dao.authority,
          tokenMint: result.dao.tokenMintAddress,
          communityToken: result.dao.communityTokenAddress,
          votingProposalCount: 0,
          logoUrl: result.dao.logoUrl,
          websiteUrl: result.dao.websiteUrl,
          source: 'api' as const,
        };
      } else {
        const realm = await realmsSDKService.getRealm(realmPk);
        return {
          realmPk: realm.address,
          name: realm.name,
          authority: realm.authority,
          tokenMint: realm.tokenMintAddress,
          communityToken: realm.communityTokenAddress,
          votingProposalCount: realm.votingProposalCount,
          source: 'onchain' as const,
        };
      }
    } catch (error) {
      console.error('❌ Failed to get DAO:', error);
      throw error;
    }
  }

  /**
   * Get proposals for a DAO
   */
  async getProposals(
    realmPk: string,
    filters?: {
      state?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<GovernanceProposal[]> {
    try {
      const now = Date.now();

      if (this.useAPI) {
        const result = await realmsAPIService.getDAOProposals(realmPk, filters);
        return result.proposals.map(proposal => ({
          proposalPk: proposal.proposalPk,
          realmPk: proposal.realmPk,
          name: proposal.name,
          description: proposal.description,
          proposer: proposal.proposer,
          state: proposal.state,
          startTime: proposal.startTime * 1000, // Convert to ms
          votingEndTime: proposal.votingEndTime * 1000,
          voteStats: {
            yes: proposal.voteData?.yesVotes || 0,
            no: proposal.voteData?.noVotes || 0,
            abstain: proposal.voteData?.abstainVotes || 0,
            total: proposal.voteData?.totalVotes || 0,
          },
          timeRemaining: Math.max(0, (proposal.votingEndTime * 1000) - now),
          isActive: proposal.state === 'Voting' || proposal.state === 'Draft',
          source: 'api' as const,
        }));
      } else {
        const governances = await realmsSDKService.getAllGovernances(realmPk);
        const allProposals: GovernanceProposal[] = [];

        for (const governance of governances) {
          const proposals = await realmsSDKService.getAllProposals(governance.address);
          allProposals.push(
            ...proposals.map(proposal => ({
              proposalPk: proposal.address,
              realmPk: realmPk,
              name: proposal.name,
              description: proposal.description,
              proposer: proposal.proposer,
              state: proposal.state,
              startTime: proposal.startTime * 1000,
              votingEndTime: proposal.votingEndTime * 1000,
              voteStats: {
                yes: proposal.voteCount.yes,
                no: proposal.voteCount.no,
                abstain: proposal.voteCount.abstain,
                total: proposal.voteCount.yes + proposal.voteCount.no + proposal.voteCount.abstain,
              },
              timeRemaining: Math.max(0, (proposal.votingEndTime * 1000) - now),
              isActive: proposal.state === 'Voting',
              source: 'onchain' as const,
            }))
          );
        }

        return allProposals;
      }
    } catch (error) {
      console.error('❌ Failed to get proposals:', error);
      throw error;
    }
  }

  /**
   * Get specific proposal details
   */
  async getProposal(proposalPk: string, realmPk: string): Promise<GovernanceProposal | null> {
    try {
      const proposals = await this.getProposals(realmPk, { limit: 100 });
      return proposals.find(p => p.proposalPk === proposalPk) || null;
    } catch (error) {
      console.error('❌ Failed to get proposal:', error);
      return null;
    }
  }

  /**
   * Get user governance participation stats
   */
  async getUserStats(walletAddress: string): Promise<UserGovernanceStats> {
    try {
      if (this.useAPI) {
        const userInfo = await realmsAPIService.getUserGovernanceInfo(walletAddress);
        return {
          walletAddress,
          votingPower: userInfo.governanceParticipation.voteWeight,
          proposalsCreated: userInfo.governanceParticipation.proposalsCreated,
          proposalsVotedOn: userInfo.governanceParticipation.proposalsVotedOn,
          delegatingTo: userInfo.delegatingTo,
          delegatedTokens: userInfo.delegatedTokens,
          source: 'api' as const,
        };
      } else {
        // For on-chain, we'd need a specific realm context
        console.warn('⚠️ User stats require realm context for on-chain queries');
        return {
          walletAddress,
          votingPower: 0,
          proposalsCreated: 0,
          proposalsVotedOn: 0,
          delegatedTokens: 0,
          source: 'onchain' as const,
        };
      }
    } catch (error) {
      console.error('❌ Failed to get user stats:', error);
      throw error;
    }
  }

  /**
   * Get governance participation leaderboard
   */
  async getLeaderboard(options?: {
    limit?: number;
    offset?: number;
    sortBy?: 'participation' | 'votes' | 'created';
  }): Promise<Array<{
    rank: number;
    walletAddress: string;
    score: number;
    proposalsCreated: number;
    proposalsVotedOn: number;
  }>> {
    try {
      if (this.useAPI) {
        const result = await realmsAPIService.getLeaderboard(options);
        return result.entries.map(entry => ({
          rank: entry.rank,
          walletAddress: entry.walletPk,
          score: entry.governanceParticipationScore,
          proposalsCreated: entry.proposalsCreated,
          proposalsVotedOn: entry.proposalsVotedOn,
        }));
      } else {
        console.log('ℹ️ On-chain leaderboard queries not yet implemented');
        return [];
      }
    } catch (error) {
      console.error('❌ Failed to get leaderboard:', error);
      throw error;
    }
  }

  /**
   * Cast a vote on a proposal
   */
  async castVote(
    proposalPk: string,
    choice: 'yes' | 'no' | 'abstain',
    weight: number
  ): Promise<{ transactionSignature: string }> {
    try {
      if (this.useAPI) {
        // API doesn't handle voting directly, use SDK
        return await realmsSDKService.castVote(proposalPk, '', choice, weight);
      } else {
        return await realmsSDKService.castVote(proposalPk, '', choice, weight);
      }
    } catch (error) {
      console.error('❌ Failed to cast vote:', error);
      throw error;
    }
  }

  /**
   * Get current data source (API or on-chain)
   */
  getDataSource(): 'api' | 'onchain' {
    return this.useAPI ? 'api' : 'onchain';
  }

  /**
   * Check if API is configured
   */
  isAPIConfigured(): boolean {
    return this.useAPI;
  }
}

export const realmsGovernanceService = new RealmsGovernanceService();
