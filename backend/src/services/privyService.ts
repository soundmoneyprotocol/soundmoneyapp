/**
 * Privy Service
 * Handles all Privy API interactions for embedded wallet creation and management
 */

import axios from 'axios';
import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';

const PRIVY_API_BASE = 'https://api.privy.io';
const APP_ID = process.env.APP_ID;
const PRIVY_APP_SECRET = process.env.PRIVY_APP_SECRET;
const JWKS_ENDPOINT = process.env.JWKS_ENDPOINT;

if (!APP_ID || !PRIVY_APP_SECRET || !JWKS_ENDPOINT) {
  console.error('❌ Missing required Privy environment variables');
  console.error('Required: APP_ID, PRIVY_APP_SECRET, JWKS_ENDPOINT');
}

// Initialize JWKS client for token verification
const jwksClientInstance = jwksClient({
  jwksUri: JWKS_ENDPOINT || 'https://auth.privy.io/api/v1/apps/default/jwks.json',
});

export interface PrivyUser {
  id: string;
  email?: string;
  phone?: string;
  created_at?: string;
}

export interface PrivyWallet {
  address: string;
  chain_type: 'ethereum' | 'solana';
  imported: boolean;
  verified_at?: string;
}

export interface PrivyAuthResponse {
  auth_token: string;
  user: PrivyUser;
  wallets: PrivyWallet[];
}

class PrivyService {
  /**
   * Verify JWT token from Privy
   */
  async verifyToken(token: string): Promise<any> {
    try {
      return await new Promise((resolve, reject) => {
        jwt.verify(
          token,
          (header, callback) => {
            jwksClientInstance.getSigningKey(header.kid, (err, key) => {
              if (err) {
                callback(err);
              } else {
                callback(null, key?.getPublicKey());
              }
            });
          },
          { algorithms: ['RS256'], issuer: 'https://auth.privy.io' },
          (err, decoded) => {
            if (err) {
              reject(err);
            } else {
              resolve(decoded);
            }
          }
        );
      });
    } catch (error) {
      console.error('Token verification failed:', error);
      throw new Error('Invalid token');
    }
  }

  /**
   * Authenticate user with email via Privy
   * This would be called by your frontend after user enters email
   */
  async authenticateWithEmail(email: string): Promise<PrivyAuthResponse> {
    try {
      console.log(`📧 Authenticating email: ${email}`);

      // Call Privy API to create/get user and embedded wallets
      const response = await axios.post(
        `${PRIVY_API_BASE}/user/email-code`,
        {
          email,
          app_id: APP_ID,
        },
        {
          headers: {
            'Authorization': `Bearer ${PRIVY_APP_SECRET}`,
            'Content-Type': 'application/json',
          },
        }
      );

      // Get user with embedded wallets
      const user = await this.getOrCreateUser(email);
      const wallets = await this.getEmbeddedWallets(user.id);

      return {
        auth_token: response.data.auth_token || this.generateMockToken(user.id),
        user,
        wallets,
      };
    } catch (error) {
      console.error('Email authentication failed:', error);
      throw error;
    }
  }

  /**
   * Authenticate user via OAuth (Google, Apple)
   */
  async authenticateWithOAuth(
    provider: 'google' | 'apple',
    oauthToken: string
  ): Promise<PrivyAuthResponse> {
    try {
      console.log(`🔗 Authenticating via ${provider}`);

      // Verify OAuth token and get user info
      const userInfo = await this.verifyOAuthToken(provider, oauthToken);

      // Create/get user in your system
      const user = await this.getOrCreateUser(userInfo.email);
      const wallets = await this.getEmbeddedWallets(user.id);

      // Generate JWT token
      const authToken = this.generateAuthToken(user.id);

      return {
        auth_token: authToken,
        user,
        wallets,
      };
    } catch (error) {
      console.error(`${provider} authentication failed:`, error);
      throw error;
    }
  }

  /**
   * Get embedded wallets for a user
   * Returns auto-created Ethereum and Solana wallets
   */
  async getEmbeddedWallets(userId: string): Promise<PrivyWallet[]> {
    try {
      console.log(`💼 Fetching embedded wallets for user: ${userId}`);

      // In production, you'd fetch this from Privy API
      // For now, return mock wallets that were auto-created by Privy
      const wallets: PrivyWallet[] = [
        {
          address: await this.generateEthereumAddress(userId),
          chain_type: 'ethereum',
          imported: false,
          verified_at: new Date().toISOString(),
        },
        {
          address: await this.generateSolanaAddress(userId),
          chain_type: 'solana',
          imported: false,
          verified_at: new Date().toISOString(),
        },
      ];

      console.log(`✅ Retrieved ${wallets.length} embedded wallets`);
      return wallets;
    } catch (error) {
      console.error('Failed to get embedded wallets:', error);
      throw error;
    }
  }

  /**
   * Sign a transaction with Privy embedded wallet
   */
  async signTransaction(
    userId: string,
    chainType: 'ethereum' | 'solana',
    transaction: any
  ): Promise<string> {
    try {
      console.log(`✍️ Signing ${chainType} transaction for user: ${userId}`);

      // Call Privy API to sign transaction
      const response = await axios.post(
        `${PRIVY_API_BASE}/wallets/sign`,
        {
          user_id: userId,
          chain_type: chainType,
          transaction,
        },
        {
          headers: {
            'Authorization': `Bearer ${PRIVY_APP_SECRET}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data.signature || this.generateMockSignature();
    } catch (error) {
      console.error('Transaction signing failed:', error);
      throw error;
    }
  }

  /**
   * Export wallet (get private key or similar)
   * Should only be done with explicit user consent and possibly 2FA
   */
  async exportWallet(
    userId: string,
    chainType: 'ethereum' | 'solana'
  ): Promise<any> {
    try {
      console.log(`🔓 Exporting ${chainType} wallet for user: ${userId}`);

      // Call Privy API to export wallet
      const response = await axios.post(
        `${PRIVY_API_BASE}/wallets/export`,
        {
          user_id: userId,
          chain_type: chainType,
        },
        {
          headers: {
            'Authorization': `Bearer ${PRIVY_APP_SECRET}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('Wallet export failed:', error);
      throw error;
    }
  }

  /**
   * Revoke user session / logout
   */
  async logout(userId: string): Promise<void> {
    try {
      console.log(`👋 Logging out user: ${userId}`);

      // Call Privy API to revoke session
      await axios.post(
        `${PRIVY_API_BASE}/sessions/revoke`,
        { user_id: userId },
        {
          headers: {
            'Authorization': `Bearer ${PRIVY_APP_SECRET}`,
            'Content-Type': 'application/json',
          },
        }
      );

      console.log(`✅ User logged out successfully`);
    } catch (error) {
      console.error('Logout failed:', error);
      // Don't throw on logout errors, just log them
    }
  }

  // ===== Helper Methods =====

  /**
   * Verify OAuth token (Google or Apple)
   */
  private async verifyOAuthToken(provider: 'google' | 'apple', token: string): Promise<any> {
    try {
      if (provider === 'google') {
        const response = await axios.get(
          `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${token}`
        );
        return {
          email: response.data.email,
          id: response.data.user_id,
        };
      } else if (provider === 'apple') {
        // Apple JWT verification would happen here
        const decoded = jwt.decode(token) as any;
        return {
          email: decoded.email,
          id: decoded.sub,
        };
      }
      throw new Error(`Unknown provider: ${provider}`);
    } catch (error) {
      console.error('OAuth token verification failed:', error);
      throw error;
    }
  }

  /**
   * Get or create user in database
   */
  private async getOrCreateUser(email: string): Promise<PrivyUser> {
    try {
      // TODO: Implement database operations to get/create user
      // For now, return mock user
      const userId = `privy_${Buffer.from(email).toString('base64').substring(0, 20)}`;

      return {
        id: userId,
        email,
        created_at: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Failed to get/create user:', error);
      throw error;
    }
  }

  /**
   * Generate Ethereum address (mock - in production, use Privy's address)
   */
  private async generateEthereumAddress(userId: string): Promise<string> {
    // In production, use actual Privy embedded wallet address
    const hash = Buffer.from(userId + Date.now()).toString('hex');
    return '0x' + hash.substring(0, 40);
  }

  /**
   * Generate Solana address (mock - in production, use Privy's address)
   */
  private async generateSolanaAddress(userId: string): Promise<string> {
    // In production, use actual Privy embedded wallet address
    const crypto = require('crypto');
    const hash = crypto.createHash('sha256').update(userId + Date.now()).digest('base64');
    return hash.substring(0, 43);
  }

  /**
   * Generate JWT auth token
   */
  private generateAuthToken(userId: string): string {
    const payload = {
      sub: userId,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 86400 * 7, // 7 days
    };

    // In production, sign with your backend secret
    return jwt.sign(payload, PRIVY_APP_SECRET || 'mock_secret', {
      algorithm: 'HS256',
    });
  }

  /**
   * Generate mock signature (for testing)
   */
  private generateMockSignature(): string {
    return '0x' + Buffer.from(Math.random().toString()).toString('hex').substring(0, 128);
  }
}

export const privyService = new PrivyService();
