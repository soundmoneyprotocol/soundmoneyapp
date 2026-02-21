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

interface SignInScreenProps {
  onSignIn: (method: string, data?: any) => void;
  onSignUp: () => void;
  onForgotPassword: () => void;
  onBack: () => void;
}

export const SignInScreen: React.FC<SignInScreenProps> = ({
  onSignIn,
  onSignUp,
  onForgotPassword,
  onBack,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleEmailSignIn = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setIsLoading(true);
    try {
      await onSignIn('email', { email, password });
    } catch (error) {
      Alert.alert('Error', 'Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialSignIn = async (provider: string) => {
    setIsLoading(true);
    try {
      await onSignIn(provider);
    } catch (error) {
      Alert.alert('Error', `Failed to sign in with ${provider}`);
    } finally {
      setIsLoading(false);
    }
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
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>
                Sign in to your SoundMoney account
              </Text>
            </View>

            <View style={styles.socialButtons}>
              <Pressable
                onPress={() => handleSocialSignIn('audius')}
                disabled={isLoading}
                style={({ pressed }) => [
                  styles.audiusButton,
                  pressed && styles.audiusButtonPressed,
                  isLoading && styles.disabledButton,
                ]}
              >
                <Text style={styles.audiusButtonText}>🎵 Continue with Audius</Text>
              </Pressable>

              <SocialButton
                icon="🎵"
                title="Continue with Spotify"
                onPress={() => handleSocialSignIn('spotify')}
                disabled={isLoading}
                style={styles.spotifyButton}
              />
              <SocialButton
                icon="🍎"
                title="Continue with Apple"
                onPress={() => handleSocialSignIn('apple')}
                disabled={isLoading}
                style={styles.appleButton}
              />
              <SocialButton
                icon="📧"
                title="Continue with Google"
                onPress={() => handleSocialSignIn('google')}
                disabled={isLoading}
                style={styles.googleButton}
              />
              <SocialButton
                icon="🔊"
                title="Continue with SoundCloud"
                onPress={() => handleSocialSignIn('soundcloud')}
                disabled={isLoading}
                style={styles.soundcloudButton}
              />
              <SocialButton
                icon="🎬"
                title="Continue with TikTok"
                onPress={() => handleSocialSignIn('tiktok')}
                disabled={isLoading}
                style={styles.tiktokButton}
              />
              <SocialButton
                icon="🐦"
                title="Continue with Twitter"
                onPress={() => handleSocialSignIn('twitter')}
                disabled={isLoading}
                style={styles.twitterButton}
              />
              <SocialButton
                icon="📷"
                title="Continue with Instagram"
                onPress={() => handleSocialSignIn('instagram')}
                disabled={isLoading}
                style={styles.instagramButton}
              />
            </View>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.form}>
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
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your password"
                  placeholderTextColor={colors.text.secondary}
                  secureTextEntry
                />
              </View>

              <TouchableOpacity onPress={onForgotPassword}>
                <Text style={styles.forgotPassword}>Forgot Password?</Text>
              </TouchableOpacity>

              <Button
                title={isLoading ? "Signing In..." : "Sign In"}
                onPress={handleEmailSignIn}
                disabled={isLoading}
                style={styles.signInButton}
              />
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Don't have an account?{' '}
                <Text style={styles.signUpLink} onPress={onSignUp}>
                  Sign Up
                </Text>
              </Text>
            </View>
          </View>
        </ScrollView>
      </LinearGradient>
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
  // Audius Button Styles - Same size as other social buttons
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
    fontFamily: 'Helvetica, Arial, sans-serif',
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
  spotifyButton: {
    backgroundColor: '#1DB954',
    borderColor: '#1DB954',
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
  forgotPassword: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '600',
    textAlign: 'right',
  },
  signInButton: {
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
  signUpLink: {
    color: colors.brand.accent,
    fontWeight: '600',
  },
});
