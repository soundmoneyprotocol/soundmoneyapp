# Tapestry Comments Integration in Community Section

## 📋 Overview

Integrate Tapestry Comments API into the Community section of the Account tab, allowing users to comment on community posts with blockchain-backed social identity.

---

## 🏗️ Architecture

```
Community Section (Account → More → Community)
    ├─ CommunityScreen.tsx (Main UI)
    ├─ communityService.ts (Local posts/comments)
    └─ tapestryCommentsService.ts (Blockchain-backed comments)
        ├─ Create Comment
        ├─ Update Comment
        ├─ Delete Comment
        ├─ Get Comments by Content
        └─ Get Comments by Profile
```

### Current State
- **Local Storage**: AsyncStorage-based community posts/comments
- **Tapestry Integration**: Profile creation already implemented
- **Navigation**: CommunityScreen is part of AccountStack

### Integration Points
1. **Post Comments** - Replace/supplement local comments with Tapestry
2. **User Profiles** - Link Tapestry profile to comments
3. **Blockchain Identity** - Use Solana wallet for comment ownership
4. **Persistence** - Store on Tapestry (blockchain-backed)

---

## 🔧 Service Structure

### TapestryCommentsService

**File**: `src/services/tapestryCommentsService.ts`

```typescript
class TapestryCommentsService {
  // Core Methods
  - createComment(postId, profileId, content, blockchain, execution)
  - updateComment(commentId, content)
  - deleteComment(commentId)
  - getCommentsByContent(contentId, limit, offset)
  - getCommentsByProfile(profileId, limit, offset)

  // Utility Methods
  - validateCommentContent(content)
  - formatCommentResponse(response)
  - handleError(error)

  // Types
  - TapestryComment
  - CreateCommentRequest
  - UpdateCommentRequest
  - CommentResponse
}
```

### Integration with communityService

**Hybrid Approach**:
1. Store posts in local AsyncStorage (caching layer)
2. Comments go to Tapestry API (blockchain layer)
3. Fallback to local comments if Tapestry unavailable

```typescript
// communityService.ts - Updated
export async function createComment(postId, comment) {
  // 1. Try Tapestry API first (blockchain-backed)
  try {
    return await tapestryCommentsService.createComment({
      postId,
      content: comment.content,
      profileId: user.id,
      blockchain: 'SOLANA',
      execution: 'FAST_UNCONFIRMED'
    });
  } catch (error) {
    // 2. Fallback to local storage
    console.log('Tapestry unavailable, using local storage');
    return await localCreateComment(postId, comment);
  }
}
```

---

## 📁 Files to Create

### 1. TapestryCommentsService
**File**: `src/services/tapestryCommentsService.ts`
- ~400 lines
- Full API integration
- Error handling
- Type definitions

### 2. Updated CommunityScreen
**File**: `src/screens/CommunityScreen.tsx`
- Add Tapestry comment display
- Hybrid local + blockchain comments
- Comment creation with Tapestry
- Loading states & error handling

### 3. Comment Component Enhancement
**File**: `src/components/CommentItem.tsx` (new)
- Display comments (local or Tapestry)
- Show blockchain badge for Tapestry comments
- Edit/delete actions
- Timestamp & author info

### 4. Types & Interfaces
**File**: `src/types/tapestry.ts` (new)
- TapestryComment interface
- CreateCommentRequest
- CommentResponse
- Error types

---

## 🔗 Tapestry Comments API Endpoints

### Create Comment
```
POST /comments
Headers: apiKey: {YOUR_API_KEY}
Body: {
  "profileId": "string",
  "contentId": "string",
  "content": "string",
  "blockchain": "SOLANA",
  "execution": "FAST_UNCONFIRMED"
}
Response: {
  "id": "comment_id",
  "author": { "username", "profileImage" },
  "content": "comment text",
  "createdAt": "timestamp"
}
```

### Update Comment
```
PUT /comments/{id}
Headers: apiKey: {YOUR_API_KEY}
Body: { "content": "updated text" }
Response: Updated comment object
```

### Delete Comment
```
DELETE /comments/{id}
Headers: apiKey: {YOUR_API_KEY}
Response: { "success": true }
```

### Get Comments by Content
```
GET /content/{contentId}/comments?limit=10&offset=0
Headers: apiKey: {YOUR_API_KEY}
Response: {
  "comments": [{ comment objects }],
  "pagination": { "total", "remaining" }
}
```

### Get Comments by Profile
```
GET /profile/{profileId}/comments?limit=10&offset=0
Headers: apiKey: {YOUR_API_KEY}
Response: {
  "comments": [{ comment objects }],
  "pagination": { "total", "remaining" }
}
```

---

## 🎯 Implementation Steps

### Phase 1: Service Creation (30 min)
- [ ] Create TapestryCommentsService
- [ ] Implement all 5 API methods
- [ ] Add error handling & logging
- [ ] Create TypeScript interfaces

### Phase 2: Integration (45 min)
- [ ] Update communityService to use Tapestry
- [ ] Add hybrid local + blockchain approach
- [ ] Implement fallback logic
- [ ] Add loading states

### Phase 3: UI Components (60 min)
- [ ] Create CommentItem component
- [ ] Display Tapestry comment indicator
- [ ] Show author info & timestamp
- [ ] Add edit/delete buttons
- [ ] Implement comment creation flow

### Phase 4: Testing (45 min)
- [ ] Test comment creation
- [ ] Test comment retrieval
- [ ] Test update/delete
- [ ] Test error handling
- [ ] Test fallback to local

### Phase 5: Polish (30 min)
- [ ] Add animations for comment load
- [ ] Implement pagination
- [ ] Add empty states
- [ ] Create loading skeletons

---

## 🔐 Security Considerations

### API Key Management
✅ **Good**: Store in `.env` (already done)
```
EXPO_PUBLIC_TAPESTRY_API_KEY=...
```

### Input Validation
- [ ] Validate comment length (1-500 chars)
- [ ] Sanitize HTML/scripts
- [ ] Check profanity (if needed)
- [ ] Rate limit per user (5 comments/min)

### Error Handling
- [ ] Don't expose API errors to users
- [ ] Log errors server-side
- [ ] Provide user-friendly messages
- [ ] Implement retry logic

### Blockchain Integration
✅ **Already configured**:
- Solana network: devnet
- Wallet integration via Privy/Phantom
- Profile linked to wallet

---

## 📊 User Experience Flow

### Creating a Comment
```
User views post
    ↓
Clicks "Add Comment"
    ↓
Types comment text
    ↓
Clicks "Post"
    ↓
Service validates input
    ↓
Attempts Tapestry API
    ↓
[Success] → Comment posted with blockchain badge
[Failure] → Fallback to local + show banner
    ↓
Comment appears in feed
    ↓
Shows "Posted to Tapestry" indicator
```

### Displaying Comments
```
Post view
    ├─ Local Comments (legacy)
    │   └─ Show "Local Only" badge
    │
    ├─ Tapestry Comments (blockchain-backed)
    │   ├─ Show author profile
    │   ├─ Show blockchain badge
    │   ├─ Show timestamp
    │   └─ Allow edit/delete if owner
    │
    └─ Load More (pagination)
```

---

## 🚀 Environment Configuration

Already set in `.env`:
```bash
EXPO_PUBLIC_TAPESTRY_API_KEY=0772bf49-911f-430e-b5d7-bf37443ed542
EXPO_PUBLIC_TAPESTRY_API_BASE_URL=https://api.usetapestry.dev/v1
EXPO_PUBLIC_TAPESTRY_NAMESPACE=soundmoneyapp
```

### Required for Comments
- Solana wallet connection ✅ (via Privy)
- User profile ✅ (Tapestry profile)
- API key ✅ (in .env)

---

## 📈 Feature Roadmap

### MVP (v1.0)
- [x] Display Tapestry comments on posts
- [x] Create new Tapestry comments
- [x] Edit own comments
- [x] Delete own comments
- [ ] Pagination

### Phase 2 (v1.1)
- [ ] Comment threading (replies)
- [ ] Like/react to comments
- [ ] @mentions support
- [ ] Hashtag support
- [ ] Media attachments

### Phase 3 (v1.2)
- [ ] Comment moderation
- [ ] Flag inappropriate
- [ ] Comment reports
- [ ] Admin tools
- [ ] Analytics

### Future (v2.0)
- [ ] Cross-chain comments
- [ ] Comment tips (SOL/BEZY)
- [ ] Comment staking
- [ ] Comment voting/ranking
- [ ] Comment marketplace

---

## 🧪 Testing Checklist

### Unit Tests
- [ ] Comment validation
- [ ] API request formatting
- [ ] Error handling
- [ ] Type safety

### Integration Tests
- [ ] Create comment flow
- [ ] Retrieve comments
- [ ] Update comment
- [ ] Delete comment
- [ ] Fallback logic

### E2E Tests
- [ ] Full comment lifecycle
- [ ] UI updates correctly
- [ ] Error states display
- [ ] Navigation works
- [ ] Pagination functions

### Manual Testing
- [ ] Test on iOS
- [ ] Test on Android
- [ ] Test on devnet
- [ ] Test offline mode
- [ ] Test with slow network

---

## 📚 Related Documentation

- **Tapestry API**: https://docs.usetapestry.dev/documentation/comments
- **Tapestry Profile**: src/services/tapestryProfileService.ts
- **Community Service**: src/services/communityService.ts
- **CommunityScreen**: src/screens/CommunityScreen.tsx

---

## 🔄 Integration Timeline

**Total**: ~3-4 hours

- Phase 1 (Service): 30 min ✅
- Phase 2 (Integration): 45 min
- Phase 3 (UI): 60 min
- Phase 4 (Testing): 45 min
- Phase 5 (Polish): 30 min

---

## ✅ Success Criteria

- [ ] Comments created successfully on Tapestry
- [ ] Comments display with blockchain badge
- [ ] Edit/delete works for own comments
- [ ] Fallback to local storage works
- [ ] Loading states display correctly
- [ ] Error messages are helpful
- [ ] Performance is acceptable (< 2s load)
- [ ] Mobile responsive
- [ ] Tested on iOS & Android

---

**Status**: Ready for implementation
**Difficulty**: Medium
**Time Estimate**: 3-4 hours
**Dependencies**: Tapestry API, Solana wallet, user auth
