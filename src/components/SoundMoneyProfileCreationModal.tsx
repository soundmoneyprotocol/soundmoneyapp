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
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { profileService, UserProfile } from '../services/profileService';

interface SoundMoneyProfileCreationModalProps {
  visible: boolean;
  onClose: () => void;
  onComplete?: () => void;
  navigation?: any;
}

export const SoundMoneyProfileCreationModal: React.FC<SoundMoneyProfileCreationModalProps> = ({
  visible,
  onClose,
  onComplete,
  navigation,
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Profile fields
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');
  const [profileImageUri, setProfileImageUri] = useState<string | null>(null);

  // Form validation
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (visible && user?.id) {
      loadProfileData();
    }
  }, [visible, user?.id]);

  const loadProfileData = async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const profileData = await profileService.getUserProfile(user.id);

      if (profileData) {
        setDisplayName(profileData.display_name || user.name || '');
        setHandle(profileData.display_name?.toLowerCase().replace(/\s+/g, '_') || '');
        setBio(profileData.bio || '');
        if (profileData.profile_image_url) {
          setProfileImageUri(profileData.profile_image_url);
        }
      } else {
        // Initialize with user data for new profile
        setDisplayName(user.name || '');
        setHandle('');
        setBio('');
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        setProfileImageUri(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const takePhoto = async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        setProfileImageUri(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!displayName.trim()) {
      newErrors.displayName = 'Display name is required';
    }

    if (!handle.trim()) {
      newErrors.handle = 'Username is required';
    } else if (handle.length < 3) {
      newErrors.handle = 'Username must be at least 3 characters';
    } else if (!/^[a-zA-Z0-9_-]+$/.test(handle)) {
      newErrors.handle = 'Username can only contain letters, numbers, underscores, and hyphens';
    }

    if (bio.length > 500) {
      newErrors.bio = 'Bio must be 500 characters or less';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveProfile = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fix the errors in your profile');
      return;
    }

    if (!user?.id) {
      Alert.alert('Error', 'User information not available');
      return;
    }

    setSaving(true);
    try {
      console.log('💾 Saving SoundMoney profile...');

      // Update profile in database
      const updatedProfile = await profileService.updateProfile(user.id, {
        display_name: displayName.trim(),
        bio: bio.trim(),
        profile_image_url: profileImageUri || undefined,
      } as any);

      if (!updatedProfile) {
        Alert.alert('Error', 'Failed to save profile. Please try again.');
        setSaving(false);
        return;
      }

      console.log('✅ Profile saved successfully');
      console.log(`   Display Name: ${displayName.trim()}`);
      console.log(`   Bio: ${bio.trim()}`);

      // Refresh profile cache so MyProfileModal gets updated data
      console.log('🔄 Refreshing profile cache for MyProfileModal...');
      // Force reload by getting fresh profile data
      await profileService.getUserProfile(user.id);

      Alert.alert('Success', 'Your profile has been created successfully! 🎉\n\nReady to start streaming?', [
        {
          text: 'Start Streaming',
          onPress: () => {
            console.log('✅ Profile creation completed - navigating to Music Genres');
            onComplete?.();
            onClose();
          },
        },
      ]);
    } catch (error) {
      console.error('❌ Error saving profile:', error);
      Alert.alert('Error', 'Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleImagePress = () => {
    Alert.alert('Change Profile Photo', 'Choose an option', [
      {
        text: 'Take Photo',
        onPress: takePhoto,
      },
      {
        text: 'Choose from Library',
        onPress: pickImage,
      },
      {
        text: 'Cancel',
        style: 'cancel',
      },
    ]);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Create Your Profile</Text>
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.brand.accent} />
            <Text style={styles.loadingText}>Loading profile...</Text>
          </View>
        ) : (
          <ScrollView
            style={styles.content}
            contentContainerStyle={styles.contentContainer}
            showsVerticalScrollIndicator={false}
          >
            {/* Profile Image Section */}
            <View style={styles.imageSection}>
              <Text style={styles.sectionTitle}>Profile Photo</Text>
              <TouchableOpacity
                style={styles.imageContainer}
                onPress={handleImagePress}
              >
                {profileImageUri ? (
                  <Image
                    source={{ uri: profileImageUri }}
                    style={styles.profileImage}
                  />
                ) : (
                  <View style={styles.placeholderImage}>
                    <Ionicons name="person" size={60} color={colors.text.secondary} />
                  </View>
                )}
                <View style={styles.cameraIconContainer}>
                  <Ionicons name="camera" size={16} color={colors.text.inverse} />
                </View>
              </TouchableOpacity>
              <Text style={styles.imageHint}>Tap to add or change photo</Text>
            </View>

            {/* Display Name */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Display Name *</Text>
              <TextInput
                style={[
                  styles.input,
                  errors.displayName && styles.inputError,
                ]}
                placeholder="Your display name"
                placeholderTextColor={colors.text.secondary}
                value={displayName}
                onChangeText={setDisplayName}
                editable={!saving}
              />
              {errors.displayName && (
                <Text style={styles.errorText}>{errors.displayName}</Text>
              )}
            </View>

            {/* Username/Handle */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Username *</Text>
              <View style={styles.handleInputContainer}>
                <Text style={styles.handlePrefix}>@</Text>
                <TextInput
                  style={[
                    styles.handleInput,
                    errors.handle && styles.inputError,
                  ]}
                  placeholder="soundmoney_fan"
                  placeholderTextColor={colors.text.secondary}
                  value={handle}
                  onChangeText={setHandle}
                  editable={!saving}
                />
              </View>
              {errors.handle && (
                <Text style={styles.errorText}>{errors.handle}</Text>
              )}
            </View>

            {/* Bio */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Bio</Text>
              <TextInput
                style={[
                  styles.bioInput,
                  errors.bio && styles.inputError,
                ]}
                placeholder="Tell us about yourself..."
                placeholderTextColor={colors.text.secondary}
                value={bio}
                onChangeText={setBio}
                maxLength={500}
                multiline
                editable={!saving}
              />
              <Text style={styles.bioCharCount}>{bio.length}/500</Text>
              {errors.bio && (
                <Text style={styles.errorText}>{errors.bio}</Text>
              )}
            </View>

            {/* Save Button */}
            <TouchableOpacity
              style={[
                styles.saveButton,
                saving && styles.saveButtonDisabled
              ]}
              onPress={handleSaveProfile}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.background.primary} />
              ) : (
                <Text style={styles.saveButtonText}>Save Profile</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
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
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  headerTitle: {
    ...typography.heading,
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.md,
  },
  imageSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  imageContainer: {
    position: 'relative',
    marginBottom: spacing.md,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.background.card,
  },
  placeholderImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.background.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraIconContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brand.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageHint: {
    ...typography.small,
    color: colors.text.secondary,
  },
  formGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  input: {
    ...typography.body,
    backgroundColor: colors.background.card,
    color: colors.text.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  inputError: {
    borderColor: colors.error,
  },
  handleInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border.primary,
    paddingLeft: spacing.md,
  },
  handlePrefix: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  handleInput: {
    ...typography.body,
    color: colors.text.primary,
    flex: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
  },
  bioInput: {
    ...typography.body,
    backgroundColor: colors.background.card,
    color: colors.text.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border.primary,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  bioCharCount: {
    ...typography.small,
    color: colors.text.secondary,
    marginTop: spacing.sm,
    textAlign: 'right',
  },
  errorText: {
    ...typography.small,
    color: colors.error,
    marginTop: spacing.sm,
  },
  saveButton: {
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.background.primary,
  },
});
