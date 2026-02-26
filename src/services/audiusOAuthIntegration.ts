/**
 * Audius OAuth Integration Service - WebView postMessage Approach
 *
 * Bridges Audius OAuth (WebView postMessage) with Supabase authentication
 * JWT token received from Audius used to authenticate with Supabase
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
  session?: any;
  error?: string;
}

class AudiusOAuthIntegrationService {
  /**
   * Sign up with Audius OAuth token (already extracted from modal)
   * This is called when the token has already been obtained from the WebView modal
   */
  async signUpWithAudiusToken(token: string): Promise<SignUpWithAudiusResult> {
    try {
      console.log('🎵 Processing Audius OAuth token (from modal)...');

      // Process the token and fetch user profile directly
      const authResult = await audiusAuthService.processTokenAndFetchUser(token);

      if (!authResult.success || !authResult.user) {
        return {
          success: false,
          error: authResult.error || 'Failed to process Audius token',
        };
      }

      const audiusUser = authResult.user;

      console.log(`✅ Audius OAuth successful for @${audiusUser.handle}`);

      // Create or link user in Supabase and establish session
      const userWithSession = await this.getOrCreateAudiusUser(audiusUser);

      if (!userWithSession) {
        return {
          success: false,
          error: 'Failed to create user account',
        };
      }

      const profile: AudiusOAuthProfile = {
        userId: audiusUser.userId,
        email: audiusUser.email,
        name: audiusUser.name,
        handle: audiusUser.handle,
        profileImageUrl: audiusUser.profileImageUrl,
        provider: 'audius',
        lastSyncedAt: new Date().toISOString(),
        audiusFollowers: audiusUser.followerCount,
        audiusTracks: audiusUser.trackCount,
      };

      return {
        success: true,
        user: userWithSession.user,
        profile,
        session: userWithSession.session,
        token: authResult.token,
      };
    } catch (error) {
      console.error('❌ Audius OAuth token processing failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process token',
      };
    }
  }

  /**
   * Sign up or log in with Audius OAuth (WebView postMessage)
   */
  async signUpWithAudius(): Promise<SignUpWithAudiusResult> {
    try {
      console.log('🎵 Starting Audius OAuth login (WebView postMessage)...');

      // Initiate OAuth flow - opens WebView with postMessage listener
      const authResult = await audiusAuthService.initiateLogin('soundmoneyapp://auth/audius');

      if (!authResult.success || !authResult.user) {
        return {
          success: false,
          error: authResult.error || 'Audius OAuth failed',
        };
      }

      const audiusUser = authResult.user;

      console.log(`✅ Audius OAuth successful for @${audiusUser.handle}`);

      // Create or link user in Supabase and establish session
      const userWithSession = await this.getOrCreateAudiusUser(audiusUser);

      if (!userWithSession) {
        return {
          success: false,
          error: 'Failed to create user account',
        };
      }

      const profile: AudiusOAuthProfile = {
        userId: audiusUser.userId,
        email: audiusUser.email,
        name: audiusUser.name,
        handle: audiusUser.handle,
        profileImageUrl: audiusUser.profileImageUrl,
        provider: 'audius',
        lastSyncedAt: new Date().toISOString(),
        audiusFollowers: audiusUser.followerCount,
        audiusTracks: audiusUser.trackCount,
      };

      return {
        success: true,
        user: userWithSession.user,
        profile,
        session: userWithSession.session,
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
   * Get or create Supabase user from Audius profile and establish session
   */
  private async getOrCreateAudiusUser(
    audiusUser: AudiusUser
  ): Promise<{ user: User; session?: any } | null> {
    try {
      const email = audiusUser.email || `${audiusUser.handle}@audius.co`;

      // Check if user already exists by Audius user ID
      const { data: existingUser } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('external_id', audiusUser.userId)
        .eq('provider', 'audius')
        .single();

      if (existingUser) {
        console.log('✅ Found existing Audius user in Supabase');
        // For existing users, try to get stored password and sign in
        const storedPassword = await SecureStore.getItemAsync(`audius_password_${existingUser.user_id}`);
        if (storedPassword) {
          console.log('🔑 Signing in existing user with stored credentials...');
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email: email,
            password: storedPassword,
          });
          if (!signInError && signInData.session) {
            console.log('✅ Session established for existing user, token length:', signInData.session.access_token?.length || 0);
            return {
              user: {
                id: existingUser.user_id,
                email: existingUser.email || email,
                name: existingUser.name,
                avatar: existingUser.avatar_url,
                provider: 'audius',
                createdAt: existingUser.created_at,
                token: signInData.session.access_token,
              },
              session: signInData.session,
            };
          } else {
            console.warn('⚠️ Failed to sign in existing user:', signInError?.message || 'Unknown error');
          }
        }
        // Fallback: return user without token if sign-in fails
        console.log('⚠️ Could not establish session for existing user, returning without token');
        return {
          user: {
            id: existingUser.user_id,
            email: existingUser.email || email,
            name: existingUser.name,
            avatar: existingUser.avatar_url,
            provider: 'audius',
            createdAt: existingUser.created_at,
          },
        };
      }

      // Get current Supabase user
      const { data: { user: currentUser } } = await supabase.auth.getUser();

      if (currentUser) {
        // User already authenticated - link Audius to existing account
        console.log('📝 Linking Audius profile to existing account...');

        const { error: updateError } = await supabase
          .from('user_profiles')
          .upsert(
            {
              user_id: currentUser.id,
              email: currentUser.email,
              name: audiusUser.name,
              display_name: audiusUser.name,
              avatar_url: audiusUser.profileImageUrl,
              provider: 'audius',
              external_id: audiusUser.userId,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' }
          );

        if (updateError) {
          console.error('Failed to link Audius profile:', updateError);
          return null;
        }

        // Get current session for linked user
        const { data: { session } } = await supabase.auth.getSession();
        return {
          user: {
            id: currentUser.id,
            email: currentUser.email || email,
            name: audiusUser.name,
            avatar: audiusUser.profileImageUrl,
            provider: 'audius',
            createdAt: currentUser.created_at,
            token: session?.access_token,
          },
          session,
        };
      }

      // Create new Supabase user with Audius profile
      console.log('📝 Creating new user from Audius profile...');

      const password = this.generateSecurePassword();
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            name: audiusUser.name,
            handle: audiusUser.handle,
            provider: 'audius',
          },
          skipEmailConfirmation: true,
        },
      });

      if (authError || !authData.user) {
        console.error('Failed to create auth user:', authError);
        return null;
      }

      console.log('✅ Audius user account created in Supabase');

      // Add delay to prevent rate limiting
      await this.delay(800);

      // Create user profile - only include columns that exist in schema
      const { error: profileError } = await supabase
        .from('user_profiles')
        .upsert(
          {
            user_id: authData.user.id,
            email: email,
            name: audiusUser.name,
            display_name: audiusUser.name,
            avatar_url: audiusUser.profileImageUrl,
            provider: 'audius',
            external_id: audiusUser.userId,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );

      if (profileError) {
        console.warn('Profile creation warning:', profileError);
      }

      // Store password securely for future logins
      try {
        await SecureStore.setItemAsync(`audius_password_${authData.user.id}`, password);
        console.log('💾 Password stored securely for future logins');
      } catch (error) {
        console.warn('⚠️ Failed to store password:', error);
      }

      // Use session from signup if available, otherwise return user without token
      if (authData.session) {
        console.log('✅ Session obtained from signup, token length:', authData.session.access_token?.length || 0);
        return {
          user: {
            id: authData.user.id,
            email: email,
            name: audiusUser.name,
            avatar: audiusUser.profileImageUrl,
            provider: 'audius',
            createdAt: authData.user.created_at,
            token: authData.session.access_token,
          },
          session: authData.session,
        };
      }

      console.log('⚠️ No session from signup, attempting manual sign-in...');

      // Fallback: try to sign in with the created credentials
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      if (signInError) {
        console.warn('⚠️ Manual sign-in also failed:', signInError.message);
        // Return user without token
        return {
          user: {
            id: authData.user.id,
            email: email,
            name: audiusUser.name,
            avatar: audiusUser.profileImageUrl,
            provider: 'audius',
            createdAt: authData.user.created_at,
          },
        };
      }

      console.log('✅ Manual sign-in succeeded, token length:', signInData.session?.access_token?.length || 0);

      return {
        user: {
          id: authData.user.id,
          email: email,
          name: audiusUser.name,
          avatar: audiusUser.profileImageUrl,
          provider: 'audius',
          createdAt: authData.user.created_at,
          token: signInData.session?.access_token,
        },
        session: signInData.session,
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
   * Sync Audius profile to Supabase
   */
  async syncAudiusProfile(userId: string): Promise<boolean> {
    try {
      console.log('🔄 Syncing Audius profile...');

      const audiusUser = await audiusAuthService.getCurrentUser();

      if (!audiusUser) {
        return false;
      }

      const { error } = await supabase
        .from('user_profiles')
        .upsert(
          {
            user_id: userId,
            name: audiusUser.name,
            display_name: audiusUser.name,
            avatar_url: audiusUser.profileImageUrl,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );

      if (error) {
        console.error('Failed to sync profile:', error);
        return false;
      }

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

      const authResult = await audiusAuthService.initiateLogin('soundmoneyapp://auth/audius');

      if (!authResult.success || !authResult.user) {
        console.error('Audius OAuth failed:', authResult.error);
        return null;
      }

      const audiusUser = authResult.user;

      const { error } = await supabase
        .from('user_profiles')
        .upsert(
          {
            user_id: userId,
            display_name: audiusUser.name,
            avatar_url: audiusUser.profileImageUrl,
            external_id: audiusUser.userId,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );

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

      const { error } = await supabase
        .from('user_profiles')
        .update({
          external_id: null,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        console.error('Failed to unlink Audius account:', error);
        return false;
      }

      await SecureStore.deleteItemAsync(`audius_profile_sync_${userId}`);
      // Also delete stored password
      await SecureStore.deleteItemAsync(`audius_password_${userId}`).catch(() => {});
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
      const { data } = await supabase
        .from('user_profiles')
        .select('external_id, provider')
        .eq('user_id', userId)
        .single();

      if (!data) {
        return false;
      }

      return data.external_id && data.provider === 'audius';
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

export const audiusOAuthIntegrationService = new AudiusOAuthIntegrationService();
