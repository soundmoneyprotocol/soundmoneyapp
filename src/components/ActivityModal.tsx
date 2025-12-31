import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  FlatList,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import {
  activityTrackingService,
  ActivityEvent,
  FanProfile,
  ContentAnalytics,
  Message,
  ActivitySummary,
} from '../services/activityTrackingService';

interface ActivityModalProps {
  visible: boolean;
  onClose: () => void;
}

type TabType = 'overview' | 'fans' | 'content' | 'messages' | 'geography';

export const ActivityModal: React.FC<ActivityModalProps> = ({ visible, onClose }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Data state
  const [activitySummary, setActivitySummary] = useState<ActivitySummary | null>(null);
  const [recentEvents, setRecentEvents] = useState<ActivityEvent[]>([]);
  const [fanProfiles, setFanProfiles] = useState<FanProfile[]>([]);
  const [contentAnalytics, setContentAnalytics] = useState<ContentAnalytics[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<ActivitySummary['period']>('week');

  // Messaging state
  const [messageText, setMessageText] = useState('');
  const [selectedFan, setSelectedFan] = useState<FanProfile | null>(null);
  const [broadcastMode, setBroadcastMode] = useState(false);

  // Real-time updates
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible && user?.id) {
      fetchAllData();
      setupRealTimeUpdates();

      // Start pulse animation for real-time indicator
      Animated.loop(
        Animated.sequence([
          Animated.timing(animatedValue, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(animatedValue, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [visible, user?.id]);

  const fetchAllData = async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const [summary, fans, content, msgs] = await Promise.all([
        activityTrackingService.getActivitySummary(user.id, selectedPeriod),
        activityTrackingService.getFanProfiles(user.id),
        activityTrackingService.getContentAnalytics(user.id),
        activityTrackingService.getMessages(user.id),
      ]);

      setActivitySummary(summary);
      setFanProfiles(fans);
      setContentAnalytics(content);
      setMessages(msgs);
    } catch (error) {
      console.error('Error fetching activity data:', error);
      Alert.alert('Error', 'Failed to load activity data');
    } finally {
      setLoading(false);
    }
  };

  const setupRealTimeUpdates = () => {
    unsubscribeRef.current = activityTrackingService.subscribeToRealTimeUpdates(
      (events: ActivityEvent[]) => {
        setRecentEvents(prev => [...events, ...prev].slice(0, 50));
        // Refresh summary data when new events come in
        if (events.length > 0) {
          fetchAllData();
        }
      }
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAllData();
    setRefreshing(false);
  };

  const handleSendMessage = async () => {
    if (!user?.id || !messageText.trim()) return;

    try {
      if (broadcastMode) {
        await activityTrackingService.broadcastToFans(user.id, messageText);
        Alert.alert('Success', 'Broadcast sent to all fans!');
      } else if (selectedFan) {
        await activityTrackingService.sendMessage(
          user.id,
          selectedFan.user_id,
          messageText
        );
        Alert.alert('Success', `Message sent to ${selectedFan.display_name}!`);
      }

      setMessageText('');
      setSelectedFan(null);
      setBroadcastMode(false);
      await fetchAllData(); // Refresh messages
    } catch (error) {
      Alert.alert('Error', 'Failed to send message');
    }
  };

  const formatTimeAgo = (timestamp: string): string => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const renderTabButton = (tabKey: TabType, label: string, icon: string, badge?: number) => (
    <TouchableOpacity
      style={[styles.tabButton, activeTab === tabKey && styles.activeTab]}
      onPress={() => setActiveTab(tabKey)}
    >
      <View style={styles.tabButtonContent}>
        <Ionicons
          name={icon as any}
          size={18}
          color={activeTab === tabKey ? colors.background.primary : colors.text.secondary}
        />
        <Text style={[
          styles.tabText,
          activeTab === tabKey && styles.activeTabText
        ]}>
          {label}
        </Text>
        {badge !== undefined && badge > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderOverview = () => (
    <ScrollView style={styles.tabContent} refreshControl={
      <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
    }>
      {/* Period Selector */}
      <View style={styles.periodSelector}>
        {(['today', 'week', 'month', 'year'] as const).map(period => (
          <TouchableOpacity
            key={period}
            style={[
              styles.periodButton,
              selectedPeriod === period && styles.activePeriodButton
            ]}
            onPress={() => setSelectedPeriod(period)}
          >
            <Text style={[
              styles.periodButtonText,
              selectedPeriod === period && styles.activePeriodButtonText
            ]}>
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Real-time Indicator */}
      <View style={styles.realTimeIndicator}>
        <Animated.View
          style={[
            styles.liveDot,
            { opacity: animatedValue }
          ]}
        />
        <Text style={styles.realTimeText}>Live Activity Feed</Text>
      </View>

      {/* Activity Summary Cards */}
      {activitySummary && (
        <View style={styles.summaryGrid}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{activitySummary.total_streams}</Text>
            <Text style={styles.summaryLabel}>Total Streams</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{activitySummary.unique_listeners}</Text>
            <Text style={styles.summaryLabel}>Unique Listeners</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>+{activitySummary.new_fans}</Text>
            <Text style={styles.summaryLabel}>New Fans</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>${activitySummary.total_revenue.toFixed(2)}</Text>
            <Text style={styles.summaryLabel}>Revenue</Text>
          </View>
        </View>
      )}

      {/* Recent Activity Feed */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        {recentEvents.length > 0 ? (
          <FlatList
            data={recentEvents.slice(0, 10)}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <View style={styles.activityItem}>
                <View style={styles.activityIcon}>
                  <Ionicons
                    name={
                      item.event_type === 'stream' ? 'play' :
                      item.event_type === 'investment' ? 'logo-bitcoin' :
                      item.event_type === 'engagement' ? 'heart' : 'people'
                    }
                    size={16}
                    color={colors.brand.accent}
                  />
                </View>
                <View style={styles.activityContent}>
                  <Text style={styles.activityText}>
                    {item.event_action} from {item.metadata.location.city || item.metadata.location.country}
                  </Text>
                  <Text style={styles.activityTime}>
                    {formatTimeAgo(item.metadata.timestamp)}
                  </Text>
                </View>
                {item.metadata.amount && (
                  <Text style={styles.activityAmount}>
                    +${item.metadata.amount.toFixed(2)}
                  </Text>
                )}
              </View>
            )}
          />
        ) : (
          <Text style={styles.emptyText}>No recent activity</Text>
        )}
      </View>

      {/* Top Content */}
      {activitySummary?.top_content && activitySummary.top_content.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top Performing Content</Text>
          {activitySummary.top_content.map((content, index) => (
            <View key={content.id} style={styles.contentItem}>
              <Text style={styles.contentRank}>#{index + 1}</Text>
              <View style={styles.contentInfo}>
                <Text style={styles.contentTitle}>{content.title}</Text>
                <Text style={styles.contentStreams}>{content.streams} streams</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );

  const renderFans = () => (
    <ScrollView style={styles.tabContent} refreshControl={
      <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
    }>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Fan Analytics ({fanProfiles.length})</Text>

        {/* Fan Segment Summary */}
        <View style={styles.segmentSummary}>
          {['superfan', 'regular', 'casual', 'investor'].map(segment => {
            const count = fanProfiles.filter(fan => fan.segment === segment).length;
            return (
              <View key={segment} style={styles.segmentCard}>
                <Text style={styles.segmentCount}>{count}</Text>
                <Text style={styles.segmentLabel}>{segment}</Text>
              </View>
            );
          })}
        </View>

        {/* Fan List */}
        {fanProfiles.map((fan) => (
          <TouchableOpacity
            key={fan.id}
            style={styles.fanItem}
            onPress={() => setSelectedFan(fan)}
          >
            <View style={styles.fanAvatar}>
              <Text style={styles.fanAvatarText}>
                {fan.display_name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.fanInfo}>
              <Text style={styles.fanName}>{fan.display_name}</Text>
              <Text style={styles.fanLocation}>
                {fan.location_history.length > 0 &&
                  `${fan.location_history[0].city || fan.location_history[0].country}`}
              </Text>
              <View style={styles.fanStats}>
                <Text style={styles.fanStat}>{fan.total_streams} streams</Text>
                <Text style={styles.fanStat}>${fan.total_investment.toFixed(2)} invested</Text>
              </View>
            </View>
            <View style={styles.fanMeta}>
              <View style={[
                styles.segmentBadge,
                { backgroundColor:
                  fan.segment === 'superfan' ? colors.brand.accent :
                  fan.segment === 'investor' ? colors.brand.yellow :
                  fan.segment === 'regular' ? colors.brand.primary :
                  colors.text.secondary
                }
              ]}>
                <Text style={styles.segmentBadgeText}>{fan.segment}</Text>
              </View>
              <Text style={styles.fanScore}>{fan.engagement_score}/100</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );

  const renderContent = () => (
    <ScrollView style={styles.tabContent} refreshControl={
      <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
    }>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Content Performance</Text>

        {contentAnalytics.map((content) => (
          <View key={content.content_id} style={styles.contentAnalyticsCard}>
            <View style={styles.contentHeader}>
              <Text style={styles.contentId}>Content {content.content_id.slice(-8)}</Text>
              <Text style={styles.completionRate}>
                {(content.completion_rate * 100).toFixed(1)}% completion
              </Text>
            </View>

            <View style={styles.contentMetrics}>
              <View style={styles.metric}>
                <Text style={styles.metricValue}>{content.total_streams}</Text>
                <Text style={styles.metricLabel}>Streams</Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.metricValue}>{content.unique_listeners}</Text>
                <Text style={styles.metricLabel}>Listeners</Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.metricValue}>{Math.floor(content.total_duration / 3600)}h</Text>
                <Text style={styles.metricLabel}>Watch Time</Text>
              </View>
            </View>

            {/* Top Cities */}
            <Text style={styles.subsectionTitle}>Top Cities</Text>
            <View style={styles.cityList}>
              {content.top_cities.slice(0, 3).map((city, index) => (
                <Text key={index} style={styles.cityText}>
                  {city.city}, {city.country} ({city.streams})
                </Text>
              ))}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderMessages = () => (
    <ScrollView style={styles.tabContent} refreshControl={
      <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
    }>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Fan Communication</Text>

        {/* Message Composer */}
        <View style={styles.messageComposer}>
          <View style={styles.composerHeader}>
            <Text style={styles.composerTitle}>
              {broadcastMode ? 'Broadcast to All Fans' :
               selectedFan ? `Message ${selectedFan.display_name}` : 'Select Fan or Broadcast'}
            </Text>
            <TouchableOpacity
              style={styles.broadcastButton}
              onPress={() => {
                setBroadcastMode(!broadcastMode);
                setSelectedFan(null);
              }}
            >
              <Ionicons
                name={broadcastMode ? 'person' : 'megaphone'}
                size={18}
                color={colors.brand.accent}
              />
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.messageInput}
            placeholder="Type your message..."
            placeholderTextColor={colors.text.secondary}
            value={messageText}
            onChangeText={setMessageText}
            multiline
            maxLength={500}
          />

          <TouchableOpacity
            style={[
              styles.sendButton,
              (!messageText.trim() || (!broadcastMode && !selectedFan)) && styles.sendButtonDisabled
            ]}
            onPress={handleSendMessage}
            disabled={!messageText.trim() || (!broadcastMode && !selectedFan)}
          >
            <Text style={styles.sendButtonText}>Send</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Messages */}
        <Text style={styles.subsectionTitle}>Recent Messages</Text>
        {messages.length > 0 ? (
          <FlatList
            data={messages.slice(0, 20)}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <View style={styles.messageItem}>
                <View style={styles.messageHeader}>
                  <Text style={styles.messageType}>
                    {item.type === 'broadcast' ? '📢 Broadcast' : '💬 Direct'}
                  </Text>
                  <Text style={styles.messageTime}>
                    {formatTimeAgo(item.timestamp)}
                  </Text>
                </View>
                <Text style={styles.messageContent}>{item.content}</Text>
                <Text style={styles.messageStatus}>
                  Status: {item.status}
                </Text>
              </View>
            )}
          />
        ) : (
          <Text style={styles.emptyText}>No messages yet</Text>
        )}
      </View>
    </ScrollView>
  );

  const renderGeography = () => (
    <ScrollView style={styles.tabContent} refreshControl={
      <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
    }>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Geographic Insights</Text>

        {/* Top Countries */}
        {activitySummary?.geographic_insights.top_countries && (
          <View style={styles.geoSection}>
            <Text style={styles.subsectionTitle}>Top Countries</Text>
            {activitySummary.geographic_insights.top_countries.map((country, index) => (
              <View key={country.country} style={styles.countryItem}>
                <Text style={styles.countryRank}>#{index + 1}</Text>
                <Text style={styles.countryName}>{country.country}</Text>
                <View style={styles.countryStats}>
                  <Text style={styles.countryStreams}>{country.streams} streams</Text>
                  <Text style={styles.countryPercentage}>({country.percentage}%)</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Fan Locations */}
        <View style={styles.geoSection}>
          <Text style={styles.subsectionTitle}>Fan Distribution</Text>
          {fanProfiles.slice(0, 10).map((fan) => {
            const location = fan.location_history[0];
            if (!location) return null;

            return (
              <View key={fan.id} style={styles.fanLocationItem}>
                <View style={styles.fanLocationInfo}>
                  <Text style={styles.fanLocationName}>{fan.display_name}</Text>
                  <Text style={styles.fanLocationText}>
                    {location.city ? `${location.city}, ` : ''}{location.country}
                  </Text>
                </View>
                <Text style={styles.fanLocationStreams}>
                  {fan.total_streams} streams
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'fans':
        return renderFans();
      case 'content':
        return renderContent();
      case 'messages':
        return renderMessages();
      case 'geography':
        return renderGeography();
      default:
        return renderOverview();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Activity Center</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          {renderTabButton('overview', 'Overview', 'stats-chart')}
          {renderTabButton('fans', 'Fans', 'people', fanProfiles.length)}
          {renderTabButton('content', 'Content', 'musical-notes', contentAnalytics.length)}
          {renderTabButton('messages', 'Messages', 'mail', messages.length)}
          {renderTabButton('geography', 'Geography', 'globe')}
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.brand.accent} />
            <Text style={styles.loadingText}>Loading activity data...</Text>
          </View>
        ) : (
          renderTabContent()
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
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.background.secondary,
    paddingHorizontal: spacing.sm,
  },
  tabButton: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: colors.brand.accent,
  },
  tabButtonContent: {
    alignItems: 'center',
    position: 'relative',
  },
  tabText: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.xs,
    fontSize: 11,
  },
  activeTabText: {
    color: colors.brand.accent,
    fontWeight: '600',
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -12,
    backgroundColor: colors.brand.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: colors.text.inverse,
    fontSize: 10,
    fontWeight: '700',
  },
  tabContent: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.md,
  },

  // Period Selector
  periodSelector: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  periodButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.background.card,
    alignItems: 'center',
  },
  activePeriodButton: {
    backgroundColor: colors.brand.accent,
  },
  periodButtonText: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '500',
  },
  activePeriodButtonText: {
    color: colors.text.inverse,
    fontWeight: '700',
  },

  // Real-time Indicator
  realTimeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.brand.success,
    marginRight: spacing.sm,
  },
  realTimeText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '500',
  },

  // Summary Cards
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  summaryCard: {
    width: '48%',
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  summaryValue: {
    ...typography.h3,
    color: colors.brand.accent,
    fontWeight: '800',
    marginBottom: spacing.xs,
  },
  summaryLabel: {
    ...typography.caption,
    color: colors.text.secondary,
  },

  // Section
  section: {
    padding: spacing.lg,
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  subsectionTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },

  // Activity Items
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  activityIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  activityContent: {
    flex: 1,
  },
  activityText: {
    ...typography.body,
    color: colors.text.primary,
    marginBottom: 2,
  },
  activityTime: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  activityAmount: {
    ...typography.caption,
    color: colors.brand.success,
    fontWeight: '700',
  },

  // Content Items
  contentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  contentRank: {
    ...typography.h4,
    color: colors.brand.accent,
    fontWeight: '800',
    width: 40,
  },
  contentInfo: {
    flex: 1,
  },
  contentTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  contentStreams: {
    ...typography.caption,
    color: colors.text.secondary,
  },

  // Fan Management
  segmentSummary: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  segmentCard: {
    flex: 1,
    backgroundColor: colors.background.card,
    padding: spacing.sm,
    borderRadius: 8,
    alignItems: 'center',
  },
  segmentCount: {
    ...typography.h4,
    color: colors.brand.accent,
    fontWeight: '800',
  },
  segmentLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    fontSize: 10,
    textTransform: 'capitalize',
  },
  fanItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.sm,
  },
  fanAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  fanAvatarText: {
    ...typography.body,
    color: colors.text.inverse,
    fontWeight: '700',
  },
  fanInfo: {
    flex: 1,
  },
  fanName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  fanLocation: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  fanStats: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  fanStat: {
    ...typography.caption,
    color: colors.text.secondary,
    fontSize: 11,
  },
  fanMeta: {
    alignItems: 'flex-end',
  },
  segmentBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 10,
    marginBottom: spacing.xs,
  },
  segmentBadgeText: {
    color: colors.text.inverse,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  fanScore: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '700',
  },

  // Content Analytics
  contentAnalyticsCard: {
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.md,
  },
  contentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  contentId: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  completionRate: {
    ...typography.caption,
    color: colors.brand.success,
    fontWeight: '600',
  },
  contentMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: spacing.md,
  },
  metric: {
    alignItems: 'center',
  },
  metricValue: {
    ...typography.h4,
    color: colors.brand.accent,
    fontWeight: '800',
  },
  metricLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    fontSize: 11,
  },
  cityList: {
    gap: spacing.xs,
  },
  cityText: {
    ...typography.caption,
    color: colors.text.secondary,
  },

  // Messages
  messageComposer: {
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.lg,
  },
  composerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  composerTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  broadcastButton: {
    padding: spacing.xs,
  },
  messageInput: {
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.md,
    minHeight: 80,
    textAlignVertical: 'top',
    color: colors.text.primary,
    ...typography.body,
  },
  sendButton: {
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: colors.text.secondary,
    opacity: 0.5,
  },
  sendButtonText: {
    ...typography.body,
    color: colors.text.inverse,
    fontWeight: '700',
  },
  messageItem: {
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  messageType: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '600',
  },
  messageTime: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  messageContent: {
    ...typography.body,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  messageStatus: {
    ...typography.caption,
    color: colors.text.secondary,
    fontSize: 11,
  },

  // Geography
  geoSection: {
    marginBottom: spacing.lg,
  },
  countryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  countryRank: {
    ...typography.h4,
    color: colors.brand.accent,
    fontWeight: '800',
    width: 40,
  },
  countryName: {
    ...typography.body,
    color: colors.text.primary,
    flex: 1,
    fontWeight: '500',
  },
  countryStats: {
    alignItems: 'flex-end',
  },
  countryStreams: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '600',
  },
  countryPercentage: {
    ...typography.caption,
    color: colors.text.secondary,
    fontSize: 11,
  },
  fanLocationItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  fanLocationInfo: {
    flex: 1,
  },
  fanLocationName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  fanLocationText: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  fanLocationStreams: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '600',
  },

  // Empty State
  emptyText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    fontStyle: 'italic',
    paddingVertical: spacing.xl,
  },
});