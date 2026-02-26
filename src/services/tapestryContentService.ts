/**
 * Tapestry Content Service
 * Manages blockchain-backed content (posts) for community
 * Uses Tapestry API: https://docs.usetapestry.dev/documentation/content
 */

/**
 * Content Type
 */
export enum ContentType {
  TEXT = 'text',
  IMAGE = 'image',
  VIDEO = 'video',
  AUDIO = 'audio',
  LINK = 'link',
}

/**
 * Execution Method for blockchain confirmation
 */
export enum ExecutionMethod {
  FAST_UNCONFIRMED = 'FAST_UNCONFIRMED',
  QUICK_SIGNATURE = 'QUICK_SIGNATURE',
  CONFIRMED_AND_PARSED = 'CONFIRMED_AND_PARSED',
}

/**
 * Blockchain Network
 */
export enum BlockchainNetwork {
  SOLANA = 'SOLANA',
  ETHEREUM = 'ETHEREUM',
  POLYGON = 'POLYGON',
}

/**
 * Engagement metrics for content
 */
export interface ContentEngagement {
  likes: number;
  comments: number;
  shares: number;
}

/**
 * Tapestry Content (Post)
 */
export interface TapestryContent {
  id: string;
  profileId: string;
  content: string;
  contentType: ContentType;
  blockchain: BlockchainNetwork;
  customProperties?: Record<string, any>;
  engagement: ContentEngagement;
  createdAt: string;
  updatedAt?: string;
  isDeleted: boolean;
}

/**
 * Create Content Request
 */
export interface CreateContentRequest {
  profileId: string;
  content: string;
  contentType?: ContentType;
  blockchain?: BlockchainNetwork;
  execution?: ExecutionMethod;
  customProperties?: Record<string, any>;
}

/**
 * Update Content Request
 */
export interface UpdateContentRequest {
  contentId: string;
  content?: string;
  contentType?: ContentType;
  customProperties?: Record<string, any>;
}

/**
 * Delete Content Request
 */
export interface DeleteContentRequest {
  contentId: string;
}

/**
 * Content Response from API
 */
export interface ContentResponse {
  id: string;
  profileId: string;
  content: string;
  contentType: ContentType;
  blockchain: BlockchainNetwork;
  engagement: ContentEngagement;
  createdAt: string;
}

/**
 * Content List Response
 */
export interface ContentListResponse {
  contents: TapestryContent[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}

/**
 * Tapestry Content Service
 */
class TapestryContentService {
  private apiBaseUrl: string = process.env.EXPO_PUBLIC_TAPESTRY_API_BASE_URL || 'https://api.usetapestry.dev/v1';
  private apiKey: string = process.env.EXPO_PUBLIC_TAPESTRY_API_KEY || '';
  private namespace: string = process.env.EXPO_PUBLIC_TAPESTRY_NAMESPACE || '';
  private isInitialized: boolean = false;

  /**
   * Initialize Tapestry Content Service
   */
  async initialize(apiKey?: string, namespace?: string): Promise<void> {
    try {
      console.log('📝 Initializing Tapestry Content Service...');

      if (apiKey) {
        this.apiKey = apiKey;
      }

      if (namespace) {
        this.namespace = namespace;
      }

      if (!this.apiKey) {
        console.warn('⚠️ Tapestry API key not configured. Content will use fallback mode.');
        return;
      }

      this.isInitialized = true;
      console.log('✅ Tapestry Content Service initialized');
      console.log(`   Namespace: ${this.namespace}`);
      console.log(`   API Base: ${this.apiBaseUrl}`);
    } catch (error) {
      console.error('❌ Failed to initialize Tapestry Content:', error);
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

      console.log(`📡 Tapestry API: ${config.method || 'GET'} ${urlDisplay}`);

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
        if (errorBody) {
          console.error(`   Body: ${errorBody.substring(0, 300)}`);
        }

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
   * Validate content
   */
  private validateContent(content: string): void {
    if (!content || content.trim().length === 0) {
      throw new Error('Content cannot be empty');
    }

    if (content.length > 10000) {
      throw new Error('Content is too long (max 10000 characters)');
    }

    if (content.length < 1) {
      throw new Error('Content must be at least 1 character');
    }
  }

  /**
   * Create new content (post)
   */
  async createContent(request: CreateContentRequest): Promise<TapestryContent> {
    try {
      if (!this.isInitialized) {
        throw new Error('Tapestry Content Service not initialized');
      }

      // Validate input
      this.validateContent(request.content);

      if (!request.profileId) {
        throw new Error('Profile ID is required');
      }

      const payload = {
        profileId: request.profileId,
        content: request.content.trim(),
        contentType: request.contentType || ContentType.TEXT,
        blockchain: request.blockchain || BlockchainNetwork.SOLANA,
        execution: request.execution || ExecutionMethod.FAST_UNCONFIRMED,
        ...(request.customProperties && { customProperties: request.customProperties }),
      };

      const response = await this.makeRequest('/contents/create', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      console.log('✨ Content created successfully');
      return this.formatContent(response);
    } catch (error) {
      console.error('❌ Failed to create content:', error);
      throw error;
    }
  }

  /**
   * Get content by ID
   */
  async getContent(contentId: string): Promise<TapestryContent> {
    try {
      if (!this.isInitialized) {
        throw new Error('Tapestry Content Service not initialized');
      }

      if (!contentId) {
        throw new Error('Content ID is required');
      }

      const response = await this.makeRequest(`/contents/${contentId}`);

      return this.formatContent(response);
    } catch (error) {
      console.error('❌ Failed to fetch content:', error);
      throw error;
    }
  }

  /**
   * Get all content by profile
   */
  async getContentByProfile(
    profileId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<ContentListResponse> {
    try {
      if (!this.isInitialized) {
        throw new Error('Tapestry Content Service not initialized');
      }

      if (!profileId) {
        throw new Error('Profile ID is required');
      }

      console.log(`📝 Fetching content for profile: ${profileId} (limit: ${limit}, offset: ${offset})`);

      const endpoint = `/contents/profile/${profileId}?limit=${limit}&offset=${offset}`;

      const response = await this.makeRequest(endpoint);

      return {
        contents: (response.contents || []).map((content: any) =>
          this.formatContent(content)
        ),
        pagination: response.pagination || {
          total: 0,
          limit,
          offset,
        },
      };
    } catch (error) {
      console.error('❌ Failed to fetch content by profile:', error);
      throw error;
    }
  }

  /**
   * Update content (post)
   */
  async updateContent(request: UpdateContentRequest): Promise<TapestryContent> {
    try {
      if (!this.isInitialized) {
        throw new Error('Tapestry Content Service not initialized');
      }

      if (!request.contentId) {
        throw new Error('Content ID is required');
      }

      if (request.content) {
        this.validateContent(request.content);
      }

      const payload: Record<string, any> = {
        contentId: request.contentId,
      };

      if (request.content) {
        payload.content = request.content.trim();
      }

      if (request.contentType) {
        payload.contentType = request.contentType;
      }

      if (request.customProperties) {
        payload.customProperties = request.customProperties;
      }

      const response = await this.makeRequest('/contents/update', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      console.log('✏️ Content updated successfully');
      return this.formatContent(response);
    } catch (error) {
      console.error('❌ Failed to update content:', error);
      throw error;
    }
  }

  /**
   * Delete content (post)
   */
  async deleteContent(contentId: string): Promise<void> {
    try {
      if (!this.isInitialized) {
        throw new Error('Tapestry Content Service not initialized');
      }

      if (!contentId) {
        throw new Error('Content ID is required');
      }

      const payload = { contentId };

      await this.makeRequest('/contents/delete', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      console.log('🗑️ Content deleted successfully');
    } catch (error) {
      console.error('❌ Failed to delete content:', error);
      throw error;
    }
  }

  /**
   * Format API response to TapestryContent
   */
  private formatContent(data: any): TapestryContent {
    return {
      id: data.id,
      profileId: data.profileId,
      content: data.content,
      contentType: data.contentType || ContentType.TEXT,
      blockchain: data.blockchain || BlockchainNetwork.SOLANA,
      customProperties: data.customProperties,
      engagement: data.engagement || {
        likes: 0,
        comments: 0,
        shares: 0,
      },
      createdAt: data.createdAt || new Date().toISOString(),
      updatedAt: data.updatedAt,
      isDeleted: data.isDeleted || false,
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
   * Get engagement display string
   */
  static formatEngagement(engagement: ContentEngagement): string {
    const total = engagement.likes + engagement.comments + engagement.shares;
    return total > 0 ? `${total} engagement` : 'No engagement yet';
  }
}

// Export singleton instance
export const tapestryContentService = new TapestryContentService();
