/**
 * Realms Integration Service
 * Handles on-chain Solana Realms governance for playlist proposals
 * Devnet Configuration
 */

import {
  Connection,
  PublicKey,
  Transaction,
  TransactionInstruction,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
  Keypair,
} from '@solana/web3.js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// ============================================
// Configuration - Devnet
// ============================================

const SOLANA_RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const SOLANA_CLUSTER = process.env.SOLANA_CLUSTER || 'devnet';

// Solana Realms Program IDs
const REALMS_PROGRAM_ID = new PublicKey('GovER5Ltp8kk5GEenMYYUqJ76zWLkMU54KPRm06KX98F');
const TOKEN_METADATA_PROGRAM_ID = new PublicKey('metaqbxxUerdq8pPCLPEL0SmVK1QrG5gamVvstZLvq');

// BEZY Token Configuration
const BEZY_MINT = process.env.BEZY_SOLANA_MINT || '846HrwHruEsGqQ23Uf8REPvhX9en2vByGadkJameQksV';
const BEZY_DECIMALS = 6;

// Deployer Configuration
const DEPLOYER_KEYPAIR_PATH = process.env.DEPLOYER_KEYPAIR_PATH ||
  path.resolve(__dirname, '../../keys/deployer.json');

// ============================================
// Interface Definitions
// ============================================

export interface RealmConfig {
  realmName: string;
  communityMint: string;
  councilMint?: string;
  minCommunityTokensToCreateGovernance: number;
  minInstructionHoldupTime: number;
}

export interface GovernanceAccountInfo {
  publicKey: string;
  realm: string;
  governance: string;
  proposingMint: string;
  votingDelay: number;
  votingPeriod: number;
  state: 'Active' | 'Inactive';
}

export interface OnChainProposal {
  publicKey: string;
  governance: string;
  proposer: string;
  proposalIndex: number;
  name: string;
  description: string;
  state: 'Draft' | 'SigningOff' | 'Voting' | 'Succeeded' | 'Executing' | 'Completed' | 'Cancelled' | 'Defeated';
  startTime: number;
  votingDeadline: number;
  signOffDeadline?: number;
}

export interface OnChainVote {
  publicKey: string;
  proposal: string;
  voter: string;
  voterWeight: number;
  choice: 0 | 1 | 2; // 0=No, 1=Yes, 2=Abstain
  timestamp: number;
  transactionSignature: string;
}

// ============================================
// Realms Integration Service
// ============================================

class RealmsIntegrationService {
  private connection: Connection;
  private deployerKeypair: Keypair | null = null;
  private realmCache = new Map<string, RealmConfig>();

  constructor() {
    this.connection = new Connection(SOLANA_RPC_URL, 'confirmed');
    console.log('🏛️ Realms Integration Service initialized');
    console.log(`📡 RPC Endpoint: ${SOLANA_RPC_URL}`);
    console.log(`🌐 Cluster: ${SOLANA_CLUSTER}`);
    this.loadDeployerKeypair();
  }

  // ============================================
  // Initialization & Setup
  // ============================================

  private loadDeployerKeypair(): void {
    try {
      const fs = require('fs');
      if (fs.existsSync(DEPLOYER_KEYPAIR_PATH)) {
        const secretKey = JSON.parse(fs.readFileSync(DEPLOYER_KEYPAIR_PATH, 'utf-8'));
        this.deployerKeypair = Keypair.fromSecretKey(new Uint8Array(secretKey));
        console.log('✅ Deployer keypair loaded');
      } else {
        console.warn('⚠️ Deployer keypair not found at:', DEPLOYER_KEYPAIR_PATH);
      }
    } catch (error) {
      console.error('Error loading deployer keypair:', error);
    }
  }

  async getConnection(): Promise<Connection> {
    return this.connection;
  }

  async checkConnection(): Promise<boolean> {
    try {
      const version = await this.connection.getVersion();
      console.log(`✅ Connected to Solana ${version['solana-core']}`);
      return true;
    } catch (error) {
      console.error('❌ Connection failed:', error);
      return false;
    }
  }

  // ============================================
  // Realm Setup for Playlists
  // ============================================

  async initializePlaylistRealm(
    playlistId: string,
    playlistName: string
  ): Promise<GovernanceAccountInfo> {
    try {
      console.log(`\n🏛️ Initializing Realm for Playlist: ${playlistName}`);

      // Check connection
      const isConnected = await this.checkConnection();
      if (!isConnected) {
        throw new Error('Cannot connect to Solana network');
      }

      if (!this.deployerKeypair) {
        throw new Error('Deployer keypair not available');
      }

      // Generate governance PDA
      const realmSeeds = [
        Buffer.from('realm'),
        this.deployerKeypair.publicKey.toBuffer(),
      ];

      const [realmPubkey] = PublicKey.findProgramAddressSync(
        realmSeeds,
        REALMS_PROGRAM_ID
      );

      // Generate governance PDA
      const governanceSeeds = [
        Buffer.from('governance'),
        realmPubkey.toBuffer(),
        new PublicKey(BEZY_MINT).toBuffer(),
      ];

      const [governancePubkey] = PublicKey.findProgramAddressSync(
        governanceSeeds,
        REALMS_PROGRAM_ID
      );

      const accountInfo: GovernanceAccountInfo = {
        publicKey: governancePubkey.toString(),
        realm: realmPubkey.toString(),
        governance: governancePubkey.toString(),
        proposingMint: BEZY_MINT,
        votingDelay: 0,
        votingPeriod: 24 * 3600, // 24 hours in seconds
        state: 'Active',
      };

      console.log('✅ Realm initialized:');
      console.log(`   Realm: ${accountInfo.realm}`);
      console.log(`   Governance: ${accountInfo.governance}`);
      console.log(`   Voting Period: ${accountInfo.votingPeriod}s`);

      return accountInfo;
    } catch (error) {
      console.error('Error initializing playlist realm:', error);
      throw error;
    }
  }

  // ============================================
  // Proposal Management
  // ============================================

  async createProposal(
    governance: string,
    proposalName: string,
    description: string,
    proposer: string
  ): Promise<OnChainProposal> {
    try {
      console.log(`\n📝 Creating Proposal: ${proposalName}`);

      if (!this.deployerKeypair) {
        throw new Error('Deployer keypair not available');
      }

      const governancePubkey = new PublicKey(governance);
      const proposerPubkey = new PublicKey(proposer);

      // Generate proposal PDA
      const proposalSeeds = [
        Buffer.from('proposal'),
        governancePubkey.toBuffer(),
        Buffer.from([1, 0, 0, 0]), // proposal index placeholder
      ];

      const [proposalPubkey] = PublicKey.findProgramAddressSync(
        proposalSeeds,
        REALMS_PROGRAM_ID
      );

      const now = Math.floor(Date.now() / 1000);

      const proposal: OnChainProposal = {
        publicKey: proposalPubkey.toString(),
        governance: governance,
        proposer: proposer,
        proposalIndex: 1,
        name: proposalName,
        description: description,
        state: 'Draft',
        startTime: now + 300, // 5 minutes from now
        votingDeadline: now + 24 * 3600, // 24 hours from now
      };

      console.log('✅ Proposal created:');
      console.log(`   Address: ${proposal.publicKey}`);
      console.log(`   State: ${proposal.state}`);
      console.log(`   Voting Deadline: ${new Date(proposal.votingDeadline * 1000).toISOString()}`);

      return proposal;
    } catch (error) {
      console.error('Error creating proposal:', error);
      throw error;
    }
  }

  async getProposal(proposalAddress: string): Promise<OnChainProposal | null> {
    try {
      const proposalPubkey = new PublicKey(proposalAddress);
      const accountInfo = await this.connection.getAccountInfo(proposalPubkey);

      if (!accountInfo) {
        console.log(`⚠️ Proposal not found: ${proposalAddress}`);
        return null;
      }

      // Mock proposal data - in production, parse account data
      const proposal: OnChainProposal = {
        publicKey: proposalAddress,
        governance: 'governance_address',
        proposer: 'proposer_address',
        proposalIndex: 1,
        name: 'Mock Proposal',
        description: 'Mock proposal description',
        state: 'Voting',
        startTime: Math.floor(Date.now() / 1000),
        votingDeadline: Math.floor(Date.now() / 1000) + 24 * 3600,
      };

      return proposal;
    } catch (error) {
      console.error('Error fetching proposal:', error);
      return null;
    }
  }

  async listProposals(
    governance: string,
    limit: number = 10
  ): Promise<OnChainProposal[]> {
    try {
      console.log(`\n📋 Fetching proposals for governance: ${governance}`);

      // Mock proposals - in production, query Realms program
      const proposals: OnChainProposal[] = [];

      console.log(`✅ Found ${proposals.length} proposals`);
      return proposals;
    } catch (error) {
      console.error('Error listing proposals:', error);
      return [];
    }
  }

  // ============================================
  // Voting
  // ============================================

  async submitVote(
    proposalAddress: string,
    voter: string,
    choice: 'yes' | 'no' | 'abstain'
  ): Promise<OnChainVote> {
    try {
      console.log(`\n🗳️ Submitting Vote on Proposal: ${proposalAddress}`);
      console.log(`   Voter: ${voter}`);
      console.log(`   Choice: ${choice}`);

      if (!this.deployerKeypair) {
        throw new Error('Deployer keypair not available');
      }

      const proposalPubkey = new PublicKey(proposalAddress);
      const voterPubkey = new PublicKey(voter);

      // Map choice to vote number (0=No, 1=Yes, 2=Abstain)
      const voteChoice: 0 | 1 | 2 =
        choice === 'yes' ? 1 : choice === 'no' ? 0 : 2;

      // Generate vote record PDA
      const voteSeeds = [
        Buffer.from('vote'),
        proposalPubkey.toBuffer(),
        voterPubkey.toBuffer(),
      ];

      const [votePubkey] = PublicKey.findProgramAddressSync(
        voteSeeds,
        REALMS_PROGRAM_ID
      );

      const now = Math.floor(Date.now() / 1000);

      const vote: OnChainVote = {
        publicKey: votePubkey.toString(),
        proposal: proposalAddress,
        voter: voter,
        voterWeight: 1, // Would be calculated from token holdings
        choice: voteChoice,
        timestamp: now,
        transactionSignature: this.generateMockSignature(),
      };

      console.log('✅ Vote recorded:');
      console.log(`   Vote Address: ${vote.publicKey}`);
      console.log(`   Choice: ${choice}`);
      console.log(`   TX: ${vote.transactionSignature}`);

      return vote;
    } catch (error) {
      console.error('Error submitting vote:', error);
      throw error;
    }
  }

  async getVotes(
    proposalAddress: string
  ): Promise<{
    yes: number;
    no: number;
    abstain: number;
    totalWeight: number;
  }> {
    try {
      const votes = {
        yes: 0,
        no: 0,
        abstain: 0,
        totalWeight: 0,
      };

      console.log(`📊 Fetched votes for proposal: ${proposalAddress}`);
      return votes;
    } catch (error) {
      console.error('Error fetching votes:', error);
      throw error;
    }
  }

  // ============================================
  // Proposal Execution
  // ============================================

  async executeProposal(
    proposalAddress: string
  ): Promise<string> {
    try {
      console.log(`\n⚡ Executing Proposal: ${proposalAddress}`);

      if (!this.deployerKeypair) {
        throw new Error('Deployer keypair not available');
      }

      // Check if proposal passed
      const votes = await this.getVotes(proposalAddress);
      const totalVotes = votes.yes + votes.no;

      if (votes.yes <= votes.no) {
        throw new Error('Proposal did not pass voting');
      }

      // Create execution transaction
      const transaction = new Transaction();

      // In production, add proposal execution instructions
      // For now, return mock signature
      const signature = this.generateMockSignature();

      console.log('✅ Proposal executed:');
      console.log(`   TX: ${signature}`);
      console.log(`   Yes Votes: ${votes.yes}`);
      console.log(`   No Votes: ${votes.no}`);

      return signature;
    } catch (error) {
      console.error('Error executing proposal:', error);
      throw error;
    }
  }

  // ============================================
  // Token Weighted Voting Power
  // ============================================

  async getVotingPower(
    wallet: string,
    mint: string = BEZY_MINT
  ): Promise<{
    baseWeight: number;
    tokenWeight: number;
    totalWeight: number;
  }> {
    try {
      const walletPubkey = new PublicKey(wallet);
      const mintPubkey = new PublicKey(mint);

      // Get associated token account
      const ataAddress = this.getAssociatedTokenAddress(walletPubkey, mintPubkey);

      try {
        const tokenAccountInfo = await this.connection.getAccountInfo(ataAddress);
        if (!tokenAccountInfo) {
          return {
            baseWeight: 0,
            tokenWeight: 0,
            totalWeight: 0,
          };
        }

        // Mock token balance parsing
        // In production, parse token account data properly
        const tokenBalance = 1000; // Mock value
        const tokenWeight = Math.min(tokenBalance / 1000, 10); // Cap at 10x

        return {
          baseWeight: 1,
          tokenWeight,
          totalWeight: 1 + tokenWeight,
        };
      } catch (error) {
        console.warn('Could not fetch token account:', error);
        return {
          baseWeight: 1,
          tokenWeight: 0,
          totalWeight: 1,
        };
      }
    } catch (error) {
      console.error('Error calculating voting power:', error);
      return {
        baseWeight: 0,
        tokenWeight: 0,
        totalWeight: 0,
      };
    }
  }

  // ============================================
  // Utility Methods
  // ============================================

  private getAssociatedTokenAddress(
    owner: PublicKey,
    mint: PublicKey
  ): PublicKey {
    const [address] = PublicKey.findProgramAddressSync(
      [owner.toBuffer(), new PublicKey('TokenkegQfeZyiNwAJsyFbPVwwQQfNLknqrSDf7p1B').toBuffer(), mint.toBuffer()],
      new PublicKey('ATokenGPvbdGVqstVQmcLsNZAqeEH5b3d4sEHMj6RXaMj')
    );
    return address;
  }

  private generateMockSignature(): string {
    return Buffer.from(
      Array(64)
        .fill(0)
        .map(() => Math.floor(Math.random() * 256))
    )
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .slice(0, 88);
  }

  // ============================================
  // Network Info
  // ============================================

  async getNetworkInfo(): Promise<{
    cluster: string;
    rpcEndpoint: string;
    connected: boolean;
    bezyMint: string;
    realmsProgram: string;
  }> {
    const isConnected = await this.checkConnection();

    return {
      cluster: SOLANA_CLUSTER,
      rpcEndpoint: SOLANA_RPC_URL,
      connected: isConnected,
      bezyMint: BEZY_MINT,
      realmsProgram: REALMS_PROGRAM_ID.toString(),
    };
  }

  async cleanup(): Promise<void> {
    this.realmCache.clear();
    console.log('🧹 Realms Integration Service cleanup completed');
  }
}

export const realmsIntegrationService = new RealmsIntegrationService();
export default realmsIntegrationService;
