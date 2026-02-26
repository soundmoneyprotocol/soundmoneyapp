/**
 * cNFT Ticketing Service - Hackathon Demo
 *
 * Handles ticket purchases as compressed NFTs (cNFTs) on Solana
 * Creates, manages, and tracks ticket ownership
 *
 * Future: Will be replaced with TIX protocol for production
 */

import { PublicKey, Transaction, SystemProgram } from '@solana/web3.js';
import * as SecureStore from 'expo-secure-store';

/**
 * Ticket NFT metadata structure
 */
export interface TicketNFT {
  id: string;
  mint: string;
  owner: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventVenue: string;
  ticketType: 'general' | 'vip' | 'premium';
  price: number;
  currency: 'SOL' | 'BZY';
  purchasedAt: string;
  transferable: boolean;
  metadata: {
    image: string;
    name: string;
    symbol: string;
    description: string;
    attributes: Array<{
      trait_type: string;
      value: string;
    }>;
  };
  blockchain: {
    chain: 'solana';
    network: 'mainnet' | 'devnet' | 'testnet';
    txHash: string;
    confirmed: boolean;
  };
}

/**
 * Purchase ticket request
 */
export interface TicketPurchaseRequest {
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventVenue: string;
  quantity: number;
  ticketType: 'general' | 'vip' | 'premium';
  price: number;
  currency: 'SOL' | 'BZY';
  buyerWallet: string;
}

/**
 * Ticket purchase result
 */
export interface TicketPurchaseResult {
  success: boolean;
  tickets: TicketNFT[];
  totalPrice: number;
  transactionHash?: string;
  error?: string;
}

/**
 * cNFT Ticketing Service
 */
class CNFTTicketingService {
  private storageKey = 'user_ticket_nfts';
  private contractAddress = process.env.EXPO_PUBLIC_TICKET_CONTRACT_ADDRESS || '';
  private rpcUrl = process.env.EXPO_PUBLIC_SOLANA_RPC || 'https://api.devnet.solana.com';
  private isInitialized = false;

  /**
   * Initialize the cNFT ticketing service
   */
  async initialize(): Promise<void> {
    try {
      console.log('🎫 Initializing cNFT Ticketing Service...');

      // Verify Solana connection
      const response = await fetch(this.rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getHealth',
        }),
      });

      const data = await response.json();

      if (data.result === 'ok') {
        this.isInitialized = true;
        console.log('✅ cNFT Ticketing Service initialized');
      } else {
        throw new Error('Solana RPC health check failed');
      }
    } catch (error) {
      console.error('❌ Failed to initialize cNFT service:', error);
      throw error;
    }
  }

  /**
   * Purchase ticket (mints cNFT)
   */
  async purchaseTicket(request: TicketPurchaseRequest): Promise<TicketPurchaseResult> {
    try {
      console.log(`🎫 Processing ticket purchase for ${request.eventTitle}...`);

      // Validate wallet
      try {
        new PublicKey(request.buyerWallet);
      } catch {
        return {
          success: false,
          tickets: [],
          totalPrice: 0,
          error: 'Invalid wallet address',
        };
      }

      // Generate ticket NFTs
      const tickets: TicketNFT[] = [];
      for (let i = 0; i < request.quantity; i++) {
        const ticket = this.generateTicketNFT(request, i);
        tickets.push(ticket);
      }

      // Store tickets locally (demo mode)
      await this.storeTickets(request.buyerWallet, tickets);

      // Simulate blockchain transaction
      const txHash = this.generateMockTxHash();

      console.log(`✅ Purchased ${request.quantity} tickets for ${request.eventTitle}`);
      console.log(`   Transaction: ${txHash}`);
      console.log(`   Total: ${request.quantity * request.price} ${request.currency}`);

      return {
        success: true,
        tickets,
        totalPrice: request.quantity * request.price,
        transactionHash: txHash,
      };
    } catch (error) {
      console.error('❌ Ticket purchase failed:', error);
      return {
        success: false,
        tickets: [],
        totalPrice: 0,
        error: error instanceof Error ? error.message : 'Purchase failed',
      };
    }
  }

  /**
   * Get user's tickets
   */
  async getUserTickets(walletAddress: string): Promise<TicketNFT[]> {
    try {
      console.log(`🎫 Fetching tickets for ${walletAddress.substring(0, 8)}...`);

      const tickets = await this.retrieveTickets(walletAddress);
      console.log(`✅ Retrieved ${tickets.length} tickets`);
      return tickets;
    } catch (error) {
      console.error('❌ Failed to fetch tickets:', error);
      return [];
    }
  }

  /**
   * Get ticket details
   */
  async getTicketDetails(ticketId: string, walletAddress: string): Promise<TicketNFT | null> {
    try {
      const tickets = await this.getUserTickets(walletAddress);
      const ticket = tickets.find((t) => t.id === ticketId);
      return ticket || null;
    } catch (error) {
      console.error('❌ Failed to get ticket details:', error);
      return null;
    }
  }

  /**
   * Transfer ticket (mock - would be on-chain)
   */
  async transferTicket(
    ticketId: string,
    fromWallet: string,
    toWallet: string
  ): Promise<boolean> {
    try {
      console.log(`🎫 Transferring ticket from ${fromWallet} to ${toWallet}...`);

      // Validate wallets
      try {
        new PublicKey(fromWallet);
        new PublicKey(toWallet);
      } catch {
        throw new Error('Invalid wallet address');
      }

      // Retrieve ticket
      const tickets = await this.getUserTickets(fromWallet);
      const ticket = tickets.find((t) => t.id === ticketId);

      if (!ticket) {
        throw new Error('Ticket not found');
      }

      if (!ticket.transferable) {
        throw new Error('Ticket is not transferable');
      }

      // Update ticket owner
      ticket.owner = toWallet;
      ticket.blockchain.txHash = this.generateMockTxHash();

      // Store with new owner
      const otherTickets = tickets.filter((t) => t.id !== ticketId);
      await this.storeTickets(fromWallet, otherTickets);
      await this.storeTickets(toWallet, [...(await this.getUserTickets(toWallet)), ticket]);

      console.log(`✅ Ticket transferred successfully`);
      return true;
    } catch (error) {
      console.error('❌ Transfer failed:', error);
      return false;
    }
  }

  /**
   * Resell ticket (mock listing)
   */
  async listTicketForResale(
    ticketId: string,
    walletAddress: string,
    resalePrice: number
  ): Promise<boolean> {
    try {
      console.log(`🎫 Listing ticket for resale at ${resalePrice} SOL...`);

      const tickets = await this.getUserTickets(walletAddress);
      const ticket = tickets.find((t) => t.id === ticketId);

      if (!ticket) {
        throw new Error('Ticket not found');
      }

      // Store resale listing
      const listingKey = `resale_${ticketId}`;
      await SecureStore.setItemAsync(
        listingKey,
        JSON.stringify({
          ticketId,
          seller: walletAddress,
          originalPrice: ticket.price,
          resalePrice,
          listedAt: new Date().toISOString(),
          status: 'active',
        })
      );

      console.log(`✅ Ticket listed for resale`);
      return true;
    } catch (error) {
      console.error('❌ Listing failed:', error);
      return false;
    }
  }

  /**
   * Get ticket statistics
   */
  async getTicketStats(walletAddress: string) {
    try {
      const tickets = await this.getUserTickets(walletAddress);

      const stats = {
        totalTickets: tickets.length,
        upcomingEvents: tickets.filter((t) => new Date(t.eventDate) > new Date()).length,
        pastEvents: tickets.filter((t) => new Date(t.eventDate) <= new Date()).length,
        byType: {
          general: tickets.filter((t) => t.ticketType === 'general').length,
          vip: tickets.filter((t) => t.ticketType === 'vip').length,
          premium: tickets.filter((t) => t.ticketType === 'premium').length,
        },
        totalSpent: tickets.reduce((sum, t) => sum + t.price, 0),
        distinctEvents: new Set(tickets.map((t) => t.eventId)).size,
      };

      return stats;
    } catch (error) {
      console.error('❌ Failed to get stats:', error);
      return null;
    }
  }

  /**
   * ============ PRIVATE HELPERS ============
   */

  private generateTicketNFT(request: TicketPurchaseRequest, index: number): TicketNFT {
    const ticketId = `ticket_${request.eventId}_${Date.now()}_${index}`;
    const mint = this.generateMockMint();

    return {
      id: ticketId,
      mint,
      owner: request.buyerWallet,
      eventId: request.eventId,
      eventTitle: request.eventTitle,
      eventDate: request.eventDate,
      eventVenue: request.eventVenue,
      ticketType: request.ticketType,
      price: request.price,
      currency: request.currency,
      purchasedAt: new Date().toISOString(),
      transferable: true,
      metadata: {
        image: `https://api.dicebear.com/7.x/shapes/svg?seed=${ticketId}`,
        name: `${request.eventTitle} - ${request.ticketType.toUpperCase()}`,
        symbol: 'TIX',
        description: `Ticket for ${request.eventTitle} at ${request.eventVenue} on ${request.eventDate}`,
        attributes: [
          { trait_type: 'Event', value: request.eventTitle },
          { trait_type: 'Venue', value: request.eventVenue },
          { trait_type: 'Type', value: request.ticketType },
          { trait_type: 'Price', value: `${request.price} ${request.currency}` },
          { trait_type: 'Date', value: request.eventDate },
          { trait_type: 'Transferable', value: 'Yes' },
        ],
      },
      blockchain: {
        chain: 'solana',
        network: 'devnet',
        txHash: this.generateMockTxHash(),
        confirmed: true,
      },
    };
  }

  private generateMockMint(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 44; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  private generateMockTxHash(): string {
    const chars = '0123456789abcdef';
    let result = '';
    for (let i = 0; i < 64; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  private async storeTickets(walletAddress: string, tickets: TicketNFT[]): Promise<void> {
    const key = `${this.storageKey}_${walletAddress}`;
    await SecureStore.setItemAsync(key, JSON.stringify(tickets));
  }

  private async retrieveTickets(walletAddress: string): Promise<TicketNFT[]> {
    try {
      const key = `${this.storageKey}_${walletAddress}`;
      const data = await SecureStore.getItemAsync(key);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }
}

// Export singleton
export const cnftTicketingService = new CNFTTicketingService();
