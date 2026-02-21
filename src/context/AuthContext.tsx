import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AppState } from 'react-native';
import { supabaseAuthService, User } from '../services/supabaseAuthService';
import { sessionManagementService } from '../services/sessionManagementService';
import { audiusOAuthIntegrationService, AudiusOAuthProfile } from '../services/audiusOAuthIntegration';
import { audiusAuthService } from '../services/audiusAuthService';
import { soundmoneyOAuthService, SoundMoneyOAuthProfile } from '../services/soundmoneyOAuthService';

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (method: string, data?: any) => Promise<void>;
  signUp: (method: string, data?: any) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  error: string | null;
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
    // Initialize Audius OAuth with Expo-compatible redirect URI
    // Use exp://localhost for development, or set AUDIUS_REDIRECT_URI in env
    try {
      const redirectUri = process.env.AUDIUS_REDIRECT_URI || 'exp://localhost/auth/audius';

      audiusAuthService.initialize({
        clientId: process.env.AUDIUS_CLIENT_ID || '',
        redirectUri,
        scope: ['profile:read', 'profile:write'],
        environment: (process.env.AUDIUS_ENVIRONMENT || 'production') as 'production' | 'staging',
      });

      console.log(`✅ Audius OAuth initialized with redirect: ${redirectUri}`);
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
        // Handle Audius OAuth
        throw new Error('Use signUp() method for Audius OAuth');
      } else if (method === 'soundmoney') {
        // Handle SoundMoney OAuth
        throw new Error('Use signUp() method for SoundMoney OAuth');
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
          throw new Error(oauthResult.error || 'Audius OAuth failed');
        }

        if (oauthResult.user) {
          const appUser: User = {
            id: oauthResult.user.id,
            email: oauthResult.user.email,
            name: oauthResult.user.name,
            avatar: oauthResult.user.avatar,
            provider: oauthResult.user.provider,
            createdAt: oauthResult.user.createdAt,
          };

          // Store Audius OAuth token in session
          if (oauthResult.token) {
            await sessionManagementService.storeSession(
              oauthResult.token.accessToken,
              oauthResult.token.refreshToken || '',
              appUser.id,
              appUser.email,
              oauthResult.token.expiresIn || 3600
            );
          }

          setUser(appUser);
          setIsAuthenticated(true);
          setAudiusProfile(oauthResult.profile || null);

          // Update session expiry
          const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
          setSessionExpiry(timeRemaining || undefined);

          console.log('✅ User signed up with Audius OAuth');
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
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();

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
        throw new Error(`OAuth method ${method} not implemented`);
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

      // Clear Audius OAuth if logged in via Audius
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

  const contextValue: AuthContextType = {
    user,
    isLoading,
    isAuthenticated,
    signIn,
    signUp,
    signOut,
    updateProfile,
    error,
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
