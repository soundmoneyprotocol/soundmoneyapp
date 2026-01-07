import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Dimensions,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import IntercomService, { SupportConversation, SupportMessage } from '../services/intercomService';

const { width } = Dimensions.get('window');

interface TechnicalSupportScreenProps {
  navigation?: any;
  route?: {
    params?: {
      conversationId?: string;
    };
  };
}

export const TechnicalSupportScreen: React.FC<TechnicalSupportScreenProps> = ({
  navigation,
  route
}) => {
  const [conversations, setConversations] = useState<SupportConversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<SupportConversation | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentView, setCurrentView] = useState<'conversations' | 'chat' | 'new_issue'>('conversations');

  const scrollViewRef = useRef<ScrollView>(null);

  const issueCategories = [
    { id: 'app_crash', title: 'App Crashes', icon: 'warning', color: colors.brand.orange },
    { id: 'payment_failed', title: 'Payment Issues', icon: 'card', color: colors.brand.accent },
    { id: 'connection_issue', title: 'Connection Problems', icon: 'wifi', color: colors.brand.primary },
    { id: 'feature_bug', title: 'Feature Not Working', icon: 'bug', color: colors.brand.secondary },
    { id: 'performance', title: 'Slow Performance', icon: 'speedometer', color: colors.brand.yellow },
    { id: 'other', title: 'Other Technical Issue', icon: 'help-circle', color: colors.text.secondary },
  ];

  useEffect(() => {
    loadConversations();
    initializeIntercom();

    // Check if we have a specific conversation to open
    if (route?.params?.conversationId) {
      openConversation(route.params.conversationId);
    }
  }, []);

  const initializeIntercom = async () => {
    try {
      await IntercomService.initialize('ic-soundmoney-app');

      // Register current user (you might want to get this from your auth service)
      await IntercomService.registerUser({
        user_id: 'demo_user_' + Date.now(),
        email: 'user@soundmoney.app',
        name: 'Demo User',
        custom_attributes: {
          app_version: '1.0.0',
          platform: Platform.OS,
          user_type: 'creator'
        }
      });
    } catch (error) {
      console.error('Failed to initialize Intercom:', error);
    }
  };

  const loadConversations = async () => {
    try {
      setLoading(true);
      const convs = await IntercomService.getConversations();
      setConversations(convs);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const openConversation = async (conversationId: string) => {
    try {
      const conversation = await IntercomService.getConversation(conversationId);
      if (conversation) {
        setSelectedConversation(conversation);
        setMessages(conversation.messages);
        setCurrentView('chat');
      }
    } catch (error) {
      console.error('Failed to open conversation:', error);
    }
  };

  const startNewConversation = async (category: string) => {
    try {
      setLoading(true);
      const initialMessage = `I need help with: ${issueCategories.find(c => c.id === category)?.title}`;

      const conversationId = await IntercomService.startConversation(initialMessage);
      if (conversationId) {
        await loadConversations();
        await openConversation(conversationId);
      } else {
        Alert.alert('Error', 'Failed to start conversation. Please try again.');
      }
    } catch (error) {
      console.error('Failed to start conversation:', error);
      Alert.alert('Error', 'Failed to start conversation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      const messageText = newMessage.trim();
      setNewMessage('');

      const success = await IntercomService.sendMessage(selectedConversation.id, messageText);
      if (success) {
        // Refresh conversation messages
        const updatedConversation = await IntercomService.getConversation(selectedConversation.id);
        if (updatedConversation) {
          setMessages(updatedConversation.messages);
          setSelectedConversation(updatedConversation);

          // Scroll to bottom
          setTimeout(() => {
            scrollViewRef.current?.scrollToEnd({ animated: true });
          }, 100);
        }
      } else {
        Alert.alert('Error', 'Failed to send message. Please try again.');
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      Alert.alert('Error', 'Failed to send message. Please try again.');
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return 'Today';
    if (diffDays === 2) return 'Yesterday';
    if (diffDays <= 7) return `${diffDays} days ago`;

    return date.toLocaleDateString();
  };

  const renderConversationList = () => (
    <View style={styles.conversationsContainer}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation?.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
          Technical Support
        </Text>
        <TouchableOpacity
          style={styles.newChatButton}
          onPress={() => setCurrentView('new_issue')}
        >
          <Ionicons name="add" size={24} color={colors.text.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {conversations.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="chatbubble-ellipses-outline" size={64} color={colors.text.secondary} />
            <Text style={[styles.emptyStateTitle, { color: colors.text.primary }]}>
              No conversations yet
            </Text>
            <Text style={[styles.emptyStateDescription, { color: colors.text.secondary }]}>
              Start a new conversation to get help with technical issues
            </Text>
            <TouchableOpacity
              style={[styles.startButton, { backgroundColor: colors.brand.accent }]}
              onPress={() => setCurrentView('new_issue')}
            >
              <Text style={[styles.startButtonText, { color: colors.background.primary }]}>
                Start New Conversation
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          conversations.map((conversation) => (
            <TouchableOpacity
              key={conversation.id}
              style={[styles.conversationCard, { backgroundColor: colors.background.card }]}
              onPress={() => openConversation(conversation.id)}
            >
              <View style={styles.conversationHeader}>
                <Text style={[styles.conversationTitle, { color: colors.text.primary }]}>
                  {conversation.title}
                </Text>
                <Text style={[styles.conversationTime, { color: colors.text.secondary }]}>
                  {formatDate(conversation.last_updated)}
                </Text>
              </View>

              <Text
                style={[styles.lastMessage, { color: colors.text.secondary }]}
                numberOfLines={2}
              >
                {conversation.last_message}
              </Text>

              <View style={styles.conversationFooter}>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: conversation.status === 'open' ? colors.brand.accent : colors.text.secondary }
                ]}>
                  <Text style={[styles.statusText, { color: colors.background.primary }]}>
                    {conversation.status}
                  </Text>
                </View>

                {conversation.priority !== 'normal' && (
                  <View style={[
                    styles.priorityBadge,
                    { backgroundColor: conversation.priority === 'high' ? colors.brand.orange : colors.brand.secondary }
                  ]}>
                    <Text style={[styles.priorityText, { color: colors.background.primary }]}>
                      {conversation.priority}
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );

  const renderNewIssueSelection = () => (
    <View style={styles.newIssueContainer}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setCurrentView('conversations')}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
          Report Issue
        </Text>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.issueTypeSection}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            What type of issue are you experiencing?
          </Text>

          {issueCategories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[styles.issueCategoryCard, { backgroundColor: colors.background.card }]}
              onPress={() => startNewConversation(category.id)}
              disabled={loading}
            >
              <View style={[styles.categoryIcon, { backgroundColor: category.color }]}>
                <Ionicons name={category.icon as any} size={24} color={colors.background.primary} />
              </View>

              <Text style={[styles.categoryTitle, { color: colors.text.primary }]}>
                {category.title}
              </Text>

              <Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );

  const renderChatView = () => (
    <KeyboardAvoidingView
      style={styles.chatContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={styles.chatHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setCurrentView('conversations')}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <View style={styles.chatHeaderInfo}>
          <Text style={[styles.chatTitle, { color: colors.text.primary }]}>
            {selectedConversation?.title}
          </Text>
          <Text style={[styles.chatStatus, { color: colors.text.secondary }]}>
            {selectedConversation?.status} • Support Team
          </Text>
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((message) => (
          <View
            key={message.id}
            style={[
              styles.messageContainer,
              message.author.type === 'user' ? styles.userMessage : styles.adminMessage
            ]}
          >
            {message.author.type === 'admin' && (
              <View style={styles.adminInfo}>
                <Text style={styles.adminAvatar}>{message.author.avatar || '👨‍💻'}</Text>
                <Text style={[styles.adminName, { color: colors.text.primary }]}>
                  {message.author.name}
                </Text>
              </View>
            )}

            <View
              style={[
                styles.messageBubble,
                {
                  backgroundColor: message.author.type === 'user'
                    ? colors.brand.accent
                    : colors.background.card
                }
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  {
                    color: message.author.type === 'user'
                      ? colors.background.primary
                      : colors.text.primary
                  }
                ]}
              >
                {message.message}
              </Text>
            </View>

            <Text style={[styles.messageTime, { color: colors.text.secondary }]}>
              {formatTime(message.timestamp)}
            </Text>
          </View>
        ))}
      </ScrollView>

      <View style={[styles.inputContainer, { backgroundColor: colors.background.primary }]}>
        <TextInput
          style={[
            styles.messageInput,
            {
              backgroundColor: colors.background.card,
              color: colors.text.primary,
              borderColor: colors.border.primary
            }
          ]}
          value={newMessage}
          onChangeText={setNewMessage}
          placeholder="Type your message..."
          placeholderTextColor={colors.text.secondary}
          multiline
          maxLength={1000}
          onSubmitEditing={sendMessage}
          returnKeyType="send"
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            {
              backgroundColor: newMessage.trim() ? colors.brand.accent : colors.background.tertiary
            }
          ]}
          onPress={sendMessage}
          disabled={!newMessage.trim()}
        >
          <Ionicons
            name="send"
            size={20}
            color={newMessage.trim() ? colors.background.primary : colors.text.secondary}
          />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );

  const getCurrentView = () => {
    switch (currentView) {
      case 'conversations':
        return renderConversationList();
      case 'new_issue':
        return renderNewIssueSelection();
      case 'chat':
        return renderChatView();
      default:
        return renderConversationList();
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background.primary} />
      {getCurrentView()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  conversationsContainer: {
    flex: 1,
  },
  newIssueContainer: {
    flex: 1,
  },
  chatContainer: {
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
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  backButton: {
    padding: spacing.sm,
  },
  headerTitle: {
    ...typography.h2,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  newChatButton: {
    padding: spacing.sm,
  },
  chatHeaderInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  chatTitle: {
    ...typography.h4,
    fontWeight: '600',
  },
  chatStatus: {
    ...typography.caption,
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  emptyStateTitle: {
    ...typography.h3,
    fontWeight: '600',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyStateDescription: {
    ...typography.body,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  startButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
  },
  startButtonText: {
    ...typography.body,
    fontWeight: '600',
  },
  conversationCard: {
    padding: spacing.lg,
    borderRadius: 16,
    marginVertical: spacing.sm,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  conversationTitle: {
    ...typography.body,
    fontWeight: '600',
    flex: 1,
  },
  conversationTime: {
    ...typography.caption,
  },
  lastMessage: {
    ...typography.body,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  conversationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    ...typography.caption,
    fontWeight: '500',
  },
  priorityBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priorityText: {
    ...typography.caption,
    fontWeight: '500',
  },
  issueTypeSection: {
    paddingVertical: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    fontWeight: '600',
    marginBottom: spacing.lg,
  },
  issueCategoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: 16,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryTitle: {
    ...typography.body,
    fontWeight: '600',
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  messageContainer: {
    marginBottom: spacing.md,
    maxWidth: '80%',
  },
  userMessage: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  adminMessage: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  adminInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    gap: spacing.sm,
  },
  adminAvatar: {
    fontSize: 20,
  },
  adminName: {
    ...typography.caption,
    fontWeight: '500',
  },
  messageBubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 18,
    marginBottom: spacing.xs,
  },
  messageText: {
    ...typography.body,
    lineHeight: 20,
  },
  messageTime: {
    ...typography.caption,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  messageInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    maxHeight: 100,
    ...typography.body,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});