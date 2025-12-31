/**
 * Chat Service
 * Manages fan-artist messaging with engagement-based privacy controls
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseService';

export interface User {
  id: string;
  display_name: string;
  profile_image_url?: string;
  user_type: 'artist' | 'fan';
  follower_count: number;
  following_count: number;
  total_streams: number;
  is_verified: boolean;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  message_type: 'text' | 'audio' | 'image' | 'track_share';
  attachment_url?: string;
  shared_track_id?: string;
  timestamp: string;
  read_status: 'sent' | 'delivered' | 'read';
  reply_to_message_id?: string;
}

export interface Conversation {
  id: string;
  participants: string[];
  last_message: ChatMessage | null;
  last_activity: string;
  unread_count: number;
  is_archived: boolean;
  conversation_type: 'direct' | 'fan_group';
}

export interface PrivacySettings {
  user_id: string;
  inbox_open_to_all: boolean;
  minimum_engagement_score: number;
  minimum_follower_count: number;
  allow_verified_only: boolean;
  blocked_users: string[];
  auto_reply_enabled: boolean;
  auto_reply_message?: string;
  allow_track_shares: boolean;
  allow_voice_messages: boolean;
}

export interface EngagementScore {
  user_id: string;
  total_streams: number;
  likes_given: number;
  shares_made: number;
  comments_posted: number;
  bezy_spent: number;
  days_active: number;
  score: number; // 0-100
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
}

export interface MessageRequest {
  id: string;
  sender_id: string;
  recipient_id: string;
  preview_message: string;
  engagement_score: number;
  timestamp: string;
  status: 'pending' | 'approved' | 'declined';
}

class ChatService {
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  private readonly ENGAGEMENT_TIERS = {
    bronze: { min: 0, max: 25 },
    silver: { min: 26, max: 50 },
    gold: { min: 51, max: 75 },
    platinum: { min: 76, max: 100 }
  };

  constructor() {
    console.log('💬 Chat Service initialized');
  }

  // Privacy & Settings Management
  async getPrivacySettings(userId: string): Promise<PrivacySettings> {
    try {
      const cached = await this.getCachedData(`privacy_${userId}`);
      if (cached) return cached;

      // Default privacy settings
      const settings: PrivacySettings = {
        user_id: userId,
        inbox_open_to_all: false,
        minimum_engagement_score: 25, // Silver tier minimum
        minimum_follower_count: 10,
        allow_verified_only: false,
        blocked_users: [],
        auto_reply_enabled: false,
        allow_track_shares: true,
        allow_voice_messages: true
      };

      await this.setCachedData(`privacy_${userId}`, settings);
      return settings;
    } catch (error) {
      console.error('Error fetching privacy settings:', error);
      throw error;
    }
  }

  async updatePrivacySettings(userId: string, updates: Partial<PrivacySettings>): Promise<void> {
    try {
      const currentSettings = await this.getPrivacySettings(userId);
      const updatedSettings = { ...currentSettings, ...updates };

      // Save to storage
      await this.savePrivacySettings(updatedSettings);

      // Clear cache
      await this.clearCachedData(`privacy_${userId}`);

      console.log(`🔒 Privacy settings updated for user ${userId}`);
    } catch (error) {
      console.error('Error updating privacy settings:', error);
      throw error;
    }
  }

  // Engagement Score Calculation
  async calculateEngagementScore(userId: string): Promise<EngagementScore> {
    try {
      const cached = await this.getCachedData(`engagement_${userId}`);
      if (cached) return cached;

      // Mock engagement data - replace with real analytics
      const mockData = {
        total_streams: Math.floor(Math.random() * 10000),
        likes_given: Math.floor(Math.random() * 500),
        shares_made: Math.floor(Math.random() * 100),
        comments_posted: Math.floor(Math.random() * 200),
        bezy_spent: Math.floor(Math.random() * 1000),
        days_active: Math.floor(Math.random() * 365)
      };

      // Calculate engagement score (0-100)
      const weights = {
        streams: 0.3,
        likes: 0.2,
        shares: 0.2,
        comments: 0.15,
        bezy: 0.1,
        activity: 0.05
      };

      const normalizedScores = {
        streams: Math.min(mockData.total_streams / 1000, 100),
        likes: Math.min(mockData.likes_given / 50, 100),
        shares: Math.min(mockData.shares_made / 20, 100),
        comments: Math.min(mockData.comments_posted / 50, 100),
        bezy: Math.min(mockData.bezy_spent / 100, 100),
        activity: Math.min(mockData.days_active / 30, 100)
      };

      const score = Math.round(
        normalizedScores.streams * weights.streams +
        normalizedScores.likes * weights.likes +
        normalizedScores.shares * weights.shares +
        normalizedScores.comments * weights.comments +
        normalizedScores.bezy * weights.bezy +
        normalizedScores.activity * weights.activity
      );

      // Determine tier
      let tier: 'bronze' | 'silver' | 'gold' | 'platinum' = 'bronze';
      for (const [tierName, range] of Object.entries(this.ENGAGEMENT_TIERS)) {
        if (score >= range.min && score <= range.max) {
          tier = tierName as typeof tier;
          break;
        }
      }

      const engagementScore: EngagementScore = {
        user_id: userId,
        ...mockData,
        score,
        tier
      };

      await this.setCachedData(`engagement_${userId}`, engagementScore, 30 * 60 * 1000); // 30 min cache
      return engagementScore;
    } catch (error) {
      console.error('Error calculating engagement score:', error);
      throw error;
    }
  }

  // Message Request System
  async canUserMessage(senderId: string, recipientId: string): Promise<boolean> {
    try {
      const recipientSettings = await this.getPrivacySettings(recipientId);

      // Always allow if inbox is open to all
      if (recipientSettings.inbox_open_to_all) {
        return true;
      }

      // Check if sender is blocked
      if (recipientSettings.blocked_users.includes(senderId)) {
        return false;
      }

      // Check verified only requirement
      if (recipientSettings.allow_verified_only) {
        const sender = await this.getUser(senderId);
        if (!sender?.is_verified) {
          return false;
        }
      }

      // Check engagement score requirement
      const senderEngagement = await this.calculateEngagementScore(senderId);
      if (senderEngagement.score < recipientSettings.minimum_engagement_score) {
        return false;
      }

      // Check follower count requirement
      const sender = await this.getUser(senderId);
      if (sender && sender.follower_count < recipientSettings.minimum_follower_count) {
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error checking message permissions:', error);
      return false;
    }
  }

  async sendMessageRequest(senderId: string, recipientId: string, previewMessage: string): Promise<MessageRequest> {
    try {
      const engagement = await this.calculateEngagementScore(senderId);

      const request: MessageRequest = {
        id: `req_${Date.now()}_${senderId.slice(-6)}`,
        sender_id: senderId,
        recipient_id: recipientId,
        preview_message: previewMessage.slice(0, 100), // Limit preview
        engagement_score: engagement.score,
        timestamp: new Date().toISOString(),
        status: 'pending'
      };

      await this.saveMessageRequest(request);
      console.log(`📩 Message request sent from ${senderId} to ${recipientId}`);

      return request;
    } catch (error) {
      console.error('Error sending message request:', error);
      throw error;
    }
  }

  async getMessageRequests(userId: string): Promise<MessageRequest[]> {
    try {
      const requests = await this.getStoredMessageRequests();
      return requests.filter(req => req.recipient_id === userId && req.status === 'pending');
    } catch (error) {
      console.error('Error fetching message requests:', error);
      return [];
    }
  }

  async respondToMessageRequest(requestId: string, status: 'approved' | 'declined'): Promise<void> {
    try {
      const requests = await this.getStoredMessageRequests();
      const requestIndex = requests.findIndex(req => req.id === requestId);

      if (requestIndex >= 0) {
        requests[requestIndex].status = status;
        await this.saveMessageRequests(requests);

        if (status === 'approved') {
          // Create conversation
          const request = requests[requestIndex];
          await this.createConversation([request.sender_id, request.recipient_id]);
        }

        console.log(`✅ Message request ${requestId} ${status}`);
      }
    } catch (error) {
      console.error('Error responding to message request:', error);
      throw error;
    }
  }

  // Conversation Management
  async getConversations(userId: string): Promise<Conversation[]> {
    try {
      const conversations = await this.getStoredConversations();
      return conversations.filter(conv => conv.participants.includes(userId));
    } catch (error) {
      console.error('Error fetching conversations:', error);
      return [];
    }
  }

  async createConversation(participantIds: string[]): Promise<Conversation> {
    try {
      const conversation: Conversation = {
        id: `conv_${Date.now()}_${participantIds.join('_').slice(0, 10)}`,
        participants: participantIds,
        last_message: null,
        last_activity: new Date().toISOString(),
        unread_count: 0,
        is_archived: false,
        conversation_type: 'direct'
      };

      await this.saveConversation(conversation);
      console.log(`💬 Conversation created: ${conversation.id}`);

      return conversation;
    } catch (error) {
      console.error('Error creating conversation:', error);
      throw error;
    }
  }

  async getMessages(conversationId: string, limit: number = 50): Promise<ChatMessage[]> {
    try {
      const messages = await this.getStoredMessages();
      return messages
        .filter(msg => msg.conversation_id === conversationId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, limit);
    } catch (error) {
      console.error('Error fetching messages:', error);
      return [];
    }
  }

  async sendMessage(
    conversationId: string,
    senderId: string,
    recipientId: string,
    content: string,
    messageType: 'text' | 'audio' | 'image' | 'track_share' = 'text',
    attachmentUrl?: string,
    sharedTrackId?: string
  ): Promise<ChatMessage> {
    try {
      const message: ChatMessage = {
        id: `msg_${Date.now()}_${senderId.slice(-6)}`,
        conversation_id: conversationId,
        sender_id: senderId,
        recipient_id: recipientId,
        content,
        message_type: messageType,
        attachment_url: attachmentUrl,
        shared_track_id: sharedTrackId,
        timestamp: new Date().toISOString(),
        read_status: 'sent'
      };

      await this.saveMessage(message);
      await this.updateConversationLastActivity(conversationId, message);

      console.log(`📤 Message sent in conversation ${conversationId}`);
      return message;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  async markMessageAsRead(messageId: string): Promise<void> {
    try {
      const messages = await this.getStoredMessages();
      const messageIndex = messages.findIndex(msg => msg.id === messageId);

      if (messageIndex >= 0) {
        messages[messageIndex].read_status = 'read';
        await this.saveMessages(messages);
      }
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  }

  // User Management
  private async getUser(userId: string): Promise<User | null> {
    try {
      // Mock user data - replace with real user service
      const mockUsers: User[] = [
        {
          id: 'artist_1',
          display_name: 'SoundMoney Artist',
          profile_image_url: 'https://via.placeholder.com/50',
          user_type: 'artist',
          follower_count: 15000,
          following_count: 500,
          total_streams: 125000,
          is_verified: true
        },
        {
          id: 'fan_1',
          display_name: 'Music Lover',
          profile_image_url: 'https://via.placeholder.com/50',
          user_type: 'fan',
          follower_count: 50,
          following_count: 200,
          total_streams: 5000,
          is_verified: false
        },
        {
          id: 'fan_2',
          display_name: 'SuperFan',
          profile_image_url: 'https://via.placeholder.com/50',
          user_type: 'fan',
          follower_count: 150,
          following_count: 300,
          total_streams: 15000,
          is_verified: true
        }
      ];

      return mockUsers.find(user => user.id === userId) || null;
    } catch (error) {
      console.error('Error fetching user:', error);
      return null;
    }
  }

  // Storage helpers
  private async savePrivacySettings(settings: PrivacySettings): Promise<void> {
    try {
      const allSettings = await this.getStoredPrivacySettings();
      const existingIndex = allSettings.findIndex(s => s.user_id === settings.user_id);

      if (existingIndex >= 0) {
        allSettings[existingIndex] = settings;
      } else {
        allSettings.push(settings);
      }

      await AsyncStorage.setItem('chat_privacy_settings', JSON.stringify(allSettings));
    } catch (error) {
      console.error('Error saving privacy settings:', error);
    }
  }

  private async getStoredPrivacySettings(): Promise<PrivacySettings[]> {
    try {
      const stored = await AsyncStorage.getItem('chat_privacy_settings');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      return [];
    }
  }

  private async saveMessageRequest(request: MessageRequest): Promise<void> {
    try {
      const requests = await this.getStoredMessageRequests();
      requests.push(request);
      await AsyncStorage.setItem('message_requests', JSON.stringify(requests));
    } catch (error) {
      console.error('Error saving message request:', error);
    }
  }

  private async getStoredMessageRequests(): Promise<MessageRequest[]> {
    try {
      const stored = await AsyncStorage.getItem('message_requests');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      return [];
    }
  }

  private async saveMessageRequests(requests: MessageRequest[]): Promise<void> {
    try {
      await AsyncStorage.setItem('message_requests', JSON.stringify(requests));
    } catch (error) {
      console.error('Error saving message requests:', error);
    }
  }

  private async saveConversation(conversation: Conversation): Promise<void> {
    try {
      const conversations = await this.getStoredConversations();
      conversations.push(conversation);
      await AsyncStorage.setItem('conversations', JSON.stringify(conversations));
    } catch (error) {
      console.error('Error saving conversation:', error);
    }
  }

  private async getStoredConversations(): Promise<Conversation[]> {
    try {
      const stored = await AsyncStorage.getItem('conversations');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      return [];
    }
  }

  private async saveMessage(message: ChatMessage): Promise<void> {
    try {
      const messages = await this.getStoredMessages();
      messages.push(message);
      await AsyncStorage.setItem('chat_messages', JSON.stringify(messages));
    } catch (error) {
      console.error('Error saving message:', error);
    }
  }

  private async getStoredMessages(): Promise<ChatMessage[]> {
    try {
      const stored = await AsyncStorage.getItem('chat_messages');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      return [];
    }
  }

  private async saveMessages(messages: ChatMessage[]): Promise<void> {
    try {
      await AsyncStorage.setItem('chat_messages', JSON.stringify(messages));
    } catch (error) {
      console.error('Error saving messages:', error);
    }
  }

  private async updateConversationLastActivity(conversationId: string, message: ChatMessage): Promise<void> {
    try {
      const conversations = await this.getStoredConversations();
      const convIndex = conversations.findIndex(c => c.id === conversationId);

      if (convIndex >= 0) {
        conversations[convIndex].last_message = message;
        conversations[convIndex].last_activity = message.timestamp;
        await AsyncStorage.setItem('conversations', JSON.stringify(conversations));
      }
    } catch (error) {
      console.error('Error updating conversation activity:', error);
    }
  }

  private async getCachedData(key: string): Promise<any> {
    try {
      const cached = await AsyncStorage.getItem(`chat_cache_${key}`);
      if (!cached) return null;

      const { timestamp, data } = JSON.parse(cached);
      if (Date.now() - timestamp > this.CACHE_DURATION) {
        await AsyncStorage.removeItem(`chat_cache_${key}`);
        return null;
      }

      return data;
    } catch (error) {
      return null;
    }
  }

  private async setCachedData(key: string, data: any, customTtl?: number): Promise<void> {
    try {
      await AsyncStorage.setItem(`chat_cache_${key}`, JSON.stringify({
        timestamp: Date.now(),
        data
      }));
    } catch (error) {
      console.error('Error caching chat data:', error);
    }
  }

  private async clearCachedData(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`chat_cache_${key}`);
    } catch (error) {
      console.error('Error clearing cached chat data:', error);
    }
  }
}

export const chatService = new ChatService();