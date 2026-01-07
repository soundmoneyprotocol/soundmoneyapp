import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Alert,
  Dimensions,
  Modal,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import privacySecurityService, {
  PrivacySettings,
  DataType,
  PrivacyLevel,
  MonetizationMode,
  DataUsageInsight,
  PrivacyAlert,
  DataPrivacySetting
} from '../services/privacySecurityService';

const { width } = Dimensions.get('window');

interface PrivacySecurityModalProps {
  visible: boolean;
  onClose: () => void;
}

type TabType = 'overview' | 'data' | 'monetization' | 'social' | 'insights' | 'web3';

const DATA_TYPE_LABELS: Record<DataType, string> = {
  [DataType.PROFILE]: 'Profile Information',
  [DataType.MUSIC_CONTENT]: 'Music & Content',
  [DataType.SOCIAL_GRAPH]: 'Social Connections',
  [DataType.LISTENING_HISTORY]: 'Listening History',
  [DataType.LOCATION_DATA]: 'Location Data',
  [DataType.ENGAGEMENT_DATA]: 'Engagement Patterns',
  [DataType.EARNINGS_DATA]: 'Earnings & Finance',
  [DataType.STREAMING_DATA]: 'Streaming Activity',
  [DataType.BIOMETRIC_DATA]: 'Biometric Data',
  [DataType.DEVICE_INFO]: 'Device Information',
  [DataType.COMMUNICATION_DATA]: 'Messages & Communications'
};

const PRIVACY_LEVEL_LABELS: Record<PrivacyLevel, string> = {
  [PrivacyLevel.PUBLIC]: 'Public',
  [PrivacyLevel.FRIENDS]: 'Friends Only',
  [PrivacyLevel.SUBSCRIBERS]: 'Subscribers Only',
  [PrivacyLevel.PRIVATE]: 'Private',
  [PrivacyLevel.MONETIZED]: 'Available for Purchase'
};

const MONETIZATION_MODE_LABELS: Record<MonetizationMode, string> = {
  [MonetizationMode.NOT_FOR_SALE]: 'Not for Sale',
  [MonetizationMode.ONE_TIME_LICENSE]: 'One-Time License',
  [MonetizationMode.RECURRING_LICENSE]: 'Monthly License',
  [MonetizationMode.SUBSCRIPTION_ACCESS]: 'Subscription Access',
  [MonetizationMode.PAY_PER_USE]: 'Pay Per Use',
  [MonetizationMode.AUCTION_BASED]: 'Auction Based'
};

export const PrivacySecurityModal: React.FC<PrivacySecurityModalProps> = ({
  visible,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isAdvancedMode, setIsAdvancedMode] = useState(false);
  const [settings, setSettings] = useState<PrivacySettings | null>(null);
  const [insights, setInsights] = useState<DataUsageInsight[]>([]);
  const [alerts, setAlerts] = useState<PrivacyAlert[]>([]);
  const [networkValue, setNetworkValue] = useState(0);
  const [loading, setLoading] = useState(true);

  const tabs = [
    { key: 'overview', label: 'Overview', icon: 'home-outline' },
    { key: 'data', label: 'Data Controls', icon: 'shield-outline' },
    { key: 'monetization', label: 'Monetization', icon: 'cash-outline' },
    { key: 'social', label: 'Social Graph', icon: 'people-outline' },
    { key: 'insights', label: 'Insights', icon: 'analytics-outline' },
    { key: 'web3', label: 'Web3 & Decentralized', icon: 'globe-outline' },
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [privacySettings, dataInsights, privacyAlerts, netValue] = await Promise.all([
        privacySecurityService.getPrivacySettings(),
        privacySecurityService.getDataUsageInsights(),
        privacySecurityService.getPrivacyAlerts(),
        privacySecurityService.calculateNetworkValue()
      ]);

      setSettings(privacySettings);
      setInsights(dataInsights);
      setAlerts(privacyAlerts);
      setNetworkValue(netValue);
      setIsAdvancedMode(privacySettings.mode === 'advanced');
    } catch (error) {
      console.error('Error loading privacy data:', error);
      Alert.alert('Error', 'Failed to load privacy settings');
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (updates: Partial<PrivacySettings>) => {
    try {
      const success = await privacySecurityService.updatePrivacySettings(updates);
      if (success) {
        setSettings(prev => prev ? { ...prev, ...updates } : null);
      }
    } catch (error) {
      console.error('Error updating setting:', error);
      Alert.alert('Error', 'Failed to update privacy setting');
    }
  };

  const updateDataSetting = async (dataType: DataType, updates: Partial<DataPrivacySetting>) => {
    try {
      const success = await privacySecurityService.updateDataPrivacySetting(dataType, updates);
      if (success) {
        setSettings(prev => {
          if (!prev) return null;
          return {
            ...prev,
            dataSettings: {
              ...prev.dataSettings,
              [dataType]: { ...prev.dataSettings[dataType], ...updates }
            }
          };
        });
      }
    } catch (error) {
      console.error('Error updating data setting:', error);
      Alert.alert('Error', 'Failed to update data setting');
    }
  };

  const toggleMode = async () => {
    const newMode = !isAdvancedMode;
    setIsAdvancedMode(newMode);
    await updateSetting({ mode: newMode ? 'advanced' : 'simple' });
  };

  const renderOverviewTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Mode Toggle */}
      <View style={styles.modeToggleSection}>
        <View style={styles.modeToggleHeader}>
          <View>
            <Text style={[styles.modeTitle, { color: colors.text.primary }]}>
              {isAdvancedMode ? 'Advanced Mode' : 'Simple Mode'}
            </Text>
            <Text style={[styles.modeDescription, { color: colors.text.secondary }]}>
              {isAdvancedMode
                ? 'Full control over all privacy and monetization settings'
                : 'Easy-to-understand privacy controls for everyone'
              }
            </Text>
          </View>
          <Switch
            value={isAdvancedMode}
            onValueChange={toggleMode}
            trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
            thumbColor={colors.background.primary}
          />
        </View>
      </View>

      {/* Privacy Summary */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
          Privacy Summary
        </Text>
        <View style={styles.privacySummaryGrid}>
          <View style={styles.summaryCard}>
            <Ionicons name="shield-checkmark" size={24} color={colors.brand.accent} />
            <Text style={[styles.summaryNumber, { color: colors.text.primary }]}>
              {settings ? Object.values(settings.dataSettings).filter(d => d.privacyLevel === PrivacyLevel.PRIVATE).length : 0}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>
              Private Data Types
            </Text>
          </View>

          <View style={styles.summaryCard}>
            <Ionicons name="cash" size={24} color={colors.brand.yellow} />
            <Text style={[styles.summaryNumber, { color: colors.text.primary }]}>
              {insights.reduce((sum, insight) => sum + insight.revenueGenerated, 0).toFixed(1)}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>
              BEZY Earned
            </Text>
          </View>

          <View style={styles.summaryCard}>
            <Ionicons name="people" size={24} color={colors.brand.primary} />
            <Text style={[styles.summaryNumber, { color: colors.text.primary }]}>
              {networkValue.toFixed(0)}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>
              Network Value
            </Text>
          </View>
        </View>
      </View>

      {/* Recent Alerts */}
      {alerts.filter(a => !a.dismissed).length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Privacy Alerts
          </Text>
          {alerts.filter(a => !a.dismissed).slice(0, 3).map(alert => (
            <View key={alert.id} style={[styles.alertCard, { backgroundColor: colors.background.card }]}>
              <View style={styles.alertHeader}>
                <Ionicons
                  name={alert.severity === 'high' ? 'warning' : alert.severity === 'medium' ? 'information-circle' : 'checkmark-circle'}
                  size={20}
                  color={alert.severity === 'high' ? colors.error : alert.severity === 'medium' ? colors.brand.yellow : colors.brand.accent}
                />
                <Text style={[styles.alertTitle, { color: colors.text.primary }]}>
                  {alert.title}
                </Text>
              </View>
              <Text style={[styles.alertDescription, { color: colors.text.secondary }]}>
                {alert.description}
              </Text>
              {alert.action && (
                <TouchableOpacity style={styles.alertAction}>
                  <Text style={[styles.alertActionText, { color: colors.brand.accent }]}>
                    {alert.action}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
          Quick Actions
        </Text>
        <View style={styles.quickActionsGrid}>
          <TouchableOpacity
            style={[styles.quickActionCard, { backgroundColor: colors.background.card }]}
            onPress={() => setActiveTab('monetization')}
          >
            <Ionicons name="trending-up" size={24} color={colors.brand.accent} />
            <Text style={[styles.quickActionTitle, { color: colors.text.primary }]}>
              Enable Monetization
            </Text>
            <Text style={[styles.quickActionSubtitle, { color: colors.text.secondary }]}>
              Start earning from your data
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickActionCard, { backgroundColor: colors.background.card }]}
            onPress={() => setActiveTab('insights')}
          >
            <Ionicons name="analytics" size={24} color={colors.brand.primary} />
            <Text style={[styles.quickActionTitle, { color: colors.text.primary }]}>
              View Data Usage
            </Text>
            <Text style={[styles.quickActionSubtitle, { color: colors.text.secondary }]}>
              See who's using your data
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Education Section */}
      {!isAdvancedMode && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Learn About Privacy
          </Text>
          <View style={[styles.educationCard, { backgroundColor: colors.background.card }]}>
            <Ionicons name="school-outline" size={24} color={colors.brand.secondary} />
            <View style={styles.educationContent}>
              <Text style={[styles.educationTitle, { color: colors.text.primary }]}>
                Your Data Has Value
              </Text>
              <Text style={[styles.educationText, { color: colors.text.secondary }]}>
                Unlike other platforms, SoundMoney lets you control and profit from your personal data.
                You decide what to share, who can access it, and how much to charge.
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.learnMoreButton}
            onPress={() => Linking.openURL('https://docs.soundmoney.app/privacy')}
          >
            <Text style={[styles.learnMoreText, { color: colors.brand.accent }]}>
              Learn More About Privacy →
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );

  const renderDataControlsTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
          Data Privacy Controls
        </Text>
        <Text style={[styles.sectionSubtitle, { color: colors.text.secondary }]}>
          Control who can access your different types of data
        </Text>

        {Object.entries(DATA_TYPE_LABELS).map(([dataType, label]) => {
          const setting = settings?.dataSettings[dataType as DataType];
          if (!setting) return null;

          return (
            <View key={dataType} style={[styles.dataControlCard, { backgroundColor: colors.background.card }]}>
              <View style={styles.dataControlHeader}>
                <Text style={[styles.dataControlTitle, { color: colors.text.primary }]}>
                  {label}
                </Text>
                <Text style={[styles.dataControlStatus, {
                  color: setting.privacyLevel === PrivacyLevel.PRIVATE ? colors.brand.accent :
                         setting.privacyLevel === PrivacyLevel.PUBLIC ? colors.brand.yellow :
                         colors.text.secondary
                }]}>
                  {PRIVACY_LEVEL_LABELS[setting.privacyLevel]}
                </Text>
              </View>

              {isAdvancedMode && (
                <View style={styles.dataControlAdvanced}>
                  <View style={styles.controlRow}>
                    <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                      Privacy Level
                    </Text>
                    <View style={styles.privacyLevelPicker}>
                      {Object.entries(PRIVACY_LEVEL_LABELS).map(([level, levelLabel]) => (
                        <TouchableOpacity
                          key={level}
                          style={[
                            styles.privacyLevelOption,
                            setting.privacyLevel === level && styles.privacyLevelActive
                          ]}
                          onPress={() => updateDataSetting(dataType as DataType, { privacyLevel: level as PrivacyLevel })}
                        >
                          <Text style={[
                            styles.privacyLevelText,
                            {
                              color: setting.privacyLevel === level ? colors.background.primary : colors.text.secondary
                            }
                          ]}>
                            {levelLabel}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.controlRow}>
                    <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                      Third-Party Sharing
                    </Text>
                    <Switch
                      value={setting.thirdPartySharing || false}
                      onValueChange={(value) => updateDataSetting(dataType as DataType, { thirdPartySharing: value })}
                      trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                      thumbColor={colors.background.primary}
                    />
                  </View>

                  <View style={styles.controlRow}>
                    <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                      AI Training
                    </Text>
                    <Switch
                      value={setting.aiTraining || false}
                      onValueChange={(value) => updateDataSetting(dataType as DataType, { aiTraining: value })}
                      trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                      thumbColor={colors.background.primary}
                    />
                  </View>

                  <View style={styles.controlRow}>
                    <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                      Data Export
                    </Text>
                    <Switch
                      value={setting.dataExport || false}
                      onValueChange={(value) => updateDataSetting(dataType as DataType, { dataExport: value })}
                      trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                      thumbColor={colors.background.primary}
                    />
                  </View>
                </View>
              )}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );

  const renderMonetizationTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <View style={styles.monetizationHeader}>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
              Data Monetization
            </Text>
            <Text style={[styles.sectionSubtitle, { color: colors.text.secondary }]}>
              Earn BEZY tokens from your personal data
            </Text>
          </View>
          <View style={styles.totalEarnings}>
            <Text style={[styles.earningsNumber, { color: colors.brand.accent }]}>
              {insights.reduce((sum, insight) => sum + insight.revenueGenerated, 0).toFixed(1)}
            </Text>
            <Text style={[styles.earningsLabel, { color: colors.text.secondary }]}>
              Total Earned (BEZY)
            </Text>
          </View>
        </View>

        {/* Simple Mode */}
        {!isAdvancedMode && (
          <View style={styles.simpleMonetization}>
            <View style={[styles.monetizationCard, { backgroundColor: colors.background.card }]}>
              <Ionicons name="cash-outline" size={32} color={colors.brand.accent} />
              <Text style={[styles.cardTitle, { color: colors.text.primary }]}>
                Enable Data Monetization
              </Text>
              <Text style={[styles.cardDescription, { color: colors.text.secondary }]}>
                Let approved companies pay you for access to your data. You stay in complete control.
              </Text>
              <TouchableOpacity
                style={[styles.enableButton, { backgroundColor: colors.brand.accent }]}
                onPress={() => {
                  Alert.alert(
                    'Enable Monetization',
                    'This will allow approved companies to license your anonymized data for fair compensation. Continue?',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Enable', onPress: () => {
                        // Enable monetization for key data types
                        const dataTypesToMonetize = [DataType.LISTENING_HISTORY, DataType.ENGAGEMENT_DATA, DataType.STREAMING_DATA];
                        dataTypesToMonetize.forEach(type => {
                          updateDataSetting(type, { monetizationMode: MonetizationMode.PAY_PER_USE });
                        });
                      }}
                    ]
                  );
                }}
              >
                <Text style={[styles.enableButtonText, { color: colors.background.primary }]}>
                  Enable Monetization
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Advanced Mode */}
        {isAdvancedMode && (
          <View style={styles.advancedMonetization}>
            {Object.entries(DATA_TYPE_LABELS).map(([dataType, label]) => {
              const setting = settings?.dataSettings[dataType as DataType];
              if (!setting) return null;

              return (
                <View key={dataType} style={[styles.monetizationDataCard, { backgroundColor: colors.background.card }]}>
                  <View style={styles.monetizationDataHeader}>
                    <Text style={[styles.dataType, { color: colors.text.primary }]}>
                      {label}
                    </Text>
                    <Text style={[styles.monetizationStatus, {
                      color: setting.monetizationMode === MonetizationMode.NOT_FOR_SALE ?
                             colors.text.secondary : colors.brand.accent
                    }]}>
                      {MONETIZATION_MODE_LABELS[setting.monetizationMode]}
                    </Text>
                  </View>

                  <View style={styles.monetizationControls}>
                    <View style={styles.controlRow}>
                      <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                        Monetization Mode
                      </Text>
                      <TouchableOpacity
                        style={styles.dropdownButton}
                        onPress={() => {
                          // In a real implementation, this would show a picker
                          const modes = Object.entries(MONETIZATION_MODE_LABELS);
                          Alert.alert(
                            'Select Monetization Mode',
                            'Choose how you want to monetize this data type',
                            modes.map(([mode, modeLabel]) => ({
                              text: modeLabel,
                              onPress: () => updateDataSetting(dataType as DataType, { monetizationMode: mode as MonetizationMode })
                            }))
                          );
                        }}
                      >
                        <Text style={[styles.dropdownText, { color: colors.text.primary }]}>
                          {MONETIZATION_MODE_LABELS[setting.monetizationMode]}
                        </Text>
                        <Ionicons name="chevron-down" size={16} color={colors.text.secondary} />
                      </TouchableOpacity>
                    </View>

                    {setting.monetizationMode !== MonetizationMode.NOT_FOR_SALE && (
                      <>
                        {(setting.monetizationMode === MonetizationMode.PAY_PER_USE || setting.monetizationMode === MonetizationMode.ONE_TIME_LICENSE) && (
                          <View style={styles.controlRow}>
                            <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                              Price per Access (BEZY)
                            </Text>
                            <TextInput
                              style={[styles.priceInput, {
                                color: colors.text.primary,
                                borderColor: colors.border.primary,
                                backgroundColor: colors.background.primary
                              }]}
                              value={setting.pricePerAccess?.toString() || ''}
                              onChangeText={(text) => {
                                const price = parseFloat(text) || 0;
                                updateDataSetting(dataType as DataType, { pricePerAccess: price });
                              }}
                              keyboardType="numeric"
                              placeholder="0"
                              placeholderTextColor={colors.text.secondary}
                            />
                          </View>
                        )}

                        {setting.monetizationMode === MonetizationMode.RECURRING_LICENSE && (
                          <View style={styles.controlRow}>
                            <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                              Price per Month (BEZY)
                            </Text>
                            <TextInput
                              style={[styles.priceInput, {
                                color: colors.text.primary,
                                borderColor: colors.border.primary,
                                backgroundColor: colors.background.primary
                              }]}
                              value={setting.pricePerMonth?.toString() || ''}
                              onChangeText={(text) => {
                                const price = parseFloat(text) || 0;
                                updateDataSetting(dataType as DataType, { pricePerMonth: price });
                              }}
                              keyboardType="numeric"
                              placeholder="0"
                              placeholderTextColor={colors.text.secondary}
                            />
                          </View>
                        )}
                      </>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderInsightsTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
          Data Usage Insights
        </Text>
        <Text style={[styles.sectionSubtitle, { color: colors.text.secondary }]}>
          See how your data is being used and what you've earned
        </Text>

        {insights.map((insight, index) => (
          <View key={index} style={[styles.insightCard, { backgroundColor: colors.background.card }]}>
            <View style={styles.insightHeader}>
              <View>
                <Text style={[styles.insightPlatform, { color: colors.text.primary }]}>
                  {insight.platform}
                </Text>
                <Text style={[styles.insightDataType, { color: colors.text.secondary }]}>
                  {DATA_TYPE_LABELS[insight.dataType]}
                </Text>
              </View>
              <View style={styles.insightRevenue}>
                <Text style={[styles.revenueAmount, { color: colors.brand.accent }]}>
                  {insight.revenueGenerated.toFixed(1)} BEZY
                </Text>
                <Text style={[styles.revenueLabel, { color: colors.text.secondary }]}>
                  Earned
                </Text>
              </View>
            </View>

            <View style={styles.insightDetails}>
              <View style={styles.insightStat}>
                <Text style={[styles.statNumber, { color: colors.text.primary }]}>
                  {insight.accessCount}
                </Text>
                <Text style={[styles.statLabel, { color: colors.text.secondary }]}>
                  Access Count
                </Text>
              </View>
              <View style={styles.insightStat}>
                <Text style={[styles.statNumber, { color: colors.text.primary }]}>
                  {new Date(insight.lastAccessed).toLocaleDateString()}
                </Text>
                <Text style={[styles.statLabel, { color: colors.text.secondary }]}>
                  Last Accessed
                </Text>
              </View>
            </View>

            <Text style={[styles.usageDescription, { color: colors.text.secondary }]}>
              {insight.usageDescription}
            </Text>

            {insight.canRevoke && (
              <TouchableOpacity
                style={styles.revokeButton}
                onPress={() => {
                  Alert.alert(
                    'Revoke Access',
                    `Stop allowing ${insight.platform} to access your ${DATA_TYPE_LABELS[insight.dataType]}?`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Revoke', style: 'destructive', onPress: () => {
                        privacySecurityService.revokeDataAccess(insight.platform, insight.dataType);
                        Alert.alert('Access Revoked', `${insight.platform} can no longer access your ${DATA_TYPE_LABELS[insight.dataType]}`);
                      }}
                    ]
                  );
                }}
              >
                <Text style={[styles.revokeButtonText, { color: colors.error }]}>
                  Revoke Access
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderSocialGraphTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
          Social Graph Monetization
        </Text>
        <Text style={[styles.sectionSubtitle, { color: colors.text.secondary }]}>
          Your social connections have value. Control and monetize your network.
        </Text>

        {/* Network Value Card */}
        <View style={[styles.networkValueCard, { backgroundColor: colors.background.card }]}>
          <View style={styles.networkValueHeader}>
            <View>
              <Text style={[styles.networkValueTitle, { color: colors.text.primary }]}>
                Your Network Value
              </Text>
              <Text style={[styles.networkValueDescription, { color: colors.text.secondary }]}>
                Estimated value based on connections and influence
              </Text>
            </View>
            <View style={styles.networkValueAmount}>
              <Text style={[styles.networkValueNumber, { color: colors.brand.accent }]}>
                {networkValue.toFixed(0)}
              </Text>
              <Text style={[styles.networkValueCurrency, { color: colors.text.secondary }]}>
                BEZY
              </Text>
            </View>
          </View>

          {!isAdvancedMode && (
            <TouchableOpacity
              style={[styles.enableNetworkButton, { backgroundColor: colors.brand.accent }]}
              onPress={() => {
                Alert.alert(
                  'Enable Social Graph Monetization',
                  'Allow approved companies to analyze your anonymized social network for research and marketing. You earn BEZY for each use.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Enable', onPress: () => {
                      updateSetting({
                        socialGraphMonetization: {
                          ...settings!.socialGraphMonetization,
                          monetizationEnabled: true
                        }
                      });
                    }}
                  ]
                );
              }}
            >
              <Text style={[styles.enableNetworkButtonText, { color: colors.background.primary }]}>
                {settings?.socialGraphMonetization.monetizationEnabled ? 'Monetization Enabled' : 'Enable Monetization'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Advanced Controls */}
        {isAdvancedMode && (
          <View style={styles.socialGraphControls}>
            <View style={[styles.socialControlCard, { backgroundColor: colors.background.card }]}>
              <Text style={[styles.socialControlTitle, { color: colors.text.primary }]}>
                Monetization Settings
              </Text>

              <View style={styles.controlRow}>
                <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                  Enable Monetization
                </Text>
                <Switch
                  value={settings?.socialGraphMonetization.monetizationEnabled || false}
                  onValueChange={(value) => {
                    updateSetting({
                      socialGraphMonetization: {
                        ...settings!.socialGraphMonetization,
                        monetizationEnabled: value
                      }
                    });
                  }}
                  trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                  thumbColor={colors.background.primary}
                />
              </View>

              <View style={styles.controlRow}>
                <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                  Share Influence Score
                </Text>
                <Switch
                  value={settings?.socialGraphMonetization.influenceScore || false}
                  onValueChange={(value) => {
                    updateSetting({
                      socialGraphMonetization: {
                        ...settings!.socialGraphMonetization,
                        influenceScore: value
                      }
                    });
                  }}
                  trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                  thumbColor={colors.background.primary}
                />
              </View>

              <View style={styles.controlRow}>
                <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                  Connection Visibility
                </Text>
                <TouchableOpacity
                  style={styles.dropdownButton}
                  onPress={() => {
                    const levels = Object.entries(PRIVACY_LEVEL_LABELS);
                    Alert.alert(
                      'Connection Visibility',
                      'Who can see your connections?',
                      levels.map(([level, levelLabel]) => ({
                        text: levelLabel,
                        onPress: () => {
                          updateSetting({
                            socialGraphMonetization: {
                              ...settings!.socialGraphMonetization,
                              connectionVisibility: level as PrivacyLevel
                            }
                          });
                        }
                      }))
                    );
                  }}
                >
                  <Text style={[styles.dropdownText, { color: colors.text.primary }]}>
                    {PRIVACY_LEVEL_LABELS[settings?.socialGraphMonetization.connectionVisibility || PrivacyLevel.FRIENDS]}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color={colors.text.secondary} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={[styles.socialControlCard, { backgroundColor: colors.background.card }]}>
              <Text style={[styles.socialControlTitle, { color: colors.text.primary }]}>
                Pricing Structure
              </Text>

              <View style={styles.pricingGrid}>
                <View style={styles.pricingOption}>
                  <Text style={[styles.pricingLabel, { color: colors.text.secondary }]}>
                    One-Time Access
                  </Text>
                  <View style={styles.pricingInputContainer}>
                    <TextInput
                      style={[styles.pricingInput, {
                        color: colors.text.primary,
                        borderColor: colors.border.primary,
                        backgroundColor: colors.background.primary
                      }]}
                      value={settings?.socialGraphMonetization.licensingTerms.oneTime.toString() || ''}
                      onChangeText={(text) => {
                        const price = parseFloat(text) || 0;
                        updateSetting({
                          socialGraphMonetization: {
                            ...settings!.socialGraphMonetization,
                            licensingTerms: {
                              ...settings!.socialGraphMonetization.licensingTerms,
                              oneTime: price
                            }
                          }
                        });
                      }}
                      keyboardType="numeric"
                      placeholder="1000"
                      placeholderTextColor={colors.text.secondary}
                    />
                    <Text style={[styles.pricingCurrency, { color: colors.text.secondary }]}>
                      BEZY
                    </Text>
                  </View>
                </View>

                <View style={styles.pricingOption}>
                  <Text style={[styles.pricingLabel, { color: colors.text.secondary }]}>
                    Monthly License
                  </Text>
                  <View style={styles.pricingInputContainer}>
                    <TextInput
                      style={[styles.pricingInput, {
                        color: colors.text.primary,
                        borderColor: colors.border.primary,
                        backgroundColor: colors.background.primary
                      }]}
                      value={settings?.socialGraphMonetization.licensingTerms.monthly.toString() || ''}
                      onChangeText={(text) => {
                        const price = parseFloat(text) || 0;
                        updateSetting({
                          socialGraphMonetization: {
                            ...settings!.socialGraphMonetization,
                            licensingTerms: {
                              ...settings!.socialGraphMonetization.licensingTerms,
                              monthly: price
                            }
                          }
                        });
                      }}
                      keyboardType="numeric"
                      placeholder="200"
                      placeholderTextColor={colors.text.secondary}
                    />
                    <Text style={[styles.pricingCurrency, { color: colors.text.secondary }]}>
                      BEZY
                    </Text>
                  </View>
                </View>

                <View style={styles.pricingOption}>
                  <Text style={[styles.pricingLabel, { color: colors.text.secondary }]}>
                    Annual License
                  </Text>
                  <View style={styles.pricingInputContainer}>
                    <TextInput
                      style={[styles.pricingInput, {
                        color: colors.text.primary,
                        borderColor: colors.border.primary,
                        backgroundColor: colors.background.primary
                      }]}
                      value={settings?.socialGraphMonetization.licensingTerms.annual.toString() || ''}
                      onChangeText={(text) => {
                        const price = parseFloat(text) || 0;
                        updateSetting({
                          socialGraphMonetization: {
                            ...settings!.socialGraphMonetization,
                            licensingTerms: {
                              ...settings!.socialGraphMonetization.licensingTerms,
                              annual: price
                            }
                          }
                        });
                      }}
                      keyboardType="numeric"
                      placeholder="2000"
                      placeholderTextColor={colors.text.secondary}
                    />
                    <Text style={[styles.pricingCurrency, { color: colors.text.secondary }]}>
                      BEZY
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Educational Content */}
        {!isAdvancedMode && (
          <View style={[styles.educationCard, { backgroundColor: colors.background.card }]}>
            <Ionicons name="people" size={24} color={colors.brand.primary} />
            <View style={styles.educationContent}>
              <Text style={[styles.educationTitle, { color: colors.text.primary }]}>
                How Social Graph Monetization Works
              </Text>
              <Text style={[styles.educationText, { color: colors.text.secondary }]}>
                Unlike Facebook or Instagram, SoundMoney lets you earn money from your social connections.
                Companies pay you for anonymized insights about your network - never your personal conversations.
              </Text>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderWeb3Tab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
          Web3 & Decentralized Features
        </Text>
        <Text style={[styles.sectionSubtitle, { color: colors.text.secondary }]}>
          Own your data on the blockchain and participate in the decentralized web
        </Text>

        {/* Web3 Features Toggle */}
        <View style={styles.web3FeaturesList}>
          <View style={[styles.web3FeatureCard, { backgroundColor: colors.background.card }]}>
            <View style={styles.web3FeatureHeader}>
              <Ionicons name="cube-outline" size={24} color={colors.brand.accent} />
              <View style={styles.web3FeatureInfo}>
                <Text style={[styles.web3FeatureTitle, { color: colors.text.primary }]}>
                  Social Graph NFT
                </Text>
                <Text style={[styles.web3FeatureDescription, { color: colors.text.secondary }]}>
                  {isAdvancedMode
                    ? 'Mint your social network as an NFT using ERC-721 with metadata stored on IPFS'
                    : 'Turn your social network into a digital asset you truly own'
                  }
                </Text>
              </View>
              <Switch
                value={settings?.web3Features.socialGraphNFT || false}
                onValueChange={(value) => {
                  updateSetting({
                    web3Features: {
                      ...settings!.web3Features,
                      socialGraphNFT: value
                    }
                  });
                }}
                trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                thumbColor={colors.background.primary}
              />
            </View>
          </View>

          <View style={[styles.web3FeatureCard, { backgroundColor: colors.background.card }]}>
            <View style={styles.web3FeatureHeader}>
              <Ionicons name="git-network-outline" size={24} color={colors.brand.primary} />
              <View style={styles.web3FeatureInfo}>
                <Text style={[styles.web3FeatureTitle, { color: colors.text.primary }]}>
                  Data Governance DAO
                </Text>
                <Text style={[styles.web3FeatureDescription, { color: colors.text.secondary }]}>
                  {isAdvancedMode
                    ? 'Participate in decentralized governance of data usage policies via BEZY token voting'
                    : 'Help make decisions about how everyone\'s data should be protected and used'
                  }
                </Text>
              </View>
              <Switch
                value={settings?.web3Features.dataDAO || false}
                onValueChange={(value) => {
                  updateSetting({
                    web3Features: {
                      ...settings!.web3Features,
                      dataDAO: value
                    }
                  });
                }}
                trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                thumbColor={colors.background.primary}
              />
            </View>
          </View>

          <View style={[styles.web3FeatureCard, { backgroundColor: colors.background.card }]}>
            <View style={styles.web3FeatureHeader}>
              <Ionicons name="globe-outline" size={24} color={colors.brand.secondary} />
              <View style={styles.web3FeatureInfo}>
                <Text style={[styles.web3FeatureTitle, { color: colors.text.primary }]}>
                  Cross-Chain Data Sharing
                </Text>
                <Text style={[styles.web3FeatureDescription, { color: colors.text.secondary }]}>
                  {isAdvancedMode
                    ? 'Enable interoperability across Ethereum, Polygon, Solana, and other blockchains'
                    : 'Share your data across different blockchain networks seamlessly'
                  }
                </Text>
              </View>
              <Switch
                value={settings?.web3Features.crossChainSharing || false}
                onValueChange={(value) => {
                  updateSetting({
                    web3Features: {
                      ...settings!.web3Features,
                      crossChainSharing: value
                    }
                  });
                }}
                trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                thumbColor={colors.background.primary}
              />
            </View>
          </View>

          <View style={[styles.web3FeatureCard, { backgroundColor: colors.background.card }]}>
            <View style={styles.web3FeatureHeader}>
              <Ionicons name="shield-checkmark-outline" size={24} color={colors.brand.yellow} />
              <View style={styles.web3FeatureInfo}>
                <Text style={[styles.web3FeatureTitle, { color: colors.text.primary }]}>
                  Zero-Knowledge Proofs
                </Text>
                <Text style={[styles.web3FeatureDescription, { color: colors.text.secondary }]}>
                  {isAdvancedMode
                    ? 'Prove data authenticity without revealing content using zk-SNARK cryptographic proofs'
                    : 'Verify your data is real without revealing what it is - ultimate privacy'
                  }
                </Text>
              </View>
              <Switch
                value={settings?.web3Features.zeroKnowledgeProofs || false}
                onValueChange={(value) => {
                  updateSetting({
                    web3Features: {
                      ...settings!.web3Features,
                      zeroKnowledgeProofs: value
                    }
                  });
                }}
                trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                thumbColor={colors.background.primary}
              />
            </View>
          </View>
        </View>

        {/* Decentralized Sharing Settings */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Decentralized Sharing
          </Text>

          <View style={[styles.decentralizedCard, { backgroundColor: colors.background.card }]}>
            <View style={styles.controlRow}>
              <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                Enable Decentralized Sharing
              </Text>
              <Switch
                value={settings?.decentralizedSharing.enabled || false}
                onValueChange={(value) => {
                  updateSetting({
                    decentralizedSharing: {
                      ...settings!.decentralizedSharing,
                      enabled: value
                    }
                  });
                }}
                trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                thumbColor={colors.background.primary}
              />
            </View>

            <View style={styles.controlRow}>
              <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                Auto-Share Outside SoundMoney
              </Text>
              <Switch
                value={settings?.decentralizedSharing.autoShareOutside || false}
                onValueChange={(value) => {
                  updateSetting({
                    decentralizedSharing: {
                      ...settings!.decentralizedSharing,
                      autoShareOutside: value
                    }
                  });
                }}
                trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                thumbColor={colors.background.primary}
              />
            </View>

            <View style={styles.controlRow}>
              <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                Require Permission for New Platforms
              </Text>
              <Switch
                value={settings?.decentralizedSharing.requirePermission || false}
                onValueChange={(value) => {
                  updateSetting({
                    decentralizedSharing: {
                      ...settings!.decentralizedSharing,
                      requirePermission: value
                    }
                  });
                }}
                trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                thumbColor={colors.background.primary}
              />
            </View>

            <View style={styles.controlRow}>
              <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                Enable Usage Tracking
              </Text>
              <Switch
                value={settings?.decentralizedSharing.trackingEnabled || false}
                onValueChange={(value) => {
                  updateSetting({
                    decentralizedSharing: {
                      ...settings!.decentralizedSharing,
                      trackingEnabled: value
                    }
                  });
                }}
                trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                thumbColor={colors.background.primary}
              />
            </View>

            <View style={styles.controlRow}>
              <Text style={[styles.controlLabel, { color: colors.text.secondary }]}>
                Require Attribution
              </Text>
              <Switch
                value={settings?.decentralizedSharing.attributionRequired || false}
                onValueChange={(value) => {
                  updateSetting({
                    decentralizedSharing: {
                      ...settings!.decentralizedSharing,
                      attributionRequired: value
                    }
                  });
                }}
                trackColor={{ false: colors.border.primary, true: colors.brand.accent }}
                thumbColor={colors.background.primary}
              />
            </View>
          </View>
        </View>

        {/* Educational Content for Web3 Novices */}
        {!isAdvancedMode && (
          <View style={styles.web3Education}>
            <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
              Why Web3 Matters for Privacy
            </Text>

            <View style={[styles.educationCard, { backgroundColor: colors.background.card }]}>
              <Ionicons name="key-outline" size={24} color={colors.brand.accent} />
              <View style={styles.educationContent}>
                <Text style={[styles.educationTitle, { color: colors.text.primary }]}>
                  You Own Your Data
                </Text>
                <Text style={[styles.educationText, { color: colors.text.secondary }]}>
                  With Web3, your data lives on the blockchain where only you control it.
                  No company can change their terms and suddenly own everything you've shared.
                </Text>
              </View>
            </View>

            <View style={[styles.educationCard, { backgroundColor: colors.background.card }]}>
              <Ionicons name="cash-outline" size={24} color={colors.brand.yellow} />
              <View style={styles.educationContent}>
                <Text style={[styles.educationTitle, { color: colors.text.primary }]}>
                  Direct Value Exchange
                </Text>
                <Text style={[styles.educationText, { color: colors.text.secondary }]}>
                  Instead of companies making billions from your data while you get nothing,
                  Web3 lets you earn directly from every use of your information.
                </Text>
              </View>
            </View>

            <View style={[styles.educationCard, { backgroundColor: colors.background.card }]}>
              <Ionicons name="shield-checkmark-outline" size={24} color={colors.brand.primary} />
              <View style={styles.educationContent}>
                <Text style={[styles.educationTitle, { color: colors.text.primary }]}>
                  Cryptographic Privacy
                </Text>
                <Text style={[styles.educationText, { color: colors.text.secondary }]}>
                  Advanced math ensures your privacy. You can prove things about your data
                  without revealing the data itself - like proving you're over 21 without sharing your birthdate.
                </Text>
              </View>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity style={styles.closeButton} onPress={onClose}>
        <Ionicons name="close" size={24} color={colors.text.primary} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
        Privacy & Security
      </Text>
      <View style={styles.headerRight} />
    </View>
  );

  const renderTabs = () => (
    <View style={styles.tabBar}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScrollContent}>
        {tabs.map(tab => (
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
              size={20}
              color={activeTab === tab.key ? colors.brand.accent : colors.text.secondary}
            />
            <Text style={[
              styles.tabText,
              {
                color: activeTab === tab.key ? colors.brand.accent : colors.text.secondary
              }
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverviewTab();
      case 'data':
        return renderDataControlsTab();
      case 'monetization':
        return renderMonetizationTab();
      case 'social':
        return renderSocialGraphTab();
      case 'insights':
        return renderInsightsTab();
      case 'web3':
        return renderWeb3Tab();
      default:
        return renderOverviewTab();
    }
  };

  if (loading || !settings) {
    return (
      <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: colors.text.primary }]}>
              Loading privacy settings...
            </Text>
          </View>
        </SafeAreaView>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        {renderHeader()}
        {renderTabs()}
        {renderTabContent()}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...typography.body,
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
  closeButton: {
    padding: spacing.sm,
  },
  headerTitle: {
    ...typography.h2,
    fontWeight: '600',
  },
  headerRight: {
    width: 40,
  },
  tabBar: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  tabScrollContent: {
    paddingHorizontal: spacing.lg,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    gap: spacing.xs,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: colors.brand.accent,
  },
  tabText: {
    ...typography.caption,
    fontWeight: '600',
  },
  tabContent: {
    flex: 1,
    padding: spacing.lg,
  },
  modeToggleSection: {
    marginBottom: spacing.xl,
  },
  modeToggleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 16,
  },
  modeTitle: {
    ...typography.h3,
    fontWeight: '600',
    marginBottom: 4,
  },
  modeDescription: {
    ...typography.body,
    lineHeight: 20,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.h3,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  sectionSubtitle: {
    ...typography.body,
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  privacySummaryGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  summaryNumber: {
    ...typography.h2,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  summaryLabel: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: 4,
  },
  alertCard: {
    padding: spacing.lg,
    borderRadius: 16,
    marginBottom: spacing.sm,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    gap: spacing.sm,
  },
  alertTitle: {
    ...typography.body,
    fontWeight: '600',
  },
  alertDescription: {
    ...typography.body,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  alertAction: {
    alignSelf: 'flex-start',
  },
  alertActionText: {
    ...typography.body,
    fontWeight: '600',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickActionCard: {
    flex: 1,
    padding: spacing.lg,
    borderRadius: 16,
    alignItems: 'center',
  },
  quickActionTitle: {
    ...typography.body,
    fontWeight: '600',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  quickActionSubtitle: {
    ...typography.caption,
    textAlign: 'center',
    lineHeight: 16,
  },
  educationCard: {
    flexDirection: 'row',
    padding: spacing.lg,
    borderRadius: 16,
    gap: spacing.md,
  },
  educationContent: {
    flex: 1,
  },
  educationTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  educationText: {
    ...typography.body,
    lineHeight: 20,
  },
  learnMoreButton: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
  },
  learnMoreText: {
    ...typography.body,
    fontWeight: '600',
  },
  dataControlCard: {
    padding: spacing.lg,
    borderRadius: 16,
    marginBottom: spacing.sm,
  },
  dataControlHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  dataControlTitle: {
    ...typography.body,
    fontWeight: '600',
  },
  dataControlStatus: {
    ...typography.caption,
    fontWeight: '600',
  },
  dataControlAdvanced: {
    gap: spacing.md,
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  controlLabel: {
    ...typography.body,
  },
  privacyLevelPicker: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  privacyLevelOption: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
    backgroundColor: colors.background.tertiary,
  },
  privacyLevelActive: {
    backgroundColor: colors.brand.accent,
  },
  privacyLevelText: {
    ...typography.caption,
    fontWeight: '600',
  },
  monetizationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  totalEarnings: {
    alignItems: 'flex-end',
  },
  earningsNumber: {
    ...typography.h2,
    fontWeight: '700',
  },
  earningsLabel: {
    ...typography.caption,
  },
  simpleMonetization: {
    alignItems: 'center',
  },
  monetizationCard: {
    padding: spacing.xl,
    borderRadius: 20,
    alignItems: 'center',
    maxWidth: 320,
  },
  cardTitle: {
    ...typography.h3,
    fontWeight: '600',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  cardDescription: {
    ...typography.body,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  enableButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
  },
  enableButtonText: {
    ...typography.body,
    fontWeight: '600',
  },
  advancedMonetization: {
    gap: spacing.sm,
  },
  monetizationDataCard: {
    padding: spacing.lg,
    borderRadius: 16,
  },
  monetizationDataHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  dataType: {
    ...typography.body,
    fontWeight: '600',
  },
  monetizationStatus: {
    ...typography.caption,
    fontWeight: '600',
  },
  monetizationControls: {
    gap: spacing.md,
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderRadius: 8,
    backgroundColor: colors.background.primary,
  },
  dropdownText: {
    ...typography.caption,
  },
  priceInput: {
    ...typography.body,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: 8,
    textAlign: 'right',
    minWidth: 80,
  },
  insightCard: {
    padding: spacing.lg,
    borderRadius: 16,
    marginBottom: spacing.sm,
  },
  insightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  insightPlatform: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: 4,
  },
  insightDataType: {
    ...typography.caption,
  },
  insightRevenue: {
    alignItems: 'flex-end',
  },
  revenueAmount: {
    ...typography.h3,
    fontWeight: '700',
  },
  revenueLabel: {
    ...typography.caption,
  },
  insightDetails: {
    flexDirection: 'row',
    gap: spacing.xl,
    marginBottom: spacing.md,
  },
  insightStat: {
    alignItems: 'center',
  },
  statNumber: {
    ...typography.body,
    fontWeight: '600',
  },
  statLabel: {
    ...typography.caption,
    marginTop: 2,
  },
  usageDescription: {
    ...typography.body,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  revokeButton: {
    alignSelf: 'flex-start',
  },
  revokeButtonText: {
    ...typography.body,
    fontWeight: '600',
  },
});