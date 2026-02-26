/**
 * CommentItem Component
 * Displays a single comment with support for both local and Tapestry comments
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActionSheetIOS,
  Platform,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../theme/colors';
import { TapestryComment, tapestryCommentsService } from '../services/tapestryCommentsService';
import { CommunityComment } from '../services/communityService';

interface CommentItemProps {
  comment: TapestryComment | CommunityComment;
  isTapestry?: boolean;
  currentUserId: string;
  onEdit?: (comment: TapestryComment | CommunityComment) => void;
  onDelete?: (commentId: string) => void;
  onReply?: (comment: TapestryComment | CommunityComment) => void;
}

export const CommentItem: React.FC<CommentItemProps> = ({
  comment,
  isTapestry = false,
  currentUserId,
  onEdit,
  onDelete,
  onReply,
}) => {
  const [loading, setLoading] = useState(false);

  // Type guard for Tapestry comments
  const isTapestryComment = (c: any): c is TapestryComment => {
    return c.blockchain !== undefined;
  };

  const tapestryComment = isTapestry && isTapestryComment(comment) ? comment : null;
  const localComment = !isTapestry ? (comment as CommunityComment) : null;

  const author = isTapestry ? tapestryComment?.author : localComment?.user;
  const content = comment.content;
  const createdAt = comment.created_at || comment.createdAt;

  const canEdit = isTapestry
    ? tapestryComment && tapestryCommentsService.canEditComment(tapestryComment, currentUserId)
    : localComment && localComment.user.id === currentUserId;

  const canDelete = isTapestry
    ? tapestryComment && tapestryCommentsService.canDeleteComment(tapestryComment, currentUserId)
    : localComment && localComment.user.id === currentUserId;

  const getTimestamp = () => {
    if (isTapestry && tapestryComment) {
      return tapestryCommentsService.formatTimestamp(createdAt);
    }

    // For local comments
    try {
      const date = new Date(createdAt);
      const now = new Date();
      const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

      if (diffInSeconds < 60) return 'Just now';
      if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
      if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
      return `${Math.floor(diffInSeconds / 86400)}d ago`;
    } catch {
      return createdAt;
    }
  };

  const handleEdit = () => {
    if (onEdit) {
      onEdit(comment);
    }
  };

  const handleDelete = async () => {
    Alert.alert(
      'Delete Comment',
      'Are you sure you want to delete this comment?',
      [
        { text: 'Cancel', onPress: () => {}, style: 'cancel' },
        {
          text: 'Delete',
          onPress: async () => {
            try {
              setLoading(true);
              if (onDelete) {
                onDelete(comment.id);
              }
            } finally {
              setLoading(false);
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const handleReply = () => {
    if (onReply) {
      onReply(comment);
    }
  };

  const showOptions = () => {
    const options = [];

    if (canEdit) {
      options.push({
        text: 'Edit',
        action: handleEdit,
      });
    }

    if (canDelete) {
      options.push({
        text: 'Delete',
        action: handleDelete,
        destructive: true,
      });
    }

    options.push({
      text: 'Reply',
      action: handleReply,
    });

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', ...options.map((o) => o.text)],
          cancelButtonIndex: 0,
          destructiveButtonIndex: options.findIndex((o) => o.destructive) + 1,
        },
        (index) => {
          if (index > 0 && index <= options.length) {
            options[index - 1].action();
          }
        }
      );
    } else {
      // Android - could use a modal or menu
      Alert.alert(
        'Comment Options',
        '',
        [
          ...options.map((option) => ({
            text: option.text,
            onPress: option.action,
            style: option.destructive ? 'destructive' : 'default',
          })),
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    }
  };

  const isEdited = isTapestry ? tapestryComment?.isEdited : localComment?.is_edited;

  return (
    <View style={styles.container}>
      {/* Tapestry Badge */}
      {isTapestry && (
        <View style={styles.tapestryBadgeContainer}>
          <Ionicons name="checkmark-circle" size={12} color={colors.success} />
          <Text style={styles.tapestryBadgeText}>Blockchain Verified</Text>
        </View>
      )}

      {/* Comment Header */}
      <View style={styles.header}>
        <View style={styles.authorInfo}>
          {author?.avatar_url || author?.profileImage ? (
            <View
              style={[
                styles.avatar,
                { backgroundColor: colors.primary },
              ]}
            >
              <Text style={styles.avatarText}>
                {(author?.username || 'A')[0].toUpperCase()}
              </Text>
            </View>
          ) : (
            <View style={[styles.avatar, { backgroundColor: colors.tertiary }]}>
              <Text style={styles.avatarText}>
                {(author?.username || 'A')[0].toUpperCase()}
              </Text>
            </View>
          )}

          <View style={styles.authorDetails}>
            <Text style={styles.username}>
              {author?.display_name || author?.username || 'Anonymous User'}
            </Text>
            <Text style={styles.timestamp}>{getTimestamp()}</Text>
          </View>

          {author?.is_verified && (
            <Ionicons
              name="checkmark-circle"
              size={14}
              color={colors.success}
              style={styles.verifiedIcon}
            />
          )}
        </View>

        <TouchableOpacity onPress={showOptions} disabled={loading}>
          <Ionicons name="ellipsis-vertical" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Comment Content */}
      <View style={styles.contentContainer}>
        <Text style={styles.content}>{content}</Text>

        {isEdited && (
          <Text style={styles.editedLabel}>(edited)</Text>
        )}
      </View>

      {/* Comment Actions */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleReply}
          disabled={loading}
        >
          <Ionicons name="arrow-redo-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.actionText}>Reply</Text>
        </TouchableOpacity>

        {canEdit && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleEdit}
            disabled={loading}
          >
            <Ionicons name="pencil-outline" size={14} color={colors.textSecondary} />
            <Text style={styles.actionText}>Edit</Text>
          </TouchableOpacity>
        )}

        {canDelete && (
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={handleDelete}
            disabled={loading}
          >
            <Ionicons name="trash-outline" size={14} color={colors.error} />
            <Text style={[styles.actionText, styles.deleteText]}>Delete</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Reply Count */}
      {isTapestry && tapestryComment?.replyCount ? (
        <TouchableOpacity style={styles.replyCountContainer}>
          <Text style={styles.replyCountText}>
            {tapestryComment.replyCount} {tapestryComment.replyCount === 1 ? 'reply' : 'replies'}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },

  tapestryBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: `${colors.success}10`,
    borderRadius: borderRadius.sm,
  },

  tapestryBadgeText: {
    marginLeft: spacing.xs,
    fontSize: typography.fontSize.xs,
    color: colors.success,
    fontWeight: '500',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },

  authorInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },

  avatarText: {
    color: colors.white,
    fontSize: typography.fontSize.md,
    fontWeight: '600',
  },

  authorDetails: {
    flex: 1,
  },

  username: {
    fontSize: typography.fontSize.sm,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs / 2,
  },

  timestamp: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
  },

  verifiedIcon: {
    marginLeft: spacing.xs,
  },

  contentContainer: {
    marginBottom: spacing.sm,
    marginLeft: 40,
  },

  content: {
    fontSize: typography.fontSize.sm,
    color: colors.text,
    lineHeight: 20,
  },

  editedLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginTop: spacing.xs,
  },

  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 40,
    marginTop: spacing.xs,
  },

  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.md,
    paddingVertical: spacing.xs,
  },

  actionText: {
    marginLeft: spacing.xs,
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    fontWeight: '500',
  },

  deleteButton: {
    marginRight: 0,
  },

  deleteText: {
    color: colors.error,
  },

  replyCountContainer: {
    marginLeft: 40,
    marginTop: spacing.sm,
    paddingVertical: spacing.xs,
  },

  replyCountText: {
    fontSize: typography.fontSize.xs,
    color: colors.primary,
    fontWeight: '500',
  },
});
