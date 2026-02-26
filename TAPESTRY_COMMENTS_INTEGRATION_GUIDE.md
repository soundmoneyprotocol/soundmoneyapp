# Tapestry Comments Integration Guide

## 🎯 Quick Integration

### Step 1: Initialize Tapestry Comments Service

In your app initialization (e.g., `App.tsx` or `context/AuthContext.tsx`):

```typescript
import { tapestryCommentsService } from './services/tapestryCommentsService';

// On app launch
useEffect(() => {
  const initTapestry = async () => {
    try {
      await tapestryCommentsService.initialize(
        process.env.EXPO_PUBLIC_TAPESTRY_API_KEY,
        process.env.EXPO_PUBLIC_TAPESTRY_NAMESPACE
      );
      console.log('✅ Tapestry Comments initialized');
    } catch (error) {
      console.warn('⚠️ Tapestry Comments initialization failed, using fallback', error);
    }
  };

  initTapestry();
}, []);
```

### Step 2: Update CommunityScreen

**File**: `src/screens/CommunityScreen.tsx`

```typescript
import { tapestryCommentsService, TapestryComment } from '../services/tapestryCommentsService';
import { CommentItem } from '../components/CommentItem';

// Add state for Tapestry comments
const [tapestryComments, setTapestryComments] = useState<TapestryComment[]>([]);
const [loadingTapestryComments, setLoadingTapestryComments] = useState(false);

// Load Tapestry comments for a post
const loadTapestryComments = async (postId: string) => {
  try {
    setLoadingTapestryComments(true);

    if (tapestryCommentsService.initialized()) {
      const response = await tapestryCommentsService.getCommentsByContent(
        postId,
        20, // limit
        0   // offset
      );

      setTapestryComments(response.comments);
      console.log(`📝 Loaded ${response.comments.length} Tapestry comments`);
    }
  } catch (error) {
    console.warn('Failed to load Tapestry comments, using local only', error);
  } finally {
    setLoadingTapestryComments(false);
  }
};

// Handle new comment creation (hybrid approach)
const handleCreateComment = async (postId: string, commentText: string) => {
  try {
    const newComment = {
      post_id: postId,
      content: commentText,
      user: { id: user?.id || 'current-user' },
    };

    // Try Tapestry first
    if (tapestryCommentsService.initialized()) {
      try {
        const tapestryComment = await tapestryCommentsService.createComment({
          profileId: user?.id || 'current-user',
          contentId: postId,
          content: commentText,
          blockchain: 'SOLANA',
          execution: 'FAST_UNCONFIRMED',
        });

        setTapestryComments([tapestryComment, ...tapestryComments]);
        console.log('✨ Comment posted to Tapestry');
        return;
      } catch (tapestryError) {
        console.warn('Tapestry failed, falling back to local', tapestryError);
      }
    }

    // Fallback to local
    const localComment = await communityService.addCommentToPost(postId, newComment);
    if (localComment) {
      await loadPosts(); // Reload to show local comment
    }
  } catch (error) {
    console.error('Failed to create comment:', error);
    Alert.alert('Error', 'Failed to create comment');
  }
};
```

### Step 3: Display Comments in UI

```typescript
// In your JSX, render both local and Tapestry comments

<FlatList
  data={[
    // Tapestry comments first (blockchain-backed)
    ...tapestryComments.map(c => ({ ...c, isTapestry: true })),
    // Local comments as fallback
    ...(posts[0]?.comments || []).map(c => ({ ...c, isTapestry: false })),
  ]}
  renderItem={({ item }) => (
    <CommentItem
      comment={item}
      isTapestry={item.isTapestry}
      currentUserId={user?.id || ''}
      onEdit={(comment) => handleEditComment(comment)}
      onDelete={(commentId) => handleDeleteComment(commentId)}
      onReply={(comment) => handleReplyComment(comment)}
    />
  )}
  keyExtractor={(item) => `${item.isTapestry ? 'tapestry' : 'local'}-${item.id}`}
  ListEmptyComponent={
    loadingTapestryComments ? (
      <Text>Loading comments...</Text>
    ) : (
      <Text>No comments yet. Be the first to comment!</Text>
    )
  }
/>
```

---

## 🔧 Advanced Features

### Comment Editing

```typescript
const handleEditComment = async (comment: TapestryComment | CommunityComment) => {
  // Show edit modal
  setSelectedCommentForEdit(comment);
  setShowEditModal(true);
};

const submitEditComment = async (editedContent: string) => {
  try {
    if (selectedCommentForEdit?.isTapestry) {
      const updatedComment = await tapestryCommentsService.updateComment(
        selectedCommentForEdit.id,
        { content: editedContent }
      );

      setTapestryComments(
        tapestryComments.map(c => c.id === updatedComment.id ? updatedComment : c)
      );
    } else {
      await communityService.updateComment(selectedCommentForEdit.id, editedContent);
      await loadPosts();
    }

    setShowEditModal(false);
    Alert.alert('Success', 'Comment updated');
  } catch (error) {
    Alert.alert('Error', 'Failed to update comment');
  }
};
```

### Comment Deletion

```typescript
const handleDeleteComment = async (commentId: string) => {
  try {
    // Determine if it's a Tapestry comment
    const tapestryComment = tapestryComments.find(c => c.id === commentId);

    if (tapestryComment) {
      await tapestryCommentsService.deleteComment(commentId);
      setTapestryComments(tapestryComments.filter(c => c.id !== commentId));
      console.log('🗑️ Tapestry comment deleted');
    } else {
      await communityService.deleteComment(commentId);
      await loadPosts();
      console.log('🗑️ Local comment deleted');
    }

    Alert.alert('Success', 'Comment deleted');
  } catch (error) {
    Alert.alert('Error', 'Failed to delete comment');
  }
};
```

### Comment Replies (Threading)

```typescript
const handleReplyComment = async (parentComment: TapestryComment | CommunityComment) => {
  // Show reply modal
  setParentCommentForReply(parentComment);
  setShowReplyModal(true);
};

const submitReply = async (replyContent: string) => {
  try {
    if (parentCommentForReply && 'blockchain' in parentCommentForReply) {
      // Tapestry reply
      const reply = await tapestryCommentsService.createComment({
        profileId: user?.id || '',
        contentId: parentCommentForReply.contentId,
        content: replyContent,
        blockchain: 'SOLANA',
        execution: 'FAST_UNCONFIRMED',
        parentCommentId: parentCommentForReply.id,
      });

      console.log('✨ Reply posted to Tapestry');
    } else {
      // Local reply
      console.log('📝 Local reply (threading not fully implemented)');
    }

    setShowReplyModal(false);
  } catch (error) {
    Alert.alert('Error', 'Failed to post reply');
  }
};
```

### Pagination

```typescript
const [commentOffset, setCommentOffset] = useState(0);
const [hasMoreComments, setHasMoreComments] = useState(true);

const loadMoreComments = async (postId: string) => {
  try {
    const response = await tapestryCommentsService.getCommentsByContent(
      postId,
      20,
      commentOffset + 20
    );

    setTapestryComments([...tapestryComments, ...response.comments]);
    setCommentOffset(commentOffset + 20);

    // Check if there are more comments
    if (response.pagination.remaining === 0) {
      setHasMoreComments(false);
    }
  } catch (error) {
    console.error('Failed to load more comments:', error);
  }
};
```

---

## 📊 Error Handling

### Handle Tapestry Unavailability

```typescript
// In comment creation
const createComment = async (postId: string, content: string) => {
  try {
    // Primary: Tapestry
    if (tapestryCommentsService.initialized()) {
      try {
        return await tapestryCommentsService.createComment({
          profileId: user?.id || '',
          contentId: postId,
          content,
          blockchain: 'SOLANA',
        });
      } catch (tapestryError) {
        console.warn('Tapestry API failed:', tapestryError);
        // Fall through to local
      }
    }

    // Fallback: Local storage
    console.log('Using local storage as fallback');
    return await communityService.addCommentToPost(postId, {
      content,
      user: { id: user?.id || '' },
    });
  } catch (error) {
    throw new Error('All comment systems failed');
  }
};
```

### User Feedback

```typescript
const createCommentWithFeedback = async (postId: string, content: string) => {
  try {
    let banner = null;

    const result = await createComment(postId, content);

    // Show appropriate banner
    if (result.blockchain === 'SOLANA') {
      banner = '✨ Comment posted to Tapestry (blockchain-backed)';
    } else {
      banner = '📝 Comment posted locally';
    }

    // Show banner to user
    Toast.show({
      type: 'success',
      text1: 'Comment Posted',
      text2: banner,
      duration: 3000,
    });
  } catch (error) {
    Toast.show({
      type: 'error',
      text1: 'Failed to Post Comment',
      text2: error.message,
      duration: 3000,
    });
  }
};
```

---

## 🔒 Security & Best Practices

### Input Validation

```typescript
const validateCommentInput = (content: string): string | null => {
  if (!content || content.trim().length === 0) {
    return 'Comment cannot be empty';
  }

  if (content.length > 5000) {
    return 'Comment is too long (max 5000 characters)';
  }

  if (content.length < 1) {
    return 'Comment must be at least 1 character';
  }

  // Check for spam patterns
  if (/(http|https|www\.)/i.test(content)) {
    return 'Links not allowed in comments';
  }

  return null;
};

// Use in form
const submitComment = (content: string) => {
  const error = validateCommentInput(content);
  if (error) {
    Alert.alert('Invalid Comment', error);
    return;
  }

  // Proceed with submission
};
```

### Rate Limiting

```typescript
const [lastCommentTime, setLastCommentTime] = useState(0);
const COMMENT_RATE_LIMIT = 5000; // 5 seconds

const canPostComment = (): boolean => {
  const now = Date.now();
  if (now - lastCommentTime < COMMENT_RATE_LIMIT) {
    Alert.alert('Too Fast', 'Please wait before posting another comment');
    return false;
  }
  return true;
};

const submitComment = async (content: string) => {
  if (!canPostComment()) return;

  try {
    await createComment(postId, content);
    setLastCommentTime(Date.now());
  } catch (error) {
    // Handle error
  }
};
```

---

## 📱 UI/UX Considerations

### Loading States

```typescript
{loadingTapestryComments ? (
  <View style={{ padding: 16 }}>
    <ActivityIndicator size="large" color={colors.primary} />
  </View>
) : tapestryComments.length > 0 ? (
  <FlatList
    data={tapestryComments}
    renderItem={({ item }) => <CommentItem comment={item} isTapestry />}
    keyExtractor={(item) => item.id}
  />
) : (
  <Text style={{ textAlign: 'center', color: colors.textSecondary }}>
    No comments yet
  </Text>
)}
```

### Empty States

```typescript
{comments.length === 0 && !loadingTapestryComments && (
  <View style={styles.emptyState}>
    <Ionicons name="chatbubble-outline" size={48} color={colors.textSecondary} />
    <Text style={styles.emptyStateText}>
      Be the first to comment!
    </Text>
    <Text style={styles.emptyStateSubtext}>
      Share your thoughts about this post
    </Text>
  </View>
)}
```

---

## ✅ Testing Checklist

- [ ] Comments created successfully with Tapestry
- [ ] Comments display "Blockchain Verified" badge
- [ ] Edit comment works for own comments
- [ ] Delete comment works for own comments
- [ ] Fallback to local storage works when Tapestry unavailable
- [ ] Loading states display correctly
- [ ] Error messages are helpful
- [ ] Pagination works correctly
- [ ] Reply threading shows parent comment reference
- [ ] Performance is acceptable (< 2s load)
- [ ] Works offline (uses local comments)
- [ ] Tested on iOS and Android

---

## 🚀 Deployment

### Environment Variables

Ensure these are set in your `.env`:

```bash
EXPO_PUBLIC_TAPESTRY_API_KEY=your_api_key
EXPO_PUBLIC_TAPESTRY_API_BASE_URL=https://api.usetapestry.dev/v1
EXPO_PUBLIC_TAPESTRY_NAMESPACE=soundmoneyapp
```

### Build & Release

```bash
# Test locally
npm run dev

# Build for production
npm run build

# Release to app stores
eas build --platform all
```

---

## 📚 Related Files

- `src/services/tapestryCommentsService.ts` - Core service
- `src/components/CommentItem.tsx` - Comment display component
- `src/screens/CommunityScreen.tsx` - Main community screen
- `src/services/communityService.ts` - Local comment fallback
- `TAPESTRY_COMMENTS_IMPLEMENTATION.md` - Architecture guide

---

**Last Updated**: February 26, 2026
**Version**: 1.0
**Status**: Ready for integration
