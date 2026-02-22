/**
 * Spotify OAuth Integration Service
 *
 * Bridges Spotify OAuth with Supabase authentication
 */

import { User } from './supabaseAuthService';
import { spotifyOAuthService, SpotifyUser, SpotifyAuthToken } from './spotifyOAuthService';
import { supabase } from './supabaseService';
import * as SecureStore from 'expo-secure-store';

export interface SpotifyOAuthProfile {
  userId: string;
  email?: string;
  name: string;
  profileImageUrl?: string;
  externalUrl?: string;
  provider: 'spotify';
  lastSyncedAt: string;
  followers: number;
}

export interface SignUpWithSpotifyResult {
  success: boolean;
  user?: User;
  profile?: SpotifyOAuthProfile;
  token?: SpotifyAuthToken;
  error?: string;
}

class SpotifyOAuthIntegrationService {
  /**
   * Sign up with Spotify OAuth token (already extracted from modal)
   */
  async signUpWithSpotifyToken(token: string): Promise<SignUpWithSpotifyResult> {
    try {
      console.log('🎵 Processing Spotify OAuth token (from modal)...');

      // Process the token and fetch user profile directly
      const authResult = await spotifyOAuthService.processTokenAndFetchUser(token);

      if (!authResult.success || !authResult.user) {
        return {
          success: false,
          error: authResult.error || 'Failed to process Spotify token',
        };
      }

      const spotifyUser = authResult.user;

      console.log(`✅ Spotify OAuth successful for ${spotifyUser.name}`);

      // Create or link user in Supabase
      const appUser = await this.getOrCreateSpotifyUser(spotifyUser);

      if (!appUser) {
        return {
          success: false,
          error: 'Failed to create user account',
        };
      }

      const profile: SpotifyOAuthProfile = {
        userId: spotifyUser.userId,
        email: spotifyUser.email,
        name: spotifyUser.name,
        profileImageUrl: spotifyUser.profileImageUrl,
        externalUrl: spotifyUser.externalUrl,
        provider: 'spotify',
        lastSyncedAt: new Date().toISOString(),
        followers: spotifyUser.followers,
      };

      return {
        success: true,
        user: appUser,
        profile,
        token: authResult.token,
      };
    } catch (error) {
      console.error('❌ Spotify OAuth token processing failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process token',
      };
    }
  }

  /**
   * Sign up or log in with Spotify OAuth
   */
  async signUpWithSpotify(): Promise<SignUpWithSpotifyResult> {
    try {
      console.log('🎵 Starting Spotify OAuth login...');

      const authResult = await spotifyOAuthService.initiateLogin('soundmoneyapp://auth/spotify');

      if (!authResult.success || !authResult.user) {
        return {
          success: false,
          error: authResult.error || 'Spotify OAuth failed',
        };
      }

      const spotifyUser = authResult.user;

      console.log(`✅ Spotify OAuth successful for ${spotifyUser.name}`);

      // Create or link user in Supabase
      const appUser = await this.getOrCreateSpotifyUser(spotifyUser);

      if (!appUser) {
        return {
          success: false,
          error: 'Failed to create user account',
        };
      }

      const profile: SpotifyOAuthProfile = {
        userId: spotifyUser.userId,
        email: spotifyUser.email,
        name: spotifyUser.name,
        profileImageUrl: spotifyUser.profileImageUrl,
        externalUrl: spotifyUser.externalUrl,
        provider: 'spotify',
        lastSyncedAt: new Date().toISOString(),
        followers: spotifyUser.followers,
      };

      return {
        success: true,
        user: appUser,
        profile,
        token: authResult.token,
      };
    } catch (error) {
      console.error('❌ Spotify OAuth integration failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'OAuth integration failed',
      };
    }
  }

  /**
   * Get or create Supabase user from Spotify profile
   */
  private async getOrCreateSpotifyUser(
    spotifyUser: SpotifyUser
  ): Promise<User | null> {
    try {
      const email = spotifyUser.email || `${spotifyUser.userId}@spotify.com`;

      // Check if user already exists by Spotify ID
      const { data: existingUser } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('external_id', spotifyUser.userId)
        .eq('provider', 'spotify')
        .single();

      if (existingUser) {
        console.log('✅ Found existing Spotify user in Supabase');
        return {
          id: existingUser.user_id,
          email: existingUser.email || email,
          name: existingUser.name,
          avatar: existingUser.avatar_url,
          provider: 'spotify',
          createdAt: existingUser.created_at,
        };
      }

      // Get current Supabase user
      const { data: { user: currentUser } } = await supabase.auth.getUser();

      if (currentUser) {
        // User already authenticated - link Spotify to existing account
        console.log('📝 Linking Spotify profile to existing account...');

        const { error: updateError } = await supabase
          .from('user_profiles')
          .upsert(
            {
              user_id: currentUser.id,
              email: currentUser.email,
              name: spotifyUser.name,
              external_id: spotifyUser.userId,
              avatar_url: spotifyUser.profileImageUrl,
              provider: 'spotify',
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' }
          );

        if (updateError) {
          console.error('Failed to link Spotify profile:', updateError);
          return null;
        }

        return {
          id: currentUser.id,
          email: currentUser.email || email,
          name: spotifyUser.name,
          avatar: spotifyUser.profileImageUrl,
          provider: 'spotify',
          createdAt: currentUser.created_at,
        };
      }

      // Create new Supabase user with Spotify profile
      console.log('📝 Creating new user from Spotify profile...');

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email,
        password: this.generateSecurePassword(),
        options: {
          data: {
            name: spotifyUser.name,
            provider: 'spotify',
          },
          skipEmailConfirmation: true,
        },
      });

      if (authError || !authData.user) {
        console.error('Failed to create auth user:', authError);
        return null;
      }

      await this.delay(800);

      // Create user profile
      const { error: profileError } = await supabase
        .from('user_profiles')
        .upsert(
          {
            user_id: authData.user.id,
            email: email,
            name: spotifyUser.name,
            external_id: spotifyUser.userId,
            avatar_url: spotifyUser.profileImageUrl,
            provider: 'spotify',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );

      if (profileError) {
        console.warn('Profile creation warning:', profileError);
      }

      console.log('✅ Spotify user account created in Supabase');

      return {
        id: authData.user.id,
        email: email,
        name: spotifyUser.name,
        avatar: spotifyUser.profileImageUrl,
        provider: 'spotify',
        createdAt: authData.user.created_at,
      };
    } catch (error) {
      console.error('Failed to get or create Spotify user:', error);
      return null;
    }
  }

  /**
   * Get Spotify profile information
   */
  async getSpotifyProfile(spotifyUserId: string): Promise<SpotifyOAuthProfile | null> {
    try {
      const currentUser = await spotifyOAuthService.getCurrentUser();

      if (!currentUser) {
        return null;
      }

      return {
        userId: currentUser.userId,
        email: currentUser.email,
        name: currentUser.name,
        profileImageUrl: currentUser.profileImageUrl,
        externalUrl: currentUser.externalUrl,
        provider: 'spotify',
        lastSyncedAt: new Date().toISOString(),
        followers: currentUser.followers,
      };
    } catch (error) {
      console.error('Failed to get Spotify profile:', error);
      return null;
    }
  }

  /**
   * Link Spotify to existing app account
   */
  async linkSpotifyAccount(userId: string): Promise<SpotifyOAuthProfile | null> {
    try {
      console.log('🔗 Linking Spotify account...');

      const authResult = await spotifyOAuthService.initiateLogin('soundmoneyapp://auth/spotify');

      if (!authResult.success || !authResult.user) {
        console.error('Spotify OAuth failed:', authResult.error);
        return null;
      }

      const spotifyUser = authResult.user;

      const { error } = await supabase
        .from('user_profiles')
        .upsert(
          {
            user_id: userId,
            external_id: spotifyUser.userId,
            avatar_url: spotifyUser.profileImageUrl,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );

      if (error) {
        console.error('Failed to link Spotify account:', error);
        return null;
      }

      const profile = await this.getSpotifyProfile(spotifyUser.userId);

      console.log('✅ Spotify account linked');
      return profile;
    } catch (error) {
      console.error('Failed to link Spotify account:', error);
      return null;
    }
  }

  /**
   * Unlink Spotify account
   */
  async unlinkSpotifyAccount(userId: string): Promise<boolean> {
    try {
      console.log('🔓 Unlinking Spotify account...');

      const { error } = await supabase
        .from('user_profiles')
        .update({
          external_id: null,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        console.error('Failed to unlink Spotify account:', error);
        return false;
      }

      await SecureStore.deleteItemAsync(`spotify_profile_sync_${userId}`);
      await spotifyOAuthService.logout();

      console.log('✅ Spotify account unlinked');
      return true;
    } catch (error) {
      console.error('Failed to unlink Spotify account:', error);
      return false;
    }
  }

  /**
   * Logout from Spotify OAuth
   */
  async logout(): Promise<void> {
    try {
      console.log('🚪 Logging out from Spotify OAuth...');
      await spotifyOAuthService.logout();
      console.log('✅ Spotify OAuth logout complete');
    } catch (error) {
      console.error('Failed to logout from Spotify OAuth:', error);
    }
  }

  /**
   * Generate secure password for OAuth users
   */
  private generateSecurePassword(): string {
    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 32; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }

  /**
   * Utility: Sleep for specified milliseconds
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const spotifyOAuthIntegrationService = new SpotifyOAuthIntegrationService();
