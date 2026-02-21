/**
 * Audius OAuth Integration Service
 *
 * Bridges Audius OAuth with app authentication and user profiles
 * Allows users to sign in with Audius and sync profile data
 */

import { User } from './supabaseAuthService';
import { audiusAuthService, AudiusUser, AudiusAuthToken } from './audiusAuthService';
import { supabase } from './supabaseService';
import * as SecureStore from 'expo-secure-store';

export interface AudiusOAuthProfile {
  userId: string;
  email?: string;
  name: string;
  handle: string;
  profileImageUrl?: string;
  provider: 'audius';
  lastSyncedAt: string;
  audiusFollowers: number;
  audiusTracks: number;
}

export interface SignUpWithAudiusResult {
  success: boolean;
  user?: User;
  profile?: AudiusOAuthProfile;
  token?: AudiusAuthToken;
  error?: string;
}

class AudiusOAuthIntegrationService {
  /**
   * Sign up or log in with Audius OAuth
   */
  async signUpWithAudius(): Promise<SignUpWithAudiusResult> {
    try {
      console.log('🎵 Starting Audius OAuth login...');

      // Initiate OAuth flow
      const authResult = await audiusAuthService.initiateLogin();

      if (!authResult.success || !authResult.user) {
        return {
          success: false,
          error: authResult.error || 'Audius OAuth failed',
        };
      }

      const audiusUser = authResult.user;

      console.log(`✅ Audius OAuth successful for @${audiusUser.handle}`);

      // Check if user exists in app
      const existingUser = await this.getOrCreateAudiusUser(audiusUser);

      if (!existingUser) {
        return {
          success: false,
          error: 'Failed to create user account',
        };
      }

      const profile = await this.getAudiusProfile(audiusUser.userId);

      return {
        success: true,
        user: existingUser,
        profile,
        token: authResult.token,
      };
    } catch (error) {
      console.error('❌ Audius OAuth integration failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'OAuth integration failed',
      };
    }
  }

  /**
   * Get or create user from Audius profile
   */
  private async getOrCreateAudiusUser(
    audiusUser: AudiusUser
  ): Promise<User | null> {
    try {
      // Check if user exists
      const { data: existingUser, error: fetchError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('handle', audiusUser.handle)
        .eq('provider', 'audius')
        .single();

      if (existingUser && !fetchError) {
        console.log('✅ Found existing Audius user');
        return {
          id: existingUser.user_id,
          email: existingUser.email || audiusUser.email,
          name: existingUser.name,
          avatar: existingUser.avatar_url,
          provider: 'audius',
          createdAt: existingUser.created_at,
        };
      }

      // Create new user
      console.log('📝 Creating new Audius user account...');

      // Use Supabase Auth for user creation
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: audiusUser.email || `${audiusUser.handle}@audius.co`,
        password: this.generateSecurePassword(), // Use strong random password
        options: {
          data: {
            name: audiusUser.name,
            handle: audiusUser.handle,
            provider: 'audius',
          },
        },
      });

      if (authError || !authData.user) {
        console.error('Failed to create auth user:', authError);
        return null;
      }

      // Create user profile
      const { error: profileError } = await supabase
        .from('user_profiles')
        .insert([
          {
            user_id: authData.user.id,
            email: audiusUser.email || `${audiusUser.handle}@audius.co`,
            name: audiusUser.name,
            handle: audiusUser.handle,
            avatar_url: audiusUser.profileImageUrl,
            provider: 'audius',
            created_at: new Date().toISOString(),
          },
        ]);

      if (profileError) {
        console.error('Failed to create user profile:', profileError);
        return null;
      }

      console.log('✅ Audius user account created');

      return {
        id: authData.user.id,
        email: audiusUser.email || `${audiusUser.handle}@audius.co`,
        name: audiusUser.name,
        avatar: audiusUser.profileImageUrl,
        provider: 'audius',
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Failed to get or create Audius user:', error);
      return null;
    }
  }

  /**
   * Get Audius profile information
   */
  async getAudiusProfile(audiusUserId: string): Promise<AudiusOAuthProfile | null> {
    try {
      const currentUser = await audiusAuthService.getCurrentUser();

      if (!currentUser) {
        return null;
      }

      return {
        userId: currentUser.userId,
        email: currentUser.email,
        name: currentUser.name,
        handle: currentUser.handle,
        profileImageUrl: currentUser.profileImageUrl,
        provider: 'audius',
        lastSyncedAt: new Date().toISOString(),
        audiusFollowers: currentUser.followerCount,
        audiusTracks: currentUser.trackCount,
      };
    } catch (error) {
      console.error('Failed to get Audius profile:', error);
      return null;
    }
  }

  /**
   * Sync Audius profile to app user profile
   */
  async syncAudiusProfile(userId: string): Promise<boolean> {
    try {
      console.log('🔄 Syncing Audius profile...');

      const audiusUser = await audiusAuthService.getCurrentUser();

      if (!audiusUser) {
        return false;
      }

      // Update user profile
      const { error } = await supabase
        .from('user_profiles')
        .update({
          name: audiusUser.name,
          avatar_url: audiusUser.profileImageUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        console.error('Failed to sync profile:', error);
        return false;
      }

      // Store sync metadata
      await SecureStore.setItemAsync(
        `audius_profile_sync_${userId}`,
        JSON.stringify({
          syncedAt: new Date().toISOString(),
          audiusHandle: audiusUser.handle,
          audiusFollowers: audiusUser.followerCount,
          audiusTracks: audiusUser.trackCount,
        })
      );

      console.log('✅ Audius profile synced');
      return true;
    } catch (error) {
      console.error('Failed to sync Audius profile:', error);
      return false;
    }
  }

  /**
   * Link Audius to existing app account
   */
  async linkAudiusAccount(userId: string): Promise<AudiusOAuthProfile | null> {
    try {
      console.log('🔗 Linking Audius account...');

      const authResult = await audiusAuthService.initiateLogin();

      if (!authResult.success || !authResult.user) {
        console.error('Audius OAuth failed:', authResult.error);
        return null;
      }

      const audiusUser = authResult.user;

      // Update user profile with Audius info
      const { error } = await supabase
        .from('user_profiles')
        .update({
          handle: audiusUser.handle,
          avatar_url: audiusUser.profileImageUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        console.error('Failed to link Audius account:', error);
        return null;
      }

      const profile = await this.getAudiusProfile(audiusUser.userId);

      console.log('✅ Audius account linked');
      return profile;
    } catch (error) {
      console.error('Failed to link Audius account:', error);
      return null;
    }
  }

  /**
   * Unlink Audius account
   */
  async unlinkAudiusAccount(userId: string): Promise<boolean> {
    try {
      console.log('🔓 Unlinking Audius account...');

      // Clear Audius handle and sync metadata
      const { error } = await supabase
        .from('user_profiles')
        .update({
          handle: null,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        console.error('Failed to unlink Audius account:', error);
        return false;
      }

      await SecureStore.deleteItemAsync(`audius_profile_sync_${userId}`);
      await audiusAuthService.logout();

      console.log('✅ Audius account unlinked');
      return true;
    } catch (error) {
      console.error('Failed to unlink Audius account:', error);
      return false;
    }
  }

  /**
   * Check if user has linked Audius account
   */
  async hasLinkedAudius(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('handle, provider')
        .eq('user_id', userId)
        .single();

      if (error || !data) {
        return false;
      }

      return data.handle && data.provider === 'audius';
    } catch (error) {
      console.error('Failed to check Audius link:', error);
      return false;
    }
  }

  /**
   * Get Audius user stats
   */
  async getAudiusStats(): Promise<{
    followers: number;
    following: number;
    tracks: number;
    playlists: number;
  } | null> {
    try {
      const currentUser = await audiusAuthService.getCurrentUser();

      if (!currentUser) {
        return null;
      }

      return {
        followers: currentUser.followerCount,
        following: currentUser.followingCount,
        tracks: currentUser.trackCount,
        playlists: currentUser.playlistCount,
      };
    } catch (error) {
      console.error('Failed to get Audius stats:', error);
      return null;
    }
  }

  /**
   * Logout from Audius OAuth
   */
  async logout(): Promise<void> {
    try {
      console.log('🚪 Logging out from Audius OAuth...');
      await audiusAuthService.logout();
      console.log('✅ Audius OAuth logout complete');
    } catch (error) {
      console.error('Failed to logout from Audius OAuth:', error);
    }
  }

  /**
   * Generate secure password for Audius OAuth users
   */
  private generateSecurePassword(): string {
    // Generate a random 32-character password
    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 32; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }
}

export const audiusOAuthIntegrationService = new AudiusOAuthIntegrationService();
