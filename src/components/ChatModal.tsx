/**
 * ChatModal Component
 * Fan-Artist messaging system with engagement-based privacy controls
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  FlatList,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import {
  chatService,
  Conversation,
  ChatMessage,
  PrivacySettings,
  MessageRequest,
  EngagementScore,
  User
} from '../services/chatService';

interface ChatModalProps {
  visible: boolean;
  onClose: () => void;
}

type TabType = 'inbox' | 'requests' | 'privacy' | 'compose';

export const ChatModal: React.FC<ChatModalProps> = ({ visible, onClose }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('inbox');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messageRequests, setMessageRequests] = useState<MessageRequest[]>([]);
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings | null>(null);
  const [engagementScore, setEngagementScore] = useState<EngagementScore | null>(null);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && user?.id) {
      loadChatData();
    }
  }, [visible, user?.id]);

  const loadChatData = async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const [convs, requests, privacy, engagement] = await Promise.all([
        chatService.getConversations(user.id),
        chatService.getMessageRequests(user.id),
        chatService.getPrivacySettings(user.id),
        chatService.calculateEngagementScore(user.id)
      ]);

      setConversations(convs);
      setMessageRequests(requests);
      setPrivacySettings(privacy);
      setEngagementScore(engagement);
    } catch (error) {
      console.error('Error loading chat data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrivacySettingChange = async (setting: keyof PrivacySettings, value: any) => {
    if (!user?.id || !privacySettings) return;

    try {
      await chatService.updatePrivacySettings(user.id, { [setting]: value });
      setPrivacySettings({ ...privacySettings, [setting]: value });
    } catch (error) {
      console.error('Error updating privacy settings:', error);
    }
  };

  const handleMessageRequestResponse = async (requestId: string, response: 'approved' | 'declined') => {
    try {
      await chatService.respondToMessageRequest(requestId, response);
      setMessageRequests(prev => prev.filter(req => req.id !== requestId));

      if (response === 'approved') {
        // Refresh conversations
        const updatedConversations = await chatService.getConversations(user?.id || '');
        setConversations(updatedConversations);
      }
    } catch (error) {
      console.error('Error responding to message request:', error);
    }
  };

  const openConversation = async (conversationId: string) => {
    try {
      const msgs = await chatService.getMessages(conversationId);
      setMessages(msgs.reverse()); // Show oldest first
      setSelectedConversation(conversationId);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || !user?.id) return;

    try {
      const conversation = conversations.find(c => c.id === selectedConversation);
      if (!conversation) return;

      const recipientId = conversation.participants.find(p => p !== user.id);
      if (!recipientId) return;

      const message = await chatService.sendMessage(
        selectedConversation,
        user.id,
        recipientId,
        newMessage.trim()
      );

      setMessages(prev => [...prev, message]);
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const renderTabButton = (tab: TabType, icon: keyof typeof Ionicons.glyphMap, title: string) => (
    <TouchableOpacity
      key={tab}
      style={[styles.tabButton, activeTab === tab && styles.activeTabButton]}
      onPress={() => setActiveTab(tab)}
    >
      <Ionicons
        name={icon}
        size={20}
        color={activeTab === tab ? colors.brand.accent : colors.text.secondary}
      />
      <Text style={[
        styles.tabButtonText,
        activeTab === tab && styles.activeTabButtonText
      ]}>
        {title}
      </Text>
      {tab === 'requests' && messageRequests.length > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{messageRequests.length}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderInboxTab = () => {
    if (selectedConversation) {
      return (
        <View style={styles.conversationView}>
          {/* Chat Header */}
          <View style={styles.chatHeader}>
            <TouchableOpacity onPress={() => setSelectedConversation(null)}>
              <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
            </TouchableOpacity>
            <Text style={styles.chatHeaderTitle}>Chat</Text>
          </View>

          {/* Messages */}
          <ScrollView style={styles.messagesContainer}>
            {messages.map((message) => (
              <View
                key={message.id}
                style={[
                  styles.messageItem,
                  message.sender_id === user?.id ? styles.sentMessage : styles.receivedMessage
                ]}
              >
                <Text style={[
                  styles.messageText,
                  message.sender_id === user?.id ? styles.sentMessageText : styles.receivedMessageText
                ]}>
                  {message.content}
                </Text>
                <Text style={styles.messageTime}>
                  {new Date(message.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </Text>
              </View>
            ))}
          </ScrollView>

          {/* Message Input */}
          <View style={styles.messageInputContainer}>
            <TextInput
              style={styles.messageInput}
              placeholder="Type a message..."
              placeholderTextColor={colors.text.secondary}
              value={newMessage}
              onChangeText={setNewMessage}
              multiline
            />
            <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
              <Ionicons name="send" size={20} color={colors.background.primary} />
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.conversationItem}
            onPress={() => openConversation(item.id)}
          >
            <View style={styles.conversationAvatar}>
              <Text style={styles.conversationAvatarText}>
                {item.participants[0]?.charAt(0) || 'U'}
              </Text>
            </View>
            <View style={styles.conversationInfo}>
              <Text style={styles.conversationName}>
                {item.participants.find(p => p !== user?.id) || 'Unknown User'}
              </Text>
              <Text style={styles.conversationPreview}>
                {item.last_message?.content || 'No messages yet'}
              </Text>
            </View>
            <View style={styles.conversationMeta}>
              <Text style={styles.conversationTime}>
                {item.last_activity ? new Date(item.last_activity).toLocaleDateString() : ''}
              </Text>
              {item.unread_count > 0 && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadText}>{item.unread_count}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="chatbubbles-outline" size={48} color={colors.text.tertiary} />
            <Text style={styles.emptyStateTitle}>No Conversations</Text>
            <Text style={styles.emptyStateText}>
              Your conversations with fans and artists will appear here
            </Text>
          </View>
        }
      />
    );
  };

  const renderRequestsTab = () => (
    <FlatList
      data={messageRequests}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <View style={styles.requestItem}>
          <View style={styles.requestHeader}>
            <View style={styles.requestAvatar}>
              <Text style={styles.requestAvatarText}>
                {item.sender_id.charAt(0)}
              </Text>
            </View>
            <View style={styles.requestInfo}>
              <Text style={styles.requestSender}>{item.sender_id}</Text>
              <View style={styles.engagementBadge}>
                <Ionicons name="star" size={12} color={colors.brand.accent} />
                <Text style={styles.engagementText}>Score: {item.engagement_score}</Text>
              </View>
            </View>
          </View>
          <Text style={styles.requestPreview}>{item.preview_message}</Text>
          <View style={styles.requestActions}>
            <TouchableOpacity
              style={[styles.requestButton, styles.declineButton]}
              onPress={() => handleMessageRequestResponse(item.id, 'declined')}
            >
              <Text style={styles.declineButtonText}>Decline</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.requestButton, styles.approveButton]}
              onPress={() => handleMessageRequestResponse(item.id, 'approved')}
            >
              <Text style={styles.approveButtonText}>Approve</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Ionicons name="mail-outline" size={48} color={colors.text.tertiary} />
          <Text style={styles.emptyStateTitle}>No Message Requests</Text>
          <Text style={styles.emptyStateText}>
            Requests from fans will appear here based on your privacy settings
          </Text>
        </View>
      }
    />
  );

  const renderPrivacyTab = () => {
    if (!privacySettings || !engagementScore) return null;

    return (
      <ScrollView style={styles.privacyContainer}>
        <View style={styles.privacySection}>
          <Text style={styles.sectionTitle}>Your Engagement Score</Text>
          <View style={styles.engagementCard}>
            <View style={styles.engagementHeader}>
              <Text style={styles.engagementScoreText}>{engagementScore.score}/100</Text>
              <View style={[styles.tierBadge, { backgroundColor: getTierColor(engagementScore.tier) }]}>
                <Text style={styles.tierText}>{engagementScore.tier.toUpperCase()}</Text>
              </View>
            </View>
            <Text style={styles.engagementDescription}>
              Your score determines your ability to message other users
            </Text>
          </View>
        </View>

        <View style={styles.privacySection}>
          <Text style={styles.sectionTitle}>Message Privacy</Text>

          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Open inbox to all fans</Text>
            <Switch
              value={privacySettings.inbox_open_to_all}
              onValueChange={(value) => handlePrivacySettingChange('inbox_open_to_all', value)}
              trackColor={{ false: colors.background.secondary, true: colors.brand.accent }}
            />
          </View>

          {!privacySettings.inbox_open_to_all && (
            <>
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>Minimum engagement score</Text>
                <Text style={styles.settingValue}>{privacySettings.minimum_engagement_score}</Text>
              </View>

              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>Minimum followers</Text>
                <Text style={styles.settingValue}>{privacySettings.minimum_follower_count}</Text>
              </View>

              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>Verified users only</Text>
                <Switch
                  value={privacySettings.allow_verified_only}
                  onValueChange={(value) => handlePrivacySettingChange('allow_verified_only', value)}
                  trackColor={{ false: colors.background.secondary, true: colors.brand.accent }}
                />
              </View>
            </>
          )}

          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Allow track sharing</Text>
            <Switch
              value={privacySettings.allow_track_shares}
              onValueChange={(value) => handlePrivacySettingChange('allow_track_shares', value)}
              trackColor={{ false: colors.background.secondary, true: colors.brand.accent }}
            />
          </View>

          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Allow voice messages</Text>
            <Switch
              value={privacySettings.allow_voice_messages}
              onValueChange={(value) => handlePrivacySettingChange('allow_voice_messages', value)}
              trackColor={{ false: colors.background.secondary, true: colors.brand.accent }}
            />
          </View>
        </View>
      </ScrollView>
    );
  };

  const renderComposeTab = () => (
    <View style={styles.composeContainer}>
      <Text style={styles.sectionTitle}>Start New Conversation</Text>
      <Text style={styles.composeDescription}>
        Search for artists or fans to start a conversation. Your engagement score determines who you can message.
      </Text>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={colors.text.secondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search users..."
          placeholderTextColor={colors.text.secondary}
        />
      </View>

      <View style={styles.emptyState}>
        <Ionicons name="people-outline" size={48} color={colors.text.tertiary} />
        <Text style={styles.emptyStateTitle}>Find Users</Text>
        <Text style={styles.emptyStateText}>
          Search for artists and fans you'd like to connect with
        </Text>
      </View>
    </View>
  );

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'platinum': return colors.brand.accent;
      case 'gold': return '#FFD700';
      case 'silver': return '#C0C0C0';
      default: return '#CD7F32';
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'inbox': return renderInboxTab();
      case 'requests': return renderRequestsTab();
      case 'privacy': return renderPrivacyTab();
      case 'compose': return renderComposeTab();
      default: return null;
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>Chats</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Tab Bar */}
        <View style={styles.tabBar}>
          {renderTabButton('inbox', 'chatbubbles-outline', 'Inbox')}
          {renderTabButton('requests', 'mail-outline', 'Requests')}
          {renderTabButton('privacy', 'shield-outline', 'Privacy')}
          {renderTabButton('compose', 'create-outline', 'Compose')}
        </View>

        {/* Content */}
        <View style={styles.content}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Loading chats...</Text>
            </View>
          ) : (
            renderTabContent()
          )}
        </View>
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
  closeButton: {
    padding: spacing.sm,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  headerSpacer: {
    width: 40,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    position: 'relative',
  },
  activeTabButton: {
    borderBottomWidth: 2,
    borderBottomColor: colors.brand.accent,
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.secondary,
    marginLeft: spacing.xs,
  },
  activeTabButtonText: {
    color: colors.brand.accent,
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 20,
    backgroundColor: colors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.background.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: colors.text.secondary,
    fontSize: 16,
  },
  conversationItem: {
    flexDirection: 'row',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.secondary,
  },
  conversationAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  conversationAvatarText: {
    color: colors.background.primary,
    fontSize: 18,
    fontWeight: '600',
  },
  conversationInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  conversationName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  conversationPreview: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  conversationMeta: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  conversationTime: {
    fontSize: 12,
    color: colors.text.tertiary,
    marginBottom: 4,
  },
  unreadBadge: {
    backgroundColor: colors.brand.accent,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    color: colors.background.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  conversationView: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  chatHeaderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginLeft: spacing.md,
  },
  messagesContainer: {
    flex: 1,
    padding: spacing.md,
  },
  messageItem: {
    marginVertical: spacing.xs,
    maxWidth: '80%',
  },
  sentMessage: {
    alignSelf: 'flex-end',
  },
  receivedMessage: {
    alignSelf: 'flex-start',
  },
  messageText: {
    fontSize: 16,
    padding: spacing.md,
    borderRadius: 18,
  },
  sentMessageText: {
    backgroundColor: colors.brand.accent,
    color: colors.background.primary,
  },
  receivedMessageText: {
    backgroundColor: colors.background.secondary,
    color: colors.text.primary,
  },
  messageTime: {
    fontSize: 12,
    color: colors.text.tertiary,
    textAlign: 'center',
    marginTop: 4,
  },
  messageInputContainer: {
    flexDirection: 'row',
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  messageInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    color: colors.text.primary,
    maxHeight: 100,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestItem: {
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.secondary,
  },
  requestHeader: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  requestAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  requestAvatarText: {
    color: colors.background.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  requestInfo: {
    flex: 1,
  },
  requestSender: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  engagementBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  engagementText: {
    fontSize: 12,
    color: colors.text.secondary,
    marginLeft: 4,
  },
  requestPreview: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  requestActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  requestButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    marginLeft: spacing.sm,
  },
  declineButton: {
    backgroundColor: colors.background.secondary,
  },
  approveButton: {
    backgroundColor: colors.brand.accent,
  },
  declineButtonText: {
    color: colors.text.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  approveButtonText: {
    color: colors.background.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  privacyContainer: {
    padding: spacing.md,
  },
  privacySection: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  engagementCard: {
    backgroundColor: colors.background.secondary,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.md,
  },
  engagementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  engagementScoreText: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.brand.accent,
  },
  tierBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 16,
  },
  tierText: {
    color: colors.background.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  engagementDescription: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.secondary,
  },
  settingLabel: {
    fontSize: 16,
    color: colors.text.primary,
    flex: 1,
  },
  settingValue: {
    fontSize: 16,
    color: colors.text.secondary,
    marginRight: spacing.md,
  },
  composeContainer: {
    padding: spacing.md,
  },
  composeDescription: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.xl,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text.primary,
    marginLeft: spacing.sm,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl * 2,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});