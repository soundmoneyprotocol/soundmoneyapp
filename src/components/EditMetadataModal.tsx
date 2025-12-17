import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';

const { height } = Dimensions.get('window');

interface EditMetadataModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (metadata: MetadataForm) => void;
}

interface MetadataForm {
  artist: string;
  contractAddress: string;
  songTitle: string;
  dateOfRecording: string;
  licensing: string;
}

export const EditMetadataModal: React.FC<EditMetadataModalProps> = ({
  visible,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<MetadataForm>({
    artist: '',
    contractAddress: '0x123123abcdef123456789002aedw4...',
    songTitle: '',
    dateOfRecording: '',
    licensing: 'Standard',
  });

  const [showLicensingDropdown, setShowLicensingDropdown] = useState(false);

  const licensingOptions = ['Standard', 'Creative Commons', 'Royalty Free', 'Custom'];

  const handleInputChange = (field: keyof MetadataForm, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = () => {
    onSave(formData);
    onClose();
  };

  const handleLicensingSelect = (option: string) => {
    handleInputChange('licensing', option);
    setShowLicensingDropdown(false);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.text.secondary} />
          </TouchableOpacity>

          <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
            Edit Metadata
          </Text>

          <TouchableOpacity onPress={handleSave}>
            <Text style={[styles.saveButton, { color: colors.brand.accent }]}>
              Save
            </Text>
          </TouchableOpacity>
        </View>

        {/* Form Content */}
        <View style={styles.content}>
          {/* Artist Field */}
          <View style={styles.fieldContainer}>
            <Text style={[styles.fieldLabel, { color: colors.text.secondary }]}>
              Artist
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background.card, color: colors.text.primary }]}
              value={formData.artist}
              onChangeText={(value) => handleInputChange('artist', value)}
              placeholder="Enter artist name"
              placeholderTextColor={colors.text.secondary}
            />
          </View>

          {/* Contract Address Field */}
          <View style={styles.fieldContainer}>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background.card, color: colors.text.primary }]}
              value={formData.contractAddress}
              onChangeText={(value) => handleInputChange('contractAddress', value)}
              placeholder="Contract address"
              placeholderTextColor={colors.text.secondary}
              selectTextOnFocus
            />
          </View>

          {/* Song Title Field */}
          <View style={styles.fieldContainer}>
            <Text style={[styles.fieldLabel, { color: colors.text.secondary }]}>
              Song Title
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background.card, color: colors.text.primary }]}
              value={formData.songTitle}
              onChangeText={(value) => handleInputChange('songTitle', value)}
              placeholder="Enter song title"
              placeholderTextColor={colors.text.secondary}
            />
          </View>

          {/* Date of Recording Field */}
          <View style={styles.fieldContainer}>
            <Text style={[styles.fieldLabel, { color: colors.text.secondary }]}>
              Date of recording
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background.card, color: colors.text.primary }]}
              value={formData.dateOfRecording}
              onChangeText={(value) => handleInputChange('dateOfRecording', value)}
              placeholder="Select date"
              placeholderTextColor={colors.text.secondary}
            />
          </View>

          {/* Licensing Dropdown */}
          <View style={styles.fieldContainer}>
            <Text style={[styles.fieldLabel, { color: colors.text.secondary }]}>
              Licensing
            </Text>
            <TouchableOpacity
              style={[styles.dropdownButton, { backgroundColor: colors.background.card }]}
              onPress={() => setShowLicensingDropdown(!showLicensingDropdown)}
            >
              <Text style={[styles.dropdownText, { color: colors.text.primary }]}>
                {formData.licensing}
              </Text>
              <Ionicons
                name={showLicensingDropdown ? "chevron-up" : "chevron-down"}
                size={20}
                color={colors.text.secondary}
              />
            </TouchableOpacity>

            {/* Dropdown Options */}
            {showLicensingDropdown && (
              <View style={[styles.dropdownOptions, { backgroundColor: colors.background.card }]}>
                {licensingOptions.map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={styles.dropdownOption}
                    onPress={() => handleLicensingSelect(option)}
                  >
                    <Text style={[styles.dropdownOptionText, { color: colors.text.primary }]}>
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <TouchableOpacity style={styles.navButton}>
            <Text style={styles.navIcon}>👥</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navButton}>
            <Text style={styles.navIcon}>🔊</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navButton}>
            <Text style={styles.navIcon}>📄</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.navButton, styles.activeNavButton]}>
            <Text style={styles.navIcon}>📧</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navButton}>
            <Text style={styles.navIcon}>🔥</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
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
    ...typography.h2,
    fontWeight: '600',
  },
  saveButton: {
    ...typography.body,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  fieldContainer: {
    marginBottom: spacing.xl,
  },
  fieldLabel: {
    ...typography.body,
    fontWeight: '500',
    marginBottom: spacing.sm,
  },
  input: {
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.body,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  dropdownText: {
    ...typography.body,
  },
  dropdownOptions: {
    marginTop: spacing.xs,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border.primary,
    overflow: 'hidden',
  },
  dropdownOption: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  dropdownOptionText: {
    ...typography.body,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.md,
    backgroundColor: colors.background.card,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeNavButton: {
    backgroundColor: colors.brand.orange,
  },
  navIcon: {
    fontSize: 18,
  },
});