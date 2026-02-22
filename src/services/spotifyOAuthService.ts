/**
 * Spotify OAuth Authentication Service
 *
 * Implements Spotify OAuth with direct redirect to accounts.spotify.com
 * Backend at localtunnel URL handles OAuth callback and token exchange
 */

import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SpotifyUser {
  userId: string;
  email?: string;
  name: string;
  profileImageUrl?: string;
  externalUrl?: string;
  followers: number;
}

export interface SpotifyAuthToken {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  expiresAt?: string;
  tokenType: string;
}

export interface SpotifyAuthResult {
  success: boolean;
  user?: SpotifyUser;
  token?: SpotifyAuthToken;
  error?: string;
}

export interface SpotifyOAuthConfig {
  clientId?: string;
  clientSecret?: string;
  redirectUri?: string;
  scope: string[];
  backendUrl?: string;
}

class SpotifyOAuthService {
  private config: SpotifyOAuthConfig | null = null;
  private currentUser: SpotifyUser | null = null;
  private tokenResolve: ((token: string) => void) | null = null;
  private tokenReject: ((error: Error) => void) | null = null;

  private readonly SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize';
  private readonly SPOTIFY_API_URL = 'https://api.spotify.com/v1';

  /**
   * Initialize Spotify OAuth configuration
   */
  initialize(config: SpotifyOAuthConfig): void {
    this.config = config;
    console.log('✅ Spotify OAuth initialized');
    console.log(`   Client ID: ${config.clientId ? '✓ Set' : '✗ Missing'}`);
    console.log(`   Backend URL: ${config.backendUrl}`);
    console.log(`   Redirect URI: ${config.redirectUri}`);
    console.log(`   Scopes: ${config.scope.join(', ')}`);
  }

  /**
   * Get OAuth authorization URL - direct to Spotify
   */
  private getAuthorizationUrl(): string {
    if (!this.config) {
      throw new Error('Spotify OAuth not initialized');
    }

    if (!this.config.clientId) {
      throw new Error('Spotify Client ID not configured');
    }

    if (!this.config.redirectUri) {
      throw new Error('Spotify Redirect URI not configured');
    }

    const state = this.generateState();
    const scope = this.config.scope.join(' ');

    console.log('🔐 Building Spotify OAuth URL:');
    console.log(`   Base URL: ${this.SPOTIFY_AUTH_URL}`);
    console.log(`   Scope: "${scope}"`);
    console.log(`   Redirect URI: ${this.config.redirectUri}`);

    // Direct to Spotify OAuth endpoint
    const url = `${this.SPOTIFY_AUTH_URL}?client_id=${encodeURIComponent(this.config.clientId)}&response_type=code&redirect_uri=${encodeURIComponent(this.config.redirectUri)}&scope=${encodeURIComponent(scope)}&state=${encodeURIComponent(state)}`;

    console.log('🔐 Generated Spotify OAuth URL:');
    console.log(`   ${url.substring(0, 100)}...`);

    return url;
  }

  /**
   * Generate state for CSRF protection
   */
  private generateState(): string {
    const state = Math.random().toString(36).substring(7) + Date.now();
    SecureStore.setItemAsync('spotify_oauth_state', state).catch(err =>
      console.error('Failed to store OAuth state:', err)
    );
    return state;
  }

  /**
   * Verify OAuth state
   */
  private async verifyState(state: string): Promise<boolean> {
    try {
      const storedState = await SecureStore.getItemAsync('spotify_oauth_state');
      return state === storedState;
    } catch (error) {
      console.error('Failed to verify OAuth state:', error);
      return false;
    }
  }

  /**
   * Set token received from OAuth callback
   */
  resolveToken(token: string): void {
    if (this.tokenResolve) {
      this.tokenResolve(token);
      this.tokenResolve = null;
    }
  }

  /**
   * Cancel token waiting
   */
  rejectToken(error: Error): void {
    if (this.tokenReject) {
      this.tokenReject(error);
      this.tokenReject = null;
    }
  }

  /**
   * Wait for token from backend callback
   */
  private waitForToken(): Promise<string> {
    return new Promise((resolve, reject) => {
      this.tokenResolve = resolve;
      this.tokenReject = reject;

      setTimeout(() => {
        if (this.tokenResolve) {
          reject(new Error('OAuth token timeout'));
          this.tokenResolve = null;
          this.tokenReject = null;
        }
      }, 5 * 60 * 1000);
    });
  }

  /**
   * Initiate OAuth login flow
   */
  async initiateLogin(appOrigin: string = 'soundmoneyapp://auth'): Promise<SpotifyAuthResult> {
    try {
      if (!this.config) {
        return {
          success: false,
          error: 'Spotify OAuth not initialized',
        };
      }

      const authUrl = this.getAuthorizationUrl();

      console.log('🚀 Opening Spotify OAuth login...');

      try {
        const token = await this.waitForToken();
        console.log('✅ Received access token from Spotify');
        return await this.processSpotifyToken(token);
      } catch (err) {
        console.error('❌ OAuth token error:', err);
        return {
          success: false,
          error: err instanceof Error ? err.message : 'Failed to receive token',
        };
      }
    } catch (error) {
      console.error('❌ Spotify OAuth login error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'OAuth login failed',
      };
    }
  }

  /**
   * Get the OAuth URL to display in WebView
   */
  getOAuthUrl(appOrigin: string = 'soundmoneyapp://auth'): string {
    return this.getAuthorizationUrl();
  }

  /**
   * Process an already-extracted access token (from WebView modal)
   */
  async processTokenAndFetchUser(accessToken: string): Promise<SpotifyAuthResult> {
    console.log('🎵 Processing Spotify token (from WebView modal)...');
    return await this.processSpotifyToken(accessToken);
  }

  /**
   * Process the token received from backend
   */
  private async processSpotifyToken(accessToken: string): Promise<SpotifyAuthResult> {
    try {
      console.log('🔍 Processing Spotify token...');

      const token: SpotifyAuthToken = {
        accessToken: accessToken,
        tokenType: 'Bearer',
        expiresIn: 3600,
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      await this.storeToken(token);
      console.log('✅ Spotify token stored securely');

      const userResult = await this.fetchUserProfile(token);

      if (!userResult.success || !userResult.user) {
        return {
          success: false,
          error: 'Failed to fetch user profile',
        };
      }

      this.currentUser = userResult.user;

      console.log('✅ Spotify OAuth login successful');
      console.log(`   User: ${userResult.user.name}`);

      return {
        success: true,
        user: userResult.user,
        token,
      };
    } catch (error) {
      console.error('❌ Failed to process Spotify token:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process token',
      };
    }
  }

  /**
   * Fetch user profile from Spotify API
   */
  private async fetchUserProfile(token: SpotifyAuthToken): Promise<SpotifyAuthResult> {
    try {
      console.log('👤 Fetching user profile from Spotify API...');

      const response = await fetch(`${this.SPOTIFY_API_URL}/me`, {
        headers: {
          Authorization: `${token.tokenType} ${token.accessToken}`,
        },
      });

      if (!response.ok) {
        console.error('Failed to fetch user profile:', response.status);
        return {
          success: false,
          error: 'Failed to fetch user profile',
        };
      }

      const data = await response.json();

      const user: SpotifyUser = {
        userId: data.id,
        email: data.email,
        name: data.display_name,
        profileImageUrl: data.images?.[0]?.url,
        externalUrl: data.external_urls?.spotify,
        followers: data.followers?.total || 0,
      };

      console.log('✅ User profile fetched successfully');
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
  private async storeToken(token: SpotifyAuthToken): Promise<void> {
    try {
      await SecureStore.setItemAsync('spotify_oauth_token', JSON.stringify(token));
      await AsyncStorage.setItem('spotify_oauth_token_info', JSON.stringify({
        expiresAt: token.expiresAt,
        tokenType: token.tokenType,
      }));
      console.log('✅ Spotify OAuth token stored securely');
    } catch (error) {
      console.error('Failed to store OAuth token:', error);
    }
  }

  /**
   * Retrieve stored OAuth token
   */
  async getStoredToken(): Promise<SpotifyAuthToken | null> {
    try {
      const tokenData = await SecureStore.getItemAsync('spotify_oauth_token');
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
   * Get current authenticated user
   */
  async getCurrentUser(): Promise<SpotifyUser | null> {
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
        return null;
      }

      const userResult = await this.fetchUserProfile(token);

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
   * Logout and clear Spotify OAuth
   */
  async logout(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync('spotify_oauth_token');
      await SecureStore.deleteItemAsync('spotify_oauth_state');
      await AsyncStorage.removeItem('spotify_oauth_token_info');
      this.currentUser = null;
      console.log('✅ Spotify OAuth logged out');
    } catch (error) {
      console.error('Failed to logout from Spotify OAuth:', error);
    }
  }

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      const token = await this.getStoredToken();
      if (!token) {
        return false;
      }

      return await this.isTokenValid();
    } catch (error) {
      console.error('Failed to check Spotify authentication:', error);
      return false;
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
        return null;
      }

      return `${token.tokenType} ${token.accessToken}`;
    } catch (error) {
      console.error('Failed to get authorization header:', error);
      return null;
    }
  }
}

export const spotifyOAuthService = new SpotifyOAuthService();
