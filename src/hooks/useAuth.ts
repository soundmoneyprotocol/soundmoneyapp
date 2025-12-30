import { useState, useEffect } from 'react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase, supabaseService, User as AppUser } from '../services/supabaseService';

interface AuthState {
  user: SupabaseUser | null;
  profile: AppUser | null;
  loading: boolean;
  error: string | null;
}

export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    profile: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    // Get initial session
    const getInitialSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
          setAuthState(prev => ({ ...prev, error: error.message, loading: false }));
          return;
        }

        if (session?.user) {
          await loadUserProfile(session.user);
        } else {
          setAuthState(prev => ({ ...prev, loading: false }));
        }
      } catch (error) {
        console.error('Error getting initial session:', error);
        setAuthState(prev => ({
          ...prev,
          error: 'Failed to load session',
          loading: false
        }));
      }
    };

    getInitialSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.id);

        if (event === 'SIGNED_IN' && session?.user) {
          await loadUserProfile(session.user);
        } else if (event === 'SIGNED_OUT') {
          setAuthState({
            user: null,
            profile: null,
            loading: false,
            error: null,
          });
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const loadUserProfile = async (user: SupabaseUser) => {
    try {
      const profileResult = await supabaseService.getUserProfile(user.id);

      if (profileResult.success && profileResult.profile) {
        setAuthState({
          user,
          profile: profileResult.profile,
          loading: false,
          error: null,
        });
      } else {
        // Profile doesn't exist, create one
        const createResult = await supabaseService.createUserProfile(user.id, {
          email: user.email || '',
          username: user.user_metadata?.username || `user_${user.id.slice(0, 8)}`,
          full_name: user.user_metadata?.full_name || '',
        });

        if (createResult.success && createResult.profile) {
          setAuthState({
            user,
            profile: createResult.profile,
            loading: false,
            error: null,
          });
        } else {
          setAuthState({
            user,
            profile: null,
            loading: false,
            error: createResult.error || 'Failed to create user profile',
          });
        }
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
      setAuthState({
        user,
        profile: null,
        loading: false,
        error: 'Failed to load user profile',
      });
    }
  };

  const signUp = async (email: string, password: string, metadata?: Record<string, any>) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }));

      const result = await supabaseService.signUp(email, password, metadata);

      if (!result.success) {
        setAuthState(prev => ({ ...prev, loading: false, error: result.error || 'Signup failed' }));
        return { success: false, error: result.error };
      }

      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Signup failed';
      setAuthState(prev => ({ ...prev, loading: false, error: errorMessage }));
      return { success: false, error: errorMessage };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }));

      const result = await supabaseService.signIn(email, password);

      if (!result.success) {
        setAuthState(prev => ({ ...prev, loading: false, error: result.error || 'Signin failed' }));
        return { success: false, error: result.error };
      }

      // Profile will be loaded automatically by the auth state change listener
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Signin failed';
      setAuthState(prev => ({ ...prev, loading: false, error: errorMessage }));
      return { success: false, error: errorMessage };
    }
  };

  const signOut = async () => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }));

      const result = await supabaseService.signOut();

      if (!result.success) {
        setAuthState(prev => ({ ...prev, loading: false, error: result.error || 'Signout failed' }));
        return { success: false, error: result.error };
      }

      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Signout failed';
      setAuthState(prev => ({ ...prev, loading: false, error: errorMessage }));
      return { success: false, error: errorMessage };
    }
  };

  const updateProfile = async (updates: Partial<AppUser>) => {
    if (!authState.user) {
      return { success: false, error: 'No user authenticated' };
    }

    try {
      const result = await supabaseService.updateUserProfile(authState.user.id, updates);

      if (result.success && result.profile) {
        setAuthState(prev => ({ ...prev, profile: result.profile }));
        return { success: true, profile: result.profile };
      }

      return { success: false, error: result.error };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Update failed';
      return { success: false, error: errorMessage };
    }
  };

  const clearError = () => {
    setAuthState(prev => ({ ...prev, error: null }));
  };

  return {
    ...authState,
    signUp,
    signIn,
    signOut,
    updateProfile,
    clearError,
    isAuthenticated: !!authState.user,
    userId: authState.user?.id,
  };
};