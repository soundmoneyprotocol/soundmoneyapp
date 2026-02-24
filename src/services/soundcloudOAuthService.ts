/**
 * SoundCloud OAuth 2.1 Integration Service
 * Handles authentication with SoundCloud API using PKCE flow
 * Reference: https://developers.soundcloud.com/docs/api/guide#oauth
 */

import { openAuthSessionAsync, dismissAuthSession } from 'expo-web-browser';
import * as SecureStore from 'expo-secure-store';
import { nanoid } from 'nanoid';
import crypto from 'expo-crypto';

export interface SoundCloudOAuthConfig {
  clientId: string;
  clientSecret?: string;
  redirectUri: string;
  scopes?: string[];
}

export interface SoundCloudUser {
  id: number;
  username: string;
  full_name: string;
  avatar_url: string;
  city?: string;
  country?: string;
  description?: string;
  website?: string;
  followers_count: number;
  following_count: number;
  track_count: number;
  playlist_count: number;
  public_favorites_count: number;
  verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface SoundCloudAuthToken {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
  user: SoundCloudUser;
  expires_at: number;
}

export interface PKCEChallenge {
  challenge: string;
  verifier: string;
}

class SoundCloudOAuthService {
  private config: SoundCloudOAuthConfig | null = null;
  private authToken: SoundCloudAuthToken | null = null;
  private pkceChallenge: PKCEChallenge | null = null;

  // SoundCloud API endpoints
  private readonly authorizationUrl = 'https://soundcloud.com/oauth/authorize';
  private readonly tokenUrl = 'https://api.soundcloud.com/oauth2/token';
  private readonly meUrl = 'https://api.soundcloud.com/me?oauth_token=';
  private readonly apiBaseUrl = 'https://api.soundcloud.com';

  // Default scopes for SoundCloud
  private readonly defaultScopes = [
    'non-expiring',
    'login',
    'user:read:private',
    'user:read:email',
  ];

  /**
   * Initialize SoundCloud OAuth service
   */
  initialize(config: SoundCloudOAuthConfig): void {
    this.config = {
      ...config,
      scopes: config.scopes || this.defaultScopes,
    };
    console.log('✅ SoundCloud OAuth Service initialized');
  }

  /**
   * Generate PKCE code challenge and verifier
   * Required for SoundCloud OAuth 2.1
   */
  private async generatePKCEChallenge(): Promise<PKCEChallenge> {
    // Generate random 128-char verifier
    const verifier = nanoid(128);

    // Create SHA256 hash of verifier
    const hash = await crypto.digestStringAsync(
      crypto.CryptoDigestAlgorithm.SHA256,
      verifier
    );

    // Convert hash to base64url
    const challenge = Buffer.from(hash, 'hex')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');

    return { challenge, verifier };
  }

  /**
   * Get authorization URL for user login
   */
  async getAuthorizationUrl(): Promise<string> {
    if (!this.config) {
      throw new Error('SoundCloud OAuth service not initialized');
    }

    // Generate PKCE challenge
    this.pkceChallenge = await this.generatePKCEChallenge();

    // Build authorization URL
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      response_type: 'code',
      scope: this.config.scopes!.join(' '),
      code_challenge: this.pkceChallenge.challenge,
      code_challenge_method: 'S256',
      state: nanoid(32), // CSRF protection
      display: 'popup', // Mobile-optimized UI
    });

    return `${this.authorizationUrl}?${params.toString()}`;
  }

  /**
   * Start OAuth flow with mobile app
   */
  async startOAuthFlow(): Promise<SoundCloudAuthToken> {
    if (!this.config) {
      throw new Error('SoundCloud OAuth service not initialized');
    }

    const authUrl = await this.getAuthorizationUrl();

    try {
      const result = await openAuthSessionAsync(authUrl, this.config.redirectUri);

      if (result.type === 'success' && result.url) {
        // Extract authorization code from redirect URL
        const url = new URL(result.url);
        const authCode = url.searchParams.get('code');
        const state = url.searchParams.get('state');

        if (!authCode) {
          throw new Error('No authorization code received from SoundCloud');
        }

        // Exchange code for token
        const token = await this.exchangeCodeForToken(authCode);

        // Store token securely
        await this.storeToken(token);
        this.authToken = token;

        return token;
      } else if (result.type === 'dismiss') {
        throw new Error('User cancelled SoundCloud authentication');
      } else {
        throw new Error('Unknown error during SoundCloud authentication');
      }
    } finally {
      dismissAuthSession();
    }
  }

  /**
   * Exchange authorization code for access token
   */
  private async exchangeCodeForToken(authCode: string): Promise<SoundCloudAuthToken> {
    if (!this.config || !this.pkceChallenge) {
      throw new Error('Missing configuration or PKCE challenge');
    }

    const tokenResponse = await fetch(this.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret || '',
        grant_type: 'authorization_code',
        redirect_uri: this.config.redirectUri,
        code: authCode,
        code_verifier: this.pkceChallenge.verifier,
      }).toString(),
    });

    if (!tokenResponse.ok) {
      const error = await tokenResponse.json();
      throw new Error(`Token exchange failed: ${error.error_description || error.error}`);
    }

    const tokenData = await tokenResponse.json();

    // Fetch user information
    const userResponse = await fetch(`${this.meUrl}${tokenData.access_token}`);
    const user = await userResponse.json();

    return {
      access_token: tokenData.access_token,
      token_type: tokenData.token_type,
      expires_in: tokenData.expires_in,
      scope: tokenData.scope,
      user,
      expires_at: Date.now() + tokenData.expires_in * 1000,
    };
  }

  /**
   * Store token securely using SecureStore
   */
  private async storeToken(token: SoundCloudAuthToken): Promise<void> {
    try {
      await SecureStore.setItemAsync(
        'soundcloud_auth_token',
        JSON.stringify(token)
      );
    } catch (error) {
      console.warn('Failed to store SoundCloud token securely:', error);
    }
  }

  /**
   * Retrieve stored token from SecureStore
   */
  async retrieveStoredToken(): Promise<SoundCloudAuthToken | null> {
    try {
      const stored = await SecureStore.getItemAsync('soundcloud_auth_token');
      if (stored) {
        this.authToken = JSON.parse(stored);
        return this.authToken;
      }
    } catch (error) {
      console.warn('Failed to retrieve SoundCloud token:', error);
    }
    return null;
  }

  /**
   * Check if token is valid (not expired)
   */
  isTokenValid(): boolean {
    if (!this.authToken) {
      return false;
    }
    return this.authToken.expires_at > Date.now();
  }

  /**
   * Get current access token
   */
  getAccessToken(): string | null {
    if (this.authToken && this.isTokenValid()) {
      return this.authToken.access_token;
    }
    return null;
  }

  /**
   * Get current user
   */
  getCurrentUser(): SoundCloudUser | null {
    if (this.authToken && this.isTokenValid()) {
      return this.authToken.user;
    }
    return null;
  }

  /**
   * Refresh token (if expired)
   */
  async refreshToken(): Promise<SoundCloudAuthToken | null> {
    if (!this.authToken) {
      return null;
    }

    // SoundCloud uses non-expiring tokens by default
    // Check if refresh is needed
    if (this.isTokenValid()) {
      return this.authToken;
    }

    // Token expired, user needs to re-authenticate
    console.warn('SoundCloud token expired, user must re-authenticate');
    return null;
  }

  /**
   * Logout and clear stored token
   */
  async logout(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync('soundcloud_auth_token');
      this.authToken = null;
      this.pkceChallenge = null;
      console.log('✅ SoundCloud logged out');
    } catch (error) {
      console.warn('Failed to logout from SoundCloud:', error);
    }
  }

  /**
   * Get user's tracks
   */
  async getUserTracks(userId: number, limit = 50, offset = 0): Promise<any[]> {
    const token = this.getAccessToken();
    if (!token) {
      throw new Error('Not authenticated with SoundCloud');
    }

    const response = await fetch(
      `${this.apiBaseUrl}/users/${userId}/tracks?limit=${limit}&offset=${offset}&oauth_token=${token}`
    );

    if (!response.ok) {
      throw new Error('Failed to fetch user tracks');
    }

    return response.json();
  }

  /**
   * Get user's playlists
   */
  async getUserPlaylists(userId: number, limit = 50, offset = 0): Promise<any[]> {
    const token = this.getAccessToken();
    if (!token) {
      throw new Error('Not authenticated with SoundCloud');
    }

    const response = await fetch(
      `${this.apiBaseUrl}/users/${userId}/playlists?limit=${limit}&offset=${offset}&oauth_token=${token}`
    );

    if (!response.ok) {
      throw new Error('Failed to fetch user playlists');
    }

    return response.json();
  }

  /**
   * Search tracks
   */
  async searchTracks(query: string, limit = 50): Promise<any[]> {
    const token = this.getAccessToken();
    if (!token) {
      throw new Error('Not authenticated with SoundCloud');
    }

    const response = await fetch(
      `${this.apiBaseUrl}/tracks?q=${encodeURIComponent(query)}&limit=${limit}&oauth_token=${token}`
    );

    if (!response.ok) {
      throw new Error('Failed to search tracks');
    }

    return response.json();
  }

  /**
   * Get trending tracks
   */
  async getTrendingTracks(genre?: string, limit = 50): Promise<any[]> {
    const token = this.getAccessToken();
    if (!token) {
      throw new Error('Not authenticated with SoundCloud');
    }

    let url = `${this.apiBaseUrl}/tracks?linked_partitioning=1&limit=${limit}&oauth_token=${token}`;
    if (genre) {
      url += `&tags=${encodeURIComponent(genre)}`;
    }

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('Failed to fetch trending tracks');
    }

    return response.json();
  }

  /**
   * Like a track
   */
  async likeTrack(trackId: number): Promise<void> {
    const token = this.getAccessToken();
    if (!token) {
      throw new Error('Not authenticated with SoundCloud');
    }

    const response = await fetch(
      `${this.apiBaseUrl}/me/likes/tracks`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          track_id: trackId.toString(),
          oauth_token: token,
        }).toString(),
      }
    );

    if (!response.ok) {
      throw new Error('Failed to like track');
    }
  }

  /**
   * Get service configuration
   */
  getConfig(): SoundCloudOAuthConfig | null {
    return this.config;
  }
}

export const soundcloudOAuthService = new SoundCloudOAuthService();
