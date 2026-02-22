import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography } from '../theme/colors';
import { Button } from '../components/Button';
import { AudiusOAuthModal } from '../components/AudiusOAuthModal';
import { useAudiusOAuth } from '../hooks/useAudiusOAuth';
import { useSpotifyOAuth } from '../hooks/useSpotifyOAuth';

interface SignUpScreenProps {
  onSignUp: (method: string, data?: any) => void;
  onSignIn: () => void;
  onBack: () => void;
}

export const SignUpScreen: React.FC<SignUpScreenProps> = ({
  onSignUp,
  onSignIn,
  onBack,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { isOAuthModalVisible: isAudiusModalVisible, oauthUrl: audiusUrl, showOAuthModal: showAudiusModal, hideOAuthModal: hideAudiusModal, handleTokenReceived: handleAudiusToken } = useAudiusOAuth();
  const { isOAuthModalVisible: isSpotifyModalVisible, oauthUrl: spotifyUrl, showOAuthModal: showSpotifyModal, hideOAuthModal: hideSpotifyModal, handleTokenReceived: handleSpotifyToken } = useSpotifyOAuth();

  const handleEmailSignUp = async () => {
    if (!name || !email || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    setIsLoading(true);
    try {
      await onSignUp('email', { name, email, password });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create account';
      Alert.alert('Error', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialSignUp = async (provider: string) => {
    if (provider === 'audius') {
      showAudiusModal();
      return;
    }

    if (provider === 'spotify') {
      showSpotifyModal();
      return;
    }

    setIsLoading(true);
    try {
      await onSignUp(provider);
    } catch (error) {
      Alert.alert('Error', `Failed to sign up with ${provider}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAudiusOAuthToken = (token: string) => {
    console.log('✅ Audius OAuth token received');
    // Pass token directly to onSignUp - don't call handleAudiusToken separately
    // The modal will close and handleTokenReceived will be called, which resolves the token
    // But we also need to pass the token to onSignUp for direct processing
    handleAudiusToken(token);
    onSignUp('audius', { token });
  };

  const handleSpotifyOAuthToken = (token: string) => {
    console.log('✅ Spotify OAuth token received');
    // Pass token directly to onSignUp
    handleSpotifyToken(token);
    onSignUp('spotify', { token });
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[colors.background.primary, colors.background.secondary]}
        style={styles.gradient}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
            <TouchableOpacity onPress={onBack} style={styles.backButton}>
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>

            <View style={styles.header}>
              <Text style={styles.title}>Create Account</Text>
              <Text style={styles.subtitle}>
                Join SoundMoney and start monetizing your music
              </Text>
            </View>

            <View style={styles.socialButtons}>
              <Pressable
                onPress={() => handleSocialSignUp('audius')}
                disabled={isLoading}
                style={({ pressed }) => [
                  styles.audiusButton,
                  pressed && styles.audiusButtonPressed,
                  isLoading && styles.disabledButton,
                ]}
              >
                <Text style={styles.audiusButtonText}>🎵 Continue with Audius</Text>
              </Pressable>

              <Pressable
                onPress={() => handleSocialSignUp('spotify')}
                disabled={isLoading}
                style={({ pressed }) => [
                  styles.spotifyButton,
                  pressed && styles.spotifyButtonPressed,
                  isLoading && styles.disabledButton,
                ]}
              >
                <Text style={styles.spotifyButtonText}>🎵 Continue with Spotify</Text>
              </Pressable>

              <SocialButton
                icon="🔊"
                title="Continue with SoundCloud"
                onPress={() => handleSocialSignUp('soundcloud')}
                disabled={isLoading}
                style={styles.soundcloudButton}
              />

              {/* Commented out - Coming soon */}
              {/*
              <SocialButton
                icon="🍎"
                title="Continue with Apple"
                onPress={() => handleSocialSignUp('apple')}
                disabled={isLoading}
                style={styles.appleButton}
              />
              <SocialButton
                icon="📧"
                title="Continue with Google"
                onPress={() => handleSocialSignUp('google')}
                disabled={isLoading}
                style={styles.googleButton}
              />
              <SocialButton
                icon="🎬"
                title="Continue with TikTok"
                onPress={() => handleSocialSignUp('tiktok')}
                disabled={isLoading}
                style={styles.tiktokButton}
              />
              <SocialButton
                icon="🐦"
                title="Continue with Twitter"
                onPress={() => handleSocialSignUp('twitter')}
                disabled={isLoading}
                style={styles.twitterButton}
              />
              <SocialButton
                icon="📷"
                title="Continue with Instagram"
                onPress={() => handleSocialSignUp('instagram')}
                disabled={isLoading}
                style={styles.instagramButton}
              />
              */}
            </View>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your full name"
                  placeholderTextColor={colors.text.secondary}
                  autoCapitalize="words"
                  editable={!isLoading}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter your email"
                  placeholderTextColor={colors.text.secondary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Create a password (min 6 characters)"
                  placeholderTextColor={colors.text.secondary}
                  secureTextEntry
                  editable={!isLoading}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirm Password</Text>
                <TextInput
                  style={styles.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Confirm your password"
                  placeholderTextColor={colors.text.secondary}
                  secureTextEntry
                  editable={!isLoading}
                />
              </View>

              <Button
                title={isLoading ? "Creating Account..." : "Create Account"}
                onPress={handleEmailSignUp}
                disabled={isLoading}
                style={styles.signUpButton}
              />
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Already have an account?{' '}
                <Text style={styles.signInLink} onPress={onSignIn}>
                  Sign In
                </Text>
              </Text>
            </View>
          </View>
        </ScrollView>
      </LinearGradient>

      {audiusUrl && (
        <AudiusOAuthModal
          visible={isAudiusModalVisible}
          authUrl={audiusUrl}
          onTokenReceived={handleAudiusOAuthToken}
          onCancel={hideAudiusModal}
        />
      )}

      {spotifyUrl && (
        <AudiusOAuthModal
          visible={isSpotifyModalVisible}
          authUrl={spotifyUrl}
          onTokenReceived={handleSpotifyOAuthToken}
          onCancel={hideSpotifyModal}
        />
      )}
    </SafeAreaView>
  );
};

interface SocialButtonProps {
  icon: string;
  title: string;
  onPress: () => void;
  disabled?: boolean;
  style?: any;
}

const SocialButton: React.FC<SocialButtonProps> = ({
  icon,
  title,
  onPress,
  disabled,
  style,
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={[styles.socialButton, style, disabled && styles.disabledButton]}
    >
      <Text style={styles.socialIcon}>{icon}</Text>
      <Text style={styles.socialButtonText}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
  },
  backButton: {
    alignSelf: 'flex-start',
    padding: 8,
  },
  backButtonText: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '600',
  },
  header: {
    alignItems: 'center',
    marginVertical: 32,
  },
  title: {
    ...typography.heading,
    fontSize: 28,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 8,
  },
  subtitle: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  socialButtons: {
    gap: 12,
    marginBottom: 32,
  },
  audiusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#cc0fe0',
    padding: 16,
    borderRadius: 12,
    borderWidth: 0,
  },
  audiusButtonPressed: {
    backgroundColor: '#a30cb3',
  },
  audiusButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16,
    textAlign: 'center',
  },
  spotifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1DB954',
    padding: 16,
    borderRadius: 12,
    borderWidth: 0,
  },
  spotifyButtonPressed: {
    backgroundColor: '#1aa34a',
  },
  spotifyButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16,
    textAlign: 'center',
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  socialIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  socialButtonText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  appleButton: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  googleButton: {
    backgroundColor: '#4285F4',
    borderColor: '#4285F4',
  },
  soundcloudButton: {
    backgroundColor: '#FF5500',
    borderColor: '#FF5500',
  },
  tiktokButton: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  twitterButton: {
    backgroundColor: '#1DA1F2',
    borderColor: '#1DA1F2',
  },
  instagramButton: {
    backgroundColor: '#E4405F',
    borderColor: '#E4405F',
  },
  disabledButton: {
    opacity: 0.6,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border.primary,
  },
  dividerText: {
    ...typography.body,
    color: colors.text.secondary,
    paddingHorizontal: 16,
  },
  form: {
    gap: 16,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  input: {
    ...typography.body,
    backgroundColor: colors.background.card,
    color: colors.text.primary,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  signUpButton: {
    marginTop: 8,
    backgroundColor: colors.brand.accent,
    paddingVertical: 16,
    borderRadius: 12,
  },
  footer: {
    alignItems: 'center',
    marginTop: 32,
  },
  footerText: {
    ...typography.body,
    color: colors.text.secondary,
  },
  signInLink: {
    color: colors.brand.accent,
    fontWeight: '600',
  },
});
