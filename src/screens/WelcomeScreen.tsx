import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Dimensions,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography } from '../theme/colors';
import { Button } from '../components/Button';

const { width, height } = Dimensions.get('window');

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onGetStarted }) => {
  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[colors.brand.primary, colors.brand.secondary]}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>SoundMoney</Text>
            <Text style={styles.subtitle}>
              Turn your music passion into profit
            </Text>
          </View>

          <View style={styles.illustration}>
            <Text style={styles.musicIcon}>🎵</Text>
            <Text style={styles.moneyIcon}>💰</Text>
          </View>

          <View style={styles.features}>
            <FeatureItem
              icon="📊"
              title="Analytics"
              description="Track your music performance"
            />
            <FeatureItem
              icon="👥"
              title="Audience"
              description="Connect with your fans"
            />
            <FeatureItem
              icon="🏦"
              title="Vault"
              description="Secure your earnings"
            />
          </View>

          <View style={styles.actions}>
            <Button
              title="Get Started"
              onPress={onGetStarted}
              style={styles.getStartedButton}
              textStyle={styles.getStartedButtonText}
            />
            <Text style={styles.termsText}>
              By continuing, you agree to our Terms of Service and Privacy Policy
            </Text>
          </View>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
};

interface FeatureItemProps {
  icon: string;
  title: string;
  description: string;
}

const FeatureItem: React.FC<FeatureItemProps> = ({ icon, title, description }) => {
  return (
    <View style={styles.featureItem}>
      <Text style={styles.featureIcon}>{icon}</Text>
      <View style={styles.featureContent}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDescription}>{description}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 40,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    marginTop: 40,
  },
  title: {
    ...typography.heading,
    fontSize: 32,
    fontWeight: '700',
    color: colors.text.inverse,
    marginBottom: 8,
  },
  subtitle: {
    ...typography.body,
    fontSize: 18,
    color: colors.text.inverse,
    textAlign: 'center',
    opacity: 0.9,
  },
  illustration: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginVertical: 40,
  },
  musicIcon: {
    fontSize: 80,
    marginRight: 20,
  },
  moneyIcon: {
    fontSize: 80,
    marginLeft: 20,
  },
  features: {
    gap: 20,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 16,
    borderRadius: 12,
    backdropFilter: 'blur(10px)',
  },
  featureIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    ...typography.subheading,
    color: colors.text.inverse,
    fontWeight: '600',
    marginBottom: 4,
  },
  featureDescription: {
    ...typography.body,
    color: colors.text.inverse,
    opacity: 0.8,
  },
  actions: {
    alignItems: 'center',
    gap: 16,
  },
  getStartedButton: {
    backgroundColor: colors.text.inverse,
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 12,
    width: '100%',
  },
  getStartedButtonText: {
    color: colors.brand.primary,
    fontWeight: '600',
    fontSize: 18,
  },
  termsText: {
    ...typography.small,
    color: colors.text.inverse,
    textAlign: 'center',
    opacity: 0.7,
    paddingHorizontal: 20,
  },
});