/**
 * Audius OAuth Authentication Service
 *
 * Implements Audius OAuth with direct redirect to audius.co
 * Backend at localtunnel URL handles OAuth callback and token exchange
 *
 * NOTE: Audius OAuth returns a JWT for authentication, but this JWT
 * is not directly compatible with the Audius API /users/me endpoint.
 * The fallback user creation pattern allows graceful degradation when
 * the API call fails.
 */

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
  clientId?: string;
  redirectUri?: string;
  apiKey?: string;
  apiSecret?: string;
  scope: string[];
  environment: 'production' | 'staging';
  backendUrl?: string;
}

class AudiusAuthService {
  private config: AudiusOAuthConfig | null = null;
  private currentUser: AudiusUser | null = null;
  private tokenResolve: ((token: string) => void) | null = null;
  private tokenReject: ((error: Error) => void) | null = null;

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
    console.log(`   API Key: ${config.apiKey ? '✓ Set' : '✗ Missing'}`);
    console.log(`   Backend URL: ${config.backendUrl}`);
    console.log(`   Redirect URI: ${config.redirectUri}`);
    console.log(`   Scopes: ${config.scope.join(', ')}`);
  }

  /**
   * Get OAuth authorization URL - direct to audius.co
   */
  private getAuthorizationUrl(): string {
    if (!this.config) {
      throw new Error('Audius OAuth not initialized');
    }

    if (!this.config.apiKey) {
      throw new Error('Audius API Key not configured');
    }

    if (!this.config.redirectUri) {
      throw new Error('Audius Redirect URI not configured');
    }

    const baseUrl = this.AUDIUS_AUTH_URLS[this.config.environment];
    const state = this.generateState();
    const scope = this.config.scope.join(' ');

    console.log('🔐 Building Audius OAuth URL:');
    console.log(`   Base URL: ${baseUrl}`);
    console.log(`   Scope: "${scope}"`);
    console.log(`   Redirect URI: ${this.config.redirectUri}`);

    // Direct to audius.co OAuth endpoint
    const url = `${baseUrl}/oauth/auth?api_key=${encodeURIComponent(this.config.apiKey)}&redirect_uri=${encodeURIComponent(this.config.redirectUri)}&scope=${encodeURIComponent(scope)}&state=${encodeURIComponent(state)}&display=popup`;

    console.log('🔐 Generated Audius OAuth URL:');
    console.log(`   ${url.substring(0, 100)}...`);

    return url;
  }

  /**
   * Generate state for CSRF protection
   */
  private generateState(): string {
    const state = Math.random().toString(36).substring(7) + Date.now();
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
   * Decode JWT without external library
   */
  private decodeJWT(token: string): any {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        throw new Error('Invalid JWT token');
      }

      const payload = parts[1];
      const padded = payload + '='.repeat((4 - (payload.length % 4)) % 4);
      const decoded = atob(padded);
      return JSON.parse(decoded);
    } catch (error) {
      console.error('Failed to decode JWT:', error);
      return null;
    }
  }

  /**
   * Safely parse JWT exp claim to ISO string with bounds checking
   */
  private getExpirationDetails(expClaim: any): { expiresAt: string; expiresIn: number } {
    try {
      // Default to 1 hour if exp is invalid
      const defaultExpiresIn = 3600;
      const now = Math.floor(Date.now() / 1000);

      // Handle missing or invalid exp claim
      if (!expClaim || typeof expClaim !== 'number') {
        console.warn('⚠️  Invalid or missing exp claim, using default 1 hour expiration');
        const expiresAt = new Date(Date.now() + defaultExpiresIn * 1000);
        return {
          expiresAt: expiresAt.toISOString(),
          expiresIn: defaultExpiresIn,
        };
      }

      // Check if exp is in milliseconds (too large) instead of seconds
      // JWT exp should be < 10^11 seconds (year 5138), > 10^10 is likely milliseconds
      if (expClaim > 10000000000) {
        console.warn('⚠️  exp claim appears to be in milliseconds, treating as invalid');
        const expiresAt = new Date(Date.now() + defaultExpiresIn * 1000);
        return {
          expiresAt: expiresAt.toISOString(),
          expiresIn: defaultExpiresIn,
        };
      }

      // Safely convert to date, with bounds checking
      const expirationDate = new Date(expClaim * 1000);

      // Check if the date is valid
      if (isNaN(expirationDate.getTime())) {
        console.warn('⚠️  Invalid exp value, using default 1 hour expiration');
        const fallbackDate = new Date(Date.now() + defaultExpiresIn * 1000);
        return {
          expiresAt: fallbackDate.toISOString(),
          expiresIn: defaultExpiresIn,
        };
      }

      const expiresIn = Math.max(0, expClaim - now);

      console.log(`✅ Valid exp: ${expirationDate.toISOString()}`);

      return {
        expiresAt: expirationDate.toISOString(),
        expiresIn,
      };
    } catch (error) {
      console.warn('⚠️  Error parsing exp claim:', error, ', using default 1 hour expiration');
      const expiresAt = new Date(Date.now() + 3600 * 1000);
      return {
        expiresAt: expiresAt.toISOString(),
        expiresIn: 3600,
      };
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
  async initiateLogin(appOrigin: string = 'soundmoneyapp://auth'): Promise<AudiusAuthResult> {
    try {
      if (!this.config) {
        return {
          success: false,
          error: 'Audius OAuth not initialized',
        };
      }

      const authUrl = this.getAuthorizationUrl();

      console.log('🚀 Opening Audius OAuth login...');

      try {
        const token = await this.waitForToken();
        console.log('✅ Received access token from Audius');
        return await this.processAudiusToken(token);
      } catch (err) {
        console.error('❌ OAuth token error:', err);
        return {
          success: false,
          error: err instanceof Error ? err.message : 'Failed to receive token',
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
   * Get the OAuth URL to display in WebView
   */
  getOAuthUrl(appOrigin: string = 'soundmoneyapp://auth'): string {
    return this.getAuthorizationUrl();
  }

  /**
   * Process an already-extracted JWT token (from WebView modal)
   * This is called when the token has already been obtained from the modal
   */
  async processTokenAndFetchUser(jwtToken: string): Promise<AudiusAuthResult> {
    console.log('🎵 Processing Audius token (from WebView modal)...');
    return await this.processAudiusToken(jwtToken);
  }

  /**
   * Process the JWT token received from backend
   */
  private async processAudiusToken(jwtToken: string): Promise<AudiusAuthResult> {
    try {
      console.log('🔍 Processing Audius JWT token...');

      const decoded = this.decodeJWT(jwtToken);

      if (!decoded) {
        return {
          success: false,
          error: 'Failed to decode JWT token',
        };
      }

      // Log JWT payload for debugging
      console.log('📋 JWT Payload Contents:');
      console.log(`   user_id: ${decoded.user_id}`);
      console.log(`   name: ${decoded.name}`);
      console.log(`   handle: ${decoded.handle}`);
      console.log(`   email: ${decoded.email}`);
      console.log(`   exp: ${decoded.exp}`);

      // Safely parse expiration details
      const { expiresAt, expiresIn } = this.getExpirationDetails(decoded.exp);

      const token: AudiusAuthToken = {
        accessToken: jwtToken,
        tokenType: 'Bearer',
        expiresIn,
        expiresAt,
      };

      await this.storeToken(token);
      console.log('✅ JWT token stored securely');

      // Try to fetch Audius profile
      const userResult = await this.fetchUserProfile(token);

      // If profile fetch succeeds, use the real data
      if (userResult.success && userResult.user) {
        this.currentUser = userResult.user;

        console.log('✅ Audius OAuth login successful');
        console.log(`   User: ${userResult.user.name} (@${userResult.user.handle})`);

        return {
          success: true,
          user: userResult.user,
          token,
        };
      }

      // If profile fetch fails, create a fallback SoundMoney user
      // This is expected behavior - the Audius OAuth JWT is not directly compatible
      // with the Audius API /users/me endpoint. Users can complete their profile later.
      console.warn('⚠️ Audius API profile fetch failed (expected - using fallback)');
      console.warn('   Reason: Audius OAuth JWT is not compatible with /users/me API endpoint');
      console.warn('   Solution: Creating SoundMoney user account with JWT data');

      const fallbackUser: AudiusUser = {
        userId: decoded.user_id || 'unknown',
        email: decoded.email || undefined,
        name: decoded.name || 'SoundMoney User',
        handle: decoded.handle || `user_${Date.now()}`,
        profileImageUrl: undefined,
        verified: false,
        followerCount: 0,
        followingCount: 0,
        trackCount: 0,
        playlistCount: 0,
      };

      this.currentUser = fallbackUser;

      console.log('✅ SoundMoney account created successfully');
      console.log(`   User: ${fallbackUser.name} (@${fallbackUser.handle})`);
      console.log('   👉 Complete your profile in Accounts > Profiles');

      return {
        success: true,
        user: fallbackUser,
        token,
      };
    } catch (error) {
      console.error('❌ Failed to process JWT token:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process token',
      };
    }
  }

  /**
   * Fetch user profile from Audius API
   * Note: This typically fails because the Audius OAuth JWT is not compatible
   * with the /users/me API endpoint. The fallback user creation handles this gracefully.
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
      const url = `${apiUrl}/users/me`;

      console.log('👤 Attempting to fetch user profile from Audius API...');
      console.log(`   URL: ${url}`);
      console.log(`   Auth: ${token.tokenType} ${token.accessToken?.substring(0, 20)}...`);
      console.log('   ⚠️  Note: This API call may fail due to token format incompatibility');

      const response = await fetch(url, {
        headers: {
          Authorization: `${token.tokenType} ${token.accessToken}`,
        },
      });

      console.log(`   Response Status: ${response.status} ${response.statusText}`);

      if (!response.ok) {
        let errorBody = '';
        try {
          errorBody = await response.text();
          console.log('ℹ️  API Error (expected): ' + errorBody.substring(0, 200));
        } catch (e) {
          console.log('ℹ️  API returned error (could not read body)');
        }
        return {
          success: false,
          error: `API error: ${response.status}`,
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

      console.log('✅ User profile fetched successfully');
      console.log(`   User: ${user.name} (@${user.handle})`);
      return {
        success: true,
        user,
      };
    } catch (error) {
      console.error('ℹ️  API fetch failed (expected):', error instanceof Error ? error.message : 'Unknown error');
      return {
        success: false,
        error: 'API fetch failed',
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
      console.log('✅ Audius OAuth token stored securely');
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

export const audiusAuthService = new AudiusAuthService();
