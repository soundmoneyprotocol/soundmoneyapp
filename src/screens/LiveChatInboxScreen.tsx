import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../theme/colors';

interface LiveChatInboxScreenProps {
  navigation?: any;
}

interface Conversation {
  id: string;
  user: string;
  type: 'Direct' | 'Community';
  lastMessage?: string;
  time?: string;
  unread?: boolean;
}

export const LiveChatInboxScreen: React.FC<LiveChatInboxScreenProps> = ({ navigation }) => {
  const [messageText, setMessageText] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  const conversations: Conversation[] = [
    {
      id: '1',
      user: 'BZY Official',
      type: 'Community',
    },
    {
      id: '2',
      user: 'BZY Official',
      type: 'Community',
    },
    {
      id: '3',
      user: 'BZY Official',
      type: 'Community',
    },
    {
      id: '4',
      user: 'BZY Official',
      type: 'Community',
    },
    {
      id: '5',
      user: 'BZY Official',
      type: 'Community',
    },
  ];

  const filters = ['All', 'Direct', 'Community'];

  const filteredConversations = conversations.filter(conv => {
    if (activeFilter === 'All') return true;
    return conv.type === activeFilter;
  });

  const handleSendMessage = () => {
    if (messageText.trim()) {
      console.log('Sending message:', messageText);
      setMessageText('');
    }
  };

  const handleBackPress = () => {
    navigation?.goBack();
  };

  const handleConversationPress = (conversation: Conversation) => {
    navigation?.navigate('LiveChat');
  };

  const renderConversation = (conversation: Conversation) => (
    <TouchableOpacity
      key={conversation.id}
      style={styles.conversationItem}
      onPress={() => handleConversationPress(conversation)}
    >
      <View style={styles.conversationLeft}>
        <View style={[styles.avatar, { backgroundColor: colors.brand.primary }]}>
          <Text style={styles.avatarText}>S</Text>
        </View>
        <View style={styles.conversationInfo}>
          <Text style={[styles.conversationUser, { color: colors.text.primary }]}>
            {conversation.user}
          </Text>
          <Text style={[styles.conversationType, { color: colors.text.secondary }]}>
            {conversation.type}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>LIVE CHAT</Text>
          </View>

          <View style={styles.headerRight}>
            <View style={styles.officialBadge}>
              <View style={styles.badgeIcon}>
                <Text style={styles.badgeIconText}>S</Text>
              </View>
              <Text style={styles.badgeText}>BZY Official</Text>
            </View>
          </View>
        </View>

        {/* Filter Tabs */}
        <View style={styles.filterContainer}>
          {filters.map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterTab,
                activeFilter === filter && styles.activeFilterTab
              ]}
              onPress={() => setActiveFilter(filter)}
            >
              <Text
                style={[
                  styles.filterText,
                  activeFilter === filter && styles.activeFilterText
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Conversations List */}
        <ScrollView
          style={styles.conversationsContainer}
          showsVerticalScrollIndicator={false}
        >
          {filteredConversations.map(renderConversation)}
        </ScrollView>

        {/* Message Input */}
        <View style={styles.inputContainer}>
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
              messageText.trim() && styles.sendButtonActive
            ]}
            onPress={handleSendMessage}
            disabled={!messageText.trim()}
          >
            <Text style={styles.sendButtonText}>→</Text>
          </TouchableOpacity>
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  keyboardView: {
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
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 20,
    color: colors.text.primary,
    fontWeight: '600',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
  },
  headerRight: {
    width: 120,
    alignItems: 'flex-end',
  },
  officialBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: 20,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
  },
  badgeIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeIconText: {
    fontSize: 12,
    color: colors.background.primary,
    fontWeight: '700',
  },
  badgeText: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  filterTab: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.background.card,
  },
  activeFilterTab: {
    backgroundColor: colors.brand.accent,
  },
  filterText: {
    ...typography.body,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  activeFilterText: {
    color: colors.background.primary,
    fontWeight: '600',
  },
  conversationsContainer: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  conversationLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
    fontSize: 16,
  },
  conversationInfo: {
    flex: 1,
  },
  conversationUser: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: 4,
  },
  conversationType: {
    ...typography.caption,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.background.card,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
    gap: spacing.sm,
  },
  messageInput: {
    flex: 1,
    backgroundColor: colors.background.tertiary,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    maxHeight: 100,
    ...typography.body,
    color: colors.text.primary,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonActive: {
    backgroundColor: colors.brand.accent,
  },
  sendButtonText: {
    fontSize: 16,
    color: colors.text.primary,
    fontWeight: '600',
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