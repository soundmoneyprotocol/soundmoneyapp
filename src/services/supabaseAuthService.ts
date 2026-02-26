import { supabase } from './supabaseService';
import * as SecureStore from 'expo-secure-store';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  provider: string;
  createdAt?: string;
  token?: string; // Added for API authentication
}

export interface AuthResult {
  success: boolean;
  user?: User;
  session?: any;
  error?: string;
}

class SupabaseAuthService {
  /**
   * Get current session token
   */
  async getCurrentToken(): Promise<string | null> {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) {
        console.log('🔑 getCurrentToken: No session available');
        return null;
      }
      const token = data.session.access_token || null;
      console.log('🔑 getCurrentToken: Token found, length:', token?.length || 0);
      return token;
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  }

  /**
   * Sign up with email and password
   */
  async signUpWithEmail(email: string, password: string, name: string): Promise<AuthResult> {
    try {
      // Sign up with Supabase
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
          },
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (!data.user) {
        return { success: false, error: 'Failed to create user account' };
      }

      // Create user profile
      const { error: profileError } = await supabase
        .from('user_profiles')
        .insert([
          {
            user_id: data.user.id,
            email,
            name,
            provider: 'email',
            created_at: new Date().toISOString(),
          },
        ]);

      if (profileError) {
        console.error('Profile creation error:', profileError);
      }

      // Store session
      if (data.session) {
        await this.storeSession(data.session);
      }

      return {
        success: true,
        user: {
          id: data.user.id,
          email: data.user.email || '',
          name,
          provider: 'email',
          token: data.session?.access_token,
        },
        session: data.session,
      };
    } catch (error) {
      console.error('Sign up error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sign up',
      };
    }
  }

  /**
   * Register OAuth user (for Audius OAuth)
   * This creates a user record for OAuth providers without requiring password auth
   */
  async registerOAuthUser(
    userId: string,
    email: string,
    name: string,
    handle: string,
    provider: string,
    profileImageUrl?: string,
    token?: string
  ): Promise<AuthResult> {
    try {
      // Check if user profile already exists
      const { data: existingProfile, error: checkError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (checkError && checkError.code !== 'PGRST116') {
        console.error('Error checking existing profile:', checkError);
      }

      if (existingProfile) {
        // User already exists, just return it
        console.log('OAuth user profile already exists');
        const currentToken = token || await this.getCurrentToken();
        return {
          success: true,
          user: {
            id: userId,
            email,
            name,
            avatar: profileImageUrl,
            provider,
            token: currentToken || undefined,
          },
        };
      }

      // Create new OAuth user profile
      const { error: profileError } = await supabase
        .from('user_profiles')
        .insert([
          {
            user_id: userId,
            email,
            name,
            handle,
            avatar_url: profileImageUrl,
            provider,
            created_at: new Date().toISOString(),
          },
        ]);

      if (profileError) {
        console.error('OAuth profile creation error:', profileError);
        return {
          success: false,
          error: 'Failed to create user profile',
        };
      }

      console.log(`✅ OAuth user profile created for provider: ${provider}`);

      const currentToken = token || await this.getCurrentToken();
      return {
        success: true,
        user: {
          id: userId,
          email,
          name,
          avatar: profileImageUrl,
          provider,
          token: currentToken || undefined,
        },
      };
    } catch (error) {
      console.error('Register OAuth user error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to register OAuth user',
      };
    }
  }

  /**
   * Sign in with email and password
   */
  async signInWithEmail(email: string, password: string): Promise<AuthResult> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (!data.user || !data.session) {
        return { success: false, error: 'Failed to sign in' };
      }

      console.log('✅ Sign in successful, token length:', data.session.access_token?.length || 0);

      // Store session
      await this.storeSession(data.session);

      // Fetch user profile
      const userProfile = await this.getUserProfile(data.user.id);
      // Add token to user profile
      userProfile.token = data.session.access_token;

      return {
        success: true,
        user: userProfile,
        session: data.session,
      };
    } catch (error) {
      console.error('Sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sign in',
      };
    }
  }

  /**
   * Get current user profile from database
   */
  async getUserProfile(userId: string): Promise<User> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        return {
          id: userId,
          email: '',
          name: 'User',
          provider: 'email',
        };
      }

      // Try to get current token
      const token = await this.getCurrentToken();

      return {
        id: data.user_id,
        email: data.email,
        name: data.name,
        avatar: data.avatar_url,
        provider: data.provider,
        createdAt: data.created_at,
        token: token || undefined,
      };
    } catch (error) {
      console.error('Get profile error:', error);
      return {
        id: userId,
        email: '',
        name: 'User',
        provider: 'email',
      };
    }
  }

  /**
   * Update user profile
   */
  async updateUserProfile(userId: string, updates: Partial<User>): Promise<AuthResult> {
    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({
          name: updates.name,
          avatar_url: updates.avatar,
        })
        .eq('user_id', userId);

      if (error) {
        return { success: false, error: error.message };
      }

      const userProfile = await this.getUserProfile(userId);
      return { success: true, user: userProfile };
    } catch (error) {
      console.error('Update profile error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update profile',
      };
    }
  }

  /**
   * Check current session and restore if valid
   */
  async restoreSession(): Promise<AuthResult> {
    try {
      // Get current session from Supabase
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.error('Session error:', error);
        return { success: false, error: error.message };
      }

      if (data.session && data.session.user) {
        console.log('🔄 Restoring session, token length:', data.session.access_token?.length || 0);

        // Fetch full user profile
        const userProfile = await this.getUserProfile(data.session.user.id);
        // Add token from session
        userProfile.token = data.session.access_token;

        console.log('✅ Session restored, user token:', userProfile.token ? 'YES' : 'NO');

        return {
          success: true,
          user: userProfile,
          session: data.session,
        };
      }

      console.log('❌ No active session found');
      return { success: false, error: 'No active session' };
    } catch (error) {
      console.error('Restore session error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to restore session',
      };
    }
  }

  /**
   * Sign out and clear session
   */
  async signOut(): Promise<AuthResult> {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        return { success: false, error: error.message };
      }

      await this.clearSession();
      return { success: true };
    } catch (error) {
      console.error('Sign out error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sign out',
      };
    }
  }

  /**
   * Store session securely
   */
  private async storeSession(session: any): Promise<void> {
    try {
      await SecureStore.setItemAsync('supabase_session', JSON.stringify(session));
      console.log('💾 Session stored, token length:', session.access_token?.length || 0);
    } catch (error) {
      console.error('Failed to store session:', error);
    }
  }

  /**
   * Clear stored session
   */
  private async clearSession(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync('supabase_session');
    } catch (error) {
      console.error('Failed to clear session:', error);
    }
  }

  /**
   * Set up auth state listener
   */
  setupAuthStateListener(callback: (user: User | null) => void): () => void {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('🔐 Auth state changed:', {
        event,
        hasSession: !!session,
        hasUser: !!session?.user,
        tokenLength: session?.access_token?.length || 0,
      });

      if (session && session.user) {
        const userProfile = await this.getUserProfile(session.user.id);
        // Add token from session
        userProfile.token = session.access_token;
        console.log('✅ Auth listener: User profile with token:', {
          id: userProfile.id,
          hasToken: !!userProfile.token,
          tokenLength: userProfile.token?.length || 0,
        });
        callback(userProfile);
      } else {
        console.log('❌ Auth listener: No session, clearing user');
        callback(null);
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }
}

export const supabaseAuthService = new SupabaseAuthService();
