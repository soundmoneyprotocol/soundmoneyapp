import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Switch,
  Linking,
  Alert,
} from 'react-native';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { PrivacySecurityModal } from '../components/PrivacySecurityModal';
import { SubscriptionModal } from '../components/SubscriptionModal';
import { SoundMoneyProfileCreationModal } from '../components/SoundMoneyProfileCreationModal';

interface MenuSection {
  title: string;
  items: MenuItem[];
}

interface MenuItem {
  title: string;
  subtitle?: string;
  emoji: string;
  type: 'action' | 'toggle' | 'navigation';
  action?: () => void;
  value?: boolean;
  dangerous?: boolean;
  highlight?: boolean;
}

interface MoreScreenProps {
  navigation?: any;
}

export const MoreScreen: React.FC<MoreScreenProps> = ({ navigation }) => {
  const { signOut, user } = useAuth();

  // State for toggle settings
  const [notifications, setNotifications] = useState(true);
  const [autoPlay, setAutoPlay] = useState(true);
  const [highQuality, setHighQuality] = useState(false);
  const [wifiOnly, setWifiOnly] = useState(true);

  // State for modals
  const [privacyModalVisible, setPrivacyModalVisible] = useState(false);
  const [subscriptionModalVisible, setSubscriptionModalVisible] = useState(false);
  const [profileCreationModalVisible, setProfileCreationModalVisible] = useState(false);

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: () => signOut()
        },
      ]
    );
  };

  const menuSections: MenuSection[] = [
    {
      title: 'Account',
      items: [
        {
          title: 'Complete Your Profile',
          subtitle: 'Add display name, handle, and photo',
          emoji: '✨',
          type: 'navigation',
          action: () => setProfileCreationModalVisible(true),
          highlight: true,
        },
        {
          title: 'Profile Settings',
          subtitle: 'Edit your profile and preferences',
          emoji: '👤',
          type: 'navigation',
          action: () => navigation?.navigate('DarkProfile'),
        },
        {
          title: 'Listening History',
          subtitle: 'View your songs and live streams',
          emoji: '🎵',
          type: 'navigation',
          action: () => navigation?.navigate('Feed'),
        },
        {
          title: 'My Downloads',
          subtitle: 'Downloaded music files and tracks',
          emoji: '📥',
          type: 'navigation',
          action: () => navigation?.navigate('Downloads'),
        },
        {
          title: 'Subscription',
          subtitle: 'Manage your subscription plan',
          emoji: '💳',
          type: 'navigation',
          action: () => setSubscriptionModalVisible(true),
        },
        {
          title: 'Privacy & Security',
          subtitle: 'Control your privacy settings',
          emoji: '🔒',
          type: 'navigation',
          action: () => setPrivacyModalVisible(true),
        },
      ],
    },
    {
      title: 'Governance',
      items: [
        {
          title: 'Playlist Governance',
          subtitle: 'Vote on playlists with BEZY tokens',
          emoji: '🏛️',
          type: 'navigation',
          action: () => navigation?.navigate('PlaylistGovernance'),
        },
      ],
    },
    {
      title: 'App Settings',
      items: [
        {
          title: 'Push Notifications',
          subtitle: 'Receive updates about new music',
          emoji: '🔔',
          type: 'toggle',
          value: notifications,
          action: () => setNotifications(!notifications),
        },
        {
          title: 'Auto-Play',
          subtitle: 'Automatically play similar music',
          emoji: '▶️',
          type: 'toggle',
          value: autoPlay,
          action: () => setAutoPlay(!autoPlay),
        },
        {
          title: 'High Quality Audio',
          subtitle: 'Use more data for better sound',
          emoji: '🎧',
          type: 'toggle',
          value: highQuality,
          action: () => setHighQuality(!highQuality),
        },
        {
          title: 'Download over Wi-Fi only',
          subtitle: 'Save mobile data usage',
          emoji: '📶',
          type: 'toggle',
          value: wifiOnly,
          action: () => setWifiOnly(!wifiOnly),
        },
      ],
    },
    {
      title: 'Explore',
      items: [
        {
          title: 'Featured Artists',
          subtitle: 'Discover trending musicians',
          emoji: '🌟',
          type: 'navigation',
          action: () => navigation.navigate('FeaturedArtists'),
        },
        {
          title: 'Music Genres',
          subtitle: 'Browse by category',
          emoji: '🎵',
          type: 'navigation',
          action: () => navigation?.navigate('MusicGenres'),
        },
        {
          title: 'Live Events',
          subtitle: 'Virtual concerts and shows',
          emoji: '🎤',
          type: 'navigation',
          action: () => navigation?.navigate('LiveEvents'),
        },
        {
          title: 'Community',
          subtitle: 'Connect with other music lovers',
          emoji: '👥',
          type: 'navigation',
          action: () => navigation?.navigate('Community'),
        },
      ],
    },
    {
      title: 'Creator Tools',
      items: [
        {
          title: 'Upload Music',
          subtitle: 'Share your original tracks',
          emoji: '📤',
          type: 'navigation',
          action: () => navigation?.navigate('UploadMusic'),
        },
        {
          title: 'Analytics Dashboard',
          subtitle: 'Track your music performance',
          emoji: '📊',
          type: 'navigation',
          action: () => navigation?.navigate('Analytics'),
        },
        {
          title: 'Creator Program',
          subtitle: 'Monetize your content',
          emoji: '💰',
          type: 'navigation',
          action: () => navigation?.navigate('CreatorProgram'),
        },
      ],
    },
    {
      title: 'Support & Legal',
      items: [
        {
          title: 'Help Center',
          subtitle: 'Get answers to common questions',
          emoji: '❓',
          type: 'action',
          action: () => Linking.openURL('https://help.soundmoney.app'),
        },
        {
          title: 'Report a Problem',
          subtitle: 'Let us know about issues',
          emoji: '🐛',
          type: 'action',
          action: () => console.log('Report Problem'),
        },
        {
          title: 'Terms of Service',
          subtitle: 'Read our terms and conditions',
          emoji: '📋',
          type: 'action',
          action: () => Linking.openURL('https://soundmoney.app/terms'),
        },
        {
          title: 'Privacy Policy',
          subtitle: 'Learn how we protect your data',
          emoji: '🛡️',
          type: 'action',
          action: () => Linking.openURL('https://soundmoney.app/privacy'),
        },
      ],
    },
    {
      title: 'About',
      items: [
        {
          title: 'Rate SoundMoney',
          subtitle: 'Help us improve with your feedback',
          emoji: '⭐',
          type: 'action',
          action: () => Linking.openURL('https://apps.apple.com/app/soundmoney'),
        },
        {
          title: 'Share with Friends',
          subtitle: 'Invite others to join SoundMoney',
          emoji: '🤝',
          type: 'action',
          action: () => console.log('Share app'),
        },
        {
          title: 'Follow us on Social',
          subtitle: 'Stay updated with our latest news',
          emoji: '📱',
          type: 'action',
          action: () => console.log('Open social media'),
        },
        {
          title: 'About SoundMoney',
          subtitle: 'App version 1.0.0',
          emoji: 'ℹ️',
          type: 'action',
          action: () => console.log('Show app info'),
        },
      ],
    },
    {
      title: 'Account Actions',
      items: [
        {
          title: 'Sign Out',
          subtitle: 'Sign out of your account',
          emoji: '🚪',
          type: 'action',
          action: handleSignOut,
          dangerous: true,
        },
      ],
    },
  ];

  const renderMenuItem = (item: MenuItem, index: number) => {
    return (
      <TouchableOpacity
        key={index}
        style={[
          styles.menuItem,
          item.dangerous && styles.dangerousItem,
          item.highlight && styles.highlightedItem,
        ]}
        onPress={item.action}
        disabled={item.type === 'toggle'}
        activeOpacity={0.7}
      >
        <View style={styles.menuItemLeft}>
          <View style={[
            styles.menuItemIcon,
            item.highlight && styles.highlightedIcon,
          ]}>
            <Text style={styles.menuItemEmoji}>{item.emoji}</Text>
          </View>
          <View style={styles.menuItemText}>
            <Text style={[
              styles.menuItemTitle,
              item.dangerous && styles.dangerousText,
              item.highlight && styles.highlightedText,
            ]}>
              {item.title}
            </Text>
            {item.subtitle && (
              <Text style={styles.menuItemSubtitle}>
                {item.subtitle}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.menuItemRight}>
          {item.type === 'toggle' ? (
            <Switch
              value={item.value}
              onValueChange={item.action}
              trackColor={{
                false: colors.border.primary,
                true: colors.brand.accent
              }}
              thumbColor={colors.background.primary}
            />
          ) : (
            <Text style={styles.chevron}>›</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.userInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.name?.charAt(0) || user?.email?.charAt(0) || 'U'}
              </Text>
            </View>
            <View style={styles.userDetails}>
              <Text style={styles.userName}>
                {user?.name || 'Music Lover'}
              </Text>
              <Text style={styles.userEmail}>
                {user?.email || 'user@example.com'}
              </Text>
            </View>
          </View>
        </View>

        {/* Menu Sections */}
        {menuSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionContent}>
              {section.items.map((item, itemIndex) =>
                renderMenuItem(item, itemIndex)
              )}
            </View>
          </View>
        ))}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Made with ❤️ for music lovers everywhere
          </Text>
          <Text style={styles.versionText}>
            SoundMoney v1.0.0 (Build 2024.12.16)
          </Text>
        </View>
      </ScrollView>

      {/* Privacy & Security Modal */}
      <PrivacySecurityModal
        visible={privacyModalVisible}
        onClose={() => setPrivacyModalVisible(false)}
      />

      {/* Subscription Modal */}
      <SubscriptionModal
        visible={subscriptionModalVisible}
        onClose={() => setSubscriptionModalVisible(false)}
      />

      {/* SoundMoney Profile Creation Modal */}
      <SoundMoneyProfileCreationModal
        visible={profileCreationModalVisible}
        onClose={() => setProfileCreationModalVisible(false)}
        navigation={navigation}
        onComplete={() => {
          console.log('Profile creation completed');
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  header: {
    padding: spacing.xl,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 16,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    ...typography.h2,
    color: colors.text.inverse,
    fontWeight: '700',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: 4,
  },
  userEmail: {
    ...typography.body,
    color: colors.text.secondary,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.text.secondary,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  sectionContent: {
    backgroundColor: colors.background.card,
    marginHorizontal: spacing.lg,
    borderRadius: 16,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  dangerousItem: {
    backgroundColor: colors.background.primary,
  },
  highlightedItem: {
    backgroundColor: 'rgba(255, 193, 7, 0.08)',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuItemIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  highlightedIcon: {
    backgroundColor: 'rgba(255, 193, 7, 0.2)',
  },
  menuItemEmoji: {
    fontSize: 20,
  },
  menuItemText: {
    flex: 1,
  },
  menuItemTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  dangerousText: {
    color: colors.error,
  },
  highlightedText: {
    color: colors.brand.yellow,
    fontWeight: '700',
  },
  menuItemSubtitle: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 16,
  },
  menuItemRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    ...typography.h2,
    color: colors.text.secondary,
    fontWeight: '300',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  footerText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  versionText: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
  },
});
