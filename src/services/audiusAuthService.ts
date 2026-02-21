/**
 * Audius OAuth Authentication Service
 *
 * Implements "Log in with Audius" using the postMessage redirect flow
 * Reference: https://docs.audius.org/developers/guides/log-in-with-audius/
 */

import * as WebBrowser from 'expo-web-browser';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface AudiusUser {
  userId: string;
  email?: string;
  name: string;
  handle: string;
  profileImageUrl?: string;
  verified: boolean;
  followerCount: number;
  followingCount: number;
  trackCount: number;
  playlistCount: number;
}

export interface AudiusAuthToken {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  expiresAt?: string;
  tokenType: string;
}

export interface AudiusAuthResult {
  success: boolean;
  user?: AudiusUser;
  token?: AudiusAuthToken;
  error?: string;
}

export interface AudiusOAuthConfig {
  clientId: string;
  redirectUri: string;
  scope: string[];
  environment: 'production' | 'staging';
}

class AudiusAuthService {
  private config: AudiusOAuthConfig | null = null;
  private authCodeListener: ((code: string) => void) | null = null;
  private currentUser: AudiusUser | null = null;

  // OAuth endpoints
  private readonly AUDIUS_AUTH_URLS = {
    production: 'https://audius.co',
    staging: 'https://staging.audius.co',
  };

  private readonly AUDIUS_API_URLS = {
    production: 'https://api.audius.co/v1',
    staging: 'https://api.staging.audius.co/v1',
  };

  /**
   * Initialize Audius OAuth configuration
   */
  initialize(config: AudiusOAuthConfig): void {
    this.config = config;
    console.log('✅ Audius OAuth initialized');
    console.log(`   Environment: ${config.environment}`);
    console.log(`   Client ID: ${config.clientId}`);
    console.log(`   Redirect URI: ${config.redirectUri}`);
    console.log(`   Scopes: ${config.scope.join(', ')}`);
  }

  /**
   * Get OAuth authorization URL
   */
  getAuthorizationUrl(): string {
    if (!this.config) {
      throw new Error('Audius OAuth not initialized');
    }

    const baseUrl = this.AUDIUS_AUTH_URLS[this.config.environment];
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      response_type: 'code',
      redirect_uri: this.config.redirectUri,
      scope: this.config.scope.join(' '),
      state: this.generateState(),
    });

    const url = `${baseUrl}/oauth/authorize?${params.toString()}`;
    console.log('🔐 Generated Audius OAuth URL');
    return url;
  }

  /**
   * Generate state for CSRF protection
   */
  private generateState(): string {
    const state = Math.random().toString(36).substring(7) + Date.now();
    // Store state for verification
    SecureStore.setItemAsync('audius_oauth_state', state).catch(err =>
      console.error('Failed to store OAuth state:', err)
    );
    return state;
  }

  /**
   * Verify OAuth state
   */
  private async verifyState(state: string): Promise<boolean> {
    try {
      const storedState = await SecureStore.getItemAsync('audius_oauth_state');
      return state === storedState;
    } catch (error) {
      console.error('Failed to verify OAuth state:', error);
      return false;
    }
  }

  /**
   * Initiate OAuth login flow
   */
  async initiateLogin(): Promise<AudiusAuthResult> {
    try {
      if (!this.config) {
        return {
          success: false,
          error: 'Audius OAuth not initialized',
        };
      }

      const authUrl = this.getAuthorizationUrl();

      console.log('🚀 Opening Audius OAuth login...');

      // Open browser for OAuth
      const result = await WebBrowser.openAuthSessionAsync(
        authUrl,
        this.config.redirectUri
      );

      if (result.type === 'success') {
        const url = result.url;
        const urlObj = new URL(url);
        const code = urlObj.searchParams.get('code');
        const state = urlObj.searchParams.get('state');

        if (!code) {
          return {
            success: false,
            error: 'No authorization code received',
          };
        }

        // Verify state
        const stateValid = await this.verifyState(state || '');
        if (!stateValid) {
          return {
            success: false,
            error: 'OAuth state mismatch - possible CSRF attack',
          };
        }

        // Exchange code for token
        return await this.exchangeCodeForToken(code);
      } else if (result.type === 'cancel') {
        return {
          success: false,
          error: 'User cancelled OAuth login',
        };
      } else {
        return {
          success: false,
          error: 'OAuth login failed',
        };
      }
    } catch (error) {
      console.error('❌ Audius OAuth login error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'OAuth login failed',
      };
    }
  }

  /**
   * Exchange authorization code for access token
   */
  private async exchangeCodeForToken(code: string): Promise<AudiusAuthResult> {
    try {
      if (!this.config) {
        return {
          success: false,
          error: 'Audius OAuth not initialized',
        };
      }

      const baseUrl = this.AUDIUS_AUTH_URLS[this.config.environment];

      console.log('🔄 Exchanging authorization code for token...');

      const response = await fetch(`${baseUrl}/oauth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          client_id: this.config.clientId,
          code,
          grant_type: 'authorization_code',
          redirect_uri: this.config.redirectUri,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return {
          success: false,
          error: errorData.error_description || 'Failed to exchange code for token',
        };
      }

      const data = await response.json();

      const token: AudiusAuthToken = {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresIn: data.expires_in,
        expiresAt: data.expires_in
          ? new Date(Date.now() + data.expires_in * 1000).toISOString()
          : undefined,
        tokenType: data.token_type || 'Bearer',
      };

      // Store token securely
      await this.storeToken(token);

      // Fetch user profile
      const userResult = await this.fetchUserProfile(token);

      if (!userResult.success || !userResult.user) {
        return {
          success: false,
          error: 'Failed to fetch user profile',
        };
      }

      this.currentUser = userResult.user;

      console.log('✅ Audius OAuth login successful');
      console.log(`   User: ${userResult.user.name} (@${userResult.user.handle})`);

      return {
        success: true,
        user: userResult.user,
        token,
      };
    } catch (error) {
      console.error('❌ Failed to exchange code for token:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Token exchange failed',
      };
    }
  }

  /**
   * Fetch user profile from Audius API
   */
  private async fetchUserProfile(token: AudiusAuthToken): Promise<AudiusAuthResult> {
    try {
      if (!this.config) {
        return {
          success: false,
          error: 'Audius OAuth not initialized',
        };
      }

      const apiUrl = this.AUDIUS_API_URLS[this.config.environment];

      console.log('👤 Fetching user profile...');

      const response = await fetch(`${apiUrl}/users/me`, {
        headers: {
          Authorization: `${token.tokenType} ${token.accessToken}`,
        },
      });

      if (!response.ok) {
        return {
          success: false,
          error: 'Failed to fetch user profile',
        };
      }

      const data = await response.json();

      const user: AudiusUser = {
        userId: data.id || data.user_id,
        email: data.email,
        name: data.name,
        handle: data.handle,
        profileImageUrl: data.profile_picture?.['150x150'] || data.profile_image_url,
        verified: data.is_verified || false,
        followerCount: data.follower_count || 0,
        followingCount: data.following_count || 0,
        trackCount: data.track_count || 0,
        playlistCount: data.playlist_count || 0,
      };

      console.log('✅ User profile fetched');
      return {
        success: true,
        user,
      };
    } catch (error) {
      console.error('❌ Failed to fetch user profile:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch user profile',
      };
    }
  }

  /**
   * Store OAuth token securely
   */
  private async storeToken(token: AudiusAuthToken): Promise<void> {
    try {
      await SecureStore.setItemAsync('audius_oauth_token', JSON.stringify(token));
      await AsyncStorage.setItem('audius_oauth_token_info', JSON.stringify({
        expiresAt: token.expiresAt,
        tokenType: token.tokenType,
      }));
      console.log('✅ OAuth token stored securely');
    } catch (error) {
      console.error('Failed to store OAuth token:', error);
    }
  }

  /**
   * Retrieve stored OAuth token
   */
  async getStoredToken(): Promise<AudiusAuthToken | null> {
    try {
      const tokenData = await SecureStore.getItemAsync('audius_oauth_token');
      if (!tokenData) {
        return null;
      }
      return JSON.parse(tokenData);
    } catch (error) {
      console.error('Failed to retrieve OAuth token:', error);
      return null;
    }
  }

  /**
   * Check if token is still valid
   */
  async isTokenValid(): Promise<boolean> {
    try {
      const token = await this.getStoredToken();
      if (!token || !token.expiresAt) {
        return false;
      }

      const expiresAt = new Date(token.expiresAt);
      const now = new Date();

      return now < expiresAt;
    } catch (error) {
      console.error('Failed to validate token:', error);
      return false;
    }
  }

  /**
   * Refresh OAuth token
   */
  async refreshToken(): Promise<AudiusAuthResult> {
    try {
      if (!this.config) {
        return {
          success: false,
          error: 'Audius OAuth not initialized',
        };
      }

      const token = await this.getStoredToken();

      if (!token || !token.refreshToken) {
        return {
          success: false,
          error: 'No refresh token available',
        };
      }

      const baseUrl = this.AUDIUS_AUTH_URLS[this.config.environment];

      console.log('🔄 Refreshing Audius OAuth token...');

      const response = await fetch(`${baseUrl}/oauth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          client_id: this.config.clientId,
          grant_type: 'refresh_token',
          refresh_token: token.refreshToken,
        }),
      });

      if (!response.ok) {
        return {
          success: false,
          error: 'Failed to refresh token',
        };
      }

      const data = await response.json();

      const newToken: AudiusAuthToken = {
        accessToken: data.access_token,
        refreshToken: data.refresh_token || token.refreshToken,
        expiresIn: data.expires_in,
        expiresAt: data.expires_in
          ? new Date(Date.now() + data.expires_in * 1000).toISOString()
          : undefined,
        tokenType: data.token_type || 'Bearer',
      };

      await this.storeToken(newToken);

      console.log('✅ Audius OAuth token refreshed');
      return {
        success: true,
        token: newToken,
      };
    } catch (error) {
      console.error('❌ Failed to refresh token:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Token refresh failed',
      };
    }
  }

  /**
   * Get current authenticated user
   */
  async getCurrentUser(): Promise<AudiusUser | null> {
    try {
      if (this.currentUser) {
        return this.currentUser;
      }

      const token = await this.getStoredToken();
      if (!token) {
        return null;
      }

      const isValid = await this.isTokenValid();
      if (!isValid) {
        const refreshResult = await this.refreshToken();
        if (!refreshResult.success || !refreshResult.token) {
          return null;
        }
      }

      const userResult = await this.fetchUserProfile(
        token || (await this.getStoredToken())!
      );

      if (userResult.success && userResult.user) {
        this.currentUser = userResult.user;
        return userResult.user;
      }

      return null;
    } catch (error) {
      console.error('Failed to get current user:', error);
      return null;
    }
  }

  /**
   * Logout and clear Audius OAuth
   */
  async logout(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync('audius_oauth_token');
      await SecureStore.deleteItemAsync('audius_oauth_state');
      await AsyncStorage.removeItem('audius_oauth_token_info');
      this.currentUser = null;
      console.log('✅ Audius OAuth logged out');
    } catch (error) {
      console.error('Failed to logout from Audius OAuth:', error);
    }
  }

  /**
   * Check if user is authenticated with Audius
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      const token = await this.getStoredToken();
      if (!token) {
        return false;
      }

      const isValid = await this.isTokenValid();
      if (!isValid) {
        const refreshResult = await this.refreshToken();
        return refreshResult.success;
      }

      return true;
    } catch (error) {
      console.error('Failed to check Audius authentication:', error);
      return false;
    }
  }

  /**
   * Get OAuth config
   */
  getConfig(): AudiusOAuthConfig | null {
    return this.config;
  }

  /**
   * Get OAuth token metadata
   */
  async getTokenMetadata(): Promise<{
    hasToken: boolean;
    isValid: boolean;
    expiresAt?: string;
    tokenType?: string;
  } | null> {
    try {
      const token = await this.getStoredToken();
      if (!token) {
        return {
          hasToken: false,
          isValid: false,
        };
      }

      const isValid = await this.isTokenValid();

      return {
        hasToken: true,
        isValid,
        expiresAt: token.expiresAt,
        tokenType: token.tokenType,
      };
    } catch (error) {
      console.error('Failed to get token metadata:', error);
      return null;
    }
  }

  /**
   * Get authorization header for API calls
   */
  async getAuthorizationHeader(): Promise<string | null> {
    try {
      const token = await this.getStoredToken();
      if (!token) {
        return null;
      }

      const isValid = await this.isTokenValid();
      if (!isValid) {
        const refreshResult = await this.refreshToken();
        if (!refreshResult.success || !refreshResult.token) {
          return null;
        }
      }

      const currentToken = await this.getStoredToken();
      if (!currentToken) {
        return null;
      }

      return `${currentToken.tokenType} ${currentToken.accessToken}`;
    } catch (error) {
      console.error('Failed to get authorization header:', error);
      return null;
    }
  }
}

export const audiusAuthService = new AudiusAuthService();
