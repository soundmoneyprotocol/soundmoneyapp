import { useState, useCallback } from 'react';
import { audiusAuthService } from '../services/audiusAuthService';

export interface UseAudiusOAuthReturn {
  isOAuthModalVisible: boolean;
  oauthUrl: string | null;
  showOAuthModal: () => void;
  hideOAuthModal: () => void;
  handleTokenReceived: (token: string) => void;
}

export const useAudiusOAuth = (): UseAudiusOAuthReturn => {
  const [isOAuthModalVisible, setIsOAuthModalVisible] = useState(false);
  const [oauthUrl, setOAuthUrl] = useState<string | null>(null);

  const showOAuthModal = useCallback(() => {
    try {
      const url = audiusAuthService.getOAuthUrl('soundmoneyapp://auth');
      console.log('🎵 OAuth URL generated:');
      console.log(`   Full URL: ${url}`);
      console.log(`   URL length: ${url.length}`);
      setOAuthUrl(url);
      setIsOAuthModalVisible(true);
      console.log('🔓 Opening Audius OAuth modal...');
    } catch (error) {
      console.error('Failed to get OAuth URL:', error);
    }
  }, []);

  const hideOAuthModal = useCallback(() => {
    setIsOAuthModalVisible(false);
    setOAuthUrl(null);
    audiusAuthService.rejectToken(new Error('User cancelled OAuth'));
  }, []);

  const handleTokenReceived = useCallback((token: string) => {
    console.log('✅ Token received in hook');
    hideOAuthModal();
    audiusAuthService.resolveToken(token);
  }, [hideOAuthModal]);

  return {
    isOAuthModalVisible,
    oauthUrl,
    showOAuthModal,
    hideOAuthModal,
    handleTokenReceived,
  };
};
