import React, { useEffect } from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { useNavigation } from '@react-navigation/native';
import { colors, typography } from '../theme/colors';
import { SubscribeScreen } from '../screens/SubscribeScreen';
import { NewCoinScreen } from '../screens/NewCoinScreen';
import { CoinsMarketScreen } from '../screens/CoinsMarketScreen';
import { ArtistCoinScreen } from '../screens/ArtistCoinScreen';
import { BezyScreen } from '../screens/BezyScreen';
import { SupportScreen } from '../screens/SupportScreen';
import { MoreScreen } from '../screens/MoreScreen';
import { DarkProfileScreen } from '../screens/DarkProfileScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { MusicGenresScreen } from '../screens/MusicGenresScreen';
import { AllGenresScreen } from '../screens/AllGenresScreen';
import { UploadMusicScreen } from '../screens/UploadMusicScreen';
import { DataMonetizationScreen } from '../screens/DataMonetizationScreen';
import { LeaderboardScreen } from '../screens/LeaderboardScreen';
import { AnalyticsScreen } from '../screens/AnalyticsScreen';
import { LiveEventsScreen } from '../screens/LiveEventsScreen';
import { EarnScreen } from '../screens/EarnScreen';
import { CreatorProgramScreen } from '../screens/CreatorProgramScreen';
import { LiveChatScreen } from '../screens/LiveChatScreen';
import { LiveChatInboxScreen } from '../screens/LiveChatInboxScreen';
import { StreamingPaymentsScreen } from '../screens/StreamingPaymentsScreen';
import { FeaturedArtistsScreen } from '../screens/FeaturedArtistsScreen';
import { CommunityScreen } from '../screens/CommunityScreen';
import { ContentCommunityGuidelinesScreen } from '../screens/ContentCommunityGuidelinesScreen';
import { TechnicalSupportScreen } from '../screens/TechnicalSupportScreen';
import { FeedScreen } from '../screens/FeedScreen';
import { PlaylistsScreen } from '../screens/PlaylistsScreen';
import { DownloadsScreen } from '../screens/DownloadsScreen';
import { PlayHistoryScreen } from '../screens/PlayHistoryScreen';
import { PlaylistGovernanceScreen } from '../screens/PlaylistGovernanceScreen';
import { CreatePlaylistProposalScreen } from '../screens/CreatePlaylistProposalScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const AccountStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AccountMain" component={MoreScreen} />
      <Stack.Screen name="DarkProfile" component={DarkProfileScreen} />
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
      <Stack.Screen name="MusicGenres" component={MusicGenresScreen} />
      <Stack.Screen name="AllGenres" component={AllGenresScreen} />
      <Stack.Screen name="UploadMusic" component={UploadMusicScreen} />
      <Stack.Screen name="Analytics" component={AnalyticsScreen} />
      <Stack.Screen name="LiveEvents" component={LiveEventsScreen} />
      <Stack.Screen name="CreatorProgram" component={CreatorProgramScreen} />
      <Stack.Screen name="FeaturedArtists" component={FeaturedArtistsScreen} />
      <Stack.Screen name="Community" component={CommunityScreen} />
      <Stack.Screen name="Feed" component={FeedScreen} />
      <Stack.Screen name="Playlists" component={PlaylistsScreen} />
      <Stack.Screen name="Downloads" component={DownloadsScreen} />
      <Stack.Screen name="PlayHistory" component={PlayHistoryScreen} />
      <Stack.Screen name="DataMonetization" component={DataMonetizationScreen} />
      <Stack.Screen name="Leaderboard" component={LeaderboardScreen} />
      <Stack.Screen name="PlaylistGovernance" component={PlaylistGovernanceScreen} />
      <Stack.Screen name="CreatePlaylistProposal" component={CreatePlaylistProposalScreen} />
    </Stack.Navigator>
  );
};

const SupportStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SupportMain" component={SupportScreen} />
      <Stack.Screen name="Earn" component={EarnScreen} />
      <Stack.Screen name="LiveChat" component={LiveChatScreen} />
      <Stack.Screen name="LiveChatInbox" component={LiveChatInboxScreen} />
      <Stack.Screen name="StreamingPayments" component={StreamingPaymentsScreen} />
      <Stack.Screen name="ContentCommunityGuidelines" component={ContentCommunityGuidelinesScreen} />
      <Stack.Screen name="TechnicalSupport" component={TechnicalSupportScreen} />
    </Stack.Navigator>
  );
};

const CoinsStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="CoinsMarket" component={CoinsMarketScreen} />
      <Stack.Screen name="ArtistCoin" component={ArtistCoinScreen} />
      <Stack.Screen name="NewCoin" component={NewCoinScreen} />
    </Stack.Navigator>
  );
};

const AppNavigatorContent = () => {
  const navigation = useNavigation<any>();

  useEffect(() => {
    // Auto-navigate to Account tab after OAuth
    const timer = setTimeout(() => {
      console.log('✅ Auto-navigating to Account after OAuth');
      navigation.navigate('Account');

      // Then navigate to DarkProfile (Profiles)
      setTimeout(() => {
        console.log('✅ Auto-navigating to Profiles');
        navigation.navigate('Account', {
          screen: 'DarkProfile',
        });
      }, 500);
    }, 500);

    return () => clearTimeout(timer);
  }, [navigation]);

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
        name="Seasons"
        component={SubscribeScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <TabIcon emoji="⭐" color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Bezy"
        component={BezyScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <TabIcon emoji="₿" color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Coins"
        component={CoinsStack}
        options={{
          tabBarIcon: ({ color }) => (
            <TabIcon emoji="🪙" color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Support"
        component={SupportStack}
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

export const AppNavigator = () => {
  return <AppNavigatorContent />;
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
