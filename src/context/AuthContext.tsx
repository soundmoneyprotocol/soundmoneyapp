import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AppState } from 'react-native';
import { supabaseAuthService, User } from '../services/supabaseAuthService';
import { sessionManagementService } from '../services/sessionManagementService';
import { audiusOAuthIntegrationService, AudiusOAuthProfile } from '../services/audiusOAuthIntegration';
import { audiusAuthService } from '../services/audiusAuthService';
import { spotifyOAuthIntegrationService, SpotifyOAuthProfile } from '../services/spotifyOAuthIntegration';
import { spotifyOAuthService } from '../services/spotifyOAuthService';
import { soundmoneyOAuthService, SoundMoneyOAuthProfile } from '../services/soundmoneyOAuthService';
import { supabase } from '../services/supabaseService';
import { tapestryContentService } from '../services/tapestryContentService';
import { tapestryCommentsService } from '../services/tapestryCommentsService';
import { navigateToAccountAfterAuth } from '../navigation/RootNavigator';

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
  sessionExpiry?: number;
  rememberMe?: boolean;
  setRememberMe?: (remember: boolean) => void;
  audiusProfile?: AudiusOAuthProfile | null;
  spotifyProfile?: SpotifyOAuthProfile | null;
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
  const [spotifyProfile, setSpotifyProfile] = useState<SpotifyOAuthProfile | null>(null);
  const [soundmoneyProfile, setSoundmoneyProfile] = useState<SoundMoneyOAuthProfile | null>(null);
  const appStateRef = React.useRef(AppState.currentState);

  useEffect(() => {
    // Initialize Audius OAuth - direct to audius.co with backend callback handler
    try {
      const apiKey = process.env.EXPO_PUBLIC_AUDIUS_API_KEY;
      const apiSecret = process.env.EXPO_PUBLIC_AUDIUS_API_SECRET_KEY;
      const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL || 'https://sad-poets-cut.loca.lt';
      const environment = (process.env.AUDIUS_ENVIRONMENT || 'production') as 'production' | 'staging';

      // Redirect URI points to backend OAuth callback handler
      const redirectUri = `${backendUrl}/api/oauth/audius/callback`;

      audiusAuthService.initialize({
        apiKey: apiKey,
        apiSecret: apiSecret,
        redirectUri: redirectUri,
        backendUrl: backendUrl,
        scope: ['read'],
        environment: environment,
      });

      console.log(`✅ Audius OAuth initialized`);
      console.log(`   Backend Callback: ${redirectUri}`);
    } catch (err) {
      console.warn('⚠️ Audius OAuth initialization warning:', err);
    }

    // Initialize Spotify OAuth - direct to accounts.spotify.com with backend callback handler
    try {
      const clientId = process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID;
      const clientSecret = process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_SECRET;
      const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL || 'https://sad-poets-cut.loca.lt';

      // Redirect URI points to backend OAuth callback handler
      const redirectUri = `${backendUrl}/api/oauth/spotify/callback`;

      spotifyOAuthService.initialize({
        clientId: clientId,
        clientSecret: clientSecret,
        redirectUri: redirectUri,
        backendUrl: backendUrl,
        scope: ['user-read-private', 'user-read-email'],
      });

      console.log(`✅ Spotify OAuth initialized`);
      console.log(`   Backend Callback: ${redirectUri}`);
    } catch (err) {
      console.warn('⚠️ Spotify OAuth initialization warning:', err);
    }

    // Initialize Tapestry Content Service for blockchain-backed posts
    const initTapestryServices = async () => {
      try {
        await tapestryContentService.initialize(
          process.env.EXPO_PUBLIC_TAPESTRY_API_KEY,
          process.env.EXPO_PUBLIC_TAPESTRY_NAMESPACE
        );
        console.log('✅ Tapestry Content Service initialized');
      } catch (error) {
        console.warn('⚠️ Tapestry Content Service initialization failed, using local storage fallback', error);
      }

      try {
        await tapestryCommentsService.initialize(
          process.env.EXPO_PUBLIC_TAPESTRY_API_KEY,
          process.env.EXPO_PUBLIC_TAPESTRY_NAMESPACE
        );
        console.log('✅ Tapestry Comments Service initialized');
      } catch (error) {
        console.warn('⚠️ Tapestry Comments Service initialization failed, using local storage fallback', error);
      }
    };

    initTapestryServices();

    sessionManagementService.startSessionValidation(5);
    restoreSession();

    const unsubscribe = supabaseAuthService.setupAuthStateListener((authUser) => {
      if (authUser) {
        setUser(authUser);
        setIsAuthenticated(true);
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
    });

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    const expiryTimer = setInterval(async () => {
      const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
      setSessionExpiry(timeRemaining || undefined);
    }, 60000);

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
      console.log('App coming to foreground - validating session...');
      await restoreSession();
    }
    appStateRef.current = nextAppState;
  };

  const restoreSession = async () => {
    try {
      setIsLoading(true);

      const storedSessionValid = await sessionManagementService.isSessionValid();

      if (storedSessionValid) {
        const sessionInfo = await sessionManagementService.getSessionInfo();

        if (sessionInfo) {
          const result = await supabaseAuthService.restoreSession();

          if (result.success && result.user) {
            setUser(result.user);
            setIsAuthenticated(true);
            setError(null);

            const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
            setSessionExpiry(timeRemaining || undefined);

            console.log('✅ Session restored successfully');
            return;
          }
        }
      }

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
          await sessionManagementService.storeSession(
            result.session.access_token,
            result.session.refresh_token || '',
            result.user.id,
            result.user.email,
            result.session.expires_in || 3600
          );

          if (rememberMe && data.rememberMe) {
            await sessionManagementService.storeCredentials(
              data.email,
              data.password
            );
          }

          setUser(result.user);
          setIsAuthenticated(true);

          const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
          setSessionExpiry(timeRemaining || undefined);

          console.log('✅ User signed in successfully');
        }
      } else if (method === 'audius') {
        throw new Error('Use signUp() method for Audius');
      } else if (method === 'spotify') {
        throw new Error('Use signUp() method for Spotify');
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
          await sessionManagementService.storeSession(
            result.session.access_token,
            result.session.refresh_token || '',
            result.user.id,
            result.user.email,
            result.session.expires_in || 3600
          );

          setUser(result.user);
          setIsAuthenticated(true);

          const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
          setSessionExpiry(timeRemaining || undefined);

          console.log('✅ User signed up successfully');
        }
      } else if (method === 'audius') {
        console.log('🎵 Starting Audius OAuth sign up...');

        // Check if token was provided (from modal extraction)
        let oauthResult;
        if (data?.token) {
          console.log('🎵 Using provided token from WebView modal');
          oauthResult = await audiusOAuthIntegrationService.signUpWithAudiusToken(data.token);
        } else {
          console.log('🎵 Initiating standard Audius OAuth flow');
          oauthResult = await audiusOAuthIntegrationService.signUpWithAudius();
        }

        if (!oauthResult.success) {
          if (oauthResult.error?.includes('cancelled')) {
            setError('⚠️ Audius authentication was cancelled');
            console.log('User cancelled Audius OAuth');
          } else {
            throw new Error(oauthResult.error || 'Audius OAuth failed');
          }
          return;
        }

        if (oauthResult.user) {
          // Use session from OAuth result if available
          let sessionToStore = oauthResult.session;

          // If no session from OAuth, try to get current session
          if (!sessionToStore) {
            const { data: { session } } = await supabase.auth.getSession();
            sessionToStore = session;
          }

          if (sessionToStore) {
            await sessionManagementService.storeSession(
              sessionToStore.access_token,
              sessionToStore.refresh_token || '',
              oauthResult.user.id,
              oauthResult.user.email,
              sessionToStore.expires_in || 3600
            );
            // Attach token to user object if not already present
            if (!oauthResult.user.token) {
              oauthResult.user.token = sessionToStore.access_token;
            }
            console.log('🔑 Audius OAuth: Token attached to user, length:', sessionToStore.access_token?.length || 0);
          }

          setUser(oauthResult.user);
          setIsAuthenticated(true);
          setAudiusProfile(oauthResult.profile || null);

          const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
          setSessionExpiry(timeRemaining || undefined);

          console.log('✅ User signed up with Audius OAuth');
          console.log(`   Name: ${oauthResult.profile?.name}`);

          setTimeout(() => {
            navigateToAccountAfterAuth();
          }, 500);
        }
      } else if (method === 'spotify') {
        console.log('🎵 Starting Spotify OAuth sign up...');

        // Check if token was provided (from modal extraction)
        let oauthResult;
        if (data?.token) {
          console.log('🎵 Using provided token from WebView modal');
          oauthResult = await spotifyOAuthIntegrationService.signUpWithSpotifyToken(data.token);
        } else {
          console.log('🎵 Initiating standard Spotify OAuth flow');
          oauthResult = await spotifyOAuthIntegrationService.signUpWithSpotify();
        }

        if (!oauthResult.success) {
          if (oauthResult.error?.includes('cancelled')) {
            setError('⚠️ Spotify authentication was cancelled');
            console.log('User cancelled Spotify OAuth');
          } else {
            throw new Error(oauthResult.error || 'Spotify OAuth failed');
          }
          return;
        }

        if (oauthResult.user) {
          // Use session from OAuth result if available, or get current session
          let sessionToStore = oauthResult.session;

          if (!sessionToStore) {
            const { data: { session } } = await supabase.auth.getSession();
            sessionToStore = session;
          }

          if (sessionToStore) {
            await sessionManagementService.storeSession(
              sessionToStore.access_token,
              sessionToStore.refresh_token || '',
              oauthResult.user.id,
              oauthResult.user.email,
              sessionToStore.expires_in || 3600
            );
            // Attach token to user object if not already present
            if (!oauthResult.user.token) {
              oauthResult.user.token = sessionToStore.access_token;
            }
            console.log('🔑 Spotify OAuth: Token attached to user, length:', sessionToStore.access_token?.length || 0);
          }

          setUser(oauthResult.user);
          setIsAuthenticated(true);
          setSpotifyProfile(oauthResult.profile || null);

          const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
          setSessionExpiry(timeRemaining || undefined);

          console.log('✅ User signed up with Spotify OAuth');
          console.log(`   Name: ${oauthResult.profile?.name}`);

          setTimeout(() => {
            navigateToAccountAfterAuth();
          }, 500);
        }
      } else if (method === 'soundmoney') {
        console.log('💰 Starting SoundMoney OAuth sign up...');

        const oauthResult = await soundmoneyOAuthService.signUpWithSoundMoney();

        if (!oauthResult.success) {
          throw new Error(oauthResult.error || 'SoundMoney OAuth failed');
        }

        if (oauthResult.user) {
          const { data: { session } } = await supabase.auth.getSession();

          // Create appUser with token from session
          const appUser: User = {
            id: oauthResult.user.id,
            email: oauthResult.user.email,
            name: oauthResult.user.user_metadata?.name || oauthResult.user.email?.split('@')[0],
            avatar: oauthResult.user.user_metadata?.avatar_url,
            provider: 'soundmoney',
            createdAt: oauthResult.user.created_at,
            token: session?.access_token,
          };

          if (session) {
            await sessionManagementService.storeSession(
              session.access_token,
              session.refresh_token || '',
              appUser.id,
              appUser.email,
              session.expires_in || 3600
            );
            console.log('🔑 SoundMoney OAuth: Token attached to user, length:', session.access_token?.length || 0);
          }

          setUser(appUser);
          setIsAuthenticated(true);
          setSoundmoneyProfile(oauthResult.profile || undefined);

          const timeRemaining = await sessionManagementService.getTimeUntilExpiry();
          setSessionExpiry(timeRemaining || undefined);

          console.log('✅ User signed up with SoundMoney OAuth');
        }
      } else {
        throw new Error(
          `OAuth method '${method}' not implemented. Available: email, audius, spotify, soundmoney`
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
      const result = await supabaseAuthService.signOut();

      if (!result.success) {
        throw new Error(result.error || 'Failed to sign out');
      }

      if (user?.provider === 'audius') {
        await audiusOAuthIntegrationService.logout();
      }

      if (user?.provider === 'spotify') {
        await spotifyOAuthIntegrationService.logout();
      }

      if (user?.provider === 'soundmoney') {
        await soundmoneyOAuthService.logout();
      }

      await sessionManagementService.clearSession();
      await sessionManagementService.clearCredentials();

      setUser(null);
      setIsAuthenticated(false);
      setSessionExpiry(undefined);
      setAudiusProfile(null);
      setSpotifyProfile(null);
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
    spotifyProfile,
    soundmoneyProfile,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
