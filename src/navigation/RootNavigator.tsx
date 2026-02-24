import React, { useRef, useEffect } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { TorqueProvider } from '../contexts/TorqueContext';
import { TapestryProfileProvider } from '../contexts/TapestryProfileContext';
import { AppNavigator } from './AppNavigator';
import { OnboardingNavigator } from './OnboardingNavigator';
import { colors } from '../theme/colors';

const LoadingScreen: React.FC = () => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color={colors.brand.accent} />
  </View>
);

let navigationRef: NavigationContainerRef<any> | null = null;

export const setNavigationRef = (ref: NavigationContainerRef<any>) => {
  navigationRef = ref;
};

export const isNavigationReady = (): boolean => {
  return navigationRef !== null && navigationRef.isReady?.();
};

export const navigateToAccountAfterAuth = () => {
  if (navigationRef?.isReady?.()) {
    navigationRef.navigate('Account');
  } else {
    console.warn('Navigation not ready yet, scheduling navigation');
    setTimeout(() => {
      if (navigationRef?.isReady?.()) {
        navigationRef.navigate('Account');
      }
    }, 1000);
  }
};

export const navigateToProfilesAfterAuth = () => {
  if (navigationRef?.isReady?.()) {
    navigationRef.navigate('Profiles');
  } else {
    console.warn('Navigation not ready yet, scheduling navigation');
    setTimeout(() => {
      if (navigationRef?.isReady?.()) {
        navigationRef.navigate('Profiles');
      }
    }, 1000);
  }
};

export const navigateToAccountAndProfiles = () => {
  const attemptNavigation = () => {
    if (navigationRef?.isReady?.()) {
      console.log('✅ Navigation ready - navigating to Account');
      navigationRef.navigate('Account');

      // Navigate to Profiles after a short delay
      setTimeout(() => {
        if (navigationRef?.isReady?.()) {
          console.log('✅ Navigating to Profiles');
          navigationRef.navigate('Profiles');
        }
      }, 500);
    } else {
      console.warn('Navigation not ready yet, retrying...');
      setTimeout(attemptNavigation, 500);
    }
  };

  attemptNavigation();
};

const AppContent: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  return isAuthenticated ? <AppNavigator /> : <OnboardingNavigator />;
};

export const RootNavigator: React.FC = () => {
  const navigationRef = useRef<NavigationContainerRef<any>>(null);

  useEffect(() => {
    if (navigationRef.current) {
      setNavigationRef(navigationRef.current);
      console.log('✅ Navigation ref set');
    }
  }, []);

  // Torque configuration
  const torqueConfig = {
    projectId: process.env.EXPO_PUBLIC_TORQUE_PROJECT_ID || 'soundmoney-default',
    apiKey: process.env.EXPO_PUBLIC_TORQUE_API_KEY || 'default-api-key',
    environment: 'mainnet' as const,
  };

  return (
    <AuthProvider>
      <TorqueProvider config={torqueConfig}>
        <TapestryProfileProvider>
          <NavigationContainer
            ref={navigationRef}
            onReady={() => {
              console.log('✅ Navigation ready');
            }}
          >
            <AppContent />
          </NavigationContainer>
        </TapestryProfileProvider>
      </TorqueProvider>
    </AuthProvider>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
  },
});
