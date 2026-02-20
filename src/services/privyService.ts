/**
 * Privy Integration Service
 * Handles automatic wallet creation for Ethereum and Solana with Privy
 * Communicates with backend for Privy API operations
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:3001/api';
const PRIVY_STORAGE_KEY = 'privy_user_data';

export interface PrivyUser {
  id: string;
  email?: string;
  phone?: string;
  created_at: string;
}

export interface PrivyEmbeddedWallet {
  address: string;
  chain_type: 'ethereum' | 'solana';
  imported: boolean;
  verified_at?: string;
}

export interface PrivyAuthResult {
  user: PrivyUser;
  wallets: PrivyEmbeddedWallet[];
  auth_token: string;
}

class PrivyService {
  private authToken: string | null = null;
  private user: PrivyUser | null = null;
  private wallets: PrivyEmbeddedWallet[] = [];

  constructor() {
    this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(PRIVY_STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        this.authToken = data.authToken;
        this.user = data.user;
        this.wallets = data.wallets || [];
        console.log('🔐 Privy service initialized from storage');
      }
    } catch (error) {
      console.error('Failed to initialize Privy service:', error);
    }
  }

  /**
   * Authenticate user with Privy via email
   * Backend will handle Privy authentication and create embedded wallets
   */
  async authenticateWithEmail(email: string): Promise<PrivyAuthResult | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/privy/auth/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        throw new Error(`Privy email auth failed: ${response.statusText}`);
      }

      const result = await response.json();
      await this.storeAuthData(result);

      console.log('📧 Privy email authentication successful');
      return result;
    } catch (error) {
      console.error('Privy email authentication error:', error);
      return null;
    }
  }

  /**
   * Authenticate user with Privy via social provider
   */
  async authenticateWithSocial(
    provider: 'google' | 'apple'
  ): Promise<PrivyAuthResult | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/privy/auth/social`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ provider }),
      });

      if (!response.ok) {
        throw new Error(`Privy ${provider} auth failed: ${response.statusText}`);
      }

      const result = await response.json();
      await this.storeAuthData(result);

      console.log(`🔗 Privy ${provider} authentication successful`);
      return result;
    } catch (error) {
      console.error(`Privy ${provider} authentication error:`, error);
      return null;
    }
  }

  /**
   * Get Privy embedded wallets (auto-created for authenticated users)
   * Returns wallets for Ethereum and Solana as configured in PrivyProvider
   */
  async getEmbeddedWallets(): Promise<PrivyEmbeddedWallet[]> {
    try {
      if (!this.authToken) {
        throw new Error('User not authenticated with Privy');
      }

      const response = await fetch(`${API_BASE_URL}/privy/wallets`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.authToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get Privy wallets: ${response.statusText}`);
      }

      const data = await response.json();
      this.wallets = data.wallets || [];

      console.log(`💼 Retrieved ${this.wallets.length} Privy embedded wallets`);
      return this.wallets;
    } catch (error) {
      console.error('Failed to get Privy wallets:', error);
      return [];
    }
  }

  /**
   * Export embedded wallet - get the private key or signature capability
   * This should only be done with explicit user consent
   */
  async exportWallet(chainType: 'ethereum' | 'solana'): Promise<any | null> {
    try {
      if (!this.authToken) {
        throw new Error('User not authenticated with Privy');
      }

      const response = await fetch(
        `${API_BASE_URL}/privy/wallets/export`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.authToken}`,
          },
          body: JSON.stringify({ chain_type: chainType }),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to export wallet: ${response.statusText}`);
      }

      const data = await response.json();
      console.log(`🔓 Wallet exported for ${chainType}`);
      return data;
    } catch (error) {
      console.error('Failed to export wallet:', error);
      return null;
    }
  }

  /**
   * Sign a transaction using Privy embedded wallet
   */
  async signTransaction(
    chainType: 'ethereum' | 'solana',
    transaction: any
  ): Promise<string | null> {
    try {
      if (!this.authToken) {
        throw new Error('User not authenticated with Privy');
      }

      const response = await fetch(
        `${API_BASE_URL}/privy/wallets/sign`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.authToken}`,
          },
          body: JSON.stringify({
            chain_type: chainType,
            transaction,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to sign transaction: ${response.statusText}`);
      }

      const data = await response.json();
      console.log(`✍️ Transaction signed with Privy wallet (${chainType})`);
      return data.signature;
    } catch (error) {
      console.error('Failed to sign transaction:', error);
      return null;
    }
  }

  /**
   * Logout user and clear Privy session
   */
  async logout(): Promise<void> {
    try {
      if (this.authToken) {
        await fetch(`${API_BASE_URL}/privy/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.authToken}`,
          },
        });
      }

      this.authToken = null;
      this.user = null;
      this.wallets = [];

      await AsyncStorage.removeItem(PRIVY_STORAGE_KEY);
      console.log('👋 Logged out from Privy');
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!this.authToken && !!this.user;
  }

  /**
   * Get current authenticated user
   */
  getUser(): PrivyUser | null {
    return this.user;
  }

  /**
   * Get auth token for API requests
   */
  getAuthToken(): string | null {
    return this.authToken;
  }

  /**
   * Store authentication data locally
   */
  private async storeAuthData(data: PrivyAuthResult): Promise<void> {
    try {
      this.authToken = data.auth_token;
      this.user = data.user;
      this.wallets = data.wallets || [];

      await AsyncStorage.setItem(
        PRIVY_STORAGE_KEY,
        JSON.stringify({
          authToken: this.authToken,
          user: this.user,
          wallets: this.wallets,
        })
      );

      console.log('💾 Privy auth data stored locally');
    } catch (error) {
      console.error('Failed to store Privy auth data:', error);
    }
  }
}

export const privyService = new PrivyService();
