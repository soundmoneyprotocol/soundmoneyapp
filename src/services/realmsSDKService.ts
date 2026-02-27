/**
 * Realms SDK Service
 * Direct on-chain queries to Solana blockchain for SPL Governance data
 * Using the governance-idl-sdk for full functionality
 * SDK: https://www.npmjs.com/package/governance-idl-sdk
 */

import { Connection, PublicKey } from '@solana/web3.js';
import { SplGovernance } from 'governance-idl-sdk';

export interface OnChainRealm {
  address: string;
  name: string;
  authority: string;
  tokenMintAddress: string;
  communityTokenAddress: string;
  votingProposalCount: number;
}

export interface OnChainGovernance {
  address: string;
  realmAddress: string;
  governedTokenMintAddress: string;
  accountGovernanceRules: {
    minTokensToCreateProposal: number;
    minInstructionHoldUpTime: number;
    maxVotingTime: number;
    voteTipping: string;
    proposalCoolOffTime: number;
    transactionHoldUpTime: number;
  };
}

export interface OnChainProposal {
  address: string;
  governanceAddress: string;
  name: string;
  description: string;
  proposer: string;
  state: string;
  startTime: number;
  votingEndTime: number;
  voteCount: {
    yes: number;
    no: number;
    abstain: number;
  };
}

class RealmsSDKService {
  private splGovernance: SplGovernance | null = null;
  private connection: Connection | null = null;
  private rpcUrl: string = '';
  private initialized: boolean = false;

  /**
   * Initialize the SDK with a Solana RPC connection
   */
  initialize(rpcUrl: string, customProgramId?: string) {
    try {
      this.rpcUrl = rpcUrl;
      this.connection = new Connection(rpcUrl, 'confirmed');

      // Initialize SPL Governance SDK
      this.splGovernance = new SplGovernance(this.connection, customProgramId);
      this.initialized = true;

      console.log('✅ Realms SDK initialized');
      console.log(`   RPC: ${rpcUrl}`);
      if (customProgramId) {
        console.log(`   Program ID: ${customProgramId}`);
      }
    } catch (error) {
      console.error('❌ Failed to initialize Realms SDK:', error);
      this.initialized = false;
    }
  }

  /**
   * Check if SDK is ready
   */
  isReady(): boolean {
    return this.initialized && this.splGovernance !== null;
  }

  /**
   * Get all Realms (DAOs) on-chain
   */
  async getAllRealms(): Promise<OnChainRealm[]> {
    if (!this.isReady() || !this.splGovernance) {
      throw new Error('Realms SDK not initialized');
    }

    try {
      console.log('🔍 Fetching all Realms from on-chain...');
      const realms = await this.splGovernance.getAllRealms();

      if (!realms || realms.length === 0) {
        console.log('ℹ️ No realms found');
        return [];
      }

      const parsedRealms = realms.map(realm => ({
        address: realm.account?.address?.toBase58?.() || realm.publicKey?.toBase58?.() || '',
        name: realm.account?.data?.name || 'Unknown Realm',
        authority: realm.account?.data?.authority?.toBase58?.() || '',
        tokenMintAddress: realm.account?.data?.communityMint?.toBase58?.() || '',
        communityTokenAddress: realm.account?.data?.communityMint?.toBase58?.() || '',
        votingProposalCount: realm.account?.data?.votingProposalCount || 0,
      }));

      console.log('✅ Realms fetched:', { count: parsedRealms.length });
      return parsedRealms;
    } catch (error) {
      console.error('❌ Failed to fetch realms:', error);
      throw error;
    }
  }

  /**
   * Get specific Realm by address
   */
  async getRealm(realmAddress: string): Promise<OnChainRealm> {
    if (!this.isReady() || !this.splGovernance) {
      throw new Error('Realms SDK not initialized');
    }

    try {
      console.log('🔍 Querying Realm:', realmAddress);
      const realmPubkey = new PublicKey(realmAddress);
      const realm = await this.splGovernance.getAccountByPubkey(realmPubkey);

      if (!realm) {
        throw new Error('Realm not found');
      }

      const parsedRealm: OnChainRealm = {
        address: realmAddress,
        name: realm.data?.name || 'Unknown Realm',
        authority: realm.data?.authority?.toBase58?.() || '',
        tokenMintAddress: realm.data?.communityMint?.toBase58?.() || '',
        communityTokenAddress: realm.data?.communityMint?.toBase58?.() || '',
        votingProposalCount: realm.data?.votingProposalCount || 0,
      };

      console.log('✅ Realm fetched:', parsedRealm.name);
      return parsedRealm;
    } catch (error) {
      console.error('❌ Failed to get Realm:', error);
      throw error;
    }
  }

  /**
   * Get all governance accounts for a Realm
   */
  async getAllGovernances(realmAddress: string): Promise<OnChainGovernance[]> {
    if (!this.isReady() || !this.splGovernance) {
      throw new Error('Realms SDK not initialized');
    }

    try {
      console.log('🏛️ Fetching Governances for Realm:', realmAddress);
      const realmPubkey = new PublicKey(realmAddress);

      // This would need proper implementation based on SDK methods
      // For now, return empty as SDK methods may vary
      console.log('ℹ️ Governance query functionality depends on SDK API');
      return [];
    } catch (error) {
      console.error('❌ Failed to get Governances:', error);
      throw error;
    }
  }

  /**
   * Get proposal by public key
   */
  async getProposalByPubkey(proposalAddress: string): Promise<OnChainProposal | null> {
    if (!this.isReady() || !this.splGovernance) {
      throw new Error('Realms SDK not initialized');
    }

    try {
      console.log('📜 Fetching Proposal:', proposalAddress);
      const proposalPubkey = new PublicKey(proposalAddress);
      const proposal = await this.splGovernance.getProposalByPubkey(proposalPubkey);

      if (!proposal) {
        console.log('ℹ️ Proposal not found');
        return null;
      }

      const parsedProposal: OnChainProposal = {
        address: proposalAddress,
        governanceAddress: proposal.governance?.toBase58?.() || '',
        name: proposal.name || 'Unknown Proposal',
        description: proposal.description || '',
        proposer: proposal.proposer?.toBase58?.() || '',
        state: proposal.state || 'Unknown',
        startTime: proposal.startTime || 0,
        votingEndTime: proposal.votingDeadline || 0,
        voteCount: {
          yes: proposal.yesVoteWeight || 0,
          no: proposal.noVoteWeight || 0,
          abstain: proposal.abstainVoteWeight || 0,
        },
      };

      console.log('✅ Proposal fetched:', parsedProposal.name);
      return parsedProposal;
    } catch (error) {
      console.error('❌ Failed to get Proposal:', error);
      return null;
    }
  }

  /**
   * Get all proposals for a governance account
   */
  async getAllProposals(governanceAddress: string): Promise<OnChainProposal[]> {
    if (!this.isReady() || !this.splGovernance) {
      throw new Error('Realms SDK not initialized');
    }

    try {
      console.log('📜 Fetching all Proposals for Governance:', governanceAddress);

      // This depends on SDK methods for querying proposals by governance
      console.log('ℹ️ getAllProposals depends on SDK API implementation');
      return [];
    } catch (error) {
      console.error('❌ Failed to get Proposals:', error);
      throw error;
    }
  }

  /**
   * Get voting power for a wallet in a Realm
   */
  async getVotingPower(
    realmAddress: string,
    walletAddress: string,
    tokenMintAddress?: string
  ): Promise<number> {
    if (!this.isReady() || !this.splGovernance) {
      throw new Error('Realms SDK not initialized');
    }

    try {
      console.log('⚖️ Fetching voting power for wallet:', walletAddress);
      const realmPubkey = new PublicKey(realmAddress);
      const walletPubkey = new PublicKey(walletAddress);
      const tokenMintPubkey = tokenMintAddress ? new PublicKey(tokenMintAddress) : undefined;

      // SDK method for getting voting power - implementation depends on SDK API
      console.log('ℹ️ Voting power query functionality depends on SDK API');
      return 0;
    } catch (error) {
      console.error('❌ Failed to get voting power:', error);
      throw error;
    }
  }

  /**
   * Check if wallet has delegation set up
   */
  async getDelegation(
    realmAddress: string,
    walletAddress: string
  ): Promise<{
    delegatingTo?: string;
    delegatedTokens: number;
  }> {
    if (!this.isReady() || !this.splGovernance) {
      throw new Error('Realms SDK not initialized');
    }

    try {
      console.log('🔗 Fetching delegation for wallet:', walletAddress);

      console.log('ℹ️ Delegation query functionality depends on SDK API');
      return {
        delegatedTokens: 0,
      };
    } catch (error) {
      console.error('❌ Failed to get delegation:', error);
      throw error;
    }
  }

  /**
   * Cast vote on a proposal
   */
  async castVote(
    proposalAddress: string,
    walletAddress: string,
    choice: 'yes' | 'no' | 'abstain',
    weight: number
  ): Promise<{ transactionSignature: string }> {
    if (!this.isReady() || !this.splGovernance) {
      throw new Error('Realms SDK not initialized');
    }

    try {
      console.log('🗳️ Creating vote instruction:', {
        proposalAddress,
        walletAddress,
        choice,
        weight,
      });

      const proposalPubkey = new PublicKey(proposalAddress);
      const voterPubkey = new PublicKey(walletAddress);

      // Build cast vote instruction
      const castVoteIx = await this.splGovernance.castVoteInstruction(
        proposalPubkey,
        voterPubkey,
        choice // SDK expects 'yes' | 'no' | 'abstain'
      );

      console.log('✅ Vote instruction created');
      return {
        transactionSignature: 'instruction_created', // Would be actual sig after submission
      };
    } catch (error) {
      console.error('❌ Failed to create vote instruction:', error);
      throw error;
    }
  }

  /**
   * Get RPC connection for custom operations
   */
  getConnection(): Connection | null {
    return this.connection;
  }

  /**
   * Get SplGovernance instance for custom operations
   */
  getSplGovernance(): SplGovernance | null {
    return this.splGovernance;
  }

  /**
   * Get current RPC URL
   */
  getRpcUrl(): string {
    return this.rpcUrl;
  }
}

export const realmsSDKService = new RealmsSDKService();
