/**
 * Tapestry Profile Display Component
 * Shows user's Tapestry profile with editing capabilities
 * Non-intrusive modal-based UI
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { useTapestryProfile } from '../hooks/useTapestryProfile';
import { tapestryProfileStorageService } from '../services/tapestryProfileStorageService';

interface TapestryProfileDisplayProps {
  visible: boolean;
  onClose: () => void;
}

export const TapestryProfileDisplay: React.FC<TapestryProfileDisplayProps> = ({
  visible,
  onClose,
}) => {
  const { user } = useAuth();
  const { profile, isLoading, error, followerCount, followingCount, updateBio, updateProfileImage } =
    useTapestryProfile();

  const [isEditing, setIsEditing] = useState(false);
  const [editedBio, setEditedBio] = useState(profile?.bio || '');
  const [isSaving, setIsSaving] = useState(false);
  const [localProfile, setLocalProfile] = useState(profile);

  /**
   * Load profile from storage on mount
   */
  useEffect(() => {
    if (visible && user?.id) {
      loadProfileFromStorage();
    }
  }, [visible, user?.id]);

  /**
   * Update local profile when context profile changes
   */
  useEffect(() => {
    if (profile) {
      setLocalProfile(profile);
      setEditedBio(profile.bio || '');
    }
  }, [profile]);

  /**
   * Load profile from Supabase storage
   */
  const loadProfileFromStorage = async () => {
    if (!user?.id) return;

    try {
      console.log('👤 Loading Tapestry profile from storage...');
      const storedProfile = await tapestryProfileStorageService.getProfileByUserId(user.id);

      if (storedProfile) {
        console.log('✅ Profile loaded from storage');
        // Profile already loaded via context
      }
    } catch (err) {
      console.error('❌ Failed to load profile:', err);
    }
  };

  /**
   * Handle save bio
   */
  const handleSaveBio = useCallback(async () => {
    if (!user?.id || !profile) return;

    try {
      setIsSaving(true);
      console.log('💾 Saving bio...');

      // Update in Tapestry
      const updated = await updateBio(editedBio);

      if (updated) {
        // Save to Supabase
        await tapestryProfileStorageService.updateBio(user.id, editedBio);

        setLocalProfile((prev) => (prev ? { ...prev, bio: editedBio } : null));
        setIsEditing(false);

        Alert.alert('Success', 'Bio updated successfully!');
        console.log('✅ Bio saved');
      } else {
        Alert.alert('Error', 'Failed to update bio');
      }
    } catch (err) {
      console.error('❌ Failed to save bio:', err);
      Alert.alert('Error', 'Failed to save bio');
    } finally {
      setIsSaving(false);
    }
  }, [user?.id, profile, editedBio, updateBio]);

  /**
   * Handle cancel edit
   */
  const handleCancelEdit = useCallback(() => {
    setEditedBio(profile?.bio || '');
    setIsEditing(false);
  }, [profile?.bio]);

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>My Tapestry Profile</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        {/* Loading State */}
        {isLoading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={colors.brand.accent} />
            <Text style={styles.loadingText}>Loading profile...</Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <Ionicons name="alert-circle" size={48} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : localProfile ? (
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Profile Header */}
            <View style={styles.profileHeader}>
              <View style={styles.avatarContainer}>
                {localProfile.profileImage ? (
                  <Image
                    source={{ uri: localProfile.profileImage }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={[styles.avatar, styles.avatarPlaceholder]}>
                    <Text style={styles.avatarText}>
                      {localProfile.username.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.profileInfo}>
                <Text style={styles.username}>{localProfile.username}</Text>
                <Text style={styles.walletAddress}>
                  {localProfile.walletAddress.slice(0, 8)}...{localProfile.walletAddress.slice(-8)}
                </Text>
              </View>
            </View>

            {/* Social Stats */}
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{followerCount}</Text>
                <Text style={styles.statLabel}>Followers</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <Text style={styles.statValue}>{followingCount}</Text>
                <Text style={styles.statLabel}>Following</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <Text style={styles.statValue}>{localProfile.socialCounts?.posts || 0}</Text>
                <Text style={styles.statLabel}>Posts</Text>
              </View>
            </View>

            {/* Bio Section */}
            <View style={styles.bioSection}>
              <View style={styles.bioHeader}>
                <Text style={styles.bioTitle}>Bio</Text>
                {!isEditing && (
                  <TouchableOpacity
                    onPress={() => setIsEditing(true)}
                    style={styles.editButton}
                  >
                    <Ionicons name="pencil" size={16} color={colors.brand.accent} />
                    <Text style={styles.editButtonText}>Edit</Text>
                  </TouchableOpacity>
                )}
              </View>

              {isEditing ? (
                <View style={styles.editContainer}>
                  <TextInput
                    style={styles.bioInput}
                    placeholder="Write your bio..."
                    placeholderTextColor={colors.text.secondary}
                    value={editedBio}
                    onChangeText={setEditedBio}
                    maxLength={160}
                    multiline
                  />

                  <Text style={styles.charCount}>
                    {editedBio.length}/160
                  </Text>

                  <View style={styles.buttonRow}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.cancelButton]}
                      onPress={handleCancelEdit}
                      disabled={isSaving}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.actionButton, styles.saveButton]}
                      onPress={handleSaveBio}
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <ActivityIndicator size="small" color={colors.background.primary} />
                      ) : (
                        <>
                          <Ionicons
                            name="checkmark"
                            size={16}
                            color={colors.background.primary}
                          />
                          <Text style={styles.saveButtonText}>Save</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <Text style={styles.bioText}>
                  {localProfile.bio || 'No bio yet. Add one to tell others about yourself!'}
                </Text>
              )}
            </View>

            {/* Profile Details */}
            <View style={styles.detailsSection}>
              <Text style={styles.detailsTitle}>Profile Details</Text>

              <View style={styles.detailItem}>
                <View style={styles.detailIcon}>
                  <Ionicons name="shield-checkmark" size={20} color={colors.brand.primary} />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Blockchain</Text>
                  <Text style={styles.detailValue}>{localProfile.blockchain}</Text>
                </View>
              </View>

              <View style={styles.detailItem}>
                <View style={styles.detailIcon}>
                  <Ionicons name="calendar" size={20} color={colors.brand.secondary} />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Member Since</Text>
                  <Text style={styles.detailValue}>
                    {new Date(localProfile.createdAt).toLocaleDateString()}
                  </Text>
                </View>
              </View>

              <View style={styles.detailItem}>
                <View style={styles.detailIcon}>
                  <Ionicons name="refresh" size={20} color={colors.brand.accent} />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Last Updated</Text>
                  <Text style={styles.detailValue}>
                    {new Date(localProfile.updatedAt).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            </View>

            {/* Footer Info */}
            <View style={styles.footerInfo}>
              <Ionicons name="information-circle" size={16} color={colors.text.secondary} />
              <Text style={styles.footerText}>
                Your Tapestry profile enables cross-app interoperability and social discovery
              </Text>
            </View>
          </ScrollView>
        ) : (
          <View style={styles.centerContainer}>
            <Ionicons name="person-add" size={48} color={colors.brand.accent} />
            <Text style={styles.emptyText}>No profile created yet</Text>
            <Text style={styles.emptySubtext}>
              Create a Tapestry profile to enable cross-app features
            </Text>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  title: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
  },
  closeButton: {
    padding: spacing.sm,
  },

  // Loading States
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.md,
  },
  errorText: {
    ...typography.body,
    color: colors.error,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  emptyText: {
    ...typography.h3,
    color: colors.text.primary,
    marginTop: spacing.lg,
    textAlign: 'center',
  },
  emptySubtext: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },

  // Content
  content: {
    flex: 1,
  },

  // Profile Header
  profileHeader: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  avatarContainer: {
    marginBottom: spacing.md,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarPlaceholder: {
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.background.primary,
  },
  profileInfo: {
    alignItems: 'center',
  },
  username: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  walletAddress: {
    ...typography.caption,
    color: colors.text.secondary,
  },

  // Stats
  statsContainer: {
    flexDirection: 'row',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    ...typography.h2,
    color: colors.brand.accent,
    fontWeight: '700',
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  statDivider: {
    width: 1,
    backgroundColor: colors.border.primary,
  },

  // Bio Section
  bioSection: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  bioHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  bioTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
  },
  editButtonText: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '600',
  },
  bioText: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  editContainer: {
    gap: spacing.md,
  },
  bioInput: {
    backgroundColor: colors.background.card,
    borderRadius: 8,
    padding: spacing.md,
    color: colors.text.primary,
    minHeight: 80,
    textAlignVertical: 'top',
    ...typography.body,
  },
  charCount: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'right',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 8,
    gap: spacing.sm,
  },
  cancelButton: {
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  cancelButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
  },
  saveButton: {
    backgroundColor: colors.brand.accent,
  },
  saveButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.background.primary,
  },

  // Details Section
  detailsSection: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  detailsTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  detailIcon: {
    width: 40,
    alignItems: 'center',
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  detailValue: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
  },

  // Footer
  footerInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  footerText: {
    ...typography.caption,
    color: colors.text.secondary,
    flex: 1,
    lineHeight: 16,
  },
});
