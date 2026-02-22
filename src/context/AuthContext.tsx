import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AppState } from 'react-native';
import { supabaseAuthService, User } from '../services/supabaseAuthService';
import { sessionManagementService } from '../services/sessionManagementService';
import { audiusOAuthIntegrationService, AudiusOAuthProfile } from '../services/audiusOAuthIntegration';
import { audiusAuthService } from '../services/audiusAuthService';
import { soundmoneyOAuthService, SoundMoneyOAuthProfile } from '../services/soundmoneyOAuthService';
import { supabase } from '../services/supabaseService';

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (method: string, data?: any) => Promise<void>;
  signUp: (method: string, data?: any) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  error: string | null;
  clearError: () => void;
  sessionExpiry?: number; // Minutes until session expires
  rememberMe?: boolean;
  setRememberMe?: (remember: boolean) => void;
  audiusProfile?: AudiusOAuthProfile | null;
  soundmoneyProfile?: SoundMoneyOAuthProfile | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

// Generate secure password for OAuth accounts
const generateSecurePassword = (): string => {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < 32; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpiry, setSessionExpiry] = useState<number | undefined>();
  const [rememberMe, setRememberMe] = useState(false);
  const [audiusProfile, setAudiusProfile] = useState<AudiusOAuthProfile | null>(null);
  const [soundmoneyProfile, setSoundmoneyProfile] = useState<SoundMoneyOAuthProfile | null>(null);
  const appStateRef = React.useRef(AppState.currentState);

  useEffect(() => {
    // Initialize Audius OAuth with API Key/Secret
    try {
      const apiKey = process.env.AUDIUS_API_KEY || '';
      const apiSecret = process.env.AUDIUS_API_SECRET || '';
      const redirectUri = process.env.AUDIUS_REDIRECT_URI || 'soundmoneyapp://auth/audius';

      if (apiKey && apiSecret && apiKey !== 'your_audius_api_key_here' && apiSecret !== 'your_audius_api_secret_here') {
        audiusAuthService.initialize({
          redirectUri,
          apiKey,
          apiSecret,
          scope: ['profile:read', 'profile:write'],
          environment: (process.env.AUDIUS_ENVIRONMENT || 'production') as 'production' | 'staging',
        });

        console.log(`✅ Audius OAuth initialized`);
        console.log(`   Redirect URI: ${redirectUri}`);
        console.log(`   Environment: ${process.env.AUDIUS_ENVIRONMENT || 'production'}`);
      } else {
        console.warn('⚠️ Audius OAuth not configured');
        console.warn('   Set AUDIUS_API_KEY and AUDIUS_API_SECRET in .env');
      }
    } catch (err) {
      console.warn('⚠️ Audius OAuth initialization warning:', err);
    }

    // Initialize session management
    sessionManagementService.startSessionValidation(5); // Check every 5 minutes

    // Restore session on app start
    restoreSession();

    // Set up auth state listener
    const unsubscribe = supabaseAuthService.setupAuthStateListener((authUser) => {
      if (authUser) {
        setUser(authUser);
        setIsAuthenticated(true);
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
    });

    // Handle app state changes for session refresh
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    // Set up session expiry timer
    const expiryTimer = setInterval(async () => {
      const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
      setSessionExpiry(timeRemaining || undefined);
    }, 60000); // Check every minute

    return () => {
      unsubscribe();
      subscription.remove();
      clearInterval(expiryTimer);
      sessionManagementService.stopSessionValidation();
    };
  }, []);

  const handleAppStateChange = async (nextAppState: string) => {
    if (
      appStateRef.current.match(/inactive|background/) &&
      nextAppState === 'active'
    ) {
      // App has come to foreground - validate and restore session
      console.log('App coming to foreground - validating session...');
      await restoreSession();
    }
    appStateRef.current = nextAppState;
  };

  const restoreSession = async () => {
    try {
      setIsLoading(true);

      // First, check if we have a valid stored session
      const storedSessionValid = await sessionManagementService.isSessionValid();

      if (storedSessionValid) {
        // Session is still valid, retrieve it
        const sessionInfo = await sessionManagementService.getSessionInfo();

        if (sessionInfo) {
          // Try to restore from backend
          const result = await supabaseAuthService.restoreSession();

          if (result.success && result.user) {
            setUser(result.user);
            setIsAuthenticated(true);
            setError(null);

            // Update session expiry
            const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
            setSessionExpiry(timeRemaining || undefined);

            console.log('✅ Session restored successfully');
            return;
          }
        }
      }

      // Session not valid or couldn't be restored
      setUser(null);
      setIsAuthenticated(false);
      await sessionManagementService.clearSession();
    } catch (err) {
      console.error('Failed to restore session:', err);
      setUser(null);
      setIsAuthenticated(false);
      await sessionManagementService.clearSession();
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (method: string, data?: any): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      if (method === 'email' && data) {
        const result = await supabaseAuthService.signInWithEmail(
          data.email,
          data.password
        );

        if (!result.success) {
          throw new Error(result.error || 'Failed to sign in');
        }

        if (result.user && result.session) {
          // Store session using new session management service
          await sessionManagementService.storeSession(
            result.session.access_token,
            result.session.refresh_token || '',
            result.user.id,
            result.user.email,
            result.session.expires_in || 3600
          );

          // Optionally store credentials if "Remember Me" is enabled
          if (rememberMe && data.rememberMe) {
            await sessionManagementService.storeCredentials(
              data.email,
              data.password
            );
          }

          setUser(result.user);
          setIsAuthenticated(true);

          // Update session expiry
          const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
          setSessionExpiry(timeRemaining || undefined);

          console.log('✅ User signed in successfully');
        }
      } else if (method === 'audius') {
        throw new Error('Use signUp() method for Audius');
      } else if (method === 'soundmoney') {
        throw new Error('Use signUp() method for SoundMoney');
      } else {
        throw new Error(`Sign in method ${method} not implemented`);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Sign in failed';
      setError(errorMessage);
      console.error('Sign in error:', errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const signUp = async (method: string, data?: any): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      if (method === 'email' && data) {
        const result = await supabaseAuthService.signUpWithEmail(
          data.email,
          data.password,
          data.name || data.email.split('@')[0]
        );

        if (!result.success) {
          throw new Error(result.error || 'Failed to sign up');
        }

        if (result.user && result.session) {
          // Store session using new session management service
          await sessionManagementService.storeSession(
            result.session.access_token,
            result.session.refresh_token || '',
            result.user.id,
            result.user.email,
            result.session.expires_in || 3600
          );

          setUser(result.user);
          setIsAuthenticated(true);

          // Update session expiry
          const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
          setSessionExpiry(timeRemaining || undefined);

          console.log('✅ User signed up successfully');
        }
      } else if (method === 'audius') {
        // Handle Audius OAuth sign up
        console.log('🎵 Starting Audius OAuth sign up...');

        const oauthResult = await audiusOAuthIntegrationService.signUpWithAudius();

        if (!oauthResult.success) {
          // Handle specific errors
          if (oauthResult.error?.includes('cancelled')) {
            setError('⚠️ Audius authentication was cancelled');
            console.log('User cancelled Audius OAuth');
          } else if (oauthResult.error?.includes('not initialized')) {
            setError(
              'Audius OAuth not configured\n\n' +
              '1. Set AUDIUS_API_KEY in .env\n' +
              '2. Set AUDIUS_API_SECRET in .env\n' +
              '3. Restart the app'
            );
            console.log('Audius OAuth not configured');
          } else {
            throw new Error(oauthResult.error || 'Audius OAuth failed');
          }
          return;
        }

        if (oauthResult.user) {
          // Get the session that was created
          const { data: { session } } = await supabase.auth.getSession();

          if (session) {
            await sessionManagementService.storeSession(
              session.access_token,
              session.refresh_token || '',
              oauthResult.user.id,
              oauthResult.user.email,
              session.expires_in || 3600
            );
          }

          setUser(oauthResult.user);
          setIsAuthenticated(true);
          setAudiusProfile(oauthResult.profile || null);

          // Update session expiry
          const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
          setSessionExpiry(timeRemaining || undefined);

          console.log('✅ User signed up with Audius OAuth');
          console.log(`   Name: ${oauthResult.profile?.name}`);
          console.log(`   Handle: @${oauthResult.profile?.handle}`);
        }
      } else if (method === 'soundmoney') {
        // Handle SoundMoney OAuth sign up using Supabase
        console.log('💰 Starting SoundMoney OAuth sign up...');

        const oauthResult = await soundmoneyOAuthService.signUpWithSoundMoney();

        if (!oauthResult.success) {
          throw new Error(oauthResult.error || 'SoundMoney OAuth failed');
        }

        if (oauthResult.user) {
          const appUser: User = {
            id: oauthResult.user.id,
            email: oauthResult.user.email,
            name: oauthResult.user.user_metadata?.name || oauthResult.user.email?.split('@')[0],
            avatar: oauthResult.user.user_metadata?.avatar_url,
            provider: 'soundmoney',
            createdAt: oauthResult.user.created_at,
          };

          // Get or create access token from Supabase session
          const { data: { session } } = await supabase.auth.getSession();

          if (session) {
            await sessionManagementService.storeSession(
              session.access_token,
              session.refresh_token || '',
              appUser.id,
              appUser.email,
              session.expires_in || 3600
            );
          }

          setUser(appUser);
          setIsAuthenticated(true);
          setSoundmoneyProfile(oauthResult.profile || undefined);

          // Update session expiry
          const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
          setSessionExpiry(timeRemaining || undefined);

          console.log('✅ User signed up with SoundMoney OAuth');
        }
      } else {
        throw new Error(
          `OAuth method '${method}' not implemented. Available: email, audius, soundmoney`
        );
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Sign up failed';
      setError(errorMessage);
      console.error('Sign up error:', errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      // Sign out from Supabase
      const result = await supabaseAuthService.signOut();

      if (!result.success) {
        throw new Error(result.error || 'Failed to sign out');
      }

      // Clear Audius session if logged in via Audius
      if (user?.provider === 'audius') {
        await audiusOAuthIntegrationService.logout();
      }

      // Clear SoundMoney OAuth if logged in via SoundMoney
      if (user?.provider === 'soundmoney') {
        await soundmoneyOAuthService.logout();
      }

      // Clear session from storage
      await sessionManagementService.clearSession();
      await sessionManagementService.clearCredentials();

      setUser(null);
      setIsAuthenticated(false);
      setSessionExpiry(undefined);
      setAudiusProfile(null);
      setSoundmoneyProfile(null);

      console.log('✅ User signed out successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Sign out failed';
      setError(errorMessage);
      console.error('Sign out error:', errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<User>): Promise<void> => {
    if (!user) {
      throw new Error('No user logged in');
    }

    setError(null);

    try {
      const result = await supabaseAuthService.updateUserProfile(user.id, updates);

      if (!result.success) {
        throw new Error(result.error || 'Failed to update profile');
      }

      if (result.user) {
        setUser(result.user);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Update failed';
      setError(errorMessage);
      console.error('Update profile error:', errorMessage);
      throw err;
    }
  };

  const clearError = () => {
    setError(null);
  };

  const contextValue: AuthContextType = {
    user,
    isLoading,
    isAuthenticated,
    signIn,
    signUp,
    signOut,
    updateProfile,
    error,
    clearError,
    sessionExpiry,
    rememberMe,
    setRememberMe,
    audiusProfile,
    soundmoneyProfile,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
