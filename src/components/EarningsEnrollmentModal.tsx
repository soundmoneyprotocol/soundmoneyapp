import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { colors, spacing, typography } from '../theme/colors';
import {
  SocialPlatform,
  StableCoin,
  PrivacyShareLevel,
  SocialMediaConnection,
  PrivacyConsent,
  BankAccountInfo,
  WalletConnection,
  EarningsSettings,
  EnrollmentApplication,
  earningsEnrollmentService,
} from '../services/earningsEnrollmentService';

interface EarningsEnrollmentModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (enrollment: EnrollmentApplication) => void;
}

type FormStep = 'basic' | 'social' | 'privacy' | 'payment' | 'settings' | 'review';

export const EarningsEnrollmentModal: React.FC<EarningsEnrollmentModalProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  const [currentStep, setCurrentStep] = useState<FormStep>('basic');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Basic Information
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');

  // Social Media
  const [socialConnections, setSocialConnections] = useState<SocialMediaConnection[]>([]);
  const [socialPlatform, setSocialPlatform] = useState<SocialPlatform>(SocialPlatform.INSTAGRAM);
  const [socialUsername, setSocialUsername] = useState('');

  // Privacy Consent
  const [privacyConsent, setPrivacyConsent] = useState<PrivacyConsent>({
    location_services: false,
    data_sharing: false,
    marketing_communications: false,
    analytics_tracking: false,
    share_level: PrivacyShareLevel.NONE,
    consented_at: '',
  });

  // Payment Methods
  const [paymentMethod, setPaymentMethod] = useState<'bank' | 'crypto' | 'both'>('bank');
  const [bankAccount, setBankAccount] = useState<Partial<BankAccountInfo>>({});
  const [walletConnection, setWalletConnection] = useState<Partial<WalletConnection>>({
    preferred_stablecoin: StableCoin.USDC,
  });

  // Earnings Settings
  const [earningsSettings, setEarningsSettings] = useState<EarningsSettings>({
    auto_conversion_enabled: true,
    conversion_threshold: 100,
    preferred_payout_method: 'bank',
    payout_frequency: 'weekly',
  });

  const programInfo = earningsEnrollmentService.getProgramInfo();

  const steps = [
    { id: 'basic', title: 'Basic Info', subtitle: 'Personal details' },
    { id: 'social', title: 'Social Media', subtitle: 'Connect accounts' },
    { id: 'privacy', title: 'Privacy', subtitle: 'Data & sharing' },
    { id: 'payment', title: 'Payment', subtitle: 'Bank or crypto' },
    { id: 'settings', title: 'Earnings', subtitle: 'Payout preferences' },
    { id: 'review', title: 'Review', subtitle: 'Confirm details' },
  ];

  const getCurrentStepIndex = () => steps.findIndex(step => step.id === currentStep);

  const handleNext = () => {
    const currentIndex = getCurrentStepIndex();
    if (currentIndex < steps.length - 1) {
      setCurrentStep(steps[currentIndex + 1].id as FormStep);
    }
  };

  const handleBack = () => {
    const currentIndex = getCurrentStepIndex();
    if (currentIndex > 0) {
      setCurrentStep(steps[currentIndex - 1].id as FormStep);
    }
  };

  const addSocialConnection = () => {
    if (!socialUsername.trim()) {
      Alert.alert('Error', 'Please enter a username');
      return;
    }

    const newConnection: SocialMediaConnection = {
      platform: socialPlatform,
      username: socialUsername,
      verified: false,
      profile_url: `https://${socialPlatform}.com/${socialUsername}`,
    };

    setSocialConnections([...socialConnections, newConnection]);
    setSocialUsername('');
  };

  const removeSocialConnection = (index: number) => {
    setSocialConnections(socialConnections.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (socialConnections.length === 0) {
      Alert.alert('Error', 'Please connect at least one social media account');
      return;
    }

    if (!privacyConsent.data_sharing) {
      Alert.alert('Error', 'Data sharing consent is required to participate in the earnings program');
      return;
    }

    if (paymentMethod !== 'crypto' && (!bankAccount.bank_name || !bankAccount.routing_number)) {
      Alert.alert('Error', 'Please provide bank account information');
      return;
    }

    setIsSubmitting(true);

    try {
      const enrollmentData = {
        user_id: `user_${Date.now()}`, // In real app, get from auth
        email,
        full_name: fullName,
        phone: phone || undefined,
        social_connections: socialConnections,
        privacy_consent: {
          ...privacyConsent,
          consented_at: new Date().toISOString(),
        },
        bank_account: paymentMethod !== 'crypto' ? {
          ...bankAccount,
          verified: false,
          connected_at: new Date().toISOString(),
        } as BankAccountInfo : undefined,
        wallet_connection: paymentMethod !== 'bank' ? {
          wallet_type: 'magic_link',
          wallet_address: '0x' + Math.random().toString(16).substr(2, 40),
          ...walletConnection,
          connected_at: new Date().toISOString(),
          verified: false,
        } as WalletConnection : undefined,
        earnings_settings: earningsSettings,
      };

      const newEnrollment = await earningsEnrollmentService.createEnrollment(enrollmentData);
      onSuccess(newEnrollment);
      resetForm();
    } catch (error) {
      Alert.alert('Error', 'Failed to submit enrollment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setCurrentStep('basic');
    setEmail('');
    setFullName('');
    setPhone('');
    setSocialConnections([]);
    setSocialUsername('');
    setPrivacyConsent({
      location_services: false,
      data_sharing: false,
      marketing_communications: false,
      analytics_tracking: false,
      share_level: PrivacyShareLevel.NONE,
      consented_at: '',
    });
    setBankAccount({});
    setWalletConnection({ preferred_stablecoin: StableCoin.USDC });
    setEarningsSettings({
      auto_conversion_enabled: true,
      conversion_threshold: 100,
      preferred_payout_method: 'bank',
      payout_frequency: 'weekly',
    });
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {steps.map((step, index) => (
        <View key={step.id} style={styles.stepItem}>
          <View style={[
            styles.stepCircle,
            index <= getCurrentStepIndex() && styles.stepCircleActive,
            index < getCurrentStepIndex() && styles.stepCircleCompleted,
          ]}>
            <Text style={[
              styles.stepNumber,
              index <= getCurrentStepIndex() && styles.stepNumberActive,
            ]}>
              {index + 1}
            </Text>
          </View>
          <Text style={styles.stepTitle}>{step.title}</Text>
        </View>
      ))}
    </View>
  );

  const renderBasicInfo = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepHeader}>Let's Get Started</Text>
      <Text style={styles.stepDescription}>
        Welcome to the BEZY Creator Earnings Program! Start earning BEZY tokens for your content and engagement.
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Full Name *</Text>
        <TextInput
          style={styles.input}
          value={fullName}
          onChangeText={setFullName}
          placeholder="Enter your full name"
          placeholderTextColor={colors.text.secondary}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Email Address *</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="your@email.com"
          placeholderTextColor={colors.text.secondary}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Phone Number (Optional)</Text>
        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          placeholder="+1 (555) 123-4567"
          placeholderTextColor={colors.text.secondary}
          keyboardType="phone-pad"
        />
      </View>

      <View style={styles.earningsPreview}>
        <Text style={styles.earningsTitle}>🎵 How You'll Earn</Text>
        {programInfo.earning_methods.slice(0, 3).map((method, index) => (
          <View key={index} style={styles.earningMethod}>
            <Text style={styles.earningIcon}>{method.icon}</Text>
            <View style={styles.earningDetails}>
              <Text style={styles.earningMethodName}>{method.method}</Text>
              <Text style={styles.earningRate}>{method.rate}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  const renderSocialMedia = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepHeader}>Connect Social Media</Text>
      <Text style={styles.stepDescription}>
        Connect your social media accounts to verify your creator status and track earnings from content engagement.
      </Text>

      <View style={styles.socialForm}>
        <Text style={styles.inputLabel}>Platform</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.platformSelector}>
          {Object.values(SocialPlatform).map((platform) => (
            <TouchableOpacity
              key={platform}
              style={[
                styles.platformChip,
                socialPlatform === platform && styles.platformChipSelected,
              ]}
              onPress={() => setSocialPlatform(platform)}
            >
              <Text style={[
                styles.platformChipText,
                socialPlatform === platform && styles.platformChipTextSelected,
              ]}>
                {platform.charAt(0).toUpperCase() + platform.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Username</Text>
          <View style={styles.usernameInput}>
            <TextInput
              style={styles.input}
              value={socialUsername}
              onChangeText={setSocialUsername}
              placeholder={`Your ${socialPlatform} username`}
              placeholderTextColor={colors.text.secondary}
              autoCapitalize="none"
            />
            <TouchableOpacity style={styles.addButton} onPress={addSocialConnection}>
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {socialConnections.length > 0 && (
        <View style={styles.connectedAccounts}>
          <Text style={styles.sectionTitle}>Connected Accounts</Text>
          {socialConnections.map((connection, index) => (
            <View key={index} style={styles.connectedAccount}>
              <View style={styles.accountInfo}>
                <Text style={styles.accountPlatform}>
                  {connection.platform.charAt(0).toUpperCase() + connection.platform.slice(1)}
                </Text>
                <Text style={styles.accountUsername}>@{connection.username}</Text>
              </View>
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeSocialConnection(index)}
              >
                <Text style={styles.removeButtonText}>Remove</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  const renderPrivacy = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepHeader}>Privacy & Data Sharing</Text>
      <Text style={styles.stepDescription}>
        Control how your data is used and what information you'd like to share with your community.
      </Text>

      <View style={styles.privacySection}>
        <View style={styles.privacyItem}>
          <View style={styles.privacyTextContainer}>
            <Text style={styles.privacyTitle}>Location Services</Text>
            <Text style={styles.privacyDescription}>
              Allow location-based features and regional content recommendations
            </Text>
          </View>
          <Switch
            value={privacyConsent.location_services}
            onValueChange={(value) => setPrivacyConsent(prev => ({ ...prev, location_services: value }))}
            trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
          />
        </View>

        <View style={styles.privacyItem}>
          <View style={styles.privacyTextContainer}>
            <Text style={styles.privacyTitle}>Data Sharing *</Text>
            <Text style={styles.privacyDescription}>
              Required: Share performance data to calculate earnings and payouts
            </Text>
          </View>
          <Switch
            value={privacyConsent.data_sharing}
            onValueChange={(value) => setPrivacyConsent(prev => ({ ...prev, data_sharing: value }))}
            trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
          />
        </View>

        <View style={styles.privacyItem}>
          <View style={styles.privacyTextContainer}>
            <Text style={styles.privacyTitle}>Marketing Communications</Text>
            <Text style={styles.privacyDescription}>
              Receive updates about new earning opportunities and program features
            </Text>
          </View>
          <Switch
            value={privacyConsent.marketing_communications}
            onValueChange={(value) => setPrivacyConsent(prev => ({ ...prev, marketing_communications: value }))}
            trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
          />
        </View>

        <View style={styles.privacyItem}>
          <View style={styles.privacyTextContainer}>
            <Text style={styles.privacyTitle}>Analytics Tracking</Text>
            <Text style={styles.privacyDescription}>
              Help us improve the platform with anonymous usage analytics
            </Text>
          </View>
          <Switch
            value={privacyConsent.analytics_tracking}
            onValueChange={(value) => setPrivacyConsent(prev => ({ ...prev, analytics_tracking: value }))}
            trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
          />
        </View>
      </View>

      <View style={styles.shareLevel}>
        <Text style={styles.inputLabel}>Who can see your creator profile?</Text>
        {Object.values(PrivacyShareLevel).map((level) => (
          <TouchableOpacity
            key={level}
            style={[
              styles.shareOption,
              privacyConsent.share_level === level && styles.shareOptionSelected,
            ]}
            onPress={() => setPrivacyConsent(prev => ({ ...prev, share_level: level }))}
          >
            <Text style={[
              styles.shareOptionText,
              privacyConsent.share_level === level && styles.shareOptionTextSelected,
            ]}>
              {level === PrivacyShareLevel.FANS_ONLY ? '👥 Fans Only' :
               level === PrivacyShareLevel.ARTISTS_ONLY ? '🎤 Artists Only' :
               level === PrivacyShareLevel.BOTH ? '🌟 Fans & Artists' : '🔒 Private'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderPayment = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepHeader}>Payment Methods</Text>
      <Text style={styles.stepDescription}>
        Choose how you'd like to receive your BEZY earnings. You can connect both bank and crypto options.
      </Text>

      <View style={styles.paymentMethodSelector}>
        <TouchableOpacity
          style={[styles.paymentOption, paymentMethod === 'bank' && styles.paymentOptionSelected]}
          onPress={() => setPaymentMethod('bank')}
        >
          <Text style={styles.paymentOptionTitle}>🏦 Bank Account</Text>
          <Text style={styles.paymentOptionDescription}>Convert BEZY to USD via stablecoins</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.paymentOption, paymentMethod === 'crypto' && styles.paymentOptionSelected]}
          onPress={() => setPaymentMethod('crypto')}
        >
          <Text style={styles.paymentOptionTitle}>🔗 Crypto Wallet</Text>
          <Text style={styles.paymentOptionDescription}>Receive stablecoins directly</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.paymentOption, paymentMethod === 'both' && styles.paymentOptionSelected]}
          onPress={() => setPaymentMethod('both')}
        >
          <Text style={styles.paymentOptionTitle}>💼 Both Options</Text>
          <Text style={styles.paymentOptionDescription}>Maximum flexibility</Text>
        </TouchableOpacity>
      </View>

      {(paymentMethod === 'bank' || paymentMethod === 'both') && (
        <View style={styles.bankSection}>
          <Text style={styles.sectionTitle}>Bank Account Information</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Bank Name</Text>
            <TextInput
              style={styles.input}
              value={bankAccount.bank_name || ''}
              onChangeText={(text) => setBankAccount(prev => ({ ...prev, bank_name: text }))}
              placeholder="Chase, Bank of America, etc."
              placeholderTextColor={colors.text.secondary}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Account Holder Name</Text>
            <TextInput
              style={styles.input}
              value={bankAccount.account_holder_name || ''}
              onChangeText={(text) => setBankAccount(prev => ({ ...prev, account_holder_name: text }))}
              placeholder="Full name on account"
              placeholderTextColor={colors.text.secondary}
            />
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, styles.inputHalf]}>
              <Text style={styles.inputLabel}>Routing Number</Text>
              <TextInput
                style={styles.input}
                value={bankAccount.routing_number || ''}
                onChangeText={(text) => setBankAccount(prev => ({ ...prev, routing_number: text }))}
                placeholder="9-digit number"
                placeholderTextColor={colors.text.secondary}
                keyboardType="number-pad"
              />
            </View>
            <View style={[styles.inputGroup, styles.inputHalf]}>
              <Text style={styles.inputLabel}>Account Type</Text>
              <View style={styles.accountTypeSelector}>
                <TouchableOpacity
                  style={[
                    styles.accountTypeOption,
                    bankAccount.account_type === 'checking' && styles.accountTypeOptionSelected,
                  ]}
                  onPress={() => setBankAccount(prev => ({ ...prev, account_type: 'checking' as const }))}
                >
                  <Text style={styles.accountTypeText}>Checking</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.accountTypeOption,
                    bankAccount.account_type === 'savings' && styles.accountTypeOptionSelected,
                  ]}
                  onPress={() => setBankAccount(prev => ({ ...prev, account_type: 'savings' as const }))}
                >
                  <Text style={styles.accountTypeText}>Savings</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      )}

      {(paymentMethod === 'crypto' || paymentMethod === 'both') && (
        <View style={styles.cryptoSection}>
          <Text style={styles.sectionTitle}>Crypto Wallet</Text>

          <View style={styles.stablecoinSelector}>
            <Text style={styles.inputLabel}>Preferred Stablecoin</Text>
            <View style={styles.stablecoinGrid}>
              {Object.values(StableCoin).map((coin) => (
                <TouchableOpacity
                  key={coin}
                  style={[
                    styles.stablecoinOption,
                    walletConnection.preferred_stablecoin === coin && styles.stablecoinOptionSelected,
                  ]}
                  onPress={() => setWalletConnection(prev => ({ ...prev, preferred_stablecoin: coin }))}
                >
                  <Text style={styles.stablecoinText}>
                    {coin.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.walletInfo}>
            <Text style={styles.walletInfoTitle}>🔗 Magic Link Wallet</Text>
            <Text style={styles.walletInfoDescription}>
              We'll create a secure wallet for you using Magic Link. No seed phrases to remember!
            </Text>
          </View>
        </View>
      )}
    </View>
  );

  const renderSettings = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepHeader}>Earnings Preferences</Text>
      <Text style={styles.stepDescription}>
        Configure how and when you'd like to receive your BEZY earnings.
      </Text>

      <View style={styles.settingsSection}>
        <View style={styles.settingItem}>
          <View style={styles.settingTextContainer}>
            <Text style={styles.settingTitle}>Auto-Convert to Stablecoins</Text>
            <Text style={styles.settingDescription}>
              Automatically convert BEZY to stablecoins when threshold is reached
            </Text>
          </View>
          <Switch
            value={earningsSettings.auto_conversion_enabled}
            onValueChange={(value) => setEarningsSettings(prev => ({ ...prev, auto_conversion_enabled: value }))}
            trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
          />
        </View>

        {earningsSettings.auto_conversion_enabled && (
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Conversion Threshold (BEZY)</Text>
            <TextInput
              style={styles.input}
              value={earningsSettings.conversion_threshold.toString()}
              onChangeText={(text) => setEarningsSettings(prev => ({
                ...prev,
                conversion_threshold: parseInt(text) || 0
              }))}
              placeholder="100"
              placeholderTextColor={colors.text.secondary}
              keyboardType="number-pad"
            />
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Preferred Payout Method</Text>
          <View style={styles.payoutMethodSelector}>
            <TouchableOpacity
              style={[
                styles.payoutOption,
                earningsSettings.preferred_payout_method === 'bank' && styles.payoutOptionSelected,
              ]}
              onPress={() => setEarningsSettings(prev => ({ ...prev, preferred_payout_method: 'bank' }))}
            >
              <Text style={styles.payoutOptionText}>Bank</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.payoutOption,
                earningsSettings.preferred_payout_method === 'crypto' && styles.payoutOptionSelected,
              ]}
              onPress={() => setEarningsSettings(prev => ({ ...prev, preferred_payout_method: 'crypto' }))}
            >
              <Text style={styles.payoutOptionText}>Crypto</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Payout Frequency</Text>
          <View style={styles.frequencySelector}>
            {['daily', 'weekly', 'monthly'].map((freq) => (
              <TouchableOpacity
                key={freq}
                style={[
                  styles.frequencyOption,
                  earningsSettings.payout_frequency === freq && styles.frequencyOptionSelected,
                ]}
                onPress={() => setEarningsSettings(prev => ({ ...prev, payout_frequency: freq as any }))}
              >
                <Text style={styles.frequencyOptionText}>
                  {freq.charAt(0).toUpperCase() + freq.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </View>
  );

  const renderReview = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepHeader}>Review & Submit</Text>
      <Text style={styles.stepDescription}>
        Please review your information before submitting your earnings enrollment application.
      </Text>

      <View style={styles.reviewSection}>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewTitle}>Personal Information</Text>
          <Text style={styles.reviewText}>{fullName}</Text>
          <Text style={styles.reviewText}>{email}</Text>
          {phone && <Text style={styles.reviewText}>{phone}</Text>}
        </View>

        <View style={styles.reviewItem}>
          <Text style={styles.reviewTitle}>Social Media ({socialConnections.length} accounts)</Text>
          {socialConnections.map((connection, index) => (
            <Text key={index} style={styles.reviewText}>
              {connection.platform.charAt(0).toUpperCase() + connection.platform.slice(1)}: @{connection.username}
            </Text>
          ))}
        </View>

        <View style={styles.reviewItem}>
          <Text style={styles.reviewTitle}>Privacy Settings</Text>
          <Text style={styles.reviewText}>Data Sharing: {privacyConsent.data_sharing ? 'Enabled' : 'Disabled'}</Text>
          <Text style={styles.reviewText}>Share Level: {privacyConsent.share_level.replace('_', ' ')}</Text>
        </View>

        <View style={styles.reviewItem}>
          <Text style={styles.reviewTitle}>Payment Method</Text>
          <Text style={styles.reviewText}>
            {paymentMethod === 'bank' ? '🏦 Bank Account' :
             paymentMethod === 'crypto' ? '🔗 Crypto Wallet' : '💼 Bank & Crypto'}
          </Text>
          {bankAccount.bank_name && (
            <Text style={styles.reviewText}>Bank: {bankAccount.bank_name}</Text>
          )}
          {walletConnection.preferred_stablecoin && (
            <Text style={styles.reviewText}>Stablecoin: {walletConnection.preferred_stablecoin.toUpperCase()}</Text>
          )}
        </View>

        <View style={styles.reviewItem}>
          <Text style={styles.reviewTitle}>Earnings Settings</Text>
          <Text style={styles.reviewText}>
            Auto-Convert: {earningsSettings.auto_conversion_enabled ? 'Yes' : 'No'}
          </Text>
          <Text style={styles.reviewText}>
            Payout: {earningsSettings.preferred_payout_method} ({earningsSettings.payout_frequency})
          </Text>
        </View>
      </View>

      <View style={styles.termsSection}>
        <Text style={styles.termsText}>
          By submitting this application, you agree to the BEZY Creator Earnings Terms of Service and Privacy Policy.
        </Text>
      </View>
    </View>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 'basic': return renderBasicInfo();
      case 'social': return renderSocialMedia();
      case 'privacy': return renderPrivacy();
      case 'payment': return renderPayment();
      case 'settings': return renderSettings();
      case 'review': return renderReview();
      default: return renderBasicInfo();
    }
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 'basic':
        return email.trim() && fullName.trim();
      case 'social':
        return socialConnections.length > 0;
      case 'privacy':
        return privacyConsent.data_sharing;
      case 'payment':
        if (paymentMethod === 'crypto') return true;
        return bankAccount.bank_name && bankAccount.routing_number && bankAccount.account_holder_name;
      case 'settings':
        return true;
      case 'review':
        return true;
      default:
        return false;
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Earnings Enrollment</Text>
          <View style={styles.placeholder} />
        </View>

        {renderStepIndicator()}

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {renderCurrentStep()}
        </ScrollView>

        <View style={styles.navigation}>
          {currentStep !== 'basic' && (
            <TouchableOpacity style={styles.backButton} onPress={handleBack}>
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          )}

          <View style={styles.navigationSpacer} />

          {currentStep === 'review' ? (
            <TouchableOpacity
              style={[styles.nextButton, !isStepValid() && styles.nextButtonDisabled]}
              onPress={handleSubmit}
              disabled={!isStepValid() || isSubmitting}
            >
              <Text style={styles.nextButtonText}>
                {isSubmitting ? 'Submitting...' : 'Submit Application'}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.nextButton, !isStepValid() && styles.nextButtonDisabled]}
              onPress={handleNext}
              disabled={!isStepValid()}
            >
              <Text style={styles.nextButtonText}>Next</Text>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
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
    backgroundColor: colors.background.card,
  },
  cancelButton: {
    padding: spacing.sm,
  },
  cancelText: {
    ...typography.body,
    color: colors.text.secondary,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
  },
  placeholder: {
    width: 60,
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.background.card,
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  stepCircleActive: {
    backgroundColor: colors.brand.accent,
  },
  stepCircleCompleted: {
    backgroundColor: colors.success.primary,
  },
  stepNumber: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  stepNumberActive: {
    color: colors.text.inverse,
  },
  stepTitle: {
    ...typography.small,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  stepContent: {
    flex: 1,
  },
  stepHeader: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  stepDescription: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  inputGroup: {
    marginBottom: spacing.lg,
  },
  inputLabel: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  input: {
    ...typography.body,
    color: colors.text.primary,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderRadius: 8,
    padding: spacing.md,
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  inputHalf: {
    flex: 1,
  },
  earningsPreview: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    marginTop: spacing.lg,
  },
  earningsTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  earningMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  earningIcon: {
    fontSize: 24,
    marginRight: spacing.md,
  },
  earningDetails: {
    flex: 1,
  },
  earningMethodName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
  },
  earningRate: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '600',
  },
  socialForm: {
    marginBottom: spacing.lg,
  },
  platformSelector: {
    marginBottom: spacing.md,
    marginHorizontal: -spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  platformChip: {
    backgroundColor: colors.background.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  platformChipSelected: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  platformChipText: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '500',
  },
  platformChipTextSelected: {
    color: colors.text.inverse,
  },
  usernameInput: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  addButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
    justifyContent: 'center',
  },
  addButtonText: {
    ...typography.body,
    color: colors.text.inverse,
    fontWeight: '600',
  },
  connectedAccounts: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  connectedAccount: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  accountInfo: {
    flex: 1,
  },
  accountPlatform: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
  },
  accountUsername: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  removeButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  removeButtonText: {
    ...typography.caption,
    color: colors.error.primary,
    fontWeight: '500',
  },
  privacySection: {
    marginBottom: spacing.lg,
  },
  privacyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  privacyTextContainer: {
    flex: 1,
    marginRight: spacing.md,
  },
  privacyTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  privacyDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 16,
  },
  shareLevel: {
    marginTop: spacing.lg,
  },
  shareOption: {
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  shareOptionSelected: {
    backgroundColor: colors.brand.accent + '20',
    borderColor: colors.brand.accent,
  },
  shareOptionText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
  },
  shareOptionTextSelected: {
    color: colors.brand.accent,
  },
  paymentMethodSelector: {
    marginBottom: spacing.lg,
  },
  paymentOption: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  paymentOptionSelected: {
    borderColor: colors.brand.accent,
    backgroundColor: colors.brand.accent + '10',
  },
  paymentOptionTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  paymentOptionDescription: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  bankSection: {
    marginTop: spacing.lg,
  },
  accountTypeSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  accountTypeOption: {
    flex: 1,
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  accountTypeOptionSelected: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  accountTypeText: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '500',
  },
  cryptoSection: {
    marginTop: spacing.lg,
  },
  stablecoinSelector: {
    marginBottom: spacing.lg,
  },
  stablecoinGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  stablecoinOption: {
    backgroundColor: colors.background.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  stablecoinOptionSelected: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  stablecoinText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  walletInfo: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
  },
  walletInfoTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  walletInfoDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  settingsSection: {
    marginBottom: spacing.lg,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  settingTextContainer: {
    flex: 1,
    marginRight: spacing.md,
  },
  settingTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  settingDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    lineHeight: 16,
  },
  payoutMethodSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  payoutOption: {
    flex: 1,
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  payoutOptionSelected: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  payoutOptionText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
  },
  frequencySelector: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  frequencyOption: {
    flex: 1,
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  frequencyOptionSelected: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  frequencyOptionText: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '500',
  },
  reviewSection: {
    marginBottom: spacing.lg,
  },
  reviewItem: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.md,
  },
  reviewTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  reviewText: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  termsSection: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
  },
  termsText: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
    backgroundColor: colors.background.card,
  },
  backButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backButtonText: {
    ...typography.body,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  navigationSpacer: {
    flex: 1,
  },
  nextButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 8,
  },
  nextButtonDisabled: {
    backgroundColor: colors.background.tertiary,
    opacity: 0.5,
  },
  nextButtonText: {
    ...typography.body,
    color: colors.text.inverse,
    fontWeight: '600',
  },
});