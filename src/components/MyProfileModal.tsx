import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
  FlatList,
  Share,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import {
  profileService,
  UserProfile,
  ProfileStats,
  SocialLink,
  PromotionCampaign,
  FeedCustomization
} from '../services/profileService';
import {
  referralRewardService,
  ReferralStats
} from '../services/referralRewardService';

interface MyProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

type TabType = 'profile' | 'content' | 'promotion' | 'customize' | 'share';

export const MyProfileModal: React.FC<MyProfileModalProps> = ({
  visible,
  onClose,
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('profile');

  // Profile state
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [editingBio, setEditingBio] = useState(false);
  const [bioText, setBioText] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [addingSocialLink, setAddingSocialLink] = useState(false);

  // Stats and content state
  const [profileStats, setProfileStats] = useState<ProfileStats | null>(null);
  const [promotionCampaigns, setPromotionCampaigns] = useState<PromotionCampaign[]>([]);

  // Customization state
  const [feedCustomization, setFeedCustomization] = useState<FeedCustomization | null>(null);

  // Referral state
  const [referralStats, setReferralStats] = useState<ReferralStats | null>(null);
  const [referralLink, setReferralLink] = useState('');

  useEffect(() => {
    if (visible && user?.id) {
      loadProfileData();
    }
  }, [visible, user?.id]);

  const loadProfileData = async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const [profileData, statsData, campaignsData, customizationData, referralData] = await Promise.all([
        profileService.getUserProfile(user.id),
        profileService.getProfileStats(user.id),
        profileService.getPromotionCampaigns(user.id),
        profileService.getFeedCustomization(user.id),
        referralRewardService.getReferralStats(user.id)
      ]);

      if (profileData) {
        setProfile(profileData);
        setBioText(profileData.bio);
        setDisplayName(profileData.display_name);
        setSocialLinks(profileData.social_links);
      }

      setProfileStats(statsData);
      setPromotionCampaigns(campaignsData);
      setFeedCustomization(customizationData);
      setReferralStats(referralData);

      if (referralData.active_referral_code) {
        const link = referralRewardService.generateReferralLink(referralData.active_referral_code);
        setReferralLink(link);
      } else {
        // Generate new referral code
        const code = await referralRewardService.generateReferralCode(user.id);
        setReferralLink(referralRewardService.generateReferralLink(code.code));
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadPhoto = async (type: 'profile' | 'banner') => {
    if (!user?.id) return;

    try {
      const uploadedUrl = type === 'profile'
        ? await profileService.uploadProfilePhoto(user.id)
        : await profileService.uploadBannerPhoto(user.id);

      if (uploadedUrl) {
        loadProfileData(); // Refresh profile data
        Alert.alert('Success', `${type === 'profile' ? 'Profile' : 'Banner'} photo updated!`);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to upload photo. Please try again.');
    }
  };

  const handleSaveProfile = async () => {
    if (!user?.id || !profile) return;

    try {
      const updates = {
        display_name: displayName,
        bio: bioText,
        social_links: socialLinks
      };

      await profileService.updateProfile(user.id, updates);
      setEditingBio(false);
      loadProfileData();
      Alert.alert('Success', 'Profile updated successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    }
  };

  const handleAddSocialLink = async (platform: string, username: string, url: string) => {
    if (!user?.id) return;

    try {
      const success = await profileService.addSocialLink(user.id, {
        platform: platform as any,
        username,
        url
      });

      if (success) {
        setAddingSocialLink(false);
        loadProfileData();
        Alert.alert('Success', 'Social link added!');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to add social link. Please try again.');
    }
  };

  const handleShareProfile = async () => {
    if (!user?.id) return;

    try {
      const success = await profileService.shareProfile(user.id);
      if (success) {
        Alert.alert('Success', 'Profile shared!');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to share profile.');
    }
  };

  const handleCopyReferralLink = async () => {
    try {
      await Clipboard.setStringAsync(referralLink);
      Alert.alert('Success', 'Referral link copied to clipboard!');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy referral link.');
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'profile':
        return renderProfileTab();
      case 'content':
        return renderContentTab();
      case 'promotion':
        return renderPromotionTab();
      case 'customize':
        return renderCustomizeTab();
      case 'share':
        return renderShareTab();
      default:
        return null;
    }
  };

  const renderProfileTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Profile Header */}
      <View style={styles.profileHeader}>
        <TouchableOpacity
          style={styles.bannerContainer}
          onPress={() => handleUploadPhoto('banner')}
        >
          {profile?.banner_image_url ? (
            <Image source={{ uri: profile.banner_image_url }} style={styles.bannerImage} />
          ) : (
            <View style={styles.bannerPlaceholder}>
              <Ionicons name="camera" size={32} color={colors.text.secondary} />
              <Text style={styles.bannerText}>Add Banner Photo</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.profileImageContainer}
          onPress={() => handleUploadPhoto('profile')}
        >
          {profile?.profile_image_url ? (
            <Image source={{ uri: profile.profile_image_url }} style={styles.profileImage} />
          ) : (
            <View style={styles.profileImagePlaceholder}>
              <Ionicons name="person" size={40} color={colors.text.secondary} />
            </View>
          )}
          <View style={styles.cameraOverlay}>
            <Ionicons name="camera" size={16} color="white" />
          </View>
        </TouchableOpacity>
      </View>

      {/* Profile Info */}
      <View style={styles.profileInfo}>
        <TextInput
          style={styles.displayNameInput}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Display Name"
          placeholderTextColor={colors.text.secondary}
        />

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{profile?.follower_count || 0}</Text>
            <Text style={styles.statLabel}>Followers</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{profile?.following_count || 0}</Text>
            <Text style={styles.statLabel}>Following</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{profileStats?.total_streams || 0}</Text>
            <Text style={styles.statLabel}>Streams</Text>
          </View>
        </View>
      </View>

      {/* Bio Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Bio</Text>
          <TouchableOpacity onPress={() => setEditingBio(!editingBio)}>
            <Ionicons
              name={editingBio ? "checkmark" : "create"}
              size={20}
              color={colors.brand.primary}
            />
          </TouchableOpacity>
        </View>

        {editingBio ? (
          <TextInput
            style={styles.bioInput}
            value={bioText}
            onChangeText={setBioText}
            placeholder="Tell your story..."
            placeholderTextColor={colors.text.secondary}
            multiline
            numberOfLines={4}
            maxLength={500}
          />
        ) : (
          <Text style={styles.bioText}>
            {bioText || 'Add a bio to tell your story...'}
          </Text>
        )}
        <Text style={styles.bioCounter}>{bioText.length}/500</Text>
      </View>

      {/* Social Links */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Social Links ({socialLinks.length}/3)</Text>
          {socialLinks.length < 3 && (
            <TouchableOpacity onPress={() => setAddingSocialLink(true)}>
              <Ionicons name="add" size={20} color={colors.brand.primary} />
            </TouchableOpacity>
          )}
        </View>

        {socialLinks.map((link) => (
          <View key={link.id} style={styles.socialLinkItem}>
            <Ionicons name={`logo-${link.platform}` as any} size={20} color={colors.brand.primary} />
            <Text style={styles.socialLinkText}>{link.username}</Text>
            <TouchableOpacity
              onPress={() => profileService.removeSocialLink(user!.id, link.id)}
            >
              <Ionicons name="close" size={16} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {editingBio && (
        <TouchableOpacity style={styles.saveButton} onPress={handleSaveProfile}>
          <Text style={styles.saveButtonText}>Save Changes</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );

  const renderContentTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Content Stats */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Content Statistics</Text>

        <View style={styles.contentStatsGrid}>
          <View style={styles.contentStatCard}>
            <Text style={styles.contentStatValue}>{profileStats?.total_uploads || 0}</Text>
            <Text style={styles.contentStatLabel}>Uploads</Text>
          </View>
          <View style={styles.contentStatCard}>
            <Text style={styles.contentStatValue}>{profileStats?.total_streams.toLocaleString() || 0}</Text>
            <Text style={styles.contentStatLabel}>Total Streams</Text>
          </View>
          <View style={styles.contentStatCard}>
            <Text style={styles.contentStatValue}>{profileStats?.total_likes || 0}</Text>
            <Text style={styles.contentStatLabel}>Total Likes</Text>
          </View>
          <View style={styles.contentStatCard}>
            <Text style={styles.contentStatValue}>{profileStats?.monthly_listeners.toLocaleString() || 0}</Text>
            <Text style={styles.contentStatLabel}>Monthly Listeners</Text>
          </View>
        </View>
      </View>

      {/* Top Tracks */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Top Tracks</Text>
        {profileStats?.top_tracks.map((track) => (
          <View key={track.id} style={styles.trackItem}>
            <View style={styles.trackInfo}>
              <Text style={styles.trackTitle}>{track.title}</Text>
              <Text style={styles.trackStats}>
                {track.play_count.toLocaleString()} streams • {track.like_count} likes
              </Text>
            </View>
            {track.is_promoted && (
              <View style={styles.promotedBadge}>
                <Text style={styles.promotedText}>PROMOTED</Text>
              </View>
            )}
            <TouchableOpacity
              onPress={() => profileService.shareContent(track.id, track.title)}
            >
              <Ionicons name="share-outline" size={20} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* Recent Activity */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        {profileStats?.recent_activity.map((activity, index) => (
          <View key={index} style={styles.activityItem}>
            <Ionicons name="checkmark-circle" size={16} color={colors.brand.accent} />
            <Text style={styles.activityText}>{activity}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderPromotionTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Promotion Overview */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Investment Campaigns</Text>
        <Text style={styles.sectionDescription}>
          Promote your tokenized content and attract investors to earn revenue share.
        </Text>

        {promotionCampaigns.map((campaign) => (
          <View key={campaign.id} style={styles.campaignCard}>
            <View style={styles.campaignHeader}>
              <Text style={styles.campaignTitle}>{campaign.content_title}</Text>
              <View style={[
                styles.campaignStatus,
                { backgroundColor: campaign.campaign_status === 'active' ? colors.brand.accent : colors.text.secondary }
              ]}>
                <Text style={styles.campaignStatusText}>
                  {campaign.campaign_status.toUpperCase()}
                </Text>
              </View>
            </View>

            <View style={styles.campaignMetrics}>
              <View style={styles.campaignMetric}>
                <Text style={styles.campaignMetricValue}>
                  ${campaign.current_investment.toLocaleString()}
                </Text>
                <Text style={styles.campaignMetricLabel}>
                  of ${campaign.investment_goal.toLocaleString()} goal
                </Text>
              </View>
              <View style={styles.campaignMetric}>
                <Text style={styles.campaignMetricValue}>{campaign.investor_count}</Text>
                <Text style={styles.campaignMetricLabel}>Investors</Text>
              </View>
              <View style={styles.campaignMetric}>
                <Text style={styles.campaignMetricValue}>{campaign.roi_percentage}%</Text>
                <Text style={styles.campaignMetricLabel}>ROI</Text>
              </View>
            </View>

            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${(campaign.current_investment / campaign.investment_goal) * 100}%` }
                ]}
              />
            </View>

            <TouchableOpacity style={styles.viewCampaignButton}>
              <Text style={styles.viewCampaignText}>View Details</Text>
            </TouchableOpacity>
          </View>
        ))}

        <TouchableOpacity style={styles.createCampaignButton}>
          <Ionicons name="add" size={20} color="white" />
          <Text style={styles.createCampaignText}>Create New Campaign</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderCustomizeTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Theme Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profile Theme</Text>
        <Text style={styles.sectionDescription}>
          Choose how your profile appears to others.
        </Text>

        <View style={styles.themeOptions}>
          {['default', 'minimal', 'artist', 'creator'].map((theme) => (
            <TouchableOpacity
              key={theme}
              style={[
                styles.themeOption,
                feedCustomization?.theme === theme && styles.themeOptionSelected
              ]}
              onPress={() =>
                profileService.updateFeedCustomization(user!.id, { theme: theme as any })
              }
            >
              <Text style={styles.themeOptionText}>{theme.toUpperCase()}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Display Options */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Display Options</Text>

        <TouchableOpacity
          style={styles.optionItem}
          onPress={() =>
            profileService.updateFeedCustomization(user!.id, {
              show_stats: !feedCustomization?.show_stats
            })
          }
        >
          <Text style={styles.optionText}>Show Statistics</Text>
          <View style={[
            styles.toggle,
            feedCustomization?.show_stats && styles.toggleActive
          ]}>
            <View style={[
              styles.toggleIndicator,
              feedCustomization?.show_stats && styles.toggleIndicatorActive
            ]} />
          </View>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderShareTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Profile Sharing */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Share Profile</Text>

        <TouchableOpacity style={styles.shareButton} onPress={handleShareProfile}>
          <Ionicons name="share" size={20} color="white" />
          <Text style={styles.shareButtonText}>Share My Profile</Text>
        </TouchableOpacity>
      </View>

      {/* Referral System */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Refer Friends</Text>
        <Text style={styles.sectionDescription}>
          Earn 100 BEZY when your friends sign up! They get 100 BEZY too.
        </Text>

        <View style={styles.referralCard}>
          <View style={styles.referralStats}>
            <View style={styles.referralStat}>
              <Text style={styles.referralStatValue}>{referralStats?.total_referrals || 0}</Text>
              <Text style={styles.referralStatLabel}>Referrals</Text>
            </View>
            <View style={styles.referralStat}>
              <Text style={styles.referralStatValue}>{referralStats?.total_rewards_earned || 0}</Text>
              <Text style={styles.referralStatLabel}>BEZY Earned</Text>
            </View>
          </View>

          <View style={styles.referralLinkContainer}>
            <Text style={styles.referralLinkLabel}>Your Referral Link</Text>
            <View style={styles.referralLinkBox}>
              <Text style={styles.referralLinkText} numberOfLines={1}>
                {referralLink}
              </Text>
              <TouchableOpacity
                style={styles.copyButton}
                onPress={handleCopyReferralLink}
              >
                <Ionicons name="copy" size={16} color={colors.brand.primary} />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.shareReferralButton}
            onPress={() => Share.share({ message: referralLink })}
          >
            <Text style={styles.shareReferralText}>Share Referral Link</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );

  if (loading) {
    return (
      <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.brand.primary} />
          <Text style={styles.loadingText}>Loading Profile...</Text>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Profile</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {[
              { key: 'profile', label: 'Profile', icon: 'person' },
              { key: 'content', label: 'Content', icon: 'musical-notes' },
              { key: 'promotion', label: 'Promotion', icon: 'trending-up' },
              { key: 'customize', label: 'Customize', icon: 'color-palette' },
              { key: 'share', label: 'Share', icon: 'share' },
            ].map((tab) => (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.tab,
                  activeTab === tab.key && styles.activeTab
                ]}
                onPress={() => setActiveTab(tab.key as TabType)}
              >
                <Ionicons
                  name={tab.icon as any}
                  size={16}
                  color={activeTab === tab.key ? colors.brand.primary : colors.text.secondary}
                />
                <Text style={[
                  styles.tabText,
                  activeTab === tab.key && styles.activeTabText
                ]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Tab Content */}
        {renderTabContent()}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.text.primary,
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.background.secondary,
  },
  closeButton: {
    padding: spacing.sm,
    marginLeft: -spacing.sm,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  headerSpacer: {
    width: 32,
  },
  tabsContainer: {
    borderBottomWidth: 1,
    borderBottomColor: colors.background.secondary,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginHorizontal: spacing.xs,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: colors.brand.primary,
  },
  tabText: {
    marginLeft: spacing.xs,
    fontSize: 14,
    color: colors.text.secondary,
  },
  activeTabText: {
    color: colors.brand.primary,
    fontWeight: '600',
  },
  tabContent: {
    flex: 1,
    padding: spacing.lg,
  },
  profileHeader: {
    marginBottom: spacing.xl,
  },
  bannerContainer: {
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: -40,
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  bannerPlaceholder: {
    flex: 1,
    backgroundColor: colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerText: {
    marginTop: spacing.xs,
    color: colors.text.secondary,
    fontSize: 14,
  },
  profileImageContainer: {
    alignSelf: 'center',
    position: 'relative',
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: colors.background.primary,
  },
  profileImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.background.primary,
  },
  cameraOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.brand.primary,
    borderRadius: 12,
    padding: 4,
  },
  profileInfo: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  displayNameInput: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text.primary,
    textAlign: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
  },
  statLabel: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  sectionDescription: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  bioInput: {
    backgroundColor: colors.background.secondary,
    borderRadius: 8,
    padding: spacing.md,
    color: colors.text.primary,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  bioText: {
    fontSize: 14,
    color: colors.text.primary,
    lineHeight: 20,
  },
  bioCounter: {
    fontSize: 12,
    color: colors.text.secondary,
    textAlign: 'right',
    marginTop: spacing.xs,
  },
  socialLinkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  socialLinkText: {
    flex: 1,
    marginLeft: spacing.sm,
    color: colors.text.primary,
    fontSize: 14,
  },
  saveButton: {
    backgroundColor: colors.brand.primary,
    borderRadius: 8,
    padding: spacing.md,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  contentStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  contentStatCard: {
    backgroundColor: colors.background.secondary,
    borderRadius: 8,
    padding: spacing.md,
    width: '48%',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  contentStatValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.brand.primary,
  },
  contentStatLabel: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 4,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  trackInfo: {
    flex: 1,
  },
  trackTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
  },
  trackStats: {
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
  },
  promotedBadge: {
    backgroundColor: colors.brand.accent,
    borderRadius: 4,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    marginRight: spacing.sm,
  },
  promotedText: {
    fontSize: 10,
    fontWeight: '600',
    color: 'white',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  activityText: {
    marginLeft: spacing.sm,
    color: colors.text.primary,
    fontSize: 14,
  },
  campaignCard: {
    backgroundColor: colors.background.secondary,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  campaignHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  campaignTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  campaignStatus: {
    borderRadius: 4,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
  },
  campaignStatusText: {
    fontSize: 10,
    fontWeight: '600',
    color: 'white',
  },
  campaignMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  campaignMetric: {
    alignItems: 'center',
  },
  campaignMetricValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.primary,
  },
  campaignMetricLabel: {
    fontSize: 12,
    color: colors.text.secondary,
  },
  progressBar: {
    height: 4,
    backgroundColor: colors.background.primary,
    borderRadius: 2,
    marginBottom: spacing.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.brand.primary,
    borderRadius: 2,
  },
  viewCampaignButton: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  viewCampaignText: {
    color: colors.brand.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  createCampaignButton: {
    backgroundColor: colors.brand.primary,
    borderRadius: 8,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  createCampaignText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
  themeOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  themeOption: {
    backgroundColor: colors.background.secondary,
    borderRadius: 8,
    padding: spacing.md,
    width: '48%',
    alignItems: 'center',
    marginBottom: spacing.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  themeOptionSelected: {
    borderColor: colors.brand.primary,
  },
  themeOptionText: {
    color: colors.text.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  optionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  optionText: {
    color: colors.text.primary,
    fontSize: 14,
  },
  toggle: {
    width: 40,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.text.secondary,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleActive: {
    backgroundColor: colors.brand.primary,
  },
  toggleIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'white',
  },
  toggleIndicatorActive: {
    alignSelf: 'flex-end',
  },
  shareButton: {
    backgroundColor: colors.brand.primary,
    borderRadius: 8,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
  referralCard: {
    backgroundColor: colors.background.secondary,
    borderRadius: 12,
    padding: spacing.md,
  },
  referralStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: spacing.md,
  },
  referralStat: {
    alignItems: 'center',
  },
  referralStatValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.brand.accent,
  },
  referralStatLabel: {
    fontSize: 12,
    color: colors.text.secondary,
  },
  referralLinkContainer: {
    marginBottom: spacing.md,
  },
  referralLinkLabel: {
    fontSize: 14,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  referralLinkBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
    borderRadius: 8,
    padding: spacing.sm,
  },
  referralLinkText: {
    flex: 1,
    color: colors.text.secondary,
    fontSize: 12,
  },
  copyButton: {
    padding: spacing.xs,
  },
  shareReferralButton: {
    backgroundColor: colors.brand.accent,
    borderRadius: 8,
    padding: spacing.sm,
    alignItems: 'center',
  },
  shareReferralText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});