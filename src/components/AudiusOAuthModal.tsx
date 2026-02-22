import React, { useRef, useEffect } from 'react';
import {
  View,
  Modal,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Text,
  ActivityIndicator,
} from 'react-native';
import { WebView, WebViewMessageEvent, WebViewNavigation } from 'react-native-webview';
import { colors } from '../theme/colors';

interface AudiusOAuthModalProps {
  visible: boolean;
  authUrl: string;
  onTokenReceived: (token: string) => void;
  onCancel: () => void;
}

export const AudiusOAuthModal: React.FC<AudiusOAuthModalProps> = ({
  visible,
  authUrl,
  onTokenReceived,
  onCancel,
}) => {
  const webViewRef = useRef<WebView>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadedUrl, setLoadedUrl] = React.useState('');
  const tokenReceivedRef = useRef(false);

  // Inject script to capture postMessage and URL hash
  const injectedJavaScript = `
    (function() {
      console.log('📜 Injected script loaded');

      // Try to extract token from URL hash
      function checkTokenInHash() {
        const hash = window.location.hash.substring(1);
        if (hash) {
          const params = new URLSearchParams(hash);
          const token = params.get('token');
          if (token) {
            console.log('✅ Token found in URL hash');
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'AUTH_SUCCESS',
              token: token,
              source: 'url_hash'
            }));
            return true;
          }
        }
        return false;
      }

      // Check immediately
      checkTokenInHash();

      // Also listen for postMessage from backend
      window.addEventListener('message', function(event) {
        console.log('📨 Message event:', event.data);
        if (event.data && event.data.type === 'AUTH_SUCCESS' && event.data.token) {
          console.log('✅ Posting AUTH_SUCCESS to React Native');
          window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
        }
      });
    })();
    true;
  `;

  const handleWebViewMessage = (event: WebViewMessageEvent) => {
    try {
      const messageData = event.nativeEvent.data;
      console.log('📱 WebView message received:', messageData);

      const data = typeof messageData === 'string' ? JSON.parse(messageData) : messageData;

      if (data.type === 'AUTH_SUCCESS' && data.token) {
        console.log('✅ OAuth token received:', data.source || 'postMessage');
        if (!tokenReceivedRef.current) {
          tokenReceivedRef.current = true;
          onTokenReceived(data.token);
        }
      } else if (data.type === 'AUTH_ERROR') {
        console.error('❌ OAuth error:', data.description);
        onCancel();
      }
    } catch (error) {
      console.error('Error parsing WebView message:', error);
    }
  };

  const handleNavigationStateChange = (navState: WebViewNavigation) => {
    console.log('🔗 WebView navigation:');
    console.log(`   URL: ${navState.url.substring(0, 100)}...`);
    setLoadedUrl(navState.url);

    // Check if token is in the URL hash
    if (navState.url.includes('#') && navState.url.includes('token=')) {
      console.log('🎯 Token found in URL');
      const hashStart = navState.url.indexOf('#');
      const hash = navState.url.substring(hashStart + 1);
      const params = new URLSearchParams(hash);
      const token = params.get('token');

      if (token && !tokenReceivedRef.current) {
        console.log('✅ Extracting token from URL hash');
        tokenReceivedRef.current = true;
        onTokenReceived(token);
      }
    }
  };

  useEffect(() => {
    console.log('🎵 AudiusOAuthModal opened');
    console.log(`   Auth URL: ${authUrl.substring(0, 100)}...`);
    tokenReceivedRef.current = false;
    return () => {
      console.log('🎵 AudiusOAuthModal closed');
    };
  }, [authUrl]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onCancel}
      presentationStyle="fullScreen"
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>OAuth Authentication</Text>
          <TouchableOpacity onPress={onCancel} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.brand.accent} />
            <Text style={styles.loadingText}>Loading authentication...</Text>
            {loadedUrl && (
              <Text style={styles.debugText}>
                {loadedUrl.substring(0, 50)}...
              </Text>
            )}
          </View>
        )}

        <WebView
          ref={webViewRef}
          source={{ uri: authUrl }}
          style={[styles.webview, !isLoading && { display: 'flex' }]}
          injectedJavaScript={injectedJavaScript}
          onMessage={handleWebViewMessage}
          onNavigationStateChange={handleNavigationStateChange}
          onLoadStart={() => {
            console.log('🌐 WebView loading started');
            setIsLoading(true);
          }}
          onLoadEnd={() => {
            console.log('🌐 WebView loading completed');
            setIsLoading(false);
          }}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.error('❌ WebView error:', nativeEvent);
          }}
          onHttpError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.error('❌ WebView HTTP error:', nativeEvent);
          }}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          scalesPageToFit={true}
          mixedContentMode="always"
          useWebKit={true}
          mediaPlaybackRequiresUserAction={false}
          allowsInlineMediaPlayback={true}
          sharedCookiesEnabled={true}
          thirdPartyCookiesEnabled={true}
        />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
    backgroundColor: colors.background.primary,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  closeButton: {
    padding: 8,
  },
  closeButtonText: {
    fontSize: 24,
    color: colors.text.primary,
  },
  webview: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
    zIndex: 999,
    paddingHorizontal: 16,
  },
  loadingText: {
    marginTop: 12,
    color: colors.text.secondary,
    fontSize: 14,
  },
  debugText: {
    marginTop: 8,
    color: colors.text.secondary,
    fontSize: 11,
    textAlign: 'center',
  },
});
