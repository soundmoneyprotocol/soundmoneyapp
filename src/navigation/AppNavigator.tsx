import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { colors, typography } from '../theme/colors';
import { SubscribeScreen } from '../screens/SubscribeScreen';
import { NewCoinScreen } from '../screens/NewCoinScreen';
import { SupportScreen } from '../screens/SupportScreen';
import { MoreScreen } from '../screens/MoreScreen';
import { DarkProfileScreen } from '../screens/DarkProfileScreen';
import { MusicGenresScreen } from '../screens/MusicGenresScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const AccountStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AccountMain" component={MoreScreen} />
      <Stack.Screen name="DarkProfile" component={DarkProfileScreen} />
      <Stack.Screen name="MusicGenres" component={MusicGenresScreen} />
    </Stack.Navigator>
  );
};

export const AppNavigator = () => {
  return (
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
          name="Subscribe"
          component={SubscribeScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <TabIcon emoji="⭐" color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Coins"
          component={NewCoinScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <TabIcon emoji="🪙" color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Support"
          component={SupportScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <TabIcon emoji="🛟" color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Account"
          component={AccountStack}
          options={{
            tabBarIcon: ({ color }) => (
              <TabIcon emoji="👤" color={color} />
            ),
          }}
        />
      </Tab.Navigator>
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
