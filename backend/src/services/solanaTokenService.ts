/**
 * Solana Service for BEZY Token Airdrops
 * Handles SPL token operations and airdrops on Solana blockchain
 */
const NETWORK_ENV = process.env.EXPO_PUBLIC_SOLANA_NETWORK || 'devnet';
const RPC_ENDPOINTS: Record<SolanaNetwork, string> = {
    'mainnet-beta': 'https://api.mainnet-beta.solana.com',
    'testnet': 'https://api.testnet.solana.com',
    'devnet': 'https://api.devnet.solana.com',
    // Add local option (will use devnet as fallback in production)
  };
// Update TOKENS with your local mint:
  export const TOKENS = {
    SOL: {
      symbol: 'SOL',
      name: 'Solana',
      decimals: 9,
      mint: null,
    },
    BZY: {
      symbol: 'BZY',
      name: 'Bezy',
      decimals: 6,
      mint: 'YOUR_MINT_ADDRESS_HERE', // From your local token creation
    },
    USDC: {
      symbol: 'USDC',
      name: 'USD Coin',
      decimals: 6,
      mint: 'EPjFWaLb3odcccccccccccccccccccccccccccccccc',
    },
  };

import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  sendAndConfirmTransaction,
  LAMPORTS_PER_SOL
} from '@solana/web3.js';
import {
  createTransferInstruction,
  getAccount,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getMint
} from '@solana/spl-token';

interface AirdropTransaction {
  signature: string;
  recipient: string;
  amount: string;
  mint: string;
  blockNumber: number;
  timestamp: number;
  fees: number;
}

interface TokenBalance {
  balance: string;
  decimals: number;
  formatted: string;
}

interface AirdropResult {
  success: boolean;
  transaction?: AirdropTransaction;
  error?: string;
}

class SolanaTokenService {
  private connection: Connection;
  private adminKeypair: Keypair | null = null;
  private bezyMint: PublicKey | null = null;

  // Solana configuration for BEZY tokens
  private readonly SOLANA_CONFIG = {
    rpc_url: process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
    cluster: (process.env.SOLANA_CLUSTER || 'devnet') as 'devnet' | 'testnet' | 'mainnet-beta',
    bezy_mint_address: process.env.BEZY_SOLANA_MINT || '', // To be set in environment
    airdrop_amount: 40000, // 40,000 BEZY tokens
  };

  constructor() {
    this.connection = new Connection(this.SOLANA_CONFIG.rpc_url, 'confirmed');
    this.initializeService();
  }

  /**
   * Initialize the Solana service with admin keypair and BEZY mint
   */
  private async initializeService(): Promise<void> {
    try {
      // Initialize admin keypair from environment
      const adminPrivateKey = process.env.BEZY_AIRDROP_PRIVATE_KEY;
      if (adminPrivateKey) {
        const secretKey = Uint8Array.from(JSON.parse(adminPrivateKey));
        this.adminKeypair = Keypair.fromSecretKey(secretKey);
        console.log('✅ Solana: Admin keypair initialized:', this.adminKeypair.publicKey.toBase58());
      } else {
        console.warn('⚠️ Solana: No admin private key found - airdrop operations will be simulated');
      }

      // Initialize BEZY mint
      if (this.SOLANA_CONFIG.bezy_mint_address) {
        this.bezyMint = new PublicKey(this.SOLANA_CONFIG.bezy_mint_address);
        console.log('✅ Solana: BEZY mint initialized:', this.bezyMint.toBase58());
      } else {
        console.warn('⚠️ Solana: No BEZY mint address found - using placeholder');
      }

    } catch (error) {
      console.error('❌ Solana: Failed to initialize service:', error);
    }
  }

  /**
   * Get BEZY token balance for a wallet address
   */
  async getBezyBalance(walletAddress: string): Promise<TokenBalance> {
    try {
      if (!this.bezyMint) {
        throw new Error('BEZY mint not initialized');
      }

      const walletPublicKey = new PublicKey(walletAddress);

      // Get the associated token address
      const associatedTokenAddress = await getAssociatedTokenAddress(
        this.bezyMint,
        walletPublicKey
      );

      console.log(`🔍 Solana: Checking BEZY balance for ${walletAddress}`);

      try {
        // Get token account info
        const tokenAccount = await getAccount(this.connection, associatedTokenAddress);
        const mintInfo = await getMint(this.connection, this.bezyMint);

        const balanceString = tokenAccount.amount.toString();
        const formattedBalance = (Number(tokenAccount.amount) / Math.pow(10, mintInfo.decimals)).toString();

        console.log(`💰 Solana: Balance ${formattedBalance} BEZY (${balanceString} atoms)`);

        return {
          balance: balanceString,
          decimals: mintInfo.decimals,
          formatted: formattedBalance
        };
      } catch (accountError) {
        // Token account doesn't exist, balance is 0
        console.log(`💰 Solana: No token account found - balance is 0 BEZY`);
        return {
          balance: '0',
          decimals: 9, // Default SPL token decimals
          formatted: '0'
        };
      }

    } catch (error) {
      console.error('❌ Solana: Failed to get BEZY balance:', error);
      throw error;
    }
  }

  /**
   * Check if user is eligible to receive airdrop
   */
  async checkAirdropEligibility(
    walletAddress: string,
    sagaBurnTxHash?: string
  ): Promise<{
    eligible: boolean;
    current_balance: number;
    airdrop_amount: number;
    message: string;
    burn_verified: boolean;
  }> {
    try {
      const balanceResult = await this.getBezyBalance(walletAddress);
      const currentBalance = parseFloat(balanceResult.formatted);
      const airdropAmount = this.SOLANA_CONFIG.airdrop_amount;

      // In production, verify the SAGA burn transaction
      let burnVerified = true;
      if (sagaBurnTxHash) {
        // TODO: Implement cross-chain verification of SAGA burn transaction
        burnVerified = await this.verifySagaBurnTransaction(sagaBurnTxHash);
      }

      const eligible = burnVerified;

      return {
        eligible,
        current_balance: currentBalance,
        airdrop_amount: airdropAmount,
        burn_verified: burnVerified,
        message: eligible
          ? `Eligible for ${airdropAmount.toLocaleString()} BEZY airdrop!`
          : sagaBurnTxHash
            ? 'SAGA burn transaction not verified'
            : 'SAGA burn transaction required'
      };
    } catch (error) {
      console.error('❌ Solana: Failed to check airdrop eligibility:', error);
      return {
        eligible: false,
        current_balance: 0,
        airdrop_amount: this.SOLANA_CONFIG.airdrop_amount,
        burn_verified: false,
        message: 'Failed to check airdrop eligibility'
      };
    }
  }

  /**
   * Execute BEZY token airdrop to user's wallet
   */
  async executeAirdrop(
    recipientAddress: string,
    amount: number,
    sagaBurnTxHash: string
  ): Promise<AirdropResult> {
    try {
      if (!this.bezyMint || !this.adminKeypair) {
        throw new Error('Service not properly initialized');
      }

      const recipientPublicKey = new PublicKey(recipientAddress);

      console.log(`🪂 Solana: Initiating airdrop of ${amount} BEZY to ${recipientAddress}`);

      // Check eligibility first
      const eligibility = await this.checkAirdropEligibility(recipientAddress, sagaBurnTxHash);
      if (!eligibility.eligible) {
        return {
          success: false,
          error: `Airdrop not eligible: ${eligibility.message}`
        };
      }

      // Get mint info for decimals
      const mintInfo = await getMint(this.connection, this.bezyMint);
      const airdropAmountAtoms = BigInt(amount * Math.pow(10, mintInfo.decimals));

      // Get admin's token account
      const adminTokenAddress = await getAssociatedTokenAddress(
        this.bezyMint,
        this.adminKeypair.publicKey
      );

      // Get or create recipient's associated token account
      const recipientTokenAddress = await getAssociatedTokenAddress(
        this.bezyMint,
        recipientPublicKey
      );

      const transaction = new Transaction();

      // Check if recipient token account exists, create if not
      try {
        await getAccount(this.connection, recipientTokenAddress);
      } catch {
        // Token account doesn't exist, create it
        transaction.add(
          createAssociatedTokenAccountInstruction(
            this.adminKeypair.publicKey, // payer
            recipientTokenAddress,
            recipientPublicKey,
            this.bezyMint
          )
        );
      }

      // Add transfer instruction
      transaction.add(
        createTransferInstruction(
          adminTokenAddress,
          recipientTokenAddress,
          this.adminKeypair.publicKey,
          airdropAmountAtoms
        )
      );

      // For development: simulate the transaction
      const result = await this.simulateAirdropTransaction(recipientAddress, amount);

      /*
      // Production airdrop implementation:
      const signature = await sendAndConfirmTransaction(
        this.connection,
        transaction,
        [this.adminKeypair],
        { commitment: 'confirmed' }
      );

      const confirmationResult = await this.connection.getSignatureStatus(signature);
      const slot = confirmationResult.context.slot;
      */

      const airdropResult: AirdropTransaction = {
        signature: result.signature,
        recipient: recipientAddress,
        amount: amount.toString(),
        mint: this.bezyMint.toBase58(),
        blockNumber: result.slot,
        timestamp: Date.now(),
        fees: result.fees
      };

      console.log('✅ Solana: Airdrop transaction completed:', airdropResult);

      return {
        success: true,
        transaction: airdropResult
      };

    } catch (error) {
      console.error('❌ Solana: Airdrop transaction failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown airdrop error'
      };
    }
  }

  /**
   * Get transaction details by signature
   */
  async getTransactionDetails(signature: string): Promise<any> {
    try {
      const transaction = await this.connection.getTransaction(signature, {
        commitment: 'confirmed'
      });

      return {
        transaction,
        confirmed: transaction ? !transaction.meta?.err : false
      };
    } catch (error) {
      console.error('❌ Solana: Failed to get transaction details:', error);
      throw error;
    }
  }

  /**
   * Estimate transaction fees for airdrop
   */
  async estimateAirdropFees(recipientAddress: string): Promise<{
    baseFee: number;
    priorityFee: number;
    totalFee: number;
  }> {
    try {
      const recipientPublicKey = new PublicKey(recipientAddress);

      // Get recent blockhash and fee calculator
      const { feeCalculator } = await this.connection.getRecentBlockhash();
      const baseFee = feeCalculator.lamportsPerSignature;

      // Estimate transaction size (typical SPL token transfer)
      const estimatedSize = 300; // bytes
      const priorityFee = 0; // No priority fee for now

      const totalFee = baseFee + priorityFee;

      return {
        baseFee: baseFee / LAMPORTS_PER_SOL,
        priorityFee: priorityFee / LAMPORTS_PER_SOL,
        totalFee: totalFee / LAMPORTS_PER_SOL
      };
    } catch (error) {
      console.error('❌ Solana: Failed to estimate fees:', error);
      throw error;
    }
  }

  /**
   * Verify SAGA burn transaction (cross-chain verification)
   */
  private async verifySagaBurnTransaction(sagaTxHash: string): Promise<boolean> {
    try {
      // TODO: Implement actual verification by calling SAGA service
      // For now, simulate verification
      console.log(`🔍 Solana: Verifying SAGA burn transaction: ${sagaTxHash}`);

      // In production, this would:
      // 1. Query SAGA blockchain for the transaction
      // 2. Verify it's a valid burn of required amount
      // 3. Ensure it hasn't been used for previous airdrops

      return true; // Simulate successful verification
    } catch (error) {
      console.error('❌ Solana: Failed to verify SAGA burn:', error);
      return false;
    }
  }

  /**
   * Simulate airdrop transaction for development
   */
  private async simulateAirdropTransaction(
    recipientAddress: string,
    amount: number
  ): Promise<{ signature: string; slot: number; fees: number }> {
    console.log('🔄 Solana: Simulating airdrop transaction...');

    // Generate mock transaction signature
    const mockSignature = Array.from({length: 88}, () =>
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[
        Math.floor(Math.random() * 62)
      ]
    ).join('');

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    const result = {
      signature: mockSignature,
      slot: Math.floor(Date.now() / 1000),
      fees: 0.000005 // 5,000 lamports
    };

    console.log(`✅ Solana: Simulated airdrop transaction: ${result.signature}`);
    return result;
  }

  /**
   * Get Solana network information
   */
  async getNetworkInfo(): Promise<{
    cluster: string;
    slot: number;
    blockHeight: number;
    connected: boolean;
  }> {
    try {
      const [slot, blockHeight] = await Promise.all([
        this.connection.getSlot(),
        this.connection.getBlockHeight()
      ]);

      return {
        cluster: this.SOLANA_CONFIG.cluster,
        slot,
        blockHeight,
        connected: true
      };
    } catch (error) {
      console.error('❌ Solana: Failed to get network info:', error);
      return {
        cluster: this.SOLANA_CONFIG.cluster,
        slot: 0,
        blockHeight: 0,
        connected: false
      };
    }
  }

  /**
   * Create a new BEZY token mint (for testing purposes)
   */
  async createBezyMint(): Promise<{ mint: string; signature: string }> {
    try {
      if (!this.adminKeypair) {
        throw new Error('Admin keypair not initialized');
      }

      // For development: return mock mint
      const mockMint = Keypair.generate().publicKey.toBase58();
      const mockSignature = Array.from({length: 88}, () =>
        'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[
          Math.floor(Math.random() * 62)
        ]
      ).join('');

      console.log(`🪙 Solana: Created BEZY mint (simulated): ${mockMint}`);

      return {
        mint: mockMint,
        signature: mockSignature
      };

      /*
      // Production mint creation:
      const mintKeypair = Keypair.generate();

      const transaction = new Transaction().add(
        SystemProgram.createAccount({
          fromPubkey: this.adminKeypair.publicKey,
          newAccountPubkey: mintKeypair.publicKey,
          space: MintLayout.span,
          lamports: await this.connection.getMinimumBalanceForRentExemption(MintLayout.span),
          programId: TOKEN_PROGRAM_ID,
        }),
        createInitializeMintInstruction(
          mintKeypair.publicKey,
          9, // decimals
          this.adminKeypair.publicKey, // mint authority
          this.adminKeypair.publicKey  // freeze authority
        )
      );

      const signature = await sendAndConfirmTransaction(
        this.connection,
        transaction,
        [this.adminKeypair, mintKeypair]
      );

      return {
        mint: mintKeypair.publicKey.toBase58(),
        signature
      };
      */
    } catch (error) {
      console.error('❌ Solana: Failed to create BEZY mint:', error);
      throw error;
    }
  }
}

export const solanaTokenService = new SolanaTokenService();
export default solanaTokenService;
export type { AirdropTransaction, TokenBalance, AirdropResult };