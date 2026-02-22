/**
 * Transaction History Service
 * Manages transaction fetching, caching, and monitoring for Solana wallets
 * Provides real-time transaction tracking and historical queries
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { solanaRpcService, TransactionStatus } from './solanaRpcService';
import { ParsedTransactionWithMeta, ConfirmedSignatureInfo } from '@solana/web3.js';

export interface TransactionRecord {
  signature: string;
  blockTime?: number;
  slot: number;
  err?: any;
  memo?: string;
  status: 'success' | 'failed' | 'pending' | 'cached';
  cached: boolean;
  cachedAt?: number;
}

export interface TransactionDetails extends TransactionRecord {
  transaction?: ParsedTransactionWithMeta;
  from?: string;
  to?: string;
  amount?: number;
  fee?: number;
  type?: 'send' | 'receive' | 'swap' | 'mint' | 'unknown';
  description?: string;
}

export interface CachedTransaction {
  signature: string;
  status: TransactionStatus;
  cached_at: number;
  expires_at: number;
}

class TransactionHistoryService {
  private readonly STORAGE_KEY = 'transaction_history_cache';
  private readonly PENDING_TX_KEY = 'pending_transactions';
  private readonly CACHE_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours
  private pendingTransactions: Map<string, CachedTransaction> = new Map();
  private transactionCache: Map<string, CachedTransaction> = new Map();

  constructor() {
    this.initialize();
    console.log('📊 Transaction History Service initialized');
  }

  /**
   * Initialize service and load cached data
   */
  private async initialize(): Promise<void> {
    try {
      await this.loadCachedTransactions();
      console.log('✅ Transaction cache loaded from storage');
    } catch (error) {
      console.error('Failed to load transaction cache:', error);
    }
  }

  /**
   * Get transaction history for a wallet address
   */
  async getTransactionHistory(
    walletAddress: string,
    limit: number = 50,
    before?: string
  ): Promise<TransactionRecord[]> {
    try {
      console.log(
        `📜 Fetching transaction history for: ${walletAddress.substring(0, 12)}... (limit: ${limit})`
      );

      // Get signatures from RPC
      const signatures = await solanaRpcService.getAddressSignatures(
        walletAddress,
        limit,
        before
      );

      if (!signatures || signatures.length === 0) {
        console.log('ℹ️ No transactions found');
        return [];
      }

      // Convert to TransactionRecord format
      const transactions: TransactionRecord[] = signatures.map((sig) => ({
        signature: sig.signature,
        blockTime: sig.blockTime || undefined,
        slot: sig.slot,
        err: sig.err || undefined,
        memo: sig.memo || undefined,
        status: sig.err ? 'failed' : 'success',
        cached: false,
      }));

      console.log(`✅ Retrieved ${transactions.length} transactions`);

      // Cache the results
      await this.cacheTransactions(transactions);

      return transactions;
    } catch (error) {
      console.error('❌ Failed to fetch transaction history:', error);

      // Return cached transactions as fallback
      return await this.getCachedTransactionHistory();
    }
  }

  /**
   * Get detailed information about a specific transaction
   */
  async getTransactionDetails(signature: string): Promise<TransactionDetails | null> {
    try {
      console.log(`🔍 Fetching transaction details: ${signature.substring(0, 12)}...`);

      // Check cache first
      const cached = this.transactionCache.get(signature);
      if (cached && Date.now() < cached.expires_at) {
        console.log('📦 Using cached transaction');
        return {
          signature,
          status: cached.status.status,
          cached: true,
          cachedAt: cached.cached_at,
          blockTime: cached.cached_at,
          slot: 0,
        };
      }

      // Fetch from RPC
      const transaction = await solanaRpcService.getTransaction(signature);

      if (!transaction) {
        console.warn(`⚠️ Transaction not found: ${signature.substring(0, 12)}...`);
        return null;
      }

      // Parse transaction details
      const details = this.parseTransactionDetails(signature, transaction);

      // Cache the result
      await this.cacheTransaction({
        signature,
        status: { signature, status: 'success' },
        cached_at: Date.now(),
        expires_at: Date.now() + this.CACHE_EXPIRY,
      });

      console.log(`✅ Retrieved transaction details: ${signature.substring(0, 12)}...`);
      return details;
    } catch (error) {
      console.error('❌ Failed to get transaction details:', error);
      return null;
    }
  }

  /**
   * Track a pending transaction and wait for confirmation
   */
  async trackPendingTransaction(
    signature: string,
    timeout: number = 30000
  ): Promise<TransactionStatus> {
    try {
      console.log(`⏳ Tracking pending transaction: ${signature.substring(0, 12)}...`);

      // Add to pending transactions
      this.pendingTransactions.set(signature, {
        signature,
        status: { signature, status: 'pending' },
        cached_at: Date.now(),
        expires_at: Date.now() + timeout,
      });

      // Wait for confirmation
      const status = await solanaRpcService.confirmTransaction(signature, timeout);

      // Update status
      this.pendingTransactions.set(signature, {
        signature,
        status,
        cached_at: Date.now(),
        expires_at: Date.now() + this.CACHE_EXPIRY,
      });

      // Also cache in main transaction cache
      await this.cacheTransaction(this.pendingTransactions.get(signature)!);

      console.log(`✅ Transaction confirmed: ${signature.substring(0, 12)}...`);
      return status;
    } catch (error) {
      console.error('❌ Failed to track pending transaction:', error);

      const errorStatus: TransactionStatus = {
        signature,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      };

      // Cache the error
      this.pendingTransactions.set(signature, {
        signature,
        status: errorStatus,
        cached_at: Date.now(),
        expires_at: Date.now() + this.CACHE_EXPIRY,
      });

      return errorStatus;
    }
  }

  /**
   * Get pending transactions
   */
  getPendingTransactions(): TransactionRecord[] {
    const pending: TransactionRecord[] = [];

    for (const [signature, cached] of this.pendingTransactions.entries()) {
      if (Date.now() < cached.expires_at) {
        pending.push({
          signature,
          status: cached.status.status,
          cached: true,
          cachedAt: cached.cached_at,
          blockTime: cached.cached_at,
          slot: 0,
        });
      } else {
        this.pendingTransactions.delete(signature);
      }
    }

    return pending;
  }

  /**
   * Check status of a transaction
   */
  async getTransactionStatus(signature: string): Promise<TransactionStatus> {
    try {
      // Check cache first
      const cached = this.transactionCache.get(signature);
      if (cached && Date.now() < cached.expires_at) {
        console.log('📦 Using cached transaction status');
        return cached.status;
      }

      // Check pending
      const pending = this.pendingTransactions.get(signature);
      if (pending && Date.now() < pending.expires_at) {
        return pending.status;
      }

      // Fetch from RPC
      const status = await solanaRpcService.getTransactionStatus(signature);

      // Cache result
      await this.cacheTransaction({
        signature,
        status,
        cached_at: Date.now(),
        expires_at: Date.now() + this.CACHE_EXPIRY,
      });

      return status;
    } catch (error) {
      console.error('Failed to get transaction status:', error);
      return {
        signature,
        status: 'not_found',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Cache transactions locally
   */
  private async cacheTransactions(transactions: TransactionRecord[]): Promise<void> {
    try {
      for (const tx of transactions) {
        const cached: CachedTransaction = {
          signature: tx.signature,
          status: {
            signature: tx.signature,
            status: tx.status,
            blockTime: tx.blockTime,
            error: tx.err ? JSON.stringify(tx.err) : undefined,
          },
          cached_at: Date.now(),
          expires_at: Date.now() + this.CACHE_EXPIRY,
        };

        this.transactionCache.set(tx.signature, cached);
      }

      await this.saveTransactionCache();
    } catch (error) {
      console.error('Failed to cache transactions:', error);
    }
  }

  /**
   * Cache single transaction
   */
  private async cacheTransaction(cached: CachedTransaction): Promise<void> {
    try {
      this.transactionCache.set(cached.signature, cached);
      await this.saveTransactionCache();
    } catch (error) {
      console.error('Failed to cache transaction:', error);
    }
  }

  /**
   * Get cached transaction history (fallback when RPC unavailable)
   */
  private async getCachedTransactionHistory(): Promise<TransactionRecord[]> {
    try {
      const cached: TransactionRecord[] = [];

      for (const [signature, data] of this.transactionCache.entries()) {
        if (Date.now() < data.expires_at) {
          cached.push({
            signature,
            status: data.status.status,
            cached: true,
            cachedAt: data.cached_at,
            blockTime: data.status.blockTime,
            slot: 0,
          });
        } else {
          this.transactionCache.delete(signature);
        }
      }

      console.log(`📦 Returned ${cached.length} cached transactions`);
      return cached;
    } catch (error) {
      console.error('Failed to get cached transaction history:', error);
      return [];
    }
  }

  /**
   * Save transaction cache to storage
   */
  private async saveTransactionCache(): Promise<void> {
    try {
      const cacheArray = Array.from(this.transactionCache.values());
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(cacheArray));
      console.log(`💾 Cached ${cacheArray.length} transactions`);
    } catch (error) {
      console.error('Failed to save transaction cache:', error);
    }
  }

  /**
   * Load transaction cache from storage
   */
  private async loadCachedTransactions(): Promise<void> {
    try {
      const cached = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (cached) {
        const transactions: CachedTransaction[] = JSON.parse(cached);

        // Load valid transactions
        for (const tx of transactions) {
          if (Date.now() < tx.expires_at) {
            this.transactionCache.set(tx.signature, tx);
          }
        }

        console.log(`📂 Loaded ${this.transactionCache.size} cached transactions`);
      }
    } catch (error) {
      console.error('Failed to load transaction cache:', error);
    }
  }

  /**
   * Clear old cached transactions
   */
  async clearExpiredCache(): Promise<void> {
    try {
      let removed = 0;

      for (const [signature, cached] of this.transactionCache.entries()) {
        if (Date.now() >= cached.expires_at) {
          this.transactionCache.delete(signature);
          removed++;
        }
      }

      for (const [signature, pending] of this.pendingTransactions.entries()) {
        if (Date.now() >= pending.expires_at) {
          this.pendingTransactions.delete(signature);
          removed++;
        }
      }

      if (removed > 0) {
        await this.saveTransactionCache();
        console.log(`🧹 Cleared ${removed} expired transactions`);
      }
    } catch (error) {
      console.error('Failed to clear expired cache:', error);
    }
  }

  /**
   * Clear all cache
   */
  async clearCache(): Promise<void> {
    try {
      this.transactionCache.clear();
      this.pendingTransactions.clear();
      await AsyncStorage.removeItem(this.STORAGE_KEY);
      console.log('🧹 Cleared all transaction cache');
    } catch (error) {
      console.error('Failed to clear cache:', error);
    }
  }

  /**
   * Parse transaction to extract details
   */
  private parseTransactionDetails(
    signature: string,
    transaction: ParsedTransactionWithMeta
  ): TransactionDetails {
    const meta = transaction.transaction.meta;
    const message = transaction.transaction.message;

    // Extract fee
    const fee = meta?.fee || 0;

    // Determine transaction type and extract amounts
    let type: 'send' | 'receive' | 'swap' | 'mint' | 'unknown' = 'unknown';
    let amount = 0;
    let from: string | undefined;
    let to: string | undefined;

    // Simple heuristic: check if this is a token transfer
    if (message.instructions && message.instructions.length > 0) {
      const firstInstr = message.instructions[0];

      // This is a simplified parser - real implementation would need more logic
      if (firstInstr.parsed?.type === 'transfer') {
        type = 'send';
        from = firstInstr.parsed?.info?.source;
        to = firstInstr.parsed?.info?.destination;
        amount = firstInstr.parsed?.info?.tokenAmount?.uiAmount || 0;
      } else if (firstInstr.parsed?.type === 'transferChecked') {
        type = 'send';
        from = firstInstr.parsed?.info?.tokenSource;
        to = firstInstr.parsed?.info?.tokenDestination;
        amount = firstInstr.parsed?.info?.tokenAmount?.uiAmount || 0;
      }
    }

    return {
      signature,
      blockTime: transaction.blockTime,
      slot: transaction.slot,
      status: transaction.meta?.err ? 'failed' : 'success',
      cached: false,
      transaction,
      from,
      to,
      amount,
      fee,
      type,
      description: this.generateTransactionDescription(type, amount, fee),
    };
  }

  /**
   * Generate human-readable transaction description
   */
  private generateTransactionDescription(
    type: string,
    amount: number,
    fee: number
  ): string {
    const feeInSol = fee / 1_000_000_000;

    switch (type) {
      case 'send':
        return `Sent ${amount} tokens (Fee: ${feeInSol.toFixed(5)} SOL)`;
      case 'receive':
        return `Received ${amount} tokens`;
      case 'swap':
        return `Swapped tokens (Fee: ${feeInSol.toFixed(5)} SOL)`;
      case 'mint':
        return `Minted tokens`;
      default:
        return `Transaction (Fee: ${feeInSol.toFixed(5)} SOL)`;
    }
  }

  /**
   * Export transaction history as JSON
   */
  async exportTransactionHistory(walletAddress: string): Promise<string> {
    try {
      const history = await this.getTransactionHistory(walletAddress, 1000);
      const details = await Promise.all(
        history.map((tx) => this.getTransactionDetails(tx.signature))
      );

      return JSON.stringify(
        {
          walletAddress,
          exportedAt: new Date().toISOString(),
          transactions: details,
        },
        null,
        2
      );
    } catch (error) {
      console.error('Failed to export transaction history:', error);
      throw error;
    }
  }

  /**
   * Get cache statistics
   */
  getStatistics(): {
    cachedTransactions: number;
    pendingTransactions: number;
    cacheSize: number;
  } {
    return {
      cachedTransactions: this.transactionCache.size,
      pendingTransactions: this.pendingTransactions.size,
      cacheSize: this.transactionCache.size + this.pendingTransactions.size,
    };
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.transactionCache.clear();
    this.pendingTransactions.clear();
    console.log('🧹 Transaction History Service cleaned up');
  }
}

// Export singleton instance
export const transactionHistoryService = new TransactionHistoryService();
export default transactionHistoryService;
