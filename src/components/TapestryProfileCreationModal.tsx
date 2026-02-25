import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { tapestryService } from '../services/tapestryService';
import { walletManagementService } from '../services/walletManagementService';

interface TapestryProfileCreationModalProps {
  visible: boolean;
  onClose: () => void;
}

export const TapestryProfileCreationModal: React.FC<TapestryProfileCreationModalProps> = ({
  visible,
  onClose,
}) => {
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState('');
  const [loading, setLoading] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);

  React.useEffect(() => {
    if (visible) {
      // Load wallet address when modal becomes visible
      loadWalletAddress();
    }
  }, [visible]);

  const loadWalletAddress = async () => {
    try {
      const wallet = await walletManagementService.getPrimaryWallet();
      if (wallet?.address) {
        setWalletAddress(wallet.address);
      }
    } catch (error) {
      console.error('❌ Failed to load wallet:', error);
    }
  };

  const validateUsername = (name: string): boolean => {
    // 3-20 characters, alphanumeric with underscore and dash
    const regex = /^[a-zA-Z0-9_-]{3,20}$/;
    return regex.test(name);
  };

  const handleCreateProfile = async () => {
    if (!username.trim()) {
      Alert.alert('Error', 'Username is required');
      return;
    }

    if (!validateUsername(username)) {
      Alert.alert(
        'Invalid Username',
        'Username must be 3-20 characters with letters, numbers, underscore, or dash'
      );
      return;
    }

    if (!walletAddress) {
      Alert.alert('Error', 'No wallet connected. Please connect a wallet first.');
      return;
    }

    setLoading(true);
    try {
      const result = await tapestryService.createProfile(walletAddress, {
        username: username.trim(),
        bio: bio.trim(),
        avatar: avatar.trim(),
      });

      if (result.success) {
        Alert.alert(
          'Success',
          'Your Tapestry profile has been created! You can now join the social network.',
          [
            {
              text: 'OK',
              onPress: () => {
                setUsername('');
                setBio('');
                setAvatar('');
                onClose();
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to create profile');
      }
    } catch (error) {
      console.error('❌ Profile creation error:', error);
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>Create Tapestry Profile</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Description */}
          <View style={styles.descriptionBox}>
            <Ionicons name="information-circle" size={20} color={colors.primary} />
            <Text style={styles.description}>
              Join the Tapestry social network and connect with other artists and creators
            </Text>
          </View>

          {/* Wallet Info */}
          {walletAddress && (
            <View style={styles.walletBox}>
              <Text style={styles.walletLabel}>Connected Wallet</Text>
              <Text style={styles.walletAddress}>
                {walletAddress.substring(0, 8)}...{walletAddress.substring(walletAddress.length - 8)}
              </Text>
            </View>
          )}

          {/* Username Field */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Username *</Text>
            <Text style={styles.hint}>3-20 characters (letters, numbers, _, -)</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your username"
              placeholderTextColor={colors.text.secondary}
              value={username}
              onChangeText={setUsername}
              editable={!loading}
              maxLength={20}
            />
            <Text style={styles.charCount}>{username.length}/20</Text>
          </View>

          {/* Bio Field */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Bio</Text>
            <Text style={styles.hint}>Tell people about yourself</Text>
            <TextInput
              style={[styles.input, styles.bioInput]}
              placeholder="Enter your bio"
              placeholderTextColor={colors.text.secondary}
              value={bio}
              onChangeText={setBio}
              editable={!loading}
              maxLength={200}
              multiline
              numberOfLines={4}
            />
            <Text style={styles.charCount}>{bio.length}/200</Text>
          </View>

          {/* Avatar URL Field */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Avatar URL</Text>
            <Text style={styles.hint}>Link to your profile picture</Text>
            <TextInput
              style={styles.input}
              placeholder="https://..."
              placeholderTextColor={colors.text.secondary}
              value={avatar}
              onChangeText={setAvatar}
              editable={!loading}
            />
          </View>

          {/* Features */}
          <View style={styles.featuresBox}>
            <Text style={styles.featuresTitle}>With Tapestry, you can:</Text>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
              <Text style={styles.featureText}>Create a social profile</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
              <Text style={styles.featureText}>Follow other creators</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
              <Text style={styles.featureText}>Like and comment on content</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
              <Text style={styles.featureText}>Build your creator network</Text>
            </View>
          </View>

          {/* Links */}
          <View style={styles.linksBox}>
            <Text style={styles.linksTitle}>Learn More</Text>
            <TouchableOpacity style={styles.linkButton}>
              <Ionicons name="open-outline" size={16} color={colors.primary} />
              <Text style={styles.linkText}>Tapestry Documentation</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.button, styles.cancelButton]}
            onPress={onClose}
            disabled={loading}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.createButton, loading && styles.buttonDisabled]}
            onPress={handleCreateProfile}
            disabled={loading || !username.trim() || !walletAddress}
          >
            {loading ? (
              <ActivityIndicator color={colors.background} size="small" />
            ) : (
              <Text style={styles.createButtonText}>Create Profile</Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  closeButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: typography.sizes.lg,
    fontWeight: '600',
    color: colors.text.primary,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  descriptionBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  description: {
    flex: 1,
    marginLeft: spacing.md,
    fontSize: typography.sizes.sm,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  walletBox: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  walletLabel: {
    fontSize: typography.sizes.xs,
    color: colors.text.secondary,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  walletAddress: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.text.primary,
    fontFamily: 'monospace',
  },
  formGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  hint: {
    fontSize: typography.sizes.xs,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.sizes.sm,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  bioInput: {
    textAlignVertical: 'top',
    paddingTop: spacing.md,
  },
  charCount: {
    fontSize: typography.sizes.xs,
    color: colors.text.secondary,
    textAlign: 'right',
  },
  featuresBox: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  featuresTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  featureText: {
    fontSize: typography.sizes.sm,
    color: colors.text.primary,
    marginLeft: spacing.sm,
  },
  linksBox: {
    marginBottom: spacing.xl,
  },
  linksTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  linkText: {
    fontSize: typography.sizes.sm,
    color: colors.primary,
    marginLeft: spacing.sm,
    textDecorationLine: 'underline',
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  button: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelButtonText: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.text.primary,
  },
  createButton: {
    backgroundColor: colors.primary,
  },
  createButtonText: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.background,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
