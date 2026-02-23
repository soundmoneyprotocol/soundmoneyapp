import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography } from '../theme/colors';

interface PrivacyToolsModalProps {
  visible: boolean;
  onClose: () => void;
}

interface PrivacySetting {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
  icon: string;
}

export const PrivacyToolsModal: React.FC<PrivacyToolsModalProps> = ({
  visible,
  onClose,
}) => {
  const [privacySettings, setPrivacySettings] = useState<PrivacySetting[]>([
    {
      id: 'listen-history',
      title: 'Share Listening History',
      description: 'Allow other artists to see what you listen to for personalized recommendations',
      enabled: true,
      icon: '🎵',
    },
    {
      id: 'earnings-data',
      title: 'Share Earnings Data',
      description: 'Display your streaming earnings publicly to build credibility',
      enabled: false,
      icon: '💰',
    },
    {
      id: 'metadata-analytics',
      title: 'Share Metadata Analytics',
      description: 'Allow Liquidity Providers to analyze your streaming patterns',
      enabled: true,
      icon: '📊',
    },
    {
      id: 'profile-visibility',
      title: 'Public Profile',
      description: 'Make your artist profile visible to other users',
      enabled: true,
      icon: '👤',
    },
    {
      id: 'fan-interaction',
      title: 'Allow Fan Messages',
      description: 'Let fans contact you directly through SoundMoney',
      enabled: true,
      icon: '💬',
    },
    {
      id: 'data-monetization',
      title: 'Data Monetization Program',
      description: 'Earn BZY by sharing your anonymized streaming data with researchers',
      enabled: false,
      icon: '📈',
    },
  ]);

  const handleToggleSetting = (id: string) => {
    setPrivacySettings(
      privacySettings.map((setting) =>
        setting.id === id ? { ...setting, enabled: !setting.enabled } : setting
      )
    );
  };

  const handleSave = () => {
    console.log('💾 Saving privacy settings:', privacySettings);
    Alert.alert(
      'Settings Saved',
      'Your privacy settings have been updated successfully!',
      [
        {
          text: 'OK',
          onPress: onClose,
        },
      ]
    );
  };

  const handleResetToDefault = () => {
    Alert.alert(
      'Reset to Default',
      'Are you sure you want to reset all privacy settings to their default values?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Reset',
          onPress: () => {
            setPrivacySettings(
              privacySettings.map((setting) => ({
                ...setting,
                enabled:
                  setting.id === 'listen-history' ||
                  setting.id === 'metadata-analytics' ||
                  setting.id === 'profile-visibility' ||
                  setting.id === 'fan-interaction',
              }))
            );
            Alert.alert('Reset Complete', 'Privacy settings have been reset to defaults.');
          },
          style: 'destructive',
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={[colors.background.primary, colors.background.secondary]}
          style={styles.gradient}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>🔐 Privacy Tools</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.text.primary} />
            </TouchableOpacity>
          </View>

          {/* Description */}
          <View style={styles.descriptionContainer}>
            <Text style={styles.descriptionText}>
              Manage how your streaming data is shared and monetized. Control your privacy while
              earning BZY tokens.
            </Text>
          </View>

          {/* Settings List */}
          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            <View style={styles.settingsContainer}>
              {privacySettings.map((setting) => (
                <View key={setting.id} style={styles.settingItem}>
                  <View style={styles.settingContent}>
                    <View style={styles.settingHeader}>
                      <Text style={styles.settingIcon}>{setting.icon}</Text>
                      <Text style={styles.settingTitle}>{setting.title}</Text>
                    </View>
                    <Text style={styles.settingDescription}>{setting.description}</Text>
                  </View>
                  <Switch
                    style={styles.settingToggle}
                    value={setting.enabled}
                    onValueChange={() => handleToggleSetting(setting.id)}
                    trackColor={{
                      false: colors.border.primary,
                      true: colors.brand.accent + '50',
                    }}
                    thumbColor={setting.enabled ? colors.brand.accent : colors.text.secondary}
                  />
                </View>
              ))}
            </View>

            {/* Information Section */}
            <View style={styles.infoSection}>
              <Text style={styles.infoTitle}>💡 How Your Data Works</Text>

              <View style={styles.infoItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.infoText}>
                  Listening history helps personalize recommendations for you and other artists
                </Text>
              </View>

              <View style={styles.infoItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.infoText}>
                  Metadata analytics help Liquidity Providers optimize their strategies
                </Text>
              </View>

              <View style={styles.infoItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.infoText}>
                  Data monetization programs reward you with extra BZY for sharing insights
                </Text>
              </View>

              <View style={styles.infoItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.brand.accent} />
                <Text style={styles.infoText}>
                  All data sharing is encrypted and your identity remains anonymous
                </Text>
              </View>
            </View>

            {/* Privacy Policy Link */}
            <View style={styles.policyContainer}>
              <TouchableOpacity>
                <Text style={styles.policyLink}>📋 Read Our Privacy Policy</Text>
              </TouchableOpacity>
              <TouchableOpacity>
                <Text style={styles.policyLink}>⚖️ Terms of Data Usage</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.resetButton} onPress={handleResetToDefault}>
              <Text style={styles.resetButtonText}>Reset to Default</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>Save Settings</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  gradient: {
    flex: 1,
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
  descriptionContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.brand.accent + '10',
  },
  descriptionText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  settingsContainer: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  settingContent: {
    flex: 1,
    marginRight: spacing.md,
  },
  settingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  settingIcon: {
    fontSize: 20,
    marginRight: spacing.sm,
  },
  settingTitle: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
  },
  settingDescription: {
    ...typography.small,
    color: colors.text.secondary,
  },
  settingToggle: {
    marginLeft: spacing.sm,
  },
  infoSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
  },
  infoTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  infoText: {
    ...typography.small,
    color: colors.text.secondary,
    flex: 1,
  },
  policyContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  policyLink: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  resetButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.text.secondary,
    alignItems: 'center',
  },
  resetButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.secondary,
  },
  saveButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
  },
  saveButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.background.primary,
  },
});
