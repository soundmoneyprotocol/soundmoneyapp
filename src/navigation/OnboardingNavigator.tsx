import React, { useState } from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { SignUpScreen } from '../screens/SignUpScreen';
import { SignInScreen } from '../screens/SignInScreen';
import { useAuth } from '../context/AuthContext';
import { Alert } from 'react-native';

export type OnboardingStackParamList = {
  Welcome: undefined;
  SignUp: undefined;
  SignIn: undefined;
};

const Stack = createStackNavigator<OnboardingStackParamList>();

export const OnboardingNavigator: React.FC = () => {
  const { signIn, signUp } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<'welcome' | 'signup' | 'signin'>('welcome');

  const handleSignUp = async (method: string, data?: any) => {
    try {
      await signUp(method, data);
    } catch (error: any) {
      Alert.alert('Sign Up Failed', error.message || 'Failed to create account');
    }
  };

  const handleSignIn = async (method: string, data?: any) => {
    try {
      await signIn(method, data);
    } catch (error: any) {
      Alert.alert('Sign In Failed', error.message || 'Failed to sign in');
    }
  };

  const handleForgotPassword = () => {
    Alert.alert(
      'Forgot Password',
      'Password reset functionality will be implemented soon.',
      [{ text: 'OK' }]
    );
  };

  return (
    <Stack.Navigator
      initialRouteName="Welcome"
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: 'transparent' },
        cardStyleInterpolator: ({ current }) => ({
          cardStyle: {
            opacity: current.progress,
          },
        }),
      }}
    >
      <Stack.Screen name="Welcome">
        {(props) => (
          <WelcomeScreen
            {...props}
            onGetStarted={() => props.navigation.navigate('SignUp')}
          />
        )}
      </Stack.Screen>

      <Stack.Screen name="SignUp">
        {(props) => (
          <SignUpScreen
            {...props}
            onSignUp={handleSignUp}
            onSignIn={() => props.navigation.navigate('SignIn')}
            onBack={() => props.navigation.goBack()}
          />
        )}
      </Stack.Screen>

      <Stack.Screen name="SignIn">
        {(props) => (
          <SignInScreen
            {...props}
            onSignIn={handleSignIn}
            onSignUp={() => props.navigation.navigate('SignUp')}
            onForgotPassword={handleForgotPassword}
            onBack={() => props.navigation.goBack()}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
};