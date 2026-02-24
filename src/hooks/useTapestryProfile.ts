/**
 * useTapestryProfile Hook
 * Simplified hook for common Tapestry profile operations
 */

import { useCallback } from 'react';
import { useTapestryProfile as useTapestryProfileContext } from '../contexts/TapestryProfileContext';
import { TapestryProfile, CreateProfileRequest } from '../services/tapestryProfileService';

interface UseTapestryProfileReturn {
  // State
  profile: TapestryProfile | null;
  isLoading: boolean;
  error: string | null;
  followerCount: number;
  followingCount: number;
  isFollowing: (profileId: string) => boolean;

  // Actions
  createProfile: (username: string, walletAddress: string, bio?: string) => Promise<TapestryProfile>;
  updateBio: (bio: string) => Promise<TapestryProfile | null>;
  updateProfileImage: (imageUrl: string) => Promise<TapestryProfile | null>;
  followUser: (profileId: string) => Promise<boolean>;
  unfollowUser: (profileId: string) => Promise<boolean>;
  searchUsers: (query: string) => Promise<TapestryProfile[]>;
}

/**
 * Hook for managing Tapestry profile operations
 */
export const useTapestryProfile = (): UseTapestryProfileReturn => {
  const tapestry = useTapestryProfileContext();

  /**
   * Create profile
   */
  const createProfile = useCallback(
    async (username: string, walletAddress: string, bio?: string): Promise<TapestryProfile> => {
      try {
        console.log('👤 Creating Tapestry profile...');
        const profileData: CreateProfileRequest = {
          username,
          walletAddress,
          bio: bio || 'SoundMoney user',
          blockchain: 'solana',
        };

        const profile = await tapestry.createOrFindProfile(profileData);
        console.log('✅ Profile created:', username);
        return profile;
      } catch (error) {
        console.error('❌ Failed to create profile:', error);
        throw error;
      }
    },
    [tapestry]
  );

  /**
   * Update bio
   */
  const updateBio = useCallback(
    async (bio: string): Promise<TapestryProfile | null> => {
      if (!tapestry.currentProfile) {
        console.warn('⚠️ No profile to update');
        return null;
      }

      try {
        console.log('👤 Updating profile bio...');
        const updated = await tapestry.updateProfile(tapestry.currentProfile.id, { bio });
        console.log('✅ Bio updated');
        return updated;
      } catch (error) {
        console.error('❌ Failed to update bio:', error);
        return null;
      }
    },
    [tapestry]
  );

  /**
   * Update profile image
   */
  const updateProfileImage = useCallback(
    async (imageUrl: string): Promise<TapestryProfile | null> => {
      if (!tapestry.currentProfile) {
        console.warn('⚠️ No profile to update');
        return null;
      }

      try {
        console.log('👤 Updating profile image...');
        const updated = await tapestry.updateProfile(tapestry.currentProfile.id, {
          profileImage: imageUrl,
        });
        console.log('✅ Profile image updated');
        return updated;
      } catch (error) {
        console.error('❌ Failed to update profile image:', error);
        return null;
      }
    },
    [tapestry]
  );

  /**
   * Follow user
   */
  const followUser = useCallback(
    async (profileId: string): Promise<boolean> => {
      try {
        console.log(`👤 Following user: ${profileId}`);
        const success = await tapestry.followProfile(profileId);
        if (success) {
          console.log('✅ User followed');
        }
        return success;
      } catch (error) {
        console.error('❌ Failed to follow user:', error);
        return false;
      }
    },
    [tapestry]
  );

  /**
   * Unfollow user
   */
  const unfollowUser = useCallback(
    async (profileId: string): Promise<boolean> => {
      try {
        console.log(`👤 Unfollowing user: ${profileId}`);
        const success = await tapestry.unfollowProfile(profileId);
        if (success) {
          console.log('✅ User unfollowed');
        }
        return success;
      } catch (error) {
        console.error('❌ Failed to unfollow user:', error);
        return false;
      }
    },
    [tapestry]
  );

  /**
   * Search users
   */
  const searchUsers = useCallback(
    async (query: string): Promise<TapestryProfile[]> => {
      if (!query.trim()) {
        return [];
      }

      try {
        console.log(`👤 Searching for users: "${query}"`);
        const results = await tapestry.searchProfiles(query);
        console.log(`✅ Found ${results.length} profiles`);
        return results;
      } catch (error) {
        console.error('❌ Failed to search users:', error);
        return [];
      }
    },
    [tapestry]
  );

  /**
   * Check if following user
   */
  const isFollowing = useCallback(
    (profileId: string): boolean => {
      return tapestry.isFollowing.has(profileId);
    },
    [tapestry.isFollowing]
  );

  return {
    // State
    profile: tapestry.currentProfile,
    isLoading: tapestry.isLoading,
    error: tapestry.error,
    followerCount: tapestry.currentProfile?.socialCounts?.followers || 0,
    followingCount: tapestry.currentProfile?.socialCounts?.following || 0,
    isFollowing,

    // Actions
    createProfile,
    updateBio,
    updateProfileImage,
    followUser,
    unfollowUser,
    searchUsers,
  };
};
