/**
 * Tapestry Profile Context
 * Manages user profile data and Tapestry integration
 */

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import {
  tapestryProfileService,
  TapestryProfile,
  CreateProfileRequest,
} from '../services/tapestryProfileService';

/**
 * Tapestry Profile Context Value
 */
interface TapestryProfileContextValue {
  // State
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  currentProfile: TapestryProfile | null;
  isFollowing: Set<string>;

  // Actions
  initialize: (apiKey?: string) => Promise<void>;
  createOrFindProfile: (profileData: CreateProfileRequest) => Promise<TapestryProfile>;
  getProfile: (profileId: string) => Promise<TapestryProfile | null>;
  updateProfile: (profileId: string, updates: Partial<CreateProfileRequest>) => Promise<TapestryProfile>;
  getSocialCounts: (profileId: string) => Promise<TapestryProfile['socialCounts']>;
  followProfile: (targetProfileId: string) => Promise<boolean>;
  unfollowProfile: (targetProfileId: string) => Promise<boolean>;
  verifyWallet: (walletAddress: string, message: string, signature: string) => Promise<boolean>;
  searchProfiles: (query: string) => Promise<TapestryProfile[]>;
  exportProfileData: (profileId: string) => Promise<TapestryProfile | null>;
}

/**
 * Create Tapestry Profile Context
 */
const TapestryProfileContext = createContext<TapestryProfileContextValue | undefined>(undefined);

/**
 * Tapestry Profile Provider Props
 */
interface TapestryProfileProviderProps {
  children: ReactNode;
  apiKey?: string;
}

/**
 * Tapestry Profile Provider
 */
export const TapestryProfileProvider: React.FC<TapestryProfileProviderProps> = ({ children, apiKey }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentProfile, setCurrentProfile] = useState<TapestryProfile | null>(null);
  const [isFollowing, setIsFollowing] = useState<Set<string>>(new Set());

  /**
   * Initialize Tapestry on mount
   */
  useEffect(() => {
    const initializeTapestry = async () => {
      try {
        setIsLoading(true);
        console.log('🎭 Tapestry Profile Provider: Initializing...');

        await tapestryProfileService.initialize(apiKey);

        setIsInitialized(true);
        console.log('✅ Tapestry Profile Provider: Initialized');
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to initialize Tapestry';
        setError(errorMessage);
        console.error('❌ Tapestry initialization error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeTapestry();
  }, [apiKey]);

  /**
   * Create or find profile
   */
  const createOrFindProfile = useCallback(
    async (profileData: CreateProfileRequest): Promise<TapestryProfile> => {
      try {
        setIsLoading(true);
        setError(null);

        const profile = await tapestryProfileService.createOrFindProfile(profileData);
        setCurrentProfile(profile);

        console.log('✅ Profile created/found');
        return profile;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to create/find profile';
        setError(errorMessage);
        console.error('❌ Error creating profile:', err);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Get profile
   */
  const getProfile = useCallback(
    async (profileId: string): Promise<TapestryProfile | null> => {
      try {
        setIsLoading(true);
        setError(null);

        const profile = await tapestryProfileService.getProfile(profileId);
        if (profile) {
          setCurrentProfile(profile);
        }

        console.log('✅ Profile retrieved');
        return profile;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to get profile';
        setError(errorMessage);
        console.error('❌ Error getting profile:', err);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Update profile
   */
  const updateProfile = useCallback(
    async (profileId: string, updates: Partial<CreateProfileRequest>): Promise<TapestryProfile> => {
      try {
        setIsLoading(true);
        setError(null);

        const profile = await tapestryProfileService.updateProfile(profileId, updates);
        setCurrentProfile(profile);

        console.log('✅ Profile updated');
        return profile;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to update profile';
        setError(errorMessage);
        console.error('❌ Error updating profile:', err);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Get social counts
   */
  const getSocialCounts = useCallback(
    async (profileId: string): Promise<TapestryProfile['socialCounts']> => {
      try {
        const counts = await tapestryProfileService.getSocialCounts(profileId);
        return counts;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to get social counts';
        setError(errorMessage);
        console.error('❌ Error getting social counts:', err);
        return { followers: 0, following: 0, posts: 0, likes: 0 };
      }
    },
    []
  );

  /**
   * Follow profile
   */
  const followProfile = useCallback(
    async (targetProfileId: string): Promise<boolean> => {
      try {
        setIsLoading(true);
        setError(null);

        const success = await tapestryProfileService.followProfile(
          currentProfile?.id || '',
          targetProfileId
        );

        if (success) {
          setIsFollowing((prev) => new Set([...prev, targetProfileId]));
        }

        console.log('✅ Profile followed');
        return success;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to follow profile';
        setError(errorMessage);
        console.error('❌ Error following profile:', err);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [currentProfile?.id]
  );

  /**
   * Unfollow profile
   */
  const unfollowProfile = useCallback(
    async (targetProfileId: string): Promise<boolean> => {
      try {
        setIsLoading(true);
        setError(null);

        const success = await tapestryProfileService.unfollowProfile(
          currentProfile?.id || '',
          targetProfileId
        );

        if (success) {
          setIsFollowing((prev) => {
            const newSet = new Set(prev);
            newSet.delete(targetProfileId);
            return newSet;
          });
        }

        console.log('✅ Profile unfollowed');
        return success;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to unfollow profile';
        setError(errorMessage);
        console.error('❌ Error unfollowing profile:', err);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [currentProfile?.id]
  );

  /**
   * Verify wallet
   */
  const verifyWallet = useCallback(
    async (walletAddress: string, message: string, signature: string): Promise<boolean> => {
      try {
        setError(null);
        const isValid = await tapestryProfileService.verifyWallet(walletAddress, message, signature);
        return isValid;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to verify wallet';
        setError(errorMessage);
        console.error('❌ Error verifying wallet:', err);
        return false;
      }
    },
    []
  );

  /**
   * Search profiles
   * Note: Username search is delegated to Supabase storage layer
   * Tapestry API search is not available for usernames
   */
  const searchProfiles = useCallback(
    async (query: string): Promise<TapestryProfile[]> => {
      console.log(`🔍 Profile search delegated to Supabase storage layer (username search)`);
      // Search is handled by TapestryUserSearchModal using tapestryProfileStorageService
      // This always returns empty - the modal combines results from both sources
      return [];
    },
    []
  );

  /**
   * Export profile data
   */
  const exportProfileData = useCallback(
    async (profileId: string): Promise<TapestryProfile | null> => {
      try {
        const profile = await tapestryProfileService.exportProfileData(profileId);
        return profile;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to export profile data';
        setError(errorMessage);
        console.error('❌ Error exporting profile data:', err);
        return null;
      }
    },
    []
  );

  /**
   * Initialize function
   */
  const initialize = useCallback(
    async (apiKey?: string): Promise<void> => {
      try {
        setIsLoading(true);
        await tapestryProfileService.initialize(apiKey);
        setIsInitialized(true);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to initialize';
        setError(errorMessage);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const value: TapestryProfileContextValue = {
    isInitialized,
    isLoading,
    error,
    currentProfile,
    isFollowing,
    initialize,
    createOrFindProfile,
    getProfile,
    updateProfile,
    getSocialCounts,
    followProfile,
    unfollowProfile,
    verifyWallet,
    searchProfiles,
    exportProfileData,
  };

  return (
    <TapestryProfileContext.Provider value={value}>
      {children}
    </TapestryProfileContext.Provider>
  );
};

/**
 * Hook to use Tapestry Profile Context
 */
export const useTapestryProfile = (): TapestryProfileContextValue => {
  const context = useContext(TapestryProfileContext);

  if (!context) {
    throw new Error('useTapestryProfile must be used within a TapestryProfileProvider');
  }

  return context;
};
