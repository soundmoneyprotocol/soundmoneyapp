/**
 * Realms API Service
 * Integrates with the Realms (SPL Governance) API for on-chain DAO and proposal data
 * API Documentation: https://docs.realms.today/developer-resources/api
 *
 * Note: This API requires gated access with an API key
 * To request access: https://docs.realms.today/developer-resources/api
 */

export interface RealmDAO {
  realmPk: string;
  name: string;
  authority: string;
  governanceProgramId: string;
  tokenMintAddress: string;
  communityTokenAddress: string;
  shortDescription?: string;
  category?: string;
  logoUrl?: string;
  websiteUrl?: string;
  twitterHandle?: string;
  discordUrl?: string;
}

export interface DAOGovernanceConfig {
  minTokensToCreateProposal: number;
  minInstructionHoldUpTime: number;
  maxVotingTime: number;
  voteTipping: string;
  proposalCoolOffTime: number;
  transactionHoldUpTime: number;
}

export interface RealmProposal {
  proposalPk: string;
  realmPk: string;
  governanceId: string;
  name: string;
  description: string;
  proposer: string;
  state: 'Draft' | 'Voting' | 'Succeeded' | 'Defeated' | 'Executing' | 'Completed' | 'Cancelled';
  startTime: number;
  votingEndTime: number;
  createdAt: number;
  updatedAt: number;
  voteData?: {
    yesVotes: number;
    noVotes: number;
    abstainVotes: number;
    totalVotes: number;
  };
}

export interface UserGovernanceInfo {
  walletPk: string;
  delegatingTo?: string;
  delegatedTokens: number;
  governanceParticipation: {
    proposalsCreated: number;
    proposalsVotedOn: number;
    voteWeight: number;
  };
  votingHistory: {
    proposalPk: string;
    vote: 'yes' | 'no' | 'abstain';
    weight: number;
    timestamp: number;
  }[];
}

export interface LeaderboardEntry {
  walletPk: string;
  governanceParticipationScore: number;
  proposalsCreated: number;
  proposalsVotedOn: number;
  totalVoteWeight: number;
  rank: number;
}

class RealmsAPIService {
  private baseUrl: string = '';
  private apiKey: string = '';
  private isInitialized: boolean = false;

  /**
   * Initialize the Realms API service with API key
   * Get your API key from: https://docs.realms.today/developer-resources/api
   */
  initialize(apiKey: string, baseUrl: string = 'https://api.realms.today') {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
    this.isInitialized = !!apiKey;
    if (this.isInitialized) {
      console.log('✅ Realms API Service initialized');
    } else {
      console.warn('⚠️ Realms API Service: No API key provided. Using on-chain fallback.');
    }
  }

  /**
   * Check if API is properly initialized
   */
  isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Get all DAOs with pagination
   */
  async listDAOs(options: {
    limit?: number;
    offset?: number;
    search?: string;
  } = {}): Promise<{
    daos: RealmDAO[];
    total: number;
    hasMore: boolean;
  }> {
    if (!this.isInitialized) {
      throw new Error('Realms API not initialized. Provide API key via initialize()');
    }

    try {
      const params = new URLSearchParams();
      if (options.limit) params.append('limit', options.limit.toString());
      if (options.offset) params.append('offset', options.offset.toString());
      if (options.search) params.append('search', options.search);

      const url = `${this.baseUrl}/api/v1/daos?${params.toString()}`;
      console.log('📊 Fetching DAOs from Realms API:', url);

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        console.error('❌ Realms API error:', response.status, response.statusText);
        throw new Error(`Realms API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ DAOs fetched successfully:', { count: data.daos?.length || 0 });
      return data;
    } catch (error) {
      console.error('❌ Failed to list DAOs:', error);
      throw error;
    }
  }

  /**
   * Get specific DAO with governance configuration
   */
  async getDAO(realmPk: string): Promise<{
    dao: RealmDAO;
    governanceConfig: DAOGovernanceConfig;
  }> {
    if (!this.isInitialized) {
      throw new Error('Realms API not initialized. Provide API key via initialize()');
    }

    try {
      const url = `${this.baseUrl}/api/v1/daos/${realmPk}`;
      console.log('📋 Fetching DAO details from Realms API:', url);

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Realms API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ DAO details fetched successfully');
      return data;
    } catch (error) {
      console.error('❌ Failed to get DAO:', error);
      throw error;
    }
  }

  /**
   * Get proposals for a specific DAO
   */
  async getDAOProposals(realmPk: string, options: {
    state?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<{
    proposals: RealmProposal[];
    total: number;
    hasMore: boolean;
  }> {
    if (!this.isInitialized) {
      throw new Error('Realms API not initialized. Provide API key via initialize()');
    }

    try {
      const params = new URLSearchParams();
      if (options.state) params.append('state', options.state);
      if (options.limit) params.append('limit', options.limit.toString());
      if (options.offset) params.append('offset', options.offset.toString());

      const url = `${this.baseUrl}/api/v1/daos/${realmPk}/proposals?${params.toString()}`;
      console.log('📜 Fetching proposals from Realms API:', url);

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Realms API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ Proposals fetched successfully:', { count: data.proposals?.length || 0 });
      return data;
    } catch (error) {
      console.error('❌ Failed to get proposals:', error);
      throw error;
    }
  }

  /**
   * Get user governance participation data
   */
  async getUserGovernanceInfo(walletPk: string): Promise<UserGovernanceInfo> {
    if (!this.isInitialized) {
      throw new Error('Realms API not initialized. Provide API key via initialize()');
    }

    try {
      const url = `${this.baseUrl}/api/v1/user/${walletPk}`;
      console.log('👤 Fetching user governance info from Realms API:', url);

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Realms API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ User governance info fetched successfully');
      return data;
    } catch (error) {
      console.error('❌ Failed to get user governance info:', error);
      throw error;
    }
  }

  /**
   * Get governance participation leaderboard
   */
  async getLeaderboard(options: {
    limit?: number;
    offset?: number;
    sortBy?: 'participation' | 'votes' | 'created';
  } = {}): Promise<{
    entries: LeaderboardEntry[];
    total: number;
  }> {
    if (!this.isInitialized) {
      throw new Error('Realms API not initialized. Provide API key via initialize()');
    }

    try {
      const params = new URLSearchParams();
      if (options.limit) params.append('limit', options.limit.toString());
      if (options.offset) params.append('offset', options.offset.toString());
      if (options.sortBy) params.append('sortBy', options.sortBy);

      const url = `${this.baseUrl}/api/v1/leaderboard?${params.toString()}`;
      console.log('🏆 Fetching leaderboard from Realms API:', url);

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Realms API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ Leaderboard fetched successfully');
      return data;
    } catch (error) {
      console.error('❌ Failed to get leaderboard:', error);
      throw error;
    }
  }

  /**
   * Create a new DAO/Realm
   */
  async createDAO(config: {
    name: string;
    tokenMintAddress: string;
    authority: string;
    communityTokenAddress?: string;
  }): Promise<{ realmPk: string; transactionSignature: string }> {
    if (!this.isInitialized) {
      throw new Error('Realms API not initialized. Provide API key via initialize()');
    }

    try {
      const url = `${this.baseUrl}/api/v1/daos/create`;
      console.log('🔨 Creating new DAO via Realms API');

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(config),
      });

      if (!response.ok) {
        throw new Error(`Realms API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ DAO created successfully:', data.realmPk);
      return data;
    } catch (error) {
      console.error('❌ Failed to create DAO:', error);
      throw error;
    }
  }
}

export const realmsAPIService = new RealmsAPIService();
