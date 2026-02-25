/**
 * Tapestry Social Protocol Service
 * Manages user profile creation and social interactions on Tapestry
 * https://docs.usetapestry.dev/
 */

import axios, { AxiosInstance } from 'axios';

export interface TapestryProfile {
  walletAddress: string;
  username: string;
  bio?: string;
  avatar?: string;
  blockchain?: string;
  execution?: string;
}

export interface TapestryProfileResponse {
  success: boolean;
  data?: {
    profileId: string;
    username: string;
    walletAddress: string;
    createdAt: string;
  };
  error?: string;
}

export interface TapestryFollowResponse {
  success: boolean;
  data?: {
    follower: string;
    following: string;
    followedAt: string;
  };
  error?: string;
}

export interface TapestryLikeResponse {
  success: boolean;
  data?: {
    user: string;
    target: string;
    likedAt: string;
  };
  error?: string;
}

export class TapestryService {
  private apiClient: AxiosInstance;
  private apiKey: string;
  private namespace: string;
  private baseUrl: string;

  constructor(
    apiKey: string = process.env.TAPESTRY_API_KEY || '',
    namespace: string = process.env.TAPESTRY_NAMESPACE || 'soundmoney',
    baseUrl: string = 'https://api.usetapestry.dev/v1/'
  ) {
    this.apiKey = apiKey;
    this.namespace = namespace;
    this.baseUrl = baseUrl;

    this.apiClient = axios.create({
      baseURL: this.baseUrl,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
        'X-Namespace': this.namespace,
      },
      timeout: 10000, // 10 second timeout
    });

    // Error handling interceptor
    this.apiClient.interceptors.response.use(
      response => response,
      error => {
        console.error('❌ Tapestry API Error:', {
          status: error.response?.status,
          message: error.response?.data?.message || error.message,
        });
        throw error;
      }
    );
  }

  /**
   * Create a new user profile on Tapestry
   */
  async createProfile(profile: TapestryProfile): Promise<TapestryProfileResponse> {
    try {
      if (!profile.walletAddress || !profile.username) {
        return {
          success: false,
          error: 'Wallet address and username are required',
        };
      }

      // Validate wallet address format (basic check)
      if (!this.isValidSolanaAddress(profile.walletAddress)) {
        return {
          success: false,
          error: 'Invalid Solana wallet address',
        };
      }

      // Validate username (alphanumeric + underscore/dash, 3-20 chars)
      if (!this.isValidUsername(profile.username)) {
        return {
          success: false,
          error: 'Username must be 3-20 characters, alphanumeric with underscore/dash allowed',
        };
      }

      const response = await this.apiClient.post('/profiles', {
        walletAddress: profile.walletAddress,
        username: profile.username,
        bio: profile.bio || '',
        avatar: profile.avatar || '',
        blockchain: profile.blockchain || 'SOLANA',
        execution: profile.execution || 'FAST_UNCONFIRMED',
      });

      console.log('✅ Tapestry profile created:', response.data);

      return {
        success: true,
        data: {
          profileId: response.data.id || response.data.profileId,
          username: response.data.username,
          walletAddress: response.data.walletAddress,
          createdAt: response.data.createdAt || new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('❌ Profile creation error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create profile',
      };
    }
  }

  /**
   * Get user profile
   */
  async getProfile(walletAddress: string): Promise<TapestryProfileResponse> {
    try {
      if (!this.isValidSolanaAddress(walletAddress)) {
        return {
          success: false,
          error: 'Invalid Solana wallet address',
        };
      }

      const response = await this.apiClient.get(`/profiles/${walletAddress}`);

      return {
        success: true,
        data: {
          profileId: response.data.id || response.data.profileId,
          username: response.data.username,
          walletAddress: response.data.walletAddress,
          createdAt: response.data.createdAt,
        },
      };
    } catch (error) {
      console.error('❌ Get profile error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get profile',
      };
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(
    walletAddress: string,
    updates: Partial<TapestryProfile>
  ): Promise<TapestryProfileResponse> {
    try {
      if (!this.isValidSolanaAddress(walletAddress)) {
        return {
          success: false,
          error: 'Invalid Solana wallet address',
        };
      }

      const response = await this.apiClient.patch(`/profiles/${walletAddress}`, updates);

      return {
        success: true,
        data: {
          profileId: response.data.id || response.data.profileId,
          username: response.data.username,
          walletAddress: response.data.walletAddress,
          createdAt: response.data.createdAt,
        },
      };
    } catch (error) {
      console.error('❌ Update profile error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update profile',
      };
    }
  }

  /**
   * Follow another user
   */
  async followUser(
    followerAddress: string,
    followingAddress: string
  ): Promise<TapestryFollowResponse> {
    try {
      if (
        !this.isValidSolanaAddress(followerAddress) ||
        !this.isValidSolanaAddress(followingAddress)
      ) {
        return {
          success: false,
          error: 'Invalid Solana wallet address',
        };
      }

      const response = await this.apiClient.post('/follows', {
        follower: followerAddress,
        following: followingAddress,
      });

      return {
        success: true,
        data: {
          follower: response.data.follower,
          following: response.data.following,
          followedAt: response.data.followedAt || new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('❌ Follow error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to follow user',
      };
    }
  }

  /**
   * Unfollow a user
   */
  async unfollowUser(
    followerAddress: string,
    followingAddress: string
  ): Promise<TapestryFollowResponse> {
    try {
      if (
        !this.isValidSolanaAddress(followerAddress) ||
        !this.isValidSolanaAddress(followingAddress)
      ) {
        return {
          success: false,
          error: 'Invalid Solana wallet address',
        };
      }

      const response = await this.apiClient.delete(
        `/follows/${followerAddress}/${followingAddress}`
      );

      return {
        success: true,
        data: {
          follower: followerAddress,
          following: followingAddress,
          followedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('❌ Unfollow error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to unfollow user',
      };
    }
  }

  /**
   * Like a profile or content
   */
  async likeTarget(
    userAddress: string,
    targetAddress: string
  ): Promise<TapestryLikeResponse> {
    try {
      if (!this.isValidSolanaAddress(userAddress) || !this.isValidSolanaAddress(targetAddress)) {
        return {
          success: false,
          error: 'Invalid Solana wallet address',
        };
      }

      const response = await this.apiClient.post('/likes', {
        user: userAddress,
        target: targetAddress,
      });

      return {
        success: true,
        data: {
          user: response.data.user,
          target: response.data.target,
          likedAt: response.data.likedAt || new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('❌ Like error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to like',
      };
    }
  }

  /**
   * Unlike a profile or content
   */
  async unlikeTarget(userAddress: string, targetAddress: string): Promise<TapestryLikeResponse> {
    try {
      if (!this.isValidSolanaAddress(userAddress) || !this.isValidSolanaAddress(targetAddress)) {
        return {
          success: false,
          error: 'Invalid Solana wallet address',
        };
      }

      const response = await this.apiClient.delete(`/likes/${userAddress}/${targetAddress}`);

      return {
        success: true,
        data: {
          user: userAddress,
          target: targetAddress,
          likedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('❌ Unlike error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to unlike',
      };
    }
  }

  /**
   * Get followers for a user
   */
  async getFollowers(walletAddress: string): Promise<{
    success: boolean;
    data?: string[];
    error?: string;
  }> {
    try {
      if (!this.isValidSolanaAddress(walletAddress)) {
        return {
          success: false,
          error: 'Invalid Solana wallet address',
        };
      }

      const response = await this.apiClient.get(`/profiles/${walletAddress}/followers`);

      return {
        success: true,
        data: response.data.followers || [],
      };
    } catch (error) {
      console.error('❌ Get followers error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get followers',
      };
    }
  }

  /**
   * Get following list for a user
   */
  async getFollowing(walletAddress: string): Promise<{
    success: boolean;
    data?: string[];
    error?: string;
  }> {
    try {
      if (!this.isValidSolanaAddress(walletAddress)) {
        return {
          success: false,
          error: 'Invalid Solana wallet address',
        };
      }

      const response = await this.apiClient.get(`/profiles/${walletAddress}/following`);

      return {
        success: true,
        data: response.data.following || [],
      };
    } catch (error) {
      console.error('❌ Get following error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get following list',
      };
    }
  }

  /**
   * Validate Solana address format
   */
  private isValidSolanaAddress(address: string): boolean {
    try {
      // Basic validation: Solana addresses are base58, 44 characters
      if (typeof address !== 'string' || address.length !== 44) {
        return false;
      }
      // Check if it's valid base58
      const base58regex = /^[1-9A-HJ-NP-Z]+$/;
      return base58regex.test(address);
    } catch {
      return false;
    }
  }

  /**
   * Validate username format
   */
  private isValidUsername(username: string): boolean {
    // 3-20 characters, alphanumeric with underscore and dash
    const usernameRegex = /^[a-zA-Z0-9_-]{3,20}$/;
    return usernameRegex.test(username);
  }

  /**
   * Check API connectivity
   */
  async checkConnection(): Promise<boolean> {
    try {
      const response = await this.apiClient.get('/health');
      console.log('✅ Tapestry API connected');
      return response.status === 200;
    } catch (error) {
      console.error('❌ Tapestry API connection failed:', error);
      return false;
    }
  }
}

// Initialize singleton instance
export const tapestryService = new TapestryService();
