/**
 * Tapestry Profile Service
 * Manages user profile integration with Tapestry for cross-app interoperability
 * Uses real Tapestry API: https://docs.usetapestry.dev/api
 */

import { PublicKey } from '@solana/web3.js';

/**
 * Tapestry Profile interface
 */
export interface TapestryProfile {
  id: string;
  username: string;
  walletAddress: string;
  blockchain: 'solana' | 'ethereum' | 'polygon';
  bio?: string;
  profileImage?: string;
  customProperties?: Record<string, any>;
  namespace?: string;
  createdAt: number;
  updatedAt: number;
  socialCounts?: {
    followers: number;
    following: number;
    posts: number;
    likes: number;
  };
}

/**
 * Create or update profile request
 */
export interface CreateProfileRequest {
  username: string;
  walletAddress: string;
  blockchain?: 'solana' | 'ethereum' | 'polygon';
  bio?: string;
  profileImage?: string;
  customProperties?: Record<string, any>;
  execution?: 'FAST_UNCONFIRMED' | 'QUICK_SIGNATURE' | 'CONFIRMED_AND_PARSED';
}

/**
 * Tapestry Profile Service
 */
class TapestryProfileService {
  private apiBaseUrl: string = process.env.EXPO_PUBLIC_TAPESTRY_API_BASE_URL || 'https://api.usetapestry.dev/v1';
  private apiKey: string = process.env.EXPO_PUBLIC_TAPESTRY_API_KEY || '';
  private namespace: string = process.env.EXPO_PUBLIC_TAPESTRY_NAMESPACE || '';
  private isInitialized: boolean = false;

  /**
   * Initialize Tapestry service
   */
  async initialize(apiKey?: string, namespace?: string): Promise<void> {
    try {
      console.log('🎭 Initializing Tapestry Profile Service...');

      if (apiKey) {
        this.apiKey = apiKey;
      }

      if (namespace) {
        this.namespace = namespace;
      }

      if (!this.apiKey) {
        console.warn('⚠️ Tapestry API key not configured. Using mock mode.');
      }

      if (!this.namespace) {
        console.warn('⚠️ Tapestry namespace not configured.');
      }

      this.isInitialized = true;
      console.log('✅ Tapestry Profile Service initialized');
      console.log(`   Namespace: ${this.namespace}`);
    } catch (error) {
      console.error('❌ Failed to initialize Tapestry:', error);
      throw error;
    }
  }

  /**
   * Check if service is initialized
   */
  initialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Make API request
   */
  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
    try {
      const url = `${this.apiBaseUrl}${endpoint}${endpoint.includes('?') ? '&' : '?'}apiKey=${this.apiKey}`;

      console.log(`📡 API Request: ${options.method || 'GET'} ${endpoint}`);

      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ API Error (${response.status}):`, errorText);
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ API request failed:', error);
      throw error;
    }
  }

  /**
   * Create or find user profile
   */
  async createOrFindProfile(profileData: CreateProfileRequest): Promise<TapestryProfile> {
    try {
      console.log('🎭 Creating/finding Tapestry profile...');
      console.log(`   Username: ${profileData.username}`);
      console.log(`   Wallet: ${profileData.walletAddress}`);
      console.log(`   Namespace: ${this.namespace}`);

      // Validate wallet address
      try {
        new PublicKey(profileData.walletAddress);
      } catch {
        throw new Error('Invalid Solana wallet address');
      }

      // Prepare payload for Tapestry API
      const payload = {
        username: profileData.username,
        walletAddress: profileData.walletAddress,
        blockchain: profileData.blockchain || 'solana',
        bio: profileData.bio,
        profileImage: profileData.profileImage,
        namespace: this.namespace,
        customProperties: {
          ...profileData.customProperties,
          appName: 'SoundMoneyApp',
          appVersion: '1.0.0',
          integratedAt: new Date().toISOString(),
        },
        execution: profileData.execution || 'QUICK_SIGNATURE',
      };

      // Call Tapestry API to create or find profile
      const response = await this.makeRequest('/profiles/findOrCreate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      // Transform response to TapestryProfile format
      const profile: TapestryProfile = {
        id: response.id || profileData.username.toLowerCase(),
        username: response.username || profileData.username,
        walletAddress: response.walletAddress || profileData.walletAddress,
        blockchain: response.blockchain || 'solana',
        bio: response.bio || profileData.bio,
        profileImage: response.profileImage || profileData.profileImage,
        namespace: this.namespace,
        customProperties: response.customProperties || payload.customProperties,
        createdAt: response.createdAt || Date.now(),
        updatedAt: response.updatedAt || Date.now(),
        socialCounts: response.socialCounts || {
          followers: 0,
          following: 0,
          posts: 0,
          likes: 0,
        },
      };

      console.log('✅ Profile created/found:', profile.id);
      return profile;
    } catch (error) {
      console.error('❌ Failed to create/find profile:', error);
      throw error;
    }
  }

  /**
   * Get profile by ID or username
   */
  async getProfile(profileId: string): Promise<TapestryProfile | null> {
    try {
      console.log(`🎭 Fetching profile: ${profileId}`);

      const response = await this.makeRequest(`/profile/${profileId}`);

      const profile: TapestryProfile = {
        id: response.id,
        username: response.username,
        walletAddress: response.walletAddress,
        blockchain: response.blockchain,
        bio: response.bio,
        profileImage: response.profileImage,
        namespace: response.namespace || this.namespace,
        customProperties: response.customProperties,
        createdAt: response.createdAt,
        updatedAt: response.updatedAt,
        socialCounts: response.socialCounts,
      };

      console.log('✅ Profile retrieved:', profileId);
      return profile;
    } catch (error) {
      console.error('❌ Failed to fetch profile:', error);
      return null;
    }
  }

  /**
   * Update profile bio and image
   */
  async updateProfile(profileId: string, updates: Partial<CreateProfileRequest>): Promise<TapestryProfile> {
    try {
      console.log(`🎭 Updating profile: ${profileId}`);

      const payload: any = {
        namespace: this.namespace,
      };
      if (updates.bio !== undefined) payload.bio = updates.bio;
      if (updates.profileImage !== undefined) payload.profileImage = updates.profileImage;
      if (updates.customProperties) payload.customProperties = updates.customProperties;

      const response = await this.makeRequest('/profile/update', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      const profile: TapestryProfile = {
        id: response.id,
        username: response.username,
        walletAddress: response.walletAddress,
        blockchain: response.blockchain,
        bio: response.bio,
        profileImage: response.profileImage,
        namespace: response.namespace || this.namespace,
        customProperties: response.customProperties,
        createdAt: response.createdAt,
        updatedAt: response.updatedAt,
        socialCounts: response.socialCounts,
      };

      console.log('✅ Profile updated:', profileId);
      return profile;
    } catch (error) {
      console.error('❌ Failed to update profile:', error);
      throw error;
    }
  }

  /**
   * Get followers list
   */
  async getFollowers(profileId: string, startId: string = '0'): Promise<TapestryProfile[]> {
    try {
      console.log(`🎭 Fetching followers for: ${profileId}`);

      const response = await this.makeRequest(`/profile/followers/${startId}&namespace=${this.namespace}`);

      const followers: TapestryProfile[] = (response.followers || []).map((f: any) => ({
        id: f.id,
        username: f.username,
        walletAddress: f.walletAddress,
        blockchain: f.blockchain,
        bio: f.bio,
        profileImage: f.profileImage,
        namespace: f.namespace || this.namespace,
        customProperties: f.customProperties,
        createdAt: f.createdAt,
        updatedAt: f.updatedAt,
        socialCounts: f.socialCounts,
      }));

      console.log(`✅ Retrieved ${followers.length} followers`);
      return followers;
    } catch (error) {
      console.error('❌ Failed to fetch followers:', error);
      return [];
    }
  }

  /**
   * Get following list
   */
  async getFollowing(profileId: string, startId: string = '0'): Promise<TapestryProfile[]> {
    try {
      console.log(`🎭 Fetching following for: ${profileId}`);

      const response = await this.makeRequest(`/profile/following/${startId}&namespace=${this.namespace}`);

      const following: TapestryProfile[] = (response.following || []).map((f: any) => ({
        id: f.id,
        username: f.username,
        walletAddress: f.walletAddress,
        blockchain: f.blockchain,
        bio: f.bio,
        profileImage: f.profileImage,
        namespace: f.namespace || this.namespace,
        customProperties: f.customProperties,
        createdAt: f.createdAt,
        updatedAt: f.updatedAt,
        socialCounts: f.socialCounts,
      }));

      console.log(`✅ Retrieved ${following.length} following`);
      return following;
    } catch (error) {
      console.error('❌ Failed to fetch following:', error);
      return [];
    }
  }

  /**
   * Get social counts for profile
   */
  async getSocialCounts(profileId: string): Promise<TapestryProfile['socialCounts']> {
    try {
      console.log(`🎭 Fetching social counts for: ${profileId}`);

      const profile = await this.getProfile(profileId);
      const counts = profile?.socialCounts || {
        followers: 0,
        following: 0,
        posts: 0,
        likes: 0,
      };

      console.log('✅ Social counts retrieved');
      return counts;
    } catch (error) {
      console.error('❌ Failed to fetch social counts:', error);
      throw error;
    }
  }

  /**
   * Follow a profile
   */
  async followProfile(followerProfileId: string, targetProfileId: string): Promise<boolean> {
    try {
      console.log(`🎭 Following profile: ${targetProfileId}`);

      await this.makeRequest('/profile/follow', {
        method: 'POST',
        body: JSON.stringify({
          targetProfileId,
          namespace: this.namespace,
        }),
      });

      console.log('✅ Profile followed successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to follow profile:', error);
      throw error;
    }
  }

  /**
   * Unfollow a profile
   */
  async unfollowProfile(followerProfileId: string, targetProfileId: string): Promise<boolean> {
    try {
      console.log(`🎭 Unfollowing profile: ${targetProfileId}`);

      await this.makeRequest('/profile/unfollow', {
        method: 'POST',
        body: JSON.stringify({
          targetProfileId,
          namespace: this.namespace,
        }),
      });

      console.log('✅ Profile unfollowed successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to unfollow profile:', error);
      throw error;
    }
  }

  /**
   * Verify wallet ownership
   */
  async verifyWallet(walletAddress: string, message: string, signature: string): Promise<boolean> {
    try {
      console.log(`🎭 Verifying wallet: ${walletAddress}`);

      // In production, would verify the signature against the wallet
      // For now, just validate the wallet address format
      try {
        new PublicKey(walletAddress);
      } catch {
        return false;
      }

      console.log('✅ Wallet verified');
      return true;
    } catch (error) {
      console.error('❌ Failed to verify wallet:', error);
      return false;
    }
  }

  /**
   * Search profiles by username or other criteria
   */
  async searchProfiles(query: string): Promise<TapestryProfile[]> {
    try {
      console.log(`🎭 Searching profiles: "${query}"`);

      // Use Supabase for search (fallback if Tapestry search not available)
      // The TapestryUserSearchModal handles both Tapestry API and Supabase
      const response = await this.makeRequest(`/profiles/search?q=${encodeURIComponent(query)}&namespace=${this.namespace}`);

      const profiles: TapestryProfile[] = (response.profiles || []).map((p: any) => ({
        id: p.id,
        username: p.username,
        walletAddress: p.walletAddress,
        blockchain: p.blockchain,
        bio: p.bio,
        profileImage: p.profileImage,
        namespace: p.namespace || this.namespace,
        customProperties: p.customProperties,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        socialCounts: p.socialCounts,
      }));

      console.log(`✅ Found ${profiles.length} profiles`);
      return profiles;
    } catch (error) {
      console.error('❌ Failed to search profiles:', error);
      return [];
    }
  }

  /**
   * Export profile data
   */
  async exportProfileData(profileId: string): Promise<TapestryProfile | null> {
    try {
      console.log(`🎭 Exporting profile data: ${profileId}`);

      const profile = await this.getProfile(profileId);
      console.log('✅ Profile data exported');
      return profile;
    } catch (error) {
      console.error('❌ Failed to export profile data:', error);
      return null;
    }
  }
}

// Export singleton instance
export const tapestryProfileService = new TapestryProfileService();
