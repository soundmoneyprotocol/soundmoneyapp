import React from 'react';
import { Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { colors, typography } from '../theme/colors';
import { HomeScreen } from '../screens/HomeScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { AudienceScreen } from '../screens/AudienceScreen';
import { VaultScreen } from '../screens/VaultScreen';

const Tab = createBottomTabNavigator();

export const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: colors.background.card,
            borderTopColor: colors.border.primary,
            paddingBottom: 8,
            paddingTop: 8,
            height: 70,
          },
          tabBarActiveTintColor: colors.brand.accent,
          tabBarInactiveTintColor: colors.text.secondary,
          tabBarLabelStyle: {
            ...typography.small,
            fontWeight: '600',
          },
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <TabIcon emoji="🏠" color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <TabIcon emoji="📊" color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Audience"
          component={AudienceScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <TabIcon emoji="👥" color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Vault"
          component={VaultScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <TabIcon emoji="🏦" color={color} />
            ),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

interface TabIconProps {
  emoji: string;
  color: string;
}

const TabIcon: React.FC<TabIconProps> = ({ emoji, color }) => {
  return (
    <Text style={{ fontSize: 24, opacity: color === colors.brand.accent ? 1 : 0.6 }}>
      {emoji}
    </Text>
  );
};
