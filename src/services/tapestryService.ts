/**
 * Tapestry Social Protocol Service
 * Frontend service for creating profiles and managing social interactions
 */

import { API_BASE_URL } from './config';

export interface TapestryProfile {
  username: string;
  bio?: string;
  avatar?: string;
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
  message?: string;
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

class TapestryService {
  private baseURL: string;

  constructor() {
    this.baseURL = `${API_BASE_URL}/tapestry`;
  }

  /**
   * Create a new user profile on Tapestry
   */
  async createProfile(walletAddress: string, profile: TapestryProfile): Promise<TapestryProfileResponse> {
    try {
      const response = await fetch(`${this.baseURL}/profile/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          walletAddress,
          username: profile.username,
          bio: profile.bio || '',
          avatar: profile.avatar || '',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to create profile',
        };
      }

      return {
        success: true,
        data: data.data,
        message: data.message,
      };
    } catch (error) {
      console.error('❌ Create profile error:', error);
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
      const response = await fetch(`${this.baseURL}/profile/${walletAddress}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to get profile',
        };
      }

      return {
        success: true,
        data: data.data,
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
  async updateProfile(walletAddress: string, updates: Partial<TapestryProfile>): Promise<TapestryProfileResponse> {
    try {
      const response = await fetch(`${this.baseURL}/profile/${walletAddress}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to update profile',
        };
      }

      return {
        success: true,
        data: data.data,
        message: data.message,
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
  async followUser(followerAddress: string, followingAddress: string): Promise<TapestryFollowResponse> {
    try {
      const response = await fetch(`${this.baseURL}/follow`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          followerAddress,
          followingAddress,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to follow user',
        };
      }

      return {
        success: true,
        data: data.data,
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
  async unfollowUser(followerAddress: string, followingAddress: string): Promise<TapestryFollowResponse> {
    try {
      const response = await fetch(`${this.baseURL}/unfollow`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          followerAddress,
          followingAddress,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to unfollow user',
        };
      }

      return {
        success: true,
        data: data.data,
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
   * Get followers list
   */
  async getFollowers(walletAddress: string): Promise<{
    success: boolean;
    data?: string[];
    count?: number;
    error?: string;
  }> {
    try {
      const response = await fetch(`${this.baseURL}/followers/${walletAddress}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to get followers',
        };
      }

      return {
        success: true,
        data: data.data,
        count: data.count,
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
   * Get following list
   */
  async getFollowing(walletAddress: string): Promise<{
    success: boolean;
    data?: string[];
    count?: number;
    error?: string;
  }> {
    try {
      const response = await fetch(`${this.baseURL}/following/${walletAddress}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to get following list',
        };
      }

      return {
        success: true,
        data: data.data,
        count: data.count,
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
   * Check Tapestry API health
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseURL}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      return response.ok;
    } catch (error) {
      console.error('❌ Tapestry health check failed:', error);
      return false;
    }
  }
}

export const tapestryService = new TapestryService();
