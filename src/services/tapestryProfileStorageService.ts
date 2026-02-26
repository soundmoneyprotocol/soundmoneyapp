/**
 * Tapestry Profile Storage Service
 * Handles storing and retrieving Tapestry profiles from Supabase
 */

import { supabase } from './supabaseService';
import { TapestryProfile } from './tapestryProfileService';

/**
 * Stored Tapestry Profile Record
 */
export interface StoredTapestryProfile {
  id: string;
  user_id: string;
  tapestry_id: string;
  username: string;
  wallet_address: string;
  blockchain: string;
  bio?: string;
  profile_image?: string;
  custom_properties?: Record<string, any>;
  social_counts?: Record<string, number>;
  created_at: string;
  updated_at: string;
}

/**
 * Tapestry Profile Storage Service
 */
class TapestryProfileStorageService {
  private tableName = 'tapestry_profiles';

  /**
   * Initialize storage (ensure table exists)
   */
  async initialize(): Promise<void> {
    try {
      console.log('💾 Initializing Tapestry Profile Storage...');
      // In production, migrations would create the table
      console.log('✅ Tapestry Profile Storage initialized');
    } catch (error) {
      console.error('❌ Failed to initialize storage:', error);
      throw error;
    }
  }

  /**
   * Save or update profile
   */
  async saveProfile(userId: string, profile: TapestryProfile): Promise<StoredTapestryProfile | null> {
    try {
      console.log(`💾 Saving profile for user: ${userId}`);

      const profileData: Partial<StoredTapestryProfile> = {
        user_id: userId,
        tapestry_id: profile.id,
        username: profile.username,
        wallet_address: profile.walletAddress,
        blockchain: profile.blockchain,
        bio: profile.bio,
        profile_image: profile.profileImage,
        custom_properties: profile.customProperties,
        social_counts: profile.socialCounts,
        updated_at: new Date().toISOString(),
      };

      // Try to insert, if exists update
      const { data: existingProfile } = await supabase
        .from(this.tableName)
        .select('id')
        .eq('user_id', userId)
        .single();

      let result;

      if (existingProfile) {
        // Update existing
        result = await supabase
          .from(this.tableName)
          .update(profileData)
          .eq('user_id', userId)
          .select()
          .single();
      } else {
        // Insert new
        result = await supabase
          .from(this.tableName)
          .insert([
            {
              ...profileData,
              created_at: new Date().toISOString(),
            },
          ])
          .select()
          .single();
      }

      if (result.error) {
        throw result.error;
      }

      console.log('✅ Profile saved:', result.data?.tapestry_id);
      return result.data as StoredTapestryProfile;
    } catch (error) {
      console.error('❌ Failed to save profile:', error);
      return null;
    }
  }

  /**
   * Get profile by user ID
   */
  async getProfileByUserId(userId: string): Promise<StoredTapestryProfile | null> {
    try {
      console.log(`💾 Fetching profile for user: ${userId}`);

      const { data, error } = await supabase
        .from(this.tableName)
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No rows returned
          console.log('⚠️ No profile found for user');
          return null;
        }
        throw error;
      }

      console.log('✅ Profile retrieved:', data?.tapestry_id);
      return data as StoredTapestryProfile;
    } catch (error) {
      console.error('❌ Failed to fetch profile:', error);
      return null;
    }
  }

  /**
   * Get profile by Tapestry ID
   */
  async getProfileByTapestryId(tapestryId: string): Promise<StoredTapestryProfile | null> {
    try {
      console.log(`💾 Fetching profile by Tapestry ID: ${tapestryId}`);

      const { data, error } = await supabase
        .from(this.tableName)
        .select('*')
        .eq('tapestry_id', tapestryId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null;
        }
        throw error;
      }

      console.log('✅ Profile retrieved');
      return data as StoredTapestryProfile;
    } catch (error) {
      console.error('❌ Failed to fetch profile:', error);
      return null;
    }
  }

  /**
   * Update profile bio
   */
  async updateBio(userId: string, bio: string): Promise<boolean> {
    try {
      console.log(`💾 Updating bio for user: ${userId}`);

      const { error } = await supabase
        .from(this.tableName)
        .update({
          bio,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        throw error;
      }

      console.log('✅ Bio updated');
      return true;
    } catch (error) {
      console.error('❌ Failed to update bio:', error);
      return false;
    }
  }

  /**
   * Update profile image
   */
  async updateProfileImage(userId: string, imageUrl: string): Promise<boolean> {
    try {
      console.log(`💾 Updating profile image for user: ${userId}`);

      const { error } = await supabase
        .from(this.tableName)
        .update({
          profile_image: imageUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        throw error;
      }

      console.log('✅ Profile image updated');
      return true;
    } catch (error) {
      console.error('❌ Failed to update profile image:', error);
      return false;
    }
  }

  /**
   * Update social counts
   */
  async updateSocialCounts(
    userId: string,
    counts: Record<string, number>
  ): Promise<boolean> {
    try {
      console.log(`💾 Updating social counts for user: ${userId}`);

      const { error } = await supabase
        .from(this.tableName)
        .update({
          social_counts: counts,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        throw error;
      }

      console.log('✅ Social counts updated');
      return true;
    } catch (error) {
      console.error('❌ Failed to update social counts:', error);
      return false;
    }
  }

  /**
   * Delete profile
   */
  async deleteProfile(userId: string): Promise<boolean> {
    try {
      console.log(`💾 Deleting profile for user: ${userId}`);

      const { error } = await supabase
        .from(this.tableName)
        .delete()
        .eq('user_id', userId);

      if (error) {
        throw error;
      }

      console.log('✅ Profile deleted');
      return true;
    } catch (error) {
      console.error('❌ Failed to delete profile:', error);
      return false;
    }
  }

  /**
   * Search profiles
   */
  async searchProfiles(query: string, limit: number = 10): Promise<StoredTapestryProfile[]> {
    try {
      console.log(`💾 Searching profiles: "${query}"`);

      const { data, error } = await supabase
        .from(this.tableName)
        .select('*')
        .or(`username.ilike.%${query}%,bio.ilike.%${query}%`)
        .limit(limit);

      if (error) {
        throw error;
      }

      console.log(`✅ Found ${data?.length || 0} profiles`);
      return (data as StoredTapestryProfile[]) || [];
    } catch (error) {
      console.error('❌ Failed to search profiles:', error);
      return [];
    }
  }

  /**
   * Get all profiles (limited)
   */
  async getAllProfiles(limit: number = 50): Promise<StoredTapestryProfile[]> {
    try {
      console.log('💾 Fetching all profiles...');

      const { data, error } = await supabase
        .from(this.tableName)
        .select('*')
        .limit(limit)
        .order('updated_at', { ascending: false });

      if (error) {
        throw error;
      }

      console.log(`✅ Retrieved ${data?.length || 0} profiles`);
      return (data as StoredTapestryProfile[]) || [];
    } catch (error) {
      console.error('❌ Failed to fetch profiles:', error);
      return [];
    }
  }
}

// Export singleton instance
export const tapestryProfileStorageService = new TapestryProfileStorageService();
