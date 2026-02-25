import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { MyUploadsModal } from '../components/MyUploadsModal';
import { MyDownloadsModal } from '../components/MyDownloadsModal';
import { MyTicketsModal } from '../components/MyTicketsModal';
import { MyTokensModal } from '../components/MyTokensModal';
import { ActivityModal } from '../components/ActivityModal';
import { PlaylistModal } from '../components/PlaylistModal';
import { FeedModal } from '../components/FeedModal';
import { MyProfileModal } from '../components/MyProfileModal';
import { ChatModal } from '../components/ChatModal';
import { WalletConnectionModal } from '../components/WalletConnectionModal';
import { SoundMoneyProfileCreationModal } from '../components/SoundMoneyProfileCreationModal';
import { ReferralModal } from '../components/ReferralModal';
import { TapestryProfileCreationModal } from '../components/TapestryProfileCreationModal';

interface DarkProfileScreenProps {
  navigation: any;
}

interface MenuItem {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  action: () => void;
  isDangerous?: boolean;
}

export const DarkProfileScreen: React.FC<DarkProfileScreenProps> = ({ navigation }) => {
  const { user, signOut } = useAuth();
  const [uploadsModalVisible, setUploadsModalVisible] = useState(false);
  const [downloadsModalVisible, setDownloadsModalVisible] = useState(false);
  const [ticketsModalVisible, setTicketsModalVisible] = useState(false);
  const [tokensModalVisible, setTokensModalVisible] = useState(false);
  const [activityModalVisible, setActivityModalVisible] = useState(false);
  const [playlistModalVisible, setPlaylistModalVisible] = useState(false);
  const [feedModalVisible, setFeedModalVisible] = useState(false);
  const [myProfileModalVisible, setMyProfileModalVisible] = useState(false);
  const [chatModalVisible, setChatModalVisible] = useState(false);
  const [walletModalVisible, setWalletModalVisible] = useState(false);
  const [profileCreationModalVisible, setProfileCreationModalVisible] = useState(false);
  const [tapestryProfileModalVisible, setTapestryProfileModalVisible] = useState(false);
  const [referralModalVisible, setReferralModalVisible] = useState(false);

  const handleBack = () => {
    navigation.goBack();
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: signOut }
      ]
    );
  };

  const menuItems: MenuItem[] = [
    {
      id: 'dashboard',
      title: 'Dashboard',
      icon: 'grid-outline',
      action: () => navigation.navigate('Dashboard'),
    },
    {
      id: 'createprofile',
      title: 'Create Your Profile',
      icon: 'create-outline',
      action: () => setProfileCreationModalVisible(true),
    },
    {
      id: 'createtapestry',
      title: 'Create Tapestry Profile',
      icon: 'share-social-outline',
      action: () => setTapestryProfileModalVisible(true),
    },
    {
      id: 'playlists',
      title: 'Playlists',
      icon: 'list-outline',
      action: () => setPlaylistModalVisible(true),
    },
    {
      id: 'feed',
      title: 'Feed',
      icon: 'radio-outline',
      action: () => setFeedModalVisible(true),
    },
    {
      id: 'chats',
      title: 'Chats',
      icon: 'chatbubbles-outline',
      action: () => setChatModalVisible(true),
    },
    {
      id: 'profile',
      title: 'My Profile',
      icon: 'person-outline',
      action: () => setMyProfileModalVisible(true),
    },
    {
      id: 'referrals',
      title: 'Refer Friends',
      icon: 'people-outline',
      action: () => setReferralModalVisible(true),
    },
    {
      id: 'uploads',
      title: 'My Uploads',
      icon: 'cloud-upload-outline',
      action: () => setUploadsModalVisible(true),
    },
    {
      id: 'downloads',
      title: 'My Downloads',
      icon: 'cloud-download-outline',
      action: () => setDownloadsModalVisible(true),
    },
    {
      id: 'tickets',
      title: 'My Tickets',
      icon: 'ticket-outline',
      action: () => setTicketsModalVisible(true),
    },
    {
      id: 'tokens',
      title: 'My Tokens',
      icon: 'logo-bitcoin',
      action: () => setTokensModalVisible(true),
    },
    {
      id: 'activity',
      title: 'Activity',
      icon: 'stats-chart-outline',
      action: () => setActivityModalVisible(true),
    },
    {
      id: 'wallets',
      title: 'Connected Wallets',
      icon: 'wallet-outline',
      action: () => setWalletModalVisible(true),
    },
    {
      id: 'signout',
      title: 'Sign Out',
      icon: 'log-out-outline',
      action: handleSignOut,
      isDangerous: true,
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="close" size={24} color={colors.text.primary} />
        </TouchableOpacity>

        {/* SoundMoney Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>$</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* User Profile Section */}
        <View style={styles.userSection}>
          <View style={styles.userAvatar}>
            <Text style={styles.userAvatarText}>
              {user?.name?.charAt(0) || user?.email?.charAt(0) || 'S'}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>
              {user?.name || 'Solarah'}
            </Text>
            <TouchableOpacity style={styles.userToggle}>
              <Ionicons name="chevron-up" size={16} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Menu Items */}
        <View style={styles.menuContainer}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.menuItem,
                item.isDangerous && styles.dangerousMenuItem
              ]}
              onPress={item.action}
            >
              <View style={styles.menuItemIcon}>
                <Ionicons
                  name={item.icon}
                  size={20}
                  color={item.isDangerous ? colors.error : colors.text.primary}
                />
              </View>
              <Text style={[
                styles.menuItemText,
                item.isDangerous && styles.dangerousMenuText
              ]}>
                {item.title}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Wallet Address */}
        <View style={styles.walletSection}>
          <View style={styles.walletItem}>
            <View style={styles.walletIcon}>
              <View style={styles.walletIconCircle}>
                <Text style={styles.walletIconText}>◉</Text>
              </View>
            </View>
            <View style={styles.walletInfo}>
              <Text style={styles.walletAddress}>0x2d16...e309</Text>
              <TouchableOpacity>
                <Ionicons name="chevron-down" size={16} color={colors.text.secondary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* My Uploads Modal */}
      <MyUploadsModal
        visible={uploadsModalVisible}
        onClose={() => setUploadsModalVisible(false)}
      />
      {/* My Downloads Modal */}
      <MyDownloadsModal
        visible={downloadsModalVisible}
        onClose={() => setDownloadsModalVisible(false)}
      />
      {/* My Tickets Modal */}
      <MyTicketsModal
        visible={ticketsModalVisible}
        onClose={() => setTicketsModalVisible(false)}
      />
      {/* My Tokens Modal */}
      <MyTokensModal
        visible={tokensModalVisible}
        onClose={() => setTokensModalVisible(false)}
      />

      {/* Activity Modal */}
      <ActivityModal
        visible={activityModalVisible}
        onClose={() => setActivityModalVisible(false)}
      />

      {/* Playlist Modal */}
      <PlaylistModal
        visible={playlistModalVisible}
        onClose={() => setPlaylistModalVisible(false)}
      />

      {/* Feed Modal */}
      <FeedModal
        visible={feedModalVisible}
        onClose={() => setFeedModalVisible(false)}
      />

      {/* My Profile Modal */}
      <MyProfileModal
        visible={myProfileModalVisible}
        onClose={() => setMyProfileModalVisible(false)}
      />

      {/* Chat Modal */}
      <ChatModal
        visible={chatModalVisible}
        onClose={() => setChatModalVisible(false)}
      />

      {/* Wallet Connection Modal */}
      <WalletConnectionModal
        visible={walletModalVisible}
        onClose={() => setWalletModalVisible(false)}
      />

      {/* Referral Modal */}
      <ReferralModal
        visible={referralModalVisible}
        onClose={() => setReferralModalVisible(false)}
      />

      {/* SoundMoney Profile Creation Modal */}
      <SoundMoneyProfileCreationModal
        visible={profileCreationModalVisible}
        onClose={() => setProfileCreationModalVisible(false)}
        navigation={navigation}
        onComplete={() => {
          console.log('✅ Profile creation completed - navigating to Music Genres');
          setProfileCreationModalVisible(false);
          // After profile is created, navigate to Music Genres
          setTimeout(() => {
            navigation.navigate('MusicGenres');
          }, 300);
        }}
      />

      {/* Tapestry Profile Creation Modal */}
      <TapestryProfileCreationModal
        visible={tapestryProfileModalVisible}
        onClose={() => setTapestryProfileModalVisible(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a', // Dark background matching the Figma design
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  backButton: {
    padding: spacing.sm,
    marginLeft: -spacing.sm,
  },
  logoContainer: {
    alignItems: 'center',
  },
  logo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  userAvatarText: {
    fontSize: typography.sizes.lg,
    fontWeight: '600',
    color: colors.background,
  },
  userInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userName: {
    fontSize: typography.sizes.md,
    fontWeight: '600',
    color: colors.text.primary,
  },
  userToggle: {
    padding: spacing.sm,
  },
  menuContainer: {
    marginVertical: spacing.lg,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  dangerousMenuItem: {
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#2a2a2a',
  },
  menuItemIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  menuItemText: {
    flex: 1,
    fontSize: typography.sizes.md,
    color: colors.text.primary,
    fontWeight: '500',
  },
  dangerousMenuText: {
    color: colors.error,
  },
  walletSection: {
    marginVertical: spacing.lg,
  },
  walletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  walletIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  walletIconCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  walletIconText: {
    fontSize: typography.sizes.sm,
    fontWeight: 'bold',
    color: colors.background,
  },
  walletInfo: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  walletAddress: {
    fontSize: typography.sizes.sm,
    color: colors.text.secondary,
    fontFamily: 'monospace',
  },
});
