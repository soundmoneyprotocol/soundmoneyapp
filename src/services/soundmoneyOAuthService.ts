/**
 * SoundMoney OAuth Service for Expo React Native
 *
 * Implements social authentication using Supabase's OAuth providers
 * Reference: https://supabase.com/docs/guides/auth/quickstarts/with-expo-react-native-social-auth
 */

import * as WebBrowser from 'expo-web-browser';
import * as SecureStore from 'expo-secure-store';
import { supabase } from './supabaseService';

export interface SoundMoneyOAuthProfile {
  id: string;
  email: string;
  name?: string;
  avatar_url?: string;
  provider: string;
}

export interface SoundMoneyAuthResult {
  success: boolean;
  user?: any;
  profile?: SoundMoneyOAuthProfile;
  error?: string;
}

class SoundMoneyOAuthService {
  /**
   * Sign in with SoundMoney using Supabase OAuth
   * Recommended approach for Expo React Native
   */
  async signInWithSoundMoney(): Promise<SoundMoneyAuthResult> {
    try {
      console.log('💰 Starting SoundMoney OAuth sign in...');

      // Check if we have the proper redirect scheme
      if (!WebBrowser.mayStartAsyncMethodReturningResults()) {
        return {
          success: false,
          error: 'WebBrowser is not available. Ensure expo-web-browser is properly installed.',
        };
      }

      // Get the redirect URL from environment or use default
      const redirectUrl = this.getDeepLinkingURL();

      console.log(`🔗 Redirect URL: ${redirectUrl}`);

      // Sign in with OAuth using Supabase
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'soundmoney' as any, // Custom provider
        options: {
          redirectTo: redirectUrl,
        },
      });

      if (error) {
        console.error('SoundMoney OAuth error:', error);
        return {
          success: false,
          error: error.message,
        };
      }

      if (!data.url) {
        return {
          success: false,
          error: 'No OAuth URL generated',
        };
      }

      // Open the OAuth URL in browser
      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        redirectUrl
      );

      if (result.type === 'success') {
        // Get the current session after OAuth callback
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

        if (sessionError || !sessionData.session) {
          return {
            success: false,
            error: 'Failed to establish session after OAuth',
          };
        }

        // Fetch user profile
        const profile = await this.getUserProfile(sessionData.session.user.id);

        console.log('✅ SoundMoney OAuth sign in successful');
        return {
          success: true,
          user: sessionData.session.user,
          profile: profile || undefined,
        };
      } else if (result.type === 'cancel') {
        return {
          success: false,
          error: 'User cancelled OAuth sign in',
        };
      } else if (result.type === 'dismiss') {
        return {
          success: false,
          error: 'OAuth dialog was dismissed',
        };
      }

      return {
        success: false,
        error: 'OAuth sign in failed',
      };
    } catch (error) {
      console.error('SoundMoney OAuth error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'OAuth sign in failed',
      };
    }
  }

  /**
   * Sign up with SoundMoney using Supabase OAuth
   */
  async signUpWithSoundMoney(): Promise<SoundMoneyAuthResult> {
    // SoundMoney OAuth is unified - sign up and sign in use the same flow
    return this.signInWithSoundMoney();
  }

  /**
   * Get user profile from database
   */
  private async getUserProfile(userId: string): Promise<SoundMoneyOAuthProfile | null> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        console.warn('Profile not found, creating one...');
        // Create a default profile
        return await this.createUserProfile(userId);
      }

      return {
        id: data.user_id,
        email: data.email,
        name: data.name,
        avatar_url: data.avatar_url,
        provider: data.provider || 'soundmoney',
      };
    } catch (error) {
      console.error('Error getting user profile:', error);
      return null;
    }
  }

  /**
   * Create user profile after first OAuth login
   */
  private async createUserProfile(userId: string): Promise<SoundMoneyOAuthProfile | null> {
    try {
      // Get the authenticated user
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error('Could not get authenticated user');
        return null;
      }

      // Create profile in database
      const { data, error } = await supabase
        .from('user_profiles')
        .insert([
          {
            user_id: userId,
            email: user.email,
            name: user.user_metadata?.name || user.email?.split('@')[0],
            avatar_url: user.user_metadata?.avatar_url,
            provider: 'soundmoney',
            created_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (error) {
        console.error('Error creating profile:', error);
        return null;
      }

      return {
        id: data.user_id,
        email: data.email,
        name: data.name,
        avatar_url: data.avatar_url,
        provider: data.provider,
      };
    } catch (error) {
      console.error('Error in createUserProfile:', error);
      return null;
    }
  }

  /**
   * Get current authenticated user via Supabase
   */
  async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();

      if (error || !user) {
        return null;
      }

      return user;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      return !error && session !== null;
    } catch (error) {
      console.error('Error checking authentication:', error);
      return false;
    }
  }

  /**
   * Logout user
   */
  async logout(): Promise<void> {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        throw error;
      }
      console.log('✅ SoundMoney OAuth logged out');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  }

  /**
   * Get the deep linking URL for OAuth redirect
   * Following Expo's recommended pattern
   */
  private getDeepLinkingURL(): string {
    // Option 1: Use the custom scheme (preferred for development)
    return 'soundmoneyapp://auth/soundmoney';

    // Option 2: Use Expo's URL (if using Expo Go or development build)
    // return `${Constants.expoConfig?.scheme}://redirect`;

    // Option 3: Use your production URL
    // return 'https://yourdomain.com/auth/soundmoney';
  }

  /**
   * Sync user data between SoundMoney OAuth and local database
   */
  async syncUserProfile(userId: string): Promise<boolean> {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        return false;
      }

      // Update profile with latest OAuth data
      const { error } = await supabase
        .from('user_profiles')
        .update({
          name: user.user_metadata?.name || user.email?.split('@')[0],
          avatar_url: user.user_metadata?.avatar_url,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) {
        console.error('Error syncing profile:', error);
        return false;
      }

      console.log('✅ User profile synced');
      return true;
    } catch (error) {
      console.error('Error in syncUserProfile:', error);
      return false;
    }
  }
}

export const soundmoneyOAuthService = new SoundMoneyOAuthService();
export default soundmoneyOAuthService;
