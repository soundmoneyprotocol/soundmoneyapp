# Tapestry Content Integration - Community Posts

## Overview

Integrate Tapestry Content API into the Community section's post creation flow. When users create a post with the `+` button, posts are stored on Tapestry blockchain with fallback to local storage.

---

## Architecture

```
Community Section
├─ CommunityScreen.tsx
│  ├─ Load: communityService.getPosts() → Local
│  ├─ Load: tapestryContentService.getContentByProfile() → Blockchain
│  └─ Display: Posts with "Blockchain Verified" badge
│
└─ PostCreationModal.tsx
   ├─ User enters content
   ├─ Click "Post"
   ├─ Try: tapestryContentService.createContent()
   ├─ Fallback: communityService.createPost()
   └─ Show: "✨ Blockchain Backed" or "📝 Local Post"
```

### Hybrid Approach

1. **Primary**: Tapestry Content API (blockchain-backed)
2. **Fallback**: Local AsyncStorage (when unavailable)
3. **Display**: Both types in same feed

---

## Service Implementation

**File**: `src/services/tapestryContentService.ts` (450 lines)

### Core Methods

```typescript
// Create new post (blockchain-backed)
createContent(request: CreateContentRequest): Promise<TapestryContent>

// Fetch post by ID
getContent(contentId: string): Promise<TapestryContent>

// Fetch all posts by user
getContentByProfile(profileId, limit, offset): Promise<ContentListResponse>

// Update post
updateContent(request: UpdateContentRequest): Promise<TapestryContent>

// Delete post
deleteContent(contentId: string): Promise<void>
```

### Types

```typescript
interface CreateContentRequest {
  profileId: string;          // User ID
  content: string;            // Post text
  contentType?: ContentType;  // TEXT, IMAGE, VIDEO, etc.
  blockchain?: BlockchainNetwork;  // SOLANA, ETHEREUM, POLYGON
  execution?: ExecutionMethod;     // FAST_UNCONFIRMED, QUICK_SIGNATURE, etc.
  customProperties?: Record<string, any>;  // Metadata
}

interface TapestryContent {
  id: string;
  profileId: string;
  content: string;
  contentType: ContentType;
  blockchain: BlockchainNetwork;
  engagement: { likes: number; comments: number; shares: number };
  createdAt: string;
  updatedAt?: string;
  isDeleted: boolean;
}
```

---

## Integration Steps

### 1. Initialize Service

**File**: `src/context/AuthContext.tsx` or `App.tsx`

```typescript
import { tapestryContentService } from '../services/tapestryContentService';

useEffect(() => {
  const initTapestry = async () => {
    try {
      await tapestryContentService.initialize(
        process.env.EXPO_PUBLIC_TAPESTRY_API_KEY,
        process.env.EXPO_PUBLIC_TAPESTRY_NAMESPACE
      );
      console.log('✅ Tapestry Content initialized');
    } catch (error) {
      console.warn('⚠️ Tapestry Content unavailable, using local storage', error);
    }
  };

  initTapestry();
}, []);
```

### 2. Update PostCreationModal

**File**: `src/components/PostCreationModal.tsx`

```typescript
import { tapestryContentService } from '../services/tapestryContentService';
import { communityService } from '../services/communityService';

const handleCreatePost = async (postContent: string) => {
  try {
    setLoading(true);

    // Try Tapestry first
    if (tapestryContentService.initialized()) {
      try {
        const tapestryPost = await tapestryContentService.createContent({
          profileId: user?.id || 'current-user',
          content: postContent,
          contentType: 'TEXT',
          blockchain: 'SOLANA',
          execution: 'FAST_UNCONFIRMED',
          customProperties: {
            category: selectedCategory,
            type: selectedType,
            hashtags: extractHashtags(postContent),
          },
        });

        // Convert to CommunityPost for display
        const newPost: CommunityPost = {
          id: tapestryPost.id,
          content: tapestryPost.content,
          user: {
            id: user?.id || '',
            username: user?.email?.split('@')[0] || 'user',
            display_name: user?.name || 'User',
          },
          created_at: tapestryPost.createdAt,
          isTapestry: true,
          ...otherPostData,
        };

        setPosts([newPost, ...posts]);
        setShowCreatePostModal(false);

        Toast.show({
          type: 'success',
          text1: '✨ Post created on blockchain!',
          text2: 'Stored on Tapestry with Solana verification',
        });

        return;
      } catch (tapestryError) {
        console.warn('Tapestry failed, using local storage', tapestryError);
      }
    }

    // Fallback to local
    const newPost = await communityService.createPost({
      content: postContent,
      category: selectedCategory,
      type: selectedType,
      user: { id: user?.id || '', username: user?.email?.split('@')[0] || 'user' },
    });

    if (newPost) {
      setPosts([newPost, ...posts]);
      setShowCreatePostModal(false);

      Toast.show({
        type: 'info',
        text1: '📝 Post created locally',
        text2: 'Blockchain unavailable, using local storage',
      });
    }
  } catch (error) {
    Toast.show({
      type: 'error',
      text1: 'Failed to create post',
      text2: error.message,
    });
  } finally {
    setLoading(false);
  }
};
```

### 3. Update Post Display

**File**: `src/screens/CommunityScreen.tsx`

```typescript
import { tapestryContentService } from '../services/tapestryContentService';

// Load both local and blockchain posts
const loadPosts = async () => {
  try {
    setLoading(true);

    // Load local posts
    const localPosts = await communityService.getPosts(20, selectedCategory || undefined);

    // Load blockchain posts
    let blockchainPosts: TapestryContent[] = [];
    if (tapestryContentService.initialized()) {
      try {
        const response = await tapestryContentService.getContentByProfile(
          user?.id || 'current-user',
          20,
          0
        );
        blockchainPosts = response.contents;
        console.log(`📝 Loaded ${blockchainPosts.length} blockchain posts`);
      } catch (error) {
        console.warn('Failed to load blockchain posts', error);
      }
    }

    // Combine posts (blockchain first, then local)
    const combinedPosts = [
      ...blockchainPosts.map(bp => ({
        ...bp,
        isTapestry: true,
      })),
      ...localPosts,
    ];

    setPosts(combinedPosts);
  } catch (error) {
    console.error('Failed to load posts:', error);
  } finally {
    setLoading(false);
  }
};
```

### 4. Update Post Item Display

Add "Blockchain Verified" badge to posts from Tapestry:

```typescript
{post.isTapestry && (
  <View style={styles.blockchainBadge}>
    <Ionicons name="checkmark-circle" size={12} color={colors.success} />
    <Text style={styles.blockchainBadgeText}>Blockchain Verified</Text>
  </View>
)}
```

### 5. Handle Post Editing & Deletion

```typescript
const handleEditPost = async (postId: string, newContent: string) => {
  try {
    const post = posts.find(p => p.id === postId);

    if (post?.isTapestry) {
      // Update on blockchain
      const updated = await tapestryContentService.updateContent({
        contentId: postId,
        content: newContent,
      });

      setPosts(posts.map(p => p.id === postId ? { ...updated, isTapestry: true } : p));
    } else {
      // Update locally
      await communityService.updatePost(postId, newContent);
      await loadPosts();
    }

    Toast.show({
      type: 'success',
      text1: 'Post updated',
    });
  } catch (error) {
    Toast.show({
      type: 'error',
      text1: 'Failed to update post',
      text2: error.message,
    });
  }
};

const handleDeletePost = async (postId: string) => {
  try {
    const post = posts.find(p => p.id === postId);

    if (post?.isTapestry) {
      // Delete from blockchain
      await tapestryContentService.deleteContent(postId);
    } else {
      // Delete locally
      await communityService.deletePost(postId);
    }

    setPosts(posts.filter(p => p.id !== postId));

    Toast.show({
      type: 'success',
      text1: 'Post deleted',
    });
  } catch (error) {
    Toast.show({
      type: 'error',
      text1: 'Failed to delete post',
    });
  }
};
```

---

## API Endpoints

### Create Post
```
POST /contents/create
{
  "profileId": "user-id",
  "content": "Post text",
  "contentType": "TEXT",
  "blockchain": "SOLANA",
  "execution": "FAST_UNCONFIRMED",
  "customProperties": {
    "category": "music",
    "hashtags": ["#music", "#solana"]
  }
}
```

### Fetch Post
```
GET /contents/{contentId}
```

### Fetch User's Posts
```
GET /contents/profile/{profileId}?limit=20&offset=0
```

### Update Post
```
PUT /contents/update
{
  "contentId": "content-id",
  "content": "Updated text"
}
```

### Delete Post
```
POST /contents/delete
{
  "contentId": "content-id"
}
```

---

## Environment Configuration

**Already configured in `.env`:**
```bash
EXPO_PUBLIC_TAPESTRY_API_KEY=0772bf49-911f-430e-b5d7-bf37443ed542
EXPO_PUBLIC_TAPESTRY_API_BASE_URL=https://api.usetapestry.dev/v1
EXPO_PUBLIC_TAPESTRY_NAMESPACE=soundmoneyapp
```

---

## Error Handling

### Graceful Fallback

```typescript
const createPostWithFallback = async (content: string) => {
  try {
    // Try Tapestry
    if (tapestryContentService.initialized()) {
      try {
        return await tapestryContentService.createContent({...});
      } catch (tapestryError) {
        console.warn('Tapestry unavailable, using local', tapestryError);
        // Fall through to local
      }
    }

    // Fallback to local
    return await communityService.createPost({...});
  } catch (error) {
    throw new Error('All post systems failed');
  }
};
```

### User Feedback

```typescript
// Show appropriate banner
if (post.isTapestry) {
  Toast.show({
    type: 'success',
    text1: '✨ Post created on blockchain',
    text2: 'Stored on Tapestry with Solana verification',
  });
} else {
  Toast.show({
    type: 'info',
    text1: '📝 Post saved locally',
    text2: 'Blockchain unavailable, sync when connection restored',
  });
}
```

---

## UI Enhancements

### Badge Component
```typescript
{post.isTapestry && (
  <View style={styles.badge}>
    <Ionicons name="shield-checkmark" size={14} color={colors.success} />
    <Text style={styles.badgeText}>Blockchain</Text>
  </View>
)}
```

### Engagement Display
```typescript
<View style={styles.engagement}>
  <Text style={styles.engagementText}>
    {tapestryContentService.formatEngagement(post.engagement)}
  </Text>
  <Text style={styles.timestamp}>
    {tapestryContentService.formatTimestamp(post.createdAt)}
  </Text>
</View>
```

---

## Testing Checklist

- [ ] Create post with Tapestry (shows "Blockchain Verified")
- [ ] Create post with fallback to local
- [ ] Edit post (both Tapestry and local)
- [ ] Delete post (both Tapestry and local)
- [ ] Load posts from both sources
- [ ] Fetch by profile works
- [ ] Pagination works
- [ ] Error handling displays correctly
- [ ] Offline mode uses local storage
- [ ] iOS & Android both work

---

## Security & Validation

### Input Validation
```typescript
// 1-10000 characters
if (content.length < 1 || content.length > 10000) {
  throw new Error('Post must be 1-10000 characters');
}

// Sanitize content
content = sanitizeHtml(content);
```

### Rate Limiting
```typescript
const [lastPostTime, setLastPostTime] = useState(0);
const POST_RATE_LIMIT = 30000; // 30 seconds

if (Date.now() - lastPostTime < POST_RATE_LIMIT) {
  throw new Error('Please wait before posting again');
}
```

### Permission Checking
```typescript
// Only owner can edit/delete
if (post.profileId !== currentUserId) {
  throw new Error('Cannot modify another user\'s post');
}
```

---

## Performance Optimization

### Caching
```typescript
// Cache posts for 5 minutes
const CACHE_TTL = 5 * 60 * 1000;

const getCachedPosts = () => {
  const cached = cache.get(cacheKey);
  const age = Date.now() - (cached?.timestamp || 0);

  if (cached && age < CACHE_TTL) {
    return cached.data;
  }
  return null;
};
```

### Pagination
```typescript
// Load incrementally
let offset = 0;
const LIMIT = 20;

const loadMore = async () => {
  const response = await tapestryContentService.getContentByProfile(
    userId,
    LIMIT,
    offset
  );

  setPosts([...posts, ...response.contents]);
  offset += LIMIT;
};
```

---

## Roadmap

### Phase 1 (MVP)
- [x] Create posts with Tapestry
- [x] Fallback to local
- [ ] Display "Blockchain Verified" badge
- [ ] Edit/delete posts

### Phase 2
- [ ] Post engagement (likes, comments, shares)
- [ ] Content search
- [ ] Trending posts
- [ ] Post recommendations

### Phase 3
- [ ] Media attachments (images, videos)
- [ ] Hashtag system
- [ ] Mentions (@username)
- [ ] Repost/share functionality

### Phase 4
- [ ] Monetization (tips, rewards)
- [ ] Moderation tools
- [ ] Analytics for creators
- [ ] Cross-chain posting

---

## Related Documentation

- [Tapestry Content API](https://docs.usetapestry.dev/documentation/content)
- [Tapestry Comments API](https://docs.usetapestry.dev/documentation/comments)
- [Community Service](src/services/communityService.ts)
- [Post Creation Modal](src/components/PostCreationModal.tsx)

---

**Status**: Ready for implementation
**Difficulty**: Medium
**Time Estimate**: 2-3 hours
**Dependencies**: Tapestry API, Solana wallet, user auth (all configured)
