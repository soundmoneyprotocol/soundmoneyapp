/**
 * Solana RPC Service
 * Handles all RPC interactions with Solana blockchain
 * Manages connections, balance fetching, token queries, and transaction confirmations
 */

import {
  Connection,
  PublicKey,
  LAMPORTS_PER_SOL,
  ConfirmedSignatureInfo,
  ParsedTransactionWithMeta,
} from '@solana/web3.js';

export interface SolToken {
  mint: string;
  symbol: string;
  name: string;
  decimals: number;
  balance: string;
  uiAmount: number;
}

export interface TransactionStatus {
  signature: string;
  status: 'success' | 'failed' | 'pending' | 'not_found';
  blockTime?: number;
  error?: string;
}

class SolanaRpcService {
  private connection: Connection | null = null;
  private currentRpcUrl: string;
  private fallbackRpcUrls: string[] = [
    'https://api.devnet.solana.com',
    'https://api.testnet.solana.com',
  ];

  constructor(rpcUrl?: string) {
    this.currentRpcUrl =
      rpcUrl || process.env.EXPO_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';
    this.initializeConnection();
    console.log(`🔗 Solana RPC Service initialized with: ${this.currentRpcUrl}`);
  }

  /**
   * Initialize or reinitialize the RPC connection
   */
  private initializeConnection(): void {
    try {
      this.connection = new Connection(this.currentRpcUrl, 'confirmed');
      console.log('✅ RPC connection established');
    } catch (error) {
      console.error('❌ Failed to initialize RPC connection:', error);
      this.connection = null;
    }
  }

  /**
   * Ensure connection is ready
   */
  private ensureConnection(): Connection {
    if (!this.connection) {
      this.initializeConnection();
    }

    if (!this.connection) {
      throw new Error('Failed to establish RPC connection');
    }

    return this.connection;
  }

  /**
   * Switch to a different RPC endpoint
   */
  async switchRpcEndpoint(newRpcUrl: string): Promise<boolean> {
    try {
      console.log(`🔄 Switching RPC endpoint to: ${newRpcUrl}`);
      this.currentRpcUrl = newRpcUrl;
      this.initializeConnection();

      // Test the connection
      await this.testConnection();
      console.log('✅ Successfully switched to new RPC endpoint');
      return true;
    } catch (error) {
      console.error('❌ Failed to switch RPC endpoint:', error);
      // Try fallback
      return await this.tryFallbackRpc();
    }
  }

  /**
   * Try fallback RPC endpoints if primary fails
   */
  private async tryFallbackRpc(): Promise<boolean> {
    for (const fallbackUrl of this.fallbackRpcUrls) {
      try {
        console.log(`🔄 Trying fallback RPC: ${fallbackUrl}`);
        this.currentRpcUrl = fallbackUrl;
        this.initializeConnection();
        await this.testConnection();
        console.log('✅ Connected to fallback RPC');
        return true;
      } catch (error) {
        console.warn(`❌ Fallback RPC failed: ${fallbackUrl}`);
        continue;
      }
    }
    return false;
  }

  /**
   * Test RPC connection
   */
  async testConnection(): Promise<boolean> {
    try {
      const connection = this.ensureConnection();
      const version = await connection.getVersion();
      console.log(`✅ RPC connection test successful. Version: ${version['solana-core']}`);
      return true;
    } catch (error) {
      console.error('❌ RPC connection test failed:', error);
      return false;
    }
  }

  /**
   * Fetch SOL balance for a wallet
   */
  async getBalance(publicKeyString: string): Promise<number> {
    try {
      if (!publicKeyString) {
        throw new Error('Public key is required');
      }

      const connection = this.ensureConnection();
      const pubKey = new PublicKey(publicKeyString);

      console.log(`💰 Fetching SOL balance for: ${publicKeyString.substring(0, 12)}...`);

      const balance = await connection.getBalance(pubKey);
      const solBalance = balance / LAMPORTS_PER_SOL;

      console.log(`✅ SOL Balance: ${solBalance}`);
      return solBalance;
    } catch (error) {
      console.error('❌ Failed to fetch balance:', error);
      throw error;
    }
  }

  /**
   * Fetch all token balances (SPL tokens) for a wallet
   */
  async getTokenBalances(publicKeyString: string): Promise<SolToken[]> {
    try {
      if (!publicKeyString) {
        throw new Error('Public key is required');
      }

      const connection = this.ensureConnection();
      const pubKey = new PublicKey(publicKeyString);

      console.log(`🪙 Fetching token balances for: ${publicKeyString.substring(0, 12)}...`);

      // Token program ID
      const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJsyFbPVwwQQfozrF7zJ2VAMJT');

      const tokenAccounts = await connection.getParsedTokenAccountsByOwner(pubKey, {
        programId: TOKEN_PROGRAM_ID,
      });

      const tokens: SolToken[] = [];

      for (const account of tokenAccounts.value) {
        try {
          const parsedInfo = account.account.data.parsed.info;
          const mint = parsedInfo.mint;
          const balance = parsedInfo.tokenAmount.uiAmount || 0;

          if (balance > 0) {
            tokens.push({
              mint,
              symbol: this.getTokenSymbol(mint), // Will be generic until we fetch metadata
              name: this.getTokenName(mint),
              decimals: parsedInfo.tokenAmount.decimals,
              balance: parsedInfo.tokenAmount.amount,
              uiAmount: balance,
            });
          }
        } catch (err) {
          console.warn('Failed to parse token account:', err);
          continue;
        }
      }

      console.log(`✅ Found ${tokens.length} token balances`);
      return tokens;
    } catch (error) {
      console.error('❌ Failed to fetch token balances:', error);
      return [];
    }
  }

  /**
   * Get specific token balance
   */
  async getTokenBalance(
    publicKeyString: string,
    tokenMintString: string
  ): Promise<number | null> {
    try {
      const tokens = await this.getTokenBalances(publicKeyString);
      const token = tokens.find((t) => t.mint === tokenMintString);
      return token?.uiAmount || null;
    } catch (error) {
      console.error('Failed to get token balance:', error);
      return null;
    }
  }

  /**
   * Get the most recent blockhash for transactions
   */
  async getRecentBlockhash(): Promise<{
    blockhash: string;
    lastValidBlockHeight: number;
  }> {
    try {
      const connection = this.ensureConnection();
      const blockHash = await connection.getLatestBlockhash('confirmed');

      console.log(`📦 Latest blockhash: ${blockHash.blockhash.substring(0, 12)}...`);

      return {
        blockhash: blockHash.blockhash,
        lastValidBlockHeight: blockHash.lastValidBlockHeight,
      };
    } catch (error) {
      console.error('❌ Failed to get recent blockhash:', error);
      throw error;
    }
  }

  /**
   * Get transaction fees
   */
  async getTransactionFees(): Promise<{
    minRentExemption: number;
    recentPrioritizationFees: number;
  }> {
    try {
      const connection = this.ensureConnection();

      // Get minimum rent exemption for a token account (165 bytes)
      const minRentExemption = await connection.getMinimumBalanceForRentExemption(165);

      console.log(`💸 Min rent exemption: ${minRentExemption / LAMPORTS_PER_SOL} SOL`);

      // Get recent prioritization fees (returns in lamports)
      const recentFees = await connection.getRecentPrioritizationFees();
      const avgFee = recentFees.length > 0
        ? Math.ceil(recentFees.reduce((a, b) => a + b.prioritizationFee, 0) / recentFees.length)
        : 1000; // Default to 1000 lamports if no data

      return {
        minRentExemption,
        recentPrioritizationFees: avgFee,
      };
    } catch (error) {
      console.error('❌ Failed to get transaction fees:', error);
      return {
        minRentExemption: 2039280,
        recentPrioritizationFees: 1000,
      };
    }
  }

  /**
   * Get transaction signature status
   */
  async getTransactionStatus(signature: string): Promise<TransactionStatus> {
    try {
      const connection = this.ensureConnection();
      const status = await connection.getSignatureStatus(signature);

      if (!status || !status.value) {
        return {
          signature,
          status: 'not_found',
          error: 'Transaction not found',
        };
      }

      const { confirmationStatus, err } = status.value;

      if (err) {
        return {
          signature,
          status: 'failed',
          error: JSON.stringify(err),
        };
      }

      if (confirmationStatus === 'finalized') {
        return {
          signature,
          status: 'success',
        };
      }

      return {
        signature,
        status: 'pending',
      };
    } catch (error) {
      console.error('❌ Failed to get transaction status:', error);
      return {
        signature,
        status: 'not_found',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Wait for transaction confirmation with timeout
   */
  async confirmTransaction(
    signature: string,
    timeout: number = 30000,
    pollingInterval: number = 1000
  ): Promise<TransactionStatus> {
    try {
      const connection = this.ensureConnection();
      const startTime = Date.now();

      console.log(`⏳ Waiting for transaction confirmation: ${signature.substring(0, 12)}...`);

      while (Date.now() - startTime < timeout) {
        const status = await this.getTransactionStatus(signature);

        if (status.status === 'success') {
          console.log(`✅ Transaction confirmed: ${signature.substring(0, 12)}...`);
          return status;
        }

        if (status.status === 'failed') {
          console.error(`❌ Transaction failed: ${status.error}`);
          return status;
        }

        // Wait before polling again
        await new Promise((resolve) => setTimeout(resolve, pollingInterval));
      }

      throw new Error(`Transaction confirmation timeout after ${timeout}ms`);
    } catch (error) {
      console.error('❌ Transaction confirmation failed:', error);
      return {
        signature,
        status: 'not_found',
        error: error instanceof Error ? error.message : 'Confirmation timeout',
      };
    }
  }

  /**
   * Get transaction details
   */
  async getTransaction(signature: string): Promise<ParsedTransactionWithMeta | null> {
    try {
      const connection = this.ensureConnection();

      const transaction = await connection.getParsedTransaction(signature, {
        maxSupportedTransactionVersion: 0,
      });

      if (!transaction) {
        console.warn(`⚠️ Transaction not found: ${signature.substring(0, 12)}...`);
        return null;
      }

      console.log(`✅ Retrieved transaction: ${signature.substring(0, 12)}...`);
      return transaction;
    } catch (error) {
      console.error('❌ Failed to get transaction details:', error);
      return null;
    }
  }

  /**
   * Get address signatures (transaction history)
   */
  async getAddressSignatures(
    publicKeyString: string,
    limit: number = 50,
    before?: string
  ): Promise<ConfirmedSignatureInfo[]> {
    try {
      const connection = this.ensureConnection();
      const pubKey = new PublicKey(publicKeyString);

      console.log(
        `📜 Fetching ${limit} signatures for: ${publicKeyString.substring(0, 12)}...`
      );

      const signatures = await connection.getSignaturesForAddress(pubKey, {
        limit,
        before,
      });

      console.log(`✅ Retrieved ${signatures.length} signatures`);
      return signatures;
    } catch (error) {
      console.error('❌ Failed to get address signatures:', error);
      return [];
    }
  }

  /**
   * Get supply information
   */
  async getTokenSupply(tokenMintString: string): Promise<{
    uiAmount: number;
    decimals: number;
    amount: string;
  } | null> {
    try {
      const connection = this.ensureConnection();
      const mint = new PublicKey(tokenMintString);

      const supply = await connection.getTokenSupply(mint);

      return {
        uiAmount: supply.value.uiAmount || 0,
        decimals: supply.value.decimals,
        amount: supply.value.amount,
      };
    } catch (error) {
      console.error('❌ Failed to get token supply:', error);
      return null;
    }
  }

  /**
   * Get current RPC URL
   */
  getCurrentRpcUrl(): string {
    return this.currentRpcUrl;
  }

  /**
   * Get connection status
   */
  isConnected(): boolean {
    return this.connection !== null;
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.connection = null;
    console.log('🧹 Solana RPC Service cleaned up');
  }

  /**
   * Helper: Get token symbol from mint (will be generic until we have a mapping)
   */
  private getTokenSymbol(mint: string): string {
    // Common token mappings
    const tokenMap: Record<string, string> = {
      'EPjFWaLb3odccccccccccccccccccccccccPEPPER': 'USDC', // USDC Devnet
      'So11111111111111111111111111111111111111112': 'SOL', // Native SOL
      'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenErt': 'USDT', // USDT
    };

    return tokenMap[mint] || 'TOKEN';
  }

  /**
   * Helper: Get token name from mint
   */
  private getTokenName(mint: string): string {
    const nameMap: Record<string, string> = {
      'EPjFWaLb3odccccccccccccccccccccccccPEPPER': 'USD Coin',
      'So11111111111111111111111111111111111111112': 'Solana',
      'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenErt': 'Tether USD',
    };

    return nameMap[mint] || 'Unknown Token';
  }
}

// Export singleton instance
export const solanaRpcService = new SolanaRpcService();
export default solanaRpcService;
