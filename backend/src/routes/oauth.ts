/**
 * OAuth Callback Routes
 *
 * Handles OAuth callbacks from Audius, Spotify, and SoundCloud, exchanges authorization codes for tokens,
 * and delivers tokens back to the React Native app via postMessage in WebView
 */

import { Router } from 'express';
import axios from 'axios';
import { asyncHandler, AppError } from '../middleware/errorHandler';

const router = Router();

/**
 * Audius OAuth Callback Handler
 *
 * According to Audius OAuth documentation:
 * https://docs.audius.org/developers/guides/log-in-with-audius/
 *
 * Receives: authorization code and state from Audius
 * Exchanges: code for JWT token
 * Returns: HTML page that posts token back to WebView via postMessage
 */
router.get('/audius/callback', asyncHandler(async (req, res) => {
  const { code, state, error, error_description } = req.query;

  console.log('🎵 Audius OAuth Callback received');
  console.log(`   Code: ${code ? '✓ Present' : '✗ Missing'}`);
  console.log(`   State: ${state ? '✓ Present' : '✗ Missing'}`);

  // Handle OAuth errors from Audius
  if (error) {
    console.error('❌ Audius OAuth Error:', error, error_description);
    return res.send(getErrorHtml(
      error as string,
      error_description as string || 'OAuth authentication failed'
    ));
  }

  // Validate required parameters
  if (!code) {
    console.error('❌ Missing authorization code');
    return res.status(400).send(getErrorHtml(
      'invalid_request',
      'Authorization code not provided'
    ));
  }

  try {
    // Exchange authorization code for JWT token
    // Audius API endpoint for token exchange
    const tokenResponse = await axios.post(
      `${process.env.AUDIUS_AUTH_URL || 'https://audius.co'}/oauth/token`,
      {
        grant_type: 'authorization_code',
        code: code,
        api_key: process.env.EXPO_PUBLIC_AUDIUS_API_KEY,
        api_secret: process.env.EXPO_PUBLIC_AUDIUS_API_SECRET_KEY,
        redirect_uri: process.env.EXPO_PUBLIC_AUDIUS_REDIRECT_URI,
      },
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    const { access_token } = tokenResponse.data;

    if (!access_token) {
      console.error('❌ No access token in Audius response');
      return res.status(500).send(getErrorHtml(
        'server_error',
        'Failed to obtain access token from Audius'
      ));
    }

    console.log('✅ Audius JWT token obtained successfully');

    // Return HTML that posts token back to WebView
    return res.send(getSuccessHtml('audius', access_token));
  } catch (error) {
    console.error('❌ Audius token exchange error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Token exchange failed';
    return res.status(500).send(getErrorHtml(
      'server_error',
      errorMessage
    ));
  }
}));

/**
 * Spotify OAuth Callback Handler
 *
 * According to Spotify Web API documentation:
 * https://developer.spotify.com/documentation/web-api/concepts/authorization
 *
 * Receives: authorization code and state from Spotify
 * Exchanges: code for access token
 * Returns: HTML page that posts token back to WebView via postMessage
 */
router.get('/spotify/callback', asyncHandler(async (req, res) => {
  const { code, state, error } = req.query;

  console.log('🎵 Spotify OAuth Callback received');
  console.log(`   Code: ${code ? '✓ Present' : '✗ Missing'}`);
  console.log(`   State: ${state ? '✓ Present' : '✗ Missing'}`);

  // Handle OAuth errors from Spotify
  if (error) {
    console.error('❌ Spotify OAuth Error:', error);
    return res.send(getErrorHtml(
      error as string,
      'OAuth authentication was denied'
    ));
  }

  // Validate required parameters
  if (!code) {
    console.error('❌ Missing authorization code');
    return res.status(400).send(getErrorHtml(
      'invalid_request',
      'Authorization code not provided'
    ));
  }

  try {
    // Exchange authorization code for access token
    // Spotify token endpoint
    const tokenResponse = await axios.post(
      'https://accounts.spotify.com/api/token',
      new URLSearchParams({
        grant_type: 'authorization_code',
        code: code as string,
        redirect_uri: process.env.EXPO_PUBLIC_SPOTIFY_REDIRECT_URI || '',
        client_id: process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID || '',
        client_secret: process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_SECRET || '',
      }).toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    const { access_token } = tokenResponse.data;

    if (!access_token) {
      console.error('❌ No access token in Spotify response');
      return res.status(500).send(getErrorHtml(
        'server_error',
        'Failed to obtain access token from Spotify'
      ));
    }

    console.log('✅ Spotify access token obtained successfully');

    // Return HTML that posts token back to WebView
    return res.send(getSuccessHtml('spotify', access_token));
  } catch (error) {
    console.error('❌ Spotify token exchange error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Token exchange failed';
    return res.status(500).send(getErrorHtml(
      'server_error',
      errorMessage
    ));
  }
}));

/**
 * SoundCloud OAuth Callback Handler
 *
 * According to SoundCloud OAuth 2.1 documentation:
 * https://developers.soundcloud.com/docs/api/guide
 *
 * Receives: authorization code and state from SoundCloud
 * Exchanges: code + PKCE verifier for access token
 * Returns: HTML page that posts token back to WebView via postMessage
 *
 * Note: SoundCloud requires PKCE (Proof Key for Public Clients)
 * PKCE verifier is stored in session and must be included in token exchange
 */
router.get('/soundcloud/callback', asyncHandler(async (req, res) => {
  const { code, state, error, error_description } = req.query;

  console.log('🎵 SoundCloud OAuth Callback received');
  console.log(`   Code: ${code ? '✓ Present' : '✗ Missing'}`);
  console.log(`   State: ${state ? '✓ Present' : '✗ Missing'}`);

  // Handle OAuth errors from SoundCloud
  if (error) {
    console.error('❌ SoundCloud OAuth Error:', error, error_description);
    return res.send(getErrorHtml(
      error as string,
      error_description as string || 'OAuth authentication failed'
    ));
  }

  // Validate required parameters
  if (!code) {
    console.error('❌ Missing authorization code');
    return res.status(400).send(getErrorHtml(
      'invalid_request',
      'Authorization code not provided'
    ));
  }

  try {
    // Get PKCE verifier from session or request
    // In a real implementation, this would be stored in session during authorization request
    // For now, we'll retrieve it from the request or use a placeholder
    // The mobile app will need to handle PKCE verification
    const codeVerifier = req.query.code_verifier as string || '';

    // Exchange authorization code for access token using PKCE
    // SoundCloud token endpoint
    const tokenResponse = await axios.post(
      'https://api.soundcloud.com/oauth2/token',
      new URLSearchParams({
        client_id: process.env.SOUNDCLOUD_CLIENT_ID || '',
        client_secret: process.env.SOUNDCLOUD_CLIENT_SECRET || '',
        grant_type: 'authorization_code',
        redirect_uri: req.get('origin') ?
          `${req.protocol}://${req.get('host')}/api/oauth/soundcloud/callback` :
          process.env.SOUNDCLOUD_REDIRECT_URI || '',
        code: code as string,
        // PKCE verifier - required by SoundCloud OAuth 2.1
        code_verifier: codeVerifier,
        scope: 'non-expiring login user:read:private',
      }).toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    const { access_token, scope } = tokenResponse.data;

    if (!access_token) {
      console.error('❌ No access token in SoundCloud response');
      return res.status(500).send(getErrorHtml(
        'server_error',
        'Failed to obtain access token from SoundCloud'
      ));
    }

    console.log('✅ SoundCloud access token obtained successfully');
    console.log(`   Scopes: ${scope}`);

    // Return HTML that posts token back to WebView
    return res.send(getSuccessHtml('soundcloud', access_token));
  } catch (error) {
    console.error('❌ SoundCloud token exchange error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Token exchange failed';
    return res.status(500).send(getErrorHtml(
      'server_error',
      errorMessage
    ));
  }
}));

/**
 * Generate success HTML page that posts token to WebView
 *
 * This page is served by the backend after successfully exchanging the OAuth code for a token.
 * It contains JavaScript that IMMEDIATELY posts the token back to the React Native WebView via postMessage.
 * The WebView will then close automatically and navigate to Account/Profiles pages.
 */
function getSuccessHtml(provider: string, token: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${provider.toUpperCase()} Authentication</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
          display: flex;
          justify-content: center;
          align-items: center;
          height: 100vh;
          margin: 0;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        .container {
          text-align: center;
          background: white;
          padding: 40px;
          border-radius: 12px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
          max-width: 300px;
        }
        .spinner {
          border: 4px solid #f3f3f3;
          border-top: 4px solid #667eea;
          border-radius: 50%;
          width: 40px;
          height: 40px;
          animation: spin 1s linear infinite;
          margin: 0 auto 20px;
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        h1 {
          margin: 0 0 10px;
          color: #333;
          font-size: 24px;
        }
        p {
          color: #666;
          margin: 5px 0;
          font-size: 14px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="spinner"></div>
        <h1>Authentication Complete</h1>
        <p>Redirecting to your account...</p>
      </div>
      <script>
        // Post token to WebView IMMEDIATELY (no delay)
        console.log('✅ Posting token to WebView immediately');

        const tokenPayload = {
          type: 'AUTH_SUCCESS',
          provider: '${provider}',
          token: '${token}'
        };

        // For React Native WebView (iOS)
        if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.oauthToken) {
          window.webkit.messageHandlers.oauthToken.postMessage(tokenPayload);
        }

        // For React Native WebView (Android)
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify(tokenPayload));
        }

        // Also try generic postMessage for fallback
        window.parent.postMessage(tokenPayload, '*');

        console.log('✅ Token posted to WebView - WebView will now close');
      </script>
    </body>
    </html>
  `;
}

/**
 * Generate error HTML page
 *
 * This page is served when OAuth fails, informing the user of the error.
 */
function getErrorHtml(error: string, description: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Authentication Error</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
          display: flex;
          justify-content: center;
          align-items: center;
          height: 100vh;
          margin: 0;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        .container {
          text-align: center;
          background: white;
          padding: 40px;
          border-radius: 12px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
          max-width: 400px;
        }
        .error-icon {
          font-size: 60px;
          margin-bottom: 20px;
        }
        h1 {
          margin: 0 0 10px;
          color: #e74c3c;
          font-size: 24px;
        }
        p {
          color: #666;
          margin: 5px 0;
          font-size: 14px;
          line-height: 1.6;
        }
        .error-code {
          background: #f8f9fa;
          padding: 10px;
          border-radius: 6px;
          margin-top: 15px;
          font-family: monospace;
          font-size: 12px;
          color: #666;
          word-break: break-all;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="error-icon">⚠️</div>
        <h1>Authentication Failed</h1>
        <p>${description}</p>
        <div class="error-code">${error}</div>
        <p style="margin-top: 15px; font-size: 12px; color: #999;">
          Please try again or contact support if the problem persists.
        </p>
      </div>
      <script>
        // Notify WebView of error immediately
        const errorPayload = {
          type: 'AUTH_ERROR',
          error: '${error}',
          description: '${description}'
        };

        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify(errorPayload));
        }
        if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.oauthError) {
          window.webkit.messageHandlers.oauthError.postMessage(errorPayload);
        }
      </script>
    </body>
    </html>
  `;
}

export default router;
