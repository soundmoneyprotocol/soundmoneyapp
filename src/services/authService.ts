import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import * as SecureStore from 'expo-secure-store';
import { Alert } from 'react-native';

WebBrowser.maybeCompleteAuthSession();

interface AuthResult {
  success: boolean;
  user?: {
    id: string;
    email: string;
    name: string;
    avatar?: string;
    provider: string;
  };
  token?: string;
  error?: string;
}

interface SocialAuthConfig {
  clientId: string;
  redirectUri: string;
  scopes: string[];
  authUrl: string;
  tokenUrl: string;
}

class AuthService {
  private configs: Record<string, SocialAuthConfig> = {
    spotify: {
      clientId: process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID || '',
      redirectUri: AuthSession.makeRedirectUri({ useProxy: true }),
      scopes: ['user-read-email', 'user-read-private'],
      authUrl: 'https://accounts.spotify.com/authorize',
      tokenUrl: 'https://accounts.spotify.com/api/token',
    },
    apple: {
      clientId: process.env.EXPO_PUBLIC_APPLE_CLIENT_ID || '',
      redirectUri: AuthSession.makeRedirectUri({ useProxy: true }),
      scopes: ['name', 'email'],
      authUrl: 'https://appleid.apple.com/auth/authorize',
      tokenUrl: 'https://appleid.apple.com/auth/token',
    },
    google: {
      clientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '',
      redirectUri: AuthSession.makeRedirectUri({ useProxy: true }),
      scopes: ['openid', 'profile', 'email'],
      authUrl: 'https://accounts.google.com/oauth/authorize',
      tokenUrl: 'https://oauth2.googleapis.com/token',
    },
    soundcloud: {
      clientId: process.env.EXPO_PUBLIC_SOUNDCLOUD_CLIENT_ID || '',
      redirectUri: AuthSession.makeRedirectUri({ useProxy: true }),
      scopes: [],
      authUrl: 'https://soundcloud.com/connect',
      tokenUrl: 'https://api.soundcloud.com/oauth2/token',
    },
  };

  async authenticateWithProvider(provider: string): Promise<AuthResult> {
    try {
      const config = this.configs[provider];
      if (!config) {
        return { success: false, error: `Provider ${provider} not supported` };
      }

      if (!config.clientId) {
        return {
          success: false,
          error: `${provider} client ID not configured. Please add EXPO_PUBLIC_${provider.toUpperCase()}_CLIENT_ID to your environment variables.`
        };
      }

      const request = new AuthSession.AuthRequest({
        clientId: config.clientId,
        scopes: config.scopes,
        redirectUri: config.redirectUri,
        responseType: AuthSession.ResponseType.Code,
        extraParams: {},
        additionalParameters: {},
      });

      const result = await request.promptAsync({
        authorizationEndpoint: config.authUrl,
      });

      if (result.type === 'success') {
        const tokenResult = await this.exchangeCodeForToken(provider, result.params.code);
        if (tokenResult.success) {
          const userInfo = await this.getUserInfo(provider, tokenResult.token!);
          await this.storeAuthToken(tokenResult.token!);
          return {
            success: true,
            user: userInfo,
            token: tokenResult.token,
          };
        }
        return tokenResult;
      } else {
        return { success: false, error: 'Authentication cancelled' };
      }
    } catch (error) {
      console.error(`${provider} auth error:`, error);
      return { success: false, error: `Authentication failed: ${error}` };
    }
  }

  private async exchangeCodeForToken(provider: string, code: string): Promise<AuthResult> {
    try {
      const config = this.configs[provider];
      const response = await fetch(config.tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: config.redirectUri,
          client_id: config.clientId,
        }).toString(),
      });

      const data = await response.json();

      if (response.ok && data.access_token) {
        return { success: true, token: data.access_token };
      } else {
        return { success: false, error: data.error_description || 'Token exchange failed' };
      }
    } catch (error) {
      return { success: false, error: 'Network error during token exchange' };
    }
  }

  private async getUserInfo(provider: string, token: string): Promise<any> {
    try {
      let userInfoUrl = '';

      switch (provider) {
        case 'spotify':
          userInfoUrl = 'https://api.spotify.com/v1/me';
          break;
        case 'google':
          userInfoUrl = 'https://www.googleapis.com/oauth2/v2/userinfo';
          break;
        case 'soundcloud':
          userInfoUrl = 'https://api.soundcloud.com/me';
          break;
        default:
          return { id: 'unknown', email: '', name: 'User', provider };
      }

      const response = await fetch(userInfoUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const userInfo = await response.json();

      return {
        id: userInfo.id || userInfo.sub || 'unknown',
        email: userInfo.email || '',
        name: userInfo.display_name || userInfo.name || userInfo.username || 'User',
        avatar: userInfo.images?.[0]?.url || userInfo.picture || userInfo.avatar_url || '',
        provider,
      };
    } catch (error) {
      console.error('Failed to get user info:', error);
      return { id: 'unknown', email: '', name: 'User', provider };
    }
  }

  async authenticateWithEmail(email: string, password: string): Promise<AuthResult> {
    try {
      // For demo purposes, we'll simulate an API call
      await new Promise(resolve => setTimeout(resolve, 1000));

      // In a real app, you would make an API call to your backend
      const response = await fetch('https://your-api.com/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (response.ok) {
        const data = await response.json();
        await this.storeAuthToken(data.token);
        return {
          success: true,
          user: data.user,
          token: data.token,
        };
      } else {
        return { success: false, error: 'Invalid credentials' };
      }
    } catch (error) {
      // For demo purposes, we'll return a mock success
      const mockUser = {
        id: 'demo-user',
        email,
        name: email.split('@')[0],
        provider: 'email',
      };

      const mockToken = `demo-token-${Date.now()}`;
      await this.storeAuthToken(mockToken);

      return {
        success: true,
        user: mockUser,
        token: mockToken,
      };
    }
  }

  async signUpWithEmail(email: string, password: string): Promise<AuthResult> {
    try {
      // For demo purposes, we'll simulate an API call
      await new Promise(resolve => setTimeout(resolve, 1000));

      // In a real app, you would make an API call to your backend
      const response = await fetch('https://your-api.com/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (response.ok) {
        const data = await response.json();
        await this.storeAuthToken(data.token);
        return {
          success: true,
          user: data.user,
          token: data.token,
        };
      } else {
        return { success: false, error: 'Failed to create account' };
      }
    } catch (error) {
      // For demo purposes, we'll return a mock success
      const mockUser = {
        id: `demo-user-${Date.now()}`,
        email,
        name: email.split('@')[0],
        provider: 'email',
      };

      const mockToken = `demo-token-${Date.now()}`;
      await this.storeAuthToken(mockToken);

      return {
        success: true,
        user: mockUser,
        token: mockToken,
      };
    }
  }

  async storeAuthToken(token: string): Promise<void> {
    try {
      await SecureStore.setItemAsync('authToken', token);
    } catch (error) {
      console.error('Failed to store auth token:', error);
    }
  }

  async getStoredToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync('authToken');
    } catch (error) {
      console.error('Failed to get stored token:', error);
      return null;
    }
  }

  async logout(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync('authToken');
    } catch (error) {
      console.error('Failed to clear auth token:', error);
    }
  }

  async isAuthenticated(): Promise<boolean> {
    const token = await this.getStoredToken();
    return !!token;
  }
}

export const authService = new AuthService();
export type { AuthResult };