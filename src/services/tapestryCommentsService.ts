/**
 * Tapestry Comments Service
 * Manages blockchain-backed comments for community posts
 * Uses Tapestry API: https://docs.usetapestry.dev/documentation/comments
 */

/**
 * Comment Author Interface
 */
export interface TapestryCommentAuthor {
  id: string;
  username: string;
  profileImage?: string;
  walletAddress?: string;
  isVerified?: boolean;
}

/**
 * Tapestry Comment Interface
 */
export interface TapestryComment {
  id: string;
  contentId: string;
  author: TapestryCommentAuthor;
  content: string;
  createdAt: string;
  updatedAt?: string;
  blockchain: 'SOLANA' | 'ETHEREUM' | 'POLYGON';
  isEdited: boolean;
  isDeleted: boolean;
  replyCount?: number;
  parentCommentId?: string;
}

/**
 * Create Comment Request
 */
export interface CreateCommentRequest {
  profileId: string;
  contentId: string;
  content: string;
  blockchain?: 'SOLANA' | 'ETHEREUM' | 'POLYGON';
  execution?: 'FAST_UNCONFIRMED' | 'QUICK_SIGNATURE' | 'CONFIRMED_AND_PARSED';
  parentCommentId?: string;
}

/**
 * Update Comment Request
 */
export interface UpdateCommentRequest {
  content: string;
}

/**
 * Comment Response from API
 */
export interface CommentResponse {
  id: string;
  author: {
    username: string;
    profileImage?: string;
  };
  content: string;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Comments List Response
 */
export interface CommentsListResponse {
  comments: TapestryComment[];
  pagination: {
    total: number;
    remaining: number;
    limit: number;
    offset: number;
  };
}

/**
 * Tapestry Comments Service
 */
class TapestryCommentsService {
  private apiBaseUrl: string = process.env.EXPO_PUBLIC_TAPESTRY_API_BASE_URL || 'https://api.usetapestry.dev/v1';
  private apiKey: string = process.env.EXPO_PUBLIC_TAPESTRY_API_KEY || '';
  private namespace: string = process.env.EXPO_PUBLIC_TAPESTRY_NAMESPACE || '';
  private isInitialized: boolean = false;

  /**
   * Initialize Tapestry Comments Service
   */
  async initialize(apiKey?: string, namespace?: string): Promise<void> {
    try {
      console.log('💬 Initializing Tapestry Comments Service...');

      if (apiKey) {
        this.apiKey = apiKey;
      }

      if (namespace) {
        this.namespace = namespace;
      }

      if (!this.apiKey) {
        console.warn('⚠️ Tapestry API key not configured. Comments will use fallback mode.');
        return;
      }

      this.isInitialized = true;
      console.log('✅ Tapestry Comments Service initialized');
      console.log(`   Namespace: ${this.namespace}`);
    } catch (error) {
      console.error('❌ Failed to initialize Tapestry Comments:', error);
      throw error;
    }
  }

  /**
   * Check if service is initialized
   */
  initialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Make API request
   */
  private async makeRequest(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<any> {
    try {
      const url = `${this.apiBaseUrl}${endpoint}${endpoint.includes('?') ? '&' : '?'}apiKey=${this.apiKey}`;
      const urlDisplay = `${this.apiBaseUrl}${endpoint}?apiKey=[REDACTED]`;

      const defaultHeaders: HeadersInit = {
        'Content-Type': 'application/json',
      };

      const config: RequestInit = {
        ...options,
        headers: {
          ...defaultHeaders,
          ...(options.headers || {}),
        },
      };

      console.log(`📡 Tapestry API: ${config.method || 'GET'} ${endpoint}`);

      const response = await fetch(url, config);

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        let errorBody = '';

        try {
          // Read response body once as text first
          errorBody = await response.text();

          // Try to parse as JSON
          if (errorBody) {
            try {
              const errorData = JSON.parse(errorBody);
              errorMessage = errorData.message || errorData.error || errorMessage;
            } catch {
              // If not JSON, use raw text
              errorMessage = errorBody.substring(0, 200) || errorMessage;
            }
          }
        } catch (readError) {
          console.warn('Could not read error response body:', readError);
        }

        console.error(`❌ Tapestry API Error ${response.status}:`);
        console.error(`   Endpoint: ${urlDisplay}`);
        console.error(`   Message: ${errorMessage}`);

        throw new Error(`Tapestry API Error ${response.status}: ${errorMessage}`);
      }

      const data = await response.json();
      console.log(`✅ Tapestry API Success: ${config.method || 'GET'} ${endpoint}`);
      return data;
    } catch (error) {
      console.error('❌ Tapestry API request failed:', error);
      throw error;
    }
  }

  /**
   * Validate comment content
   */
  private validateCommentContent(content: string): void {
    if (!content || content.trim().length === 0) {
      throw new Error('Comment cannot be empty');
    }

    if (content.length > 5000) {
      throw new Error('Comment is too long (max 5000 characters)');
    }

    if (content.length < 1) {
      throw new Error('Comment must be at least 1 character');
    }
  }

  /**
   * Create a new comment on content
   */
  async createComment(request: CreateCommentRequest): Promise<TapestryComment> {
    try {
      if (!this.isInitialized) {
        throw new Error('Tapestry Comments Service not initialized');
      }

      // Validate input
      this.validateCommentContent(request.content);

      if (!request.profileId) {
        throw new Error('Profile ID is required');
      }

      if (!request.contentId) {
        throw new Error('Content ID is required');
      }

      const payload = {
        profileId: request.profileId,
        contentId: request.contentId,
        content: request.content.trim(),
        blockchain: request.blockchain || 'SOLANA',
        execution: request.execution || 'FAST_UNCONFIRMED',
        ...(request.parentCommentId && { parentCommentId: request.parentCommentId }),
      };

      const response = await this.makeRequest('/comments', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      console.log('✨ Comment created successfully');
      return this.formatComment(response);
    } catch (error) {
      console.error('❌ Failed to create comment:', error);
      throw error;
    }
  }

  /**
   * Update an existing comment
   */
  async updateComment(
    commentId: string,
    request: UpdateCommentRequest
  ): Promise<TapestryComment> {
    try {
      if (!this.isInitialized) {
        throw new Error('Tapestry Comments Service not initialized');
      }

      // Validate input
      this.validateCommentContent(request.content);

      if (!commentId) {
        throw new Error('Comment ID is required');
      }

      const payload = {
        content: request.content.trim(),
      };

      const response = await this.makeRequest(`/comments/${commentId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      console.log('✏️ Comment updated successfully');
      return this.formatComment(response);
    } catch (error) {
      console.error('❌ Failed to update comment:', error);
      throw error;
    }
  }

  /**
   * Delete a comment
   */
  async deleteComment(commentId: string): Promise<void> {
    try {
      if (!this.isInitialized) {
        throw new Error('Tapestry Comments Service not initialized');
      }

      if (!commentId) {
        throw new Error('Comment ID is required');
      }

      await this.makeRequest(`/comments/${commentId}`, {
        method: 'DELETE',
      });

      console.log('🗑️ Comment deleted successfully');
    } catch (error) {
      console.error('❌ Failed to delete comment:', error);
      throw error;
    }
  }

  /**
   * Get all comments on a piece of content
   */
  async getCommentsByContent(
    contentId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<CommentsListResponse> {
    try {
      if (!this.isInitialized) {
        throw new Error('Tapestry Comments Service not initialized');
      }

      if (!contentId) {
        throw new Error('Content ID is required');
      }

      const endpoint = `/content/${contentId}/comments?limit=${limit}&offset=${offset}`;

      const response = await this.makeRequest(endpoint);

      return {
        comments: (response.comments || []).map((comment: any) =>
          this.formatComment(comment)
        ),
        pagination: response.pagination || {
          total: 0,
          remaining: 0,
          limit,
          offset,
        },
      };
    } catch (error) {
      console.error('❌ Failed to fetch comments by content:', error);
      throw error;
    }
  }

  /**
   * Get all comments by a specific profile
   */
  async getCommentsByProfile(
    profileId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<CommentsListResponse> {
    try {
      if (!this.isInitialized) {
        throw new Error('Tapestry Comments Service not initialized');
      }

      if (!profileId) {
        throw new Error('Profile ID is required');
      }

      const endpoint = `/profile/${profileId}/comments?limit=${limit}&offset=${offset}`;

      const response = await this.makeRequest(endpoint);

      return {
        comments: (response.comments || []).map((comment: any) =>
          this.formatComment(comment)
        ),
        pagination: response.pagination || {
          total: 0,
          remaining: 0,
          limit,
          offset,
        },
      };
    } catch (error) {
      console.error('❌ Failed to fetch comments by profile:', error);
      throw error;
    }
  }

  /**
   * Format API response to TapestryComment
   */
  private formatComment(data: any): TapestryComment {
    return {
      id: data.id,
      contentId: data.contentId,
      author: {
        id: data.author?.id || '',
        username: data.author?.username || 'Anonymous',
        profileImage: data.author?.profileImage,
        walletAddress: data.author?.walletAddress,
        isVerified: data.author?.isVerified || false,
      },
      content: data.content,
      createdAt: data.createdAt || new Date().toISOString(),
      updatedAt: data.updatedAt,
      blockchain: data.blockchain || 'SOLANA',
      isEdited: data.isEdited || false,
      isDeleted: data.isDeleted || false,
      replyCount: data.replyCount || 0,
      parentCommentId: data.parentCommentId,
    };
  }

  /**
   * Get formatted timestamp
   */
  static formatTimestamp(dateString: string): string {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

      if (diffInSeconds < 60) {
        return 'Just now';
      } else if (diffInSeconds < 3600) {
        const minutes = Math.floor(diffInSeconds / 60);
        return `${minutes}m ago`;
      } else if (diffInSeconds < 86400) {
        const hours = Math.floor(diffInSeconds / 3600);
        return `${hours}h ago`;
      } else {
        const days = Math.floor(diffInSeconds / 86400);
        return `${days}d ago`;
      }
    } catch {
      return dateString;
    }
  }

  /**
   * Check if user can edit comment
   */
  canEditComment(comment: TapestryComment, currentUserId: string): boolean {
    return comment.author.id === currentUserId && !comment.isDeleted;
  }

  /**
   * Check if user can delete comment
   */
  canDeleteComment(comment: TapestryComment, currentUserId: string): boolean {
    return comment.author.id === currentUserId && !comment.isDeleted;
  }
}

// Export singleton instance
export const tapestryCommentsService = new TapestryCommentsService();
