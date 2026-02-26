import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
  Modal,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import {
  communityService,
  CommunityPost,
  CommunityComment,
  PostType,
  PostCategory,
  ReactionType,
  User
} from '../services/communityService';
import { tapestryContentService, TapestryContent } from '../services/tapestryContentService';
import { PostCreationModal } from '../components/PostCreationModal';

interface ExtendedCommunityPost extends CommunityPost {
  isTapestry?: boolean;
  blockchain?: string;
}

interface CommunityScreenProps {
  navigation: any;
}

const { width } = Dimensions.get('window');

export const CommunityScreen: React.FC<CommunityScreenProps> = ({ navigation }) => {
  const { user } = useAuth();
  const [posts, setPosts] = useState<ExtendedCommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<PostCategory | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [creatingPost, setCreatingPost] = useState(false);

  const handleCreatePost = async (postData: Omit<CommunityPost, 'id' | 'user' | 'reactions' | 'comments' | 'comment_count' | 'engagement_score' | 'created_at'>) => {
    try {
      setCreatingPost(true);

      const currentUser: User = {
        id: user?.id || 'current-user-id',
        display_name: user?.name || 'Anonymous User',
        username: user?.email?.split('@')[0] || 'anonymous',
        avatar_url: undefined,
        is_verified: false,
      };

      let createdPost: ExtendedCommunityPost | null = null;

      // Try Tapestry first (blockchain-backed)
      if (tapestryContentService.initialized()) {
        try {
          console.log('📝 Attempting to create post on Tapestry...');

          const tapestryPost = await tapestryContentService.createContent({
            profileId: user?.id || 'current-user',
            content: postData.content,
            contentType: 'TEXT',
            blockchain: 'SOLANA',
            execution: 'FAST_UNCONFIRMED',
            customProperties: {
              title: postData.title,
              category: postData.category,
              type: postData.type,
              hashtags: postData.hashtags || [],
              featured_artist: postData.featured_artist,
            },
          });

          // Convert Tapestry response to CommunityPost format
          createdPost = {
            id: tapestryPost.id,
            title: postData.title,
            content: tapestryPost.content,
            type: postData.type,
            category: postData.category,
            user: currentUser,
            featured_artist: postData.featured_artist,
            hashtags: postData.hashtags || [],
            reactions: [],
            comments: [],
            comment_count: 0,
            engagement_score: 0,
            view_count: 0,
            created_at: tapestryPost.createdAt,
            isTapestry: true,
            blockchain: tapestryPost.blockchain,
          };

          console.log('✨ Post created on Tapestry successfully');
          Alert.alert('Success', '✨ Your post has been created on the blockchain!');
        } catch (tapestryError) {
          console.warn('⚠️ Tapestry creation failed, falling back to local storage:', tapestryError);
        }
      }

      // Fallback to local storage if Tapestry failed or unavailable
      if (!createdPost) {
        console.log('📝 Creating post in local storage...');

        createdPost = await communityService.createPost({
          ...postData,
          user: currentUser,
        });

        if (createdPost) {
          console.log('📝 Post created locally');
          Alert.alert('Success', '📝 Your post has been saved locally.');
        }
      }

      if (createdPost) {
        setShowCreatePostModal(false);
        await loadPosts(); // Reload posts to show the new one
      } else {
        Alert.alert('Error', 'Failed to create post. Please try again.');
      }
    } catch (error) {
      console.error('Error creating post:', error);
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setCreatingPost(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, [selectedCategory]);

  const loadPosts = async () => {
    try {
      setLoading(true);

      // Load local posts
      const localPosts = await communityService.getPosts(20, selectedCategory || undefined);

      // Load blockchain posts
      let blockchainPosts: TapestryContent[] = [];
      if (tapestryContentService.initialized()) {
        try {
          console.log(`📝 Loading blockchain posts for user: ${user?.id || 'current-user'}`);
          const response = await tapestryContentService.getContentByProfile(
            user?.id || 'current-user',
            20,
            0
          );
          blockchainPosts = response.contents;
          console.log(`📝 Loaded ${blockchainPosts.length} blockchain posts`);
        } catch (error) {
          console.warn('Failed to load blockchain posts:', error);
          // This is expected when API is unavailable - just use local posts
        }
      } else {
        console.log('ℹ️ Tapestry Content Service not initialized - using local posts only');
      }

      // Combine posts (blockchain first, then local)
      const combinedPosts: ExtendedCommunityPost[] = [
        ...blockchainPosts.map(bp => ({
          id: bp.id,
          title: bp.customProperties?.title || 'Untitled Post',
          content: bp.content,
          type: bp.customProperties?.type || PostType.GENERAL_DISCUSSION,
          category: bp.customProperties?.category || PostCategory.EMERGING_ARTISTS,
          user: {
            id: bp.profileId,
            display_name: user?.name || 'User',
            username: user?.email?.split('@')[0] || 'user',
            avatar_url: undefined,
            is_verified: false,
          },
          featured_artist: bp.customProperties?.featured_artist,
          hashtags: bp.customProperties?.hashtags || [],
          reactions: [],
          comments: [],
          comment_count: bp.engagement.comments,
          engagement_score: bp.engagement.likes + bp.engagement.comments + bp.engagement.shares,
          view_count: 0,
          created_at: bp.createdAt,
          isTapestry: true,
          blockchain: bp.blockchain,
        })),
        ...localPosts.map(lp => ({
          ...lp,
          isTapestry: false,
        })),
      ];

      setPosts(combinedPosts);
    } catch (error) {
      console.error('Failed to load posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadPosts();
    setRefreshing(false);
  };

  const handleSearch = async () => {
    if (searchQuery.trim()) {
      setLoading(true);
      const results = await communityService.searchPosts(searchQuery, selectedCategory || undefined);
      setPosts(results);
      setLoading(false);
    } else {
      await loadPosts();
    }
  };

  const handleReaction = async (postId: string, reactionType: ReactionType, isComment = false, commentId?: string) => {
    if (!user) {
      Alert.alert('Authentication Required', 'Please sign in to react to posts');
      return;
    }

    try {
      await communityService.toggleReaction(postId, user.uid, user.displayName || 'Anonymous', reactionType, isComment, commentId);
      await loadPosts(); // Refresh to show updated reactions
    } catch (error) {
      console.error('Failed to toggle reaction:', error);
    }
  };

  const toggleComments = (postId: string) => {
    setExpandedComments(prev => {
      const newSet = new Set(prev);
      if (newSet.has(postId)) {
        newSet.delete(postId);
      } else {
        newSet.add(postId);
      }
      return newSet;
    });
  };

  const renderReactionButton = (reactions: any[], reactionType: ReactionType, postId: string, isComment = false, commentId?: string) => {
    const userReaction = reactions.find(r => r.user_id === user?.uid);
    const isActive = userReaction?.type === reactionType;
    const count = reactions.filter(r => r.type === reactionType).length;

    const getReactionEmoji = (type: ReactionType) => {
      switch (type) {
        case ReactionType.LIKE: return '👍';
        case ReactionType.LOVE: return '❤️';
        case ReactionType.FIRE: return '🔥';
        case ReactionType.SUPPORT: return '🙌';
        case ReactionType.DISCOVERY: return '💎';
        default: return '👍';
      }
    };

    return (
      <TouchableOpacity
        key={`reaction-${reactionType}`}
        style={[styles.reactionButton, isActive && styles.activeReactionButton]}
        onPress={() => handleReaction(postId, reactionType, isComment, commentId)}
      >
        <Text style={[styles.reactionEmoji, isActive && styles.activeReactionEmoji]}>
          {getReactionEmoji(reactionType)}
        </Text>
        {count > 0 && (
          <Text style={[styles.reactionCount, isActive && styles.activeReactionCount]}>
            {count}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const renderComment = (comment: CommunityComment) => (
    <View key={comment.id} style={styles.comment}>
      <View style={styles.commentHeader}>
        <View style={styles.commentAuthor}>
          <View style={styles.commentAvatar}>
            <Text style={styles.commentAvatarText}>
              {comment.user.display_name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.commentUserInfo}>
            <Text style={styles.commentUsername}>
              {comment.user.display_name}
              {comment.user.verification_status === 'verified' && (
                <Ionicons name="checkmark-circle" size={14} color={colors.brand.accent} style={{ marginLeft: 4 }} />
              )}
            </Text>
            <Text style={styles.commentTimestamp}>
              {new Date(comment.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.commentContent}>{comment.content}</Text>

      <View style={styles.commentActions}>
        {[ReactionType.LIKE, ReactionType.LOVE, ReactionType.FIRE].map(reactionType =>
          renderReactionButton(comment.reactions, reactionType, comment.post_id, true, comment.id)
        )}
        <TouchableOpacity style={styles.replyButton}>
          <Text style={styles.replyButtonText}>Reply</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderPost = (post: ExtendedCommunityPost) => {
    const isExpanded = expandedComments.has(post.id);

    return (
      <View key={post.id} style={styles.postCard}>
        {/* Post Header */}
        <View style={styles.postHeader}>
          <View style={styles.postAuthor}>
            <View style={styles.authorAvatar}>
              <Text style={styles.authorAvatarText}>
                {post.user.display_name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.authorInfo}>
              <View style={styles.authorNameRow}>
                <Text style={styles.authorName}>
                  {post.user.display_name}
                </Text>
                {post.user.verification_status === 'verified' && (
                  <Ionicons name="checkmark-circle" size={16} color={colors.brand.accent} />
                )}
                {post.user.is_artist && (
                  <View style={styles.artistBadge}>
                    <Text style={styles.artistBadgeText}>Artist</Text>
                  </View>
                )}
                {post.isTapestry && (
                  <View style={styles.blockchainBadge}>
                    <Ionicons name="shield-checkmark" size={12} color={colors.success || '#4CAF50'} style={{ marginRight: 2 }} />
                    <Text style={styles.blockchainBadgeText}>Blockchain</Text>
                  </View>
                )}
              </View>
              <Text style={styles.postTimestamp}>
                {new Date(post.created_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })} • {post.category}
              </Text>
            </View>
          </View>
          <TouchableOpacity style={styles.postMenuButton}>
            <Ionicons name="ellipsis-horizontal" size={20} color={colors.text.secondary} />
          </TouchableOpacity>
        </View>

        {/* Post Content */}
        <View style={styles.postContent}>
          <Text style={styles.postTitle}>{post.title}</Text>
          <Text style={styles.postText}>{post.content}</Text>

          {/* Featured Artist */}
          {post.featured_artist && (
            <View style={styles.featuredArtist}>
              <View style={styles.featuredArtistHeader}>
                <Ionicons name="musical-note" size={16} color={colors.brand.accent} />
                <Text style={styles.featuredArtistLabel}>Featured Artist</Text>
              </View>
              <View style={styles.featuredArtistCard}>
                <View style={styles.featuredArtistAvatar}>
                  <Text style={styles.featuredArtistAvatarText}>
                    {post.featured_artist.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.featuredArtistInfo}>
                  <Text style={styles.featuredArtistName}>{post.featured_artist.name}</Text>
                  <Text style={styles.featuredArtistUsername}>{post.featured_artist.username}</Text>
                </View>
                <TouchableOpacity style={styles.featuredArtistButton}>
                  <Text style={styles.featuredArtistButtonText}>Listen</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Hashtags */}
          {post.hashtags.length > 0 && (
            <View style={styles.hashtags}>
              {post.hashtags.map((tag, index) => (
                <TouchableOpacity key={`hashtag-${index}`} style={styles.hashtag}>
                  <Text style={styles.hashtagText}>{tag}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Post Stats */}
        <View style={styles.postStats}>
          <Text style={styles.postStat}>
            {post.view_count} views • {post.comment_count} comments
          </Text>
        </View>

        {/* Post Actions */}
        <View style={styles.postActions}>
          <View style={styles.reactionsRow}>
            {[ReactionType.LIKE, ReactionType.LOVE, ReactionType.FIRE, ReactionType.DISCOVERY].map(reactionType =>
              renderReactionButton(post.reactions, reactionType, post.id)
            )}
          </View>
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => toggleComments(post.id)}
            >
              <Ionicons name="chatbubble-outline" size={20} color={colors.text.secondary} />
              <Text style={styles.actionButtonText}>Comment</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Ionicons name="share-outline" size={20} color={colors.text.secondary} />
              <Text style={styles.actionButtonText}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Comments Section */}
        {isExpanded && (
          <View style={styles.commentsSection}>
            <View style={styles.commentsSectionHeader}>
              <Text style={styles.commentsSectionTitle}>
                Comments ({post.comment_count})
              </Text>
            </View>
            {post.comments.map(comment => renderComment(comment))}

            {/* Add Comment Input */}
            <View style={styles.addCommentContainer}>
              <TextInput
                style={styles.addCommentInput}
                placeholder="Add a comment..."
                placeholderTextColor={colors.text.secondary}
                multiline
              />
              <TouchableOpacity style={styles.addCommentButton}>
                <Ionicons name="send" size={20} color={colors.brand.accent} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Community</Text>
        <TouchableOpacity
          style={styles.createPostButton}
          onPress={() => setShowCreatePostModal(true)}
          disabled={creatingPost}
        >
          {creatingPost ? (
            <ActivityIndicator size="small" color={colors.brand.accent} />
          ) : (
            <Ionicons name="add" size={24} color={colors.brand.accent} />
          )}
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={colors.text.secondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search posts, artists, topics..."
            placeholderTextColor={colors.text.secondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={colors.text.secondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesContainer}
        contentContainerStyle={styles.categoriesContent}
      >
        <TouchableOpacity
          style={[styles.categoryChip, selectedCategory === null && styles.activeCategoryChip]}
          onPress={() => setSelectedCategory(null)}
        >
          <Text style={[styles.categoryChipText, selectedCategory === null && styles.activeCategoryChipText]}>
            All
          </Text>
        </TouchableOpacity>
        {Object.values(PostCategory).map((category) => (
          <TouchableOpacity
            key={category}
            style={[styles.categoryChip, selectedCategory === category && styles.activeCategoryChip]}
            onPress={() => setSelectedCategory(category)}
          >
            <Text style={[styles.categoryChipText, selectedCategory === category && styles.activeCategoryChipText]}>
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Posts Feed */}
      <ScrollView
        style={styles.postsContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.brand.accent]}
            tintColor={colors.brand.accent}
          />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading community posts...</Text>
          </View>
        ) : posts.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="chatbubbles-outline" size={64} color={colors.text.secondary} />
            <Text style={styles.emptyStateTitle}>No posts found</Text>
            <Text style={styles.emptyStateText}>
              Be the first to start a discussion about your favorite artists!
            </Text>
            <TouchableOpacity
              style={styles.emptyStateButton}
              onPress={() => setShowCreatePostModal(true)}
            >
              <Text style={styles.emptyStateButtonText}>Create Post</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.postsList}>
            {posts.map(post => renderPost(post))}
          </View>
        )}
      </ScrollView>

      {/* Create Post Modal */}
      <PostCreationModal
        visible={showCreatePostModal}
        onClose={() => setShowCreatePostModal(false)}
        onSubmit={handleCreatePost}
      />
    </SafeAreaView>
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
    borderBottomColor: colors.background.secondary,
  },
  backButton: {
    padding: spacing.sm,
    marginLeft: -spacing.sm,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
  },
  createPostButton: {
    padding: spacing.sm,
    marginRight: -spacing.sm,
  },
  searchContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    ...typography.body,
    color: colors.text.primary,
  },
  categoriesContainer: {
    maxHeight: 50,
  },
  categoriesContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  categoryChip: {
    backgroundColor: colors.background.secondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    marginRight: spacing.sm,
  },
  activeCategoryChip: {
    backgroundColor: colors.brand.accent,
  },
  categoryChipText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  activeCategoryChipText: {
    color: colors.background.primary,
  },
  postsContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  emptyStateTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyStateText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  emptyStateButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  emptyStateButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '600',
  },
  postsList: {
    paddingVertical: spacing.md,
  },
  postCard: {
    backgroundColor: colors.background.card,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    paddingBottom: spacing.md,
  },
  postAuthor: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  authorAvatar: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: colors.brand.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  authorAvatarText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
  },
  authorInfo: {
    flex: 1,
  },
  authorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    flexWrap: 'wrap',
  },
  authorName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginRight: spacing.sm,
  },
  artistBadge: {
    backgroundColor: colors.brand.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    marginLeft: spacing.sm,
    marginBottom: spacing.xs,
  },
  artistBadgeText: {
    ...typography.caption,
    color: colors.background.primary,
    fontSize: 10,
    fontWeight: '600',
  },
  blockchainBadge: {
    backgroundColor: (colors.success || '#4CAF50') + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    marginLeft: spacing.sm,
    marginBottom: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
  },
  blockchainBadgeText: {
    ...typography.caption,
    color: colors.success || '#4CAF50',
    fontSize: 10,
    fontWeight: '600',
  },
  postTimestamp: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  postMenuButton: {
    padding: spacing.sm,
  },
  postContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  postTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.sm,
    lineHeight: 24,
  },
  postText: {
    ...typography.body,
    color: colors.text.primary,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  featuredArtist: {
    marginTop: spacing.md,
  },
  featuredArtistHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  featuredArtistLabel: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
  featuredArtistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  featuredArtistAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  featuredArtistAvatarText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '600',
  },
  featuredArtistInfo: {
    flex: 1,
  },
  featuredArtistName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  featuredArtistUsername: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  featuredArtistButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  featuredArtistButtonText: {
    ...typography.caption,
    color: colors.background.primary,
    fontWeight: '600',
  },
  hashtags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
  },
  hashtag: {
    backgroundColor: colors.background.secondary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    marginRight: spacing.sm,
    marginBottom: spacing.xs,
  },
  hashtagText: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '500',
  },
  postStats: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  postStat: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  postActions: {
    borderTopWidth: 1,
    borderTopColor: colors.background.tertiary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  reactionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  reactionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.lg,
    marginRight: spacing.sm,
  },
  activeReactionButton: {
    backgroundColor: colors.brand.accent + '20',
  },
  reactionEmoji: {
    fontSize: 16,
  },
  activeReactionEmoji: {
    // No change needed for active emoji
  },
  reactionCount: {
    ...typography.caption,
    color: colors.text.secondary,
    marginLeft: spacing.xs,
    fontWeight: '500',
  },
  activeReactionCount: {
    color: colors.brand.accent,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  actionButtonText: {
    ...typography.caption,
    color: colors.text.secondary,
    marginLeft: spacing.sm,
    fontWeight: '500',
  },
  commentsSection: {
    borderTopWidth: 1,
    borderTopColor: colors.background.tertiary,
    paddingTop: spacing.md,
  },
  commentsSectionHeader: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  commentsSectionTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  comment: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  commentHeader: {
    marginBottom: spacing.sm,
  },
  commentAuthor: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  commentAvatarText: {
    ...typography.caption,
    color: colors.background.primary,
    fontWeight: '600',
  },
  commentUserInfo: {
    flex: 1,
  },
  commentUsername: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  commentTimestamp: {
    ...typography.caption,
    color: colors.text.secondary,
    fontSize: 11,
  },
  commentContent: {
    ...typography.body,
    color: colors.text.primary,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  replyButton: {
    marginLeft: spacing.sm,
  },
  replyButtonText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  addCommentContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.background.secondary,
  },
  addCommentInput: {
    flex: 1,
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    maxHeight: 80,
    ...typography.body,
    color: colors.text.primary,
  },
  addCommentButton: {
    padding: spacing.sm,
  },
});
