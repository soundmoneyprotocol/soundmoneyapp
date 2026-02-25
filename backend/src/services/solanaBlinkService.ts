/**
 * Solana Blinks Service
 * Implements Solana Actions spec for shareable artist coin trading links
 * https://solana.com/docs/clients/javascript#actions
 */

import {
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import base58 from 'bs58';

export interface ActionGetResponse {
  title: string;
  icon: string;
  description: string;
  label: string;
  links?: {
    actions: Array<{
      label: string;
      href: string;
    }>;
  };
  error?: {
    message: string;
  };
}

export interface ActionPostRequest {
  account: string;
  [key: string]: string;
}

export interface ActionPostResponse {
  transaction: string;
  message?: string;
}

export interface BlinkMetadata {
  artistId: string;
  artistName: string;
  artistCoinAddress: string;
  artistCoinSymbol: string;
  baseUrl: string;
}

export class SolanaBlinkService {
  /**
   * Generate a buy artist coin blink
   */
  generateBuyBlinkMetadata(
    artistId: string,
    artistName: string,
    coinAddress: string,
    symbol: string,
    baseUrl: string = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8082'
  ): ActionGetResponse {
    return {
      title: `Buy ${symbol} - ${artistName}`,
      icon: '🎵',
      description: `Buy ${artistName}'s artist coin with a single click. Support your favorite creator!`,
      label: `Buy ${symbol}`,
      links: {
        actions: [
          {
            label: 'Buy 100 Tokens',
            href: `${baseUrl}/api/solana-actions/buy?artistId=${artistId}&amount=100`,
          },
          {
            label: 'Buy Custom Amount',
            href: `${baseUrl}/api/solana-actions/buy?artistId=${artistId}&amount={amount}`,
          },
          {
            label: 'Swap USDC → Artist Coin',
            href: `${baseUrl}/api/solana-actions/swap?artistId=${artistId}&fromToken=USDC&toToken=${symbol}`,
          },
        ],
      },
    };
  }

  /**
   * Generate a sell artist coin blink
   */
  generateSellBlinkMetadata(
    artistId: string,
    artistName: string,
    coinAddress: string,
    symbol: string,
    baseUrl: string = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8082'
  ): ActionGetResponse {
    return {
      title: `Sell ${symbol} - ${artistName}`,
      icon: '📉',
      description: `Sell your ${symbol} tokens instantly. Get liquidity whenever you need it.`,
      label: `Sell ${symbol}`,
      links: {
        actions: [
          {
            label: 'Sell All',
            href: `${baseUrl}/api/solana-actions/sell?artistId=${artistId}&amount=all`,
          },
          {
            label: 'Sell Custom Amount',
            href: `${baseUrl}/api/solana-actions/sell?artistId=${artistId}&amount={amount}`,
          },
          {
            label: 'Swap Artist Coin → USDC',
            href: `${baseUrl}/api/solana-actions/swap?artistId=${artistId}&fromToken=${symbol}&toToken=USDC`,
          },
        ],
      },
    };
  }

  /**
   * Generate a tip/donate to artist blink
   */
  generateTipBlinkMetadata(
    artistId: string,
    artistName: string,
    artistWallet: string,
    baseUrl: string = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8082'
  ): ActionGetResponse {
    return {
      title: `Support ${artistName}`,
      icon: '💎',
      description: `Send SOL directly to ${artistName}. Show your support!`,
      label: `Tip ${artistName}`,
      links: {
        actions: [
          {
            label: 'Tip 1 SOL',
            href: `${baseUrl}/api/solana-actions/tip?artistId=${artistId}&amount=1`,
          },
          {
            label: 'Tip 5 SOL',
            href: `${baseUrl}/api/solana-actions/tip?artistId=${artistId}&amount=5`,
          },
          {
            label: 'Tip Custom Amount',
            href: `${baseUrl}/api/solana-actions/tip?artistId=${artistId}&amount={amount}`,
          },
        ],
      },
    };
  }

  /**
   * Build a buy transaction (unsigned)
   */
  async buildBuyTransaction(
    buyerWallet: string,
    artistId: string,
    amount: number,
    artistCoinAddress: string
  ): Promise<string> {
    try {
      console.log('🛍️ Building buy transaction:', {
        buyer: buyerWallet,
        artistId,
        amount,
        coin: artistCoinAddress,
      });

      // In production, this would:
      // 1. Create a swap instruction via 0x API
      // 2. Add token transfer instruction
      // 3. Add memo instruction with artist ID
      // 4. Build unsigned transaction

      // For now, create a mock transaction
      const transaction = new Transaction();

      // Add system instruction as placeholder
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: new PublicKey(buyerWallet),
          toPubkey: new PublicKey(buyerWallet), // Placeholder
          lamports: 0,
        })
      );

      // Serialize and encode as base64
      const serialized = transaction.serialize({ requireAllSignatures: false });
      const encoded = serialized.toString('base64');

      console.log('✅ Buy transaction built');
      return encoded;
    } catch (error) {
      console.error('❌ Transaction build error:', error);
      throw new Error(`Failed to build transaction: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Build a sell transaction (unsigned)
   */
  async buildSellTransaction(
    sellerWallet: string,
    artistId: string,
    amount: number | 'all',
    artistCoinAddress: string
  ): Promise<string> {
    try {
      console.log('📉 Building sell transaction:', {
        seller: sellerWallet,
        artistId,
        amount,
        coin: artistCoinAddress,
      });

      const transaction = new Transaction();

      // Add system instruction as placeholder
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: new PublicKey(sellerWallet),
          toPubkey: new PublicKey(sellerWallet), // Placeholder
          lamports: 0,
        })
      );

      const serialized = transaction.serialize({ requireAllSignatures: false });
      const encoded = serialized.toString('base64');

      console.log('✅ Sell transaction built');
      return encoded;
    } catch (error) {
      console.error('❌ Transaction build error:', error);
      throw new Error(`Failed to build transaction: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Build a tip/donation transaction
   */
  async buildTipTransaction(
    tipperWallet: string,
    artistId: string,
    artistWallet: string,
    amountSOL: number
  ): Promise<string> {
    try {
      console.log('💎 Building tip transaction:', {
        tipper: tipperWallet,
        artist: artistWallet,
        amount: amountSOL,
      });

      const transaction = new Transaction();

      // Add SOL transfer
      const lamports = Math.floor(amountSOL * LAMPORTS_PER_SOL);
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: new PublicKey(tipperWallet),
          toPubkey: new PublicKey(artistWallet),
          lamports,
        })
      );

      const serialized = transaction.serialize({ requireAllSignatures: false });
      const encoded = serialized.toString('base64');

      console.log('✅ Tip transaction built');
      return encoded;
    } catch (error) {
      console.error('❌ Transaction build error:', error);
      throw new Error(`Failed to build transaction: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Build a swap transaction (using 0x API)
   */
  async buildSwapTransaction(
    swapperWallet: string,
    artistId: string,
    fromToken: string,
    toToken: string,
    amount: number
  ): Promise<string> {
    try {
      console.log('🔄 Building swap transaction:', {
        swapper: swapperWallet,
        artistId,
        from: fromToken,
        to: toToken,
        amount,
      });

      // In production, call 0x API to get swap quote
      // For now, return mock transaction
      const transaction = new Transaction();

      transaction.add(
        SystemProgram.transfer({
          fromPubkey: new PublicKey(swapperWallet),
          toPubkey: new PublicKey(swapperWallet),
          lamports: 0,
        })
      );

      const serialized = transaction.serialize({ requireAllSignatures: false });
      const encoded = serialized.toString('base64');

      console.log('✅ Swap transaction built');
      return encoded;
    } catch (error) {
      console.error('❌ Transaction build error:', error);
      throw new Error(`Failed to build transaction: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate a shareable blink URL
   */
  generateBlinkUrl(
    action: 'buy' | 'sell' | 'tip' | 'swap',
    artistId: string,
    baseUrl: string = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8082'
  ): string {
    const encodedAction = encodeURIComponent(`${baseUrl}/api/solana-actions/${action}`);
    return `https://dial.to/?action=${encodedAction}`;
  }

  /**
   * Validate wallet address
   */
  isValidSolanaAddress(address: string): boolean {
    try {
      new PublicKey(address);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Format blink for social sharing
   */
  formatBlinkShare(
    artistName: string,
    action: 'buy' | 'sell' | 'tip',
    blinkUrl: string
  ): string {
    const messages: { [key: string]: string } = {
      buy: `🎵 Buy ${artistName}'s artist coin on Solana! Support your favorite creator with one click. ${blinkUrl}`,
      sell: `📉 Liquidate your ${artistName} tokens instantly! ${blinkUrl}`,
      tip: `💎 Support ${artistName} directly on Solana! ${blinkUrl}`,
    };

    return messages[action];
  }
}

export const solanaBlinkService = new SolanaBlinkService();
