import { useState, useCallback } from 'react';
import { spotifyOAuthService } from '../services/spotifyOAuthService';

export interface UseSpotifyOAuthReturn {
  isOAuthModalVisible: boolean;
  oauthUrl: string | null;
  showOAuthModal: () => void;
  hideOAuthModal: () => void;
  handleTokenReceived: (token: string) => void;
}

export const useSpotifyOAuth = (): UseSpotifyOAuthReturn => {
  const [isOAuthModalVisible, setIsOAuthModalVisible] = useState(false);
  const [oauthUrl, setOAuthUrl] = useState<string | null>(null);

  const showOAuthModal = useCallback(() => {
    try {
      const url = spotifyOAuthService.getOAuthUrl('soundmoneyapp://auth/spotify');
      console.log('🎵 Spotify OAuth URL generated:');
      console.log(`   Full URL: ${url}`);
      setOAuthUrl(url);
      setIsOAuthModalVisible(true);
      console.log('🔓 Opening Spotify OAuth modal...');
    } catch (error) {
      console.error('Failed to get OAuth URL:', error);
    }
  }, []);

  const hideOAuthModal = useCallback(() => {
    setIsOAuthModalVisible(false);
    setOAuthUrl(null);
    spotifyOAuthService.rejectToken(new Error('User cancelled OAuth'));
  }, []);

  const handleTokenReceived = useCallback((token: string) => {
    console.log('✅ Token received in hook');
    hideOAuthModal();
    spotifyOAuthService.resolveToken(token);
  }, [hideOAuthModal]);

  return {
    isOAuthModalVisible,
    oauthUrl,
    showOAuthModal,
    hideOAuthModal,
    handleTokenReceived,
  };
};
