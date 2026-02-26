/**
 * Solana Actions Service
 * Complete implementation of Solana Actions spec for Express.js
 * https://solana.com/docs/clients/javascript#actions
 */

import {
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  Connection,
} from '@solana/web3.js';
import { createTransferInstruction } from '@solana/spl-token';
import base58 from 'bs58';

export interface ActionMetadata {
  title: string;
  icon: string;
  description: string;
  label: string;
  disabled?: boolean;
  error?: {
    message: string;
  };
  links?: {
    actions: ActionButton[];
  };
}

export interface ActionButton {
  label: string;
  href: string;
  parameters?: ActionParameter[];
}

export interface ActionParameter {
  name: string;
  label: string;
  pattern?: string;
  patternDescription?: string;
  required?: boolean;
  type?: 'text' | 'number' | 'email' | 'url' | 'textarea';
  min?: string | number;
  max?: string | number;
  options?: Array<{ label: string; value: string }>;
}

export interface ActionRequest {
  account: string;
  [key: string]: string;
}

export interface ActionResponse {
  transaction: string;
  message?: string;
  links?: {
    next?: {
      type: 'action' | 'completed';
      href: string;
    };
  };
}

export interface ActionError {
  message: string;
}

export class SolanaActionsService {
  private connection: Connection;

  constructor(rpcUrl: string = 'https://api.devnet.solana.com') {
    this.connection = new Connection(rpcUrl, 'confirmed');
  }

  /**
   * Validate Solana address format
   */
  isValidAddress(address: string): boolean {
    try {
      const pubkey = new PublicKey(address);
      return PublicKey.isOnCurve(pubkey.toBuffer());
    } catch {
      return false;
    }
  }

  /**
   * Create unsigned transaction for SOL transfer
   */
  async createSolTransferTransaction(
    fromAccount: string,
    toAccount: string,
    amount: number
  ): Promise<string> {
    if (!this.isValidAddress(fromAccount)) {
      throw new Error('Invalid from account address');
    }
    if (!this.isValidAddress(toAccount)) {
      throw new Error('Invalid to account address');
    }
    if (amount <= 0) {
      throw new Error('Amount must be positive');
    }

    // Get recent blockhash
    const { blockhash } = await this.connection.getLatestBlockhash();

    const transaction = new Transaction({
      recentBlockhash: blockhash,
      feePayer: new PublicKey(fromAccount),
    }).add(
      SystemProgram.transfer({
        fromPubkey: new PublicKey(fromAccount),
        toPubkey: new PublicKey(toAccount),
        lamports: Math.floor(amount * LAMPORTS_PER_SOL),
      })
    );

    // Serialize and encode to base64
    const serialized = transaction.serialize({
      requireAllSignatures: false,
    });

    return Buffer.from(serialized).toString('base64');
  }

  /**
   * Create unsigned transaction for SPL token transfer
   */
  async createTokenTransferTransaction(
    fromTokenAccount: string,
    toTokenAccount: string,
    ownerAccount: string,
    amount: number,
    decimals: number = 6
  ): Promise<string> {
    if (!this.isValidAddress(fromTokenAccount)) {
      throw new Error('Invalid from token account');
    }
    if (!this.isValidAddress(toTokenAccount)) {
      throw new Error('Invalid to token account');
    }
    if (!this.isValidAddress(ownerAccount)) {
      throw new Error('Invalid owner account');
    }

    const { blockhash } = await this.connection.getLatestBlockhash();

    const transaction = new Transaction({
      recentBlockhash: blockhash,
      feePayer: new PublicKey(ownerAccount),
    }).add(
      createTransferInstruction(
        new PublicKey(fromTokenAccount),
        new PublicKey(toTokenAccount),
        new PublicKey(ownerAccount),
        BigInt(Math.floor(amount * Math.pow(10, decimals))),
        [],
        null as any
      )
    );

    const serialized = transaction.serialize({
      requireAllSignatures: false,
    });

    return Buffer.from(serialized).toString('base64');
  }

  /**
   * Decode base64 transaction (for debugging)
   */
  decodeTransaction(transactionBase64: string): Transaction {
    const buffer = Buffer.from(transactionBase64, 'base64');
    return Transaction.from(buffer);
  }

  /**
   * Validate request parameters
   */
  validateParams(
    params: Record<string, string>,
    required: string[]
  ): { valid: boolean; error?: string } {
    for (const param of required) {
      if (!params[param] || params[param].trim() === '') {
        return {
          valid: false,
          error: `Missing required parameter: ${param}`,
        };
      }
    }
    return { valid: true };
  }

  /**
   * Format action response error
   */
  formatError(message: string): ActionError {
    return { message };
  }

  /**
   * Create action metadata for SOL transfer
   */
  createSolTransferMetadata(
    title: string,
    icon: string,
    description: string,
    actions: ActionButton[]
  ): ActionMetadata {
    return {
      title,
      icon,
      description,
      label: 'Transfer',
      links: {
        actions,
      },
    };
  }

  /**
   * Create action metadata for token transfer
   */
  createTokenTransferMetadata(
    title: string,
    icon: string,
    description: string,
    tokenName: string,
    actions: ActionButton[]
  ): ActionMetadata {
    return {
      title,
      icon,
      description,
      label: `Send ${tokenName}`,
      links: {
        actions,
      },
    };
  }

  /**
   * Get account balance (SOL)
   */
  async getBalance(account: string): Promise<number> {
    if (!this.isValidAddress(account)) {
      throw new Error('Invalid account address');
    }
    const balance = await this.connection.getBalance(new PublicKey(account));
    return balance / LAMPORTS_PER_SOL;
  }

  /**
   * Get token account balance
   */
  async getTokenBalance(tokenAccount: string): Promise<string> {
    if (!this.isValidAddress(tokenAccount)) {
      throw new Error('Invalid token account');
    }
    const balance = await this.connection.getTokenAccountBalance(
      new PublicKey(tokenAccount)
    );
    return balance.value.uiAmount || '0';
  }

  /**
   * Check if account exists
   */
  async accountExists(account: string): Promise<boolean> {
    if (!this.isValidAddress(account)) {
      return false;
    }
    const accountInfo = await this.connection.getAccountInfo(
      new PublicKey(account)
    );
    return accountInfo !== null;
  }

  /**
   * Create chaining response (for multi-step actions)
   */
  createChainResponse(
    transaction: string,
    message: string,
    nextAction?: string
  ): ActionResponse {
    const response: ActionResponse = {
      transaction,
      message,
    };

    if (nextAction) {
      response.links = {
        next: {
          type: 'action',
          href: nextAction,
        },
      };
    }

    return response;
  }

  /**
   * Create completion response (end of chain)
   */
  createCompletionResponse(
    transaction: string,
    message: string
  ): ActionResponse {
    return {
      transaction,
      message,
      links: {
        next: {
          type: 'completed',
          href: '',
        },
      },
    };
  }

  /**
   * Build parameter for user input
   */
  createParameter(
    name: string,
    label: string,
    pattern?: string,
    description?: string,
    required: boolean = true
  ): ActionParameter {
    return {
      name,
      label,
      pattern,
      patternDescription: description,
      required,
    };
  }

  /**
   * Format amount display (SOL, tokens, etc.)
   */
  formatAmount(amount: number, symbol: string, decimals: number = 2): string {
    return `${amount.toFixed(decimals)} ${symbol}`;
  }

  /**
   * Generate QR-friendly action URL
   */
  generateActionUrl(
    baseUrl: string,
    endpoint: string,
    params: Record<string, string>
  ): string {
    const queryString = Object.entries(params)
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join('&');

    const url = `${baseUrl}${endpoint}?${queryString}`;
    return `solana-action:${url}`;
  }

  /**
   * Generate shareable blink URL
   */
  generateBlinkUrl(
    blinkServiceUrl: string,
    actionUrl: string
  ): string {
    return `${blinkServiceUrl}?action=${encodeURIComponent(actionUrl)}`;
  }
}

export const solanaActionsService = new SolanaActionsService(
  process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com'
);
