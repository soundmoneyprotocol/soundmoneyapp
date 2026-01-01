/**
 * Featured Artists Service
 * Manages discovery and promotion system for emerging and established artists
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export enum ArtistTier {
  EMERGING = 'emerging',     // Under 1000 fans
  ESTABLISHED = 'established' // 1000+ fans
}

export enum TokenizedContentType {
  SONG = 'song',
  ALBUM = 'album',
  EXCLUSIVE = 'exclusive',
  LIVE_PERFORMANCE = 'live_performance',
  BEHIND_THE_SCENES = 'behind_the_scenes'
}

export interface FeaturedArtist {
  id: string;
  name: string;
  username: string;
  avatar_url?: string;
  bio: string;
  genre: string;
  location?: string;
  tier: ArtistTier;
  fan_count: number;
  total_streams: number;
  monthly_listeners: number;
  verification_status: 'verified' | 'pending' | 'unverified';

  // Social metrics
  social_growth_rate: number; // percentage growth in last 30 days
  engagement_score: number;   // 0-100 based on fan interaction
  trending_score: number;     // 0-100 algorithm-based trending score

  // Featured metrics
  featured_since: string;
  featured_until?: string;
  boost_level: 'normal' | 'premium' | 'spotlight';

  // Tokenized content
  has_tokenized_content: boolean;
  token_symbol?: string;
  token_price?: number;
  token_holder_count?: number;
  content_nfts?: TokenizedContent[];

  // Performance metrics
  weekly_streams: number;
  track_count: number;
  latest_release_date?: string;
  collaboration_count: number;
}

export interface TokenizedContent {
  id: string;
  title: string;
  type: TokenizedContentType;
  description: string;
  price: number; // in BEZY or ETH
  currency: 'BEZY' | 'ETH' | 'MATIC';
  thumbnail_url: string;
  audio_preview_url?: string;
  duration?: number; // in seconds
  token_id: string;
  owner_count: number;
  max_supply?: number;
  royalty_percentage: number;
  created_at: string;
  is_exclusive: boolean;
  unlock_conditions?: {
    min_fan_tier?: 'bronze' | 'silver' | 'gold' | 'platinum';
    min_tokens_held?: number;
    special_access?: boolean;
  };
}

export interface FeaturedPlaylist {
  id: string;
  title: string;
  description: string;
  cover_url: string;
  curator: 'algorithm' | 'editorial' | 'community';
  track_count: number;
  total_duration: number;
  featured_artists: string[]; // artist IDs
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface DiscoveryMetrics {
  daily_active_discoverers: number;
  total_artist_follows_today: number;
  tokenized_content_sales: number;
  emerging_artist_graduations: number; // artists who reached 1000 fans
  featured_content_engagement: number;
}

class FeaturedArtistsService {
  private readonly STORAGE_KEY_ARTISTS = 'featured_artists';
  private readonly STORAGE_KEY_PLAYLISTS = 'featured_playlists';
  private readonly STORAGE_KEY_METRICS = 'discovery_metrics';
  private readonly CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

  constructor() {
    this.initializeService();
    console.log('🌟 Featured Artists Service initialized');
  }

  private async initializeService(): Promise<void> {
    // Initialize with sample data if none exists
    const existingArtists = await this.getFeaturedArtists();
    if (existingArtists.length === 0) {
      await this.initializeSampleData();
    }
  }

  // EMERGING ARTISTS (Under 1000 fans)
  async getEmergingArtists(limit = 20): Promise<FeaturedArtist[]> {
    try {
      const allArtists = await this.getFeaturedArtists();
      const emerging = allArtists
        .filter(artist => artist.tier === ArtistTier.EMERGING)
        .sort((a, b) => {
          // Sort by trending score, then growth rate
          if (b.trending_score !== a.trending_score) {
            return b.trending_score - a.trending_score;
          }
          return b.social_growth_rate - a.social_growth_rate;
        })
        .slice(0, limit);

      console.log(`🌱 Retrieved ${emerging.length} emerging artists`);
      return emerging;
    } catch (error) {
      console.error('Failed to get emerging artists:', error);
      return [];
    }
  }

  // ESTABLISHED ARTISTS (1000+ fans)
  async getEstablishedArtists(limit = 20): Promise<FeaturedArtist[]> {
    try {
      const allArtists = await this.getFeaturedArtists();
      const established = allArtists
        .filter(artist => artist.tier === ArtistTier.ESTABLISHED)
        .sort((a, b) => {
          // Sort by tokenized content availability, then monthly listeners
          if (a.has_tokenized_content !== b.has_tokenized_content) {
            return a.has_tokenized_content ? -1 : 1;
          }
          if (b.monthly_listeners !== a.monthly_listeners) {
            return b.monthly_listeners - a.monthly_listeners;
          }
          return b.engagement_score - a.engagement_score;
        })
        .slice(0, limit);

      console.log(`⭐ Retrieved ${established.length} established artists`);
      return established;
    } catch (error) {
      console.error('Failed to get established artists:', error);
      return [];
    }
  }

  // TOKENIZED CONTENT DISCOVERY
  async getTokenizedContent(artistId?: string): Promise<TokenizedContent[]> {
    try {
      const artists = await this.getFeaturedArtists();
      let content: TokenizedContent[] = [];

      if (artistId) {
        const artist = artists.find(a => a.id === artistId);
        content = artist?.content_nfts || [];
      } else {
        // Get all tokenized content from all artists
        artists.forEach(artist => {
          if (artist.content_nfts) {
            content.push(...artist.content_nfts);
          }
        });
      }

      // Sort by creation date (newest first) and exclusivity
      content.sort((a, b) => {
        if (a.is_exclusive !== b.is_exclusive) {
          return a.is_exclusive ? -1 : 1;
        }
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });

      console.log(`🎵 Retrieved ${content.length} tokenized content pieces`);
      return content;
    } catch (error) {
      console.error('Failed to get tokenized content:', error);
      return [];
    }
  }

  // ARTIST DISCOVERY & FOLLOWING
  async followArtist(artistId: string): Promise<boolean> {
    try {
      const artists = await this.getFeaturedArtists();
      const artistIndex = artists.findIndex(a => a.id === artistId);

      if (artistIndex !== -1) {
        artists[artistIndex].fan_count += 1;

        // Check if emerging artist graduated to established
        if (artists[artistIndex].tier === ArtistTier.EMERGING &&
            artists[artistIndex].fan_count >= 1000) {
          artists[artistIndex].tier = ArtistTier.ESTABLISHED;
          console.log(`🎉 Artist ${artists[artistIndex].name} graduated to established tier!`);
        }

        await this.saveFeaturedArtists(artists);
        console.log(`👥 Followed artist: ${artists[artistIndex].name}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to follow artist:', error);
      return false;
    }
  }

  async unfollowArtist(artistId: string): Promise<boolean> {
    try {
      const artists = await this.getFeaturedArtists();
      const artistIndex = artists.findIndex(a => a.id === artistId);

      if (artistIndex !== -1 && artists[artistIndex].fan_count > 0) {
        artists[artistIndex].fan_count -= 1;

        // Check if established artist dropped to emerging
        if (artists[artistIndex].tier === ArtistTier.ESTABLISHED &&
            artists[artistIndex].fan_count < 1000) {
          artists[artistIndex].tier = ArtistTier.EMERGING;
          console.log(`📉 Artist ${artists[artistIndex].name} moved to emerging tier`);
        }

        await this.saveFeaturedArtists(artists);
        console.log(`👤 Unfollowed artist: ${artists[artistIndex].name}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to unfollow artist:', error);
      return false;
    }
  }

  // FEATURED PLAYLISTS
  async getFeaturedPlaylists(): Promise<FeaturedPlaylist[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY_PLAYLISTS);
      if (data) {
        const playlists = JSON.parse(data);
        console.log(`🎶 Retrieved ${playlists.length} featured playlists`);
        return playlists;
      }
      return [];
    } catch (error) {
      console.error('Failed to get featured playlists:', error);
      return [];
    }
  }

  // DISCOVERY METRICS
  async getDiscoveryMetrics(): Promise<DiscoveryMetrics> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY_METRICS);
      if (data) {
        const metrics = JSON.parse(data);
        console.log('📊 Retrieved discovery metrics');
        return metrics;
      }

      return {
        daily_active_discoverers: 0,
        total_artist_follows_today: 0,
        tokenized_content_sales: 0,
        emerging_artist_graduations: 0,
        featured_content_engagement: 0
      };
    } catch (error) {
      console.error('Failed to get discovery metrics:', error);
      return {
        daily_active_discoverers: 0,
        total_artist_follows_today: 0,
        tokenized_content_sales: 0,
        emerging_artist_graduations: 0,
        featured_content_engagement: 0
      };
    }
  }

  // SEARCH & FILTER
  async searchArtists(query: string, tier?: ArtistTier): Promise<FeaturedArtist[]> {
    try {
      const allArtists = await this.getFeaturedArtists();
      const searchTerm = query.toLowerCase();

      let filtered = allArtists.filter(artist =>
        artist.name.toLowerCase().includes(searchTerm) ||
        artist.username.toLowerCase().includes(searchTerm) ||
        artist.genre.toLowerCase().includes(searchTerm) ||
        artist.bio.toLowerCase().includes(searchTerm)
      );

      if (tier) {
        filtered = filtered.filter(artist => artist.tier === tier);
      }

      console.log(`🔍 Found ${filtered.length} artists for query: ${query}`);
      return filtered;
    } catch (error) {
      console.error('Failed to search artists:', error);
      return [];
    }
  }

  // DATA MANAGEMENT
  private async getFeaturedArtists(): Promise<FeaturedArtist[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY_ARTISTS);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to load featured artists:', error);
      return [];
    }
  }

  private async saveFeaturedArtists(artists: FeaturedArtist[]): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEY_ARTISTS, JSON.stringify(artists));
      console.log(`💾 Saved ${artists.length} featured artists`);
    } catch (error) {
      console.error('Failed to save featured artists:', error);
    }
  }

  private async initializeSampleData(): Promise<void> {
    const sampleArtists: FeaturedArtist[] = [
      // EMERGING ARTISTS
      {
        id: 'emerging_1',
        name: 'Luna Waves',
        username: '@lunawaves',
        bio: 'Indie pop artist creating dreamy soundscapes with electronic influences',
        genre: 'Indie Pop',
        location: 'Portland, OR',
        avatar_url: 'https://via.placeholder.com/80/4A90E2/FFFFFF?text=LW',
        tier: ArtistTier.EMERGING,
        fan_count: 847,
        total_streams: 12350,
        monthly_listeners: 2100,
        verification_status: 'pending',
        social_growth_rate: 45.2,
        engagement_score: 78,
        trending_score: 85,
        featured_since: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        boost_level: 'spotlight',
        has_tokenized_content: false,
        weekly_streams: 1850,
        track_count: 8,
        collaboration_count: 2,
        latest_release_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'emerging_2',
        name: 'Neon Skyline',
        username: '@neonskyline',
        bio: 'Synthwave producer bringing 80s vibes to modern audiences',
        genre: 'Synthwave',
        location: 'Los Angeles, CA',
        avatar_url: 'https://via.placeholder.com/80/E24A90/FFFFFF?text=NS',
        tier: ArtistTier.EMERGING,
        fan_count: 623,
        total_streams: 8900,
        monthly_listeners: 1450,
        verification_status: 'unverified',
        social_growth_rate: 67.8,
        engagement_score: 82,
        trending_score: 92,
        featured_since: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        boost_level: 'premium',
        has_tokenized_content: true,
        token_symbol: 'NEON',
        token_price: 0.25,
        token_holder_count: 45,
        content_nfts: [
          {
            id: 'nft_neon_1',
            title: 'Midnight Drive (Exclusive Mix)',
            type: TokenizedContentType.EXCLUSIVE,
            description: 'Extended 8-minute version with bonus synth layers',
            price: 0.5,
            currency: 'BEZY',
            thumbnail_url: 'https://via.placeholder.com/140/9B4A90/FFFFFF?text=NFT',
            token_id: 'neon_001',
            owner_count: 23,
            max_supply: 100,
            royalty_percentage: 10,
            created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            is_exclusive: true,
            unlock_conditions: {
              min_fan_tier: 'silver',
              min_tokens_held: 10
            }
          }
        ],
        weekly_streams: 1200,
        track_count: 6,
        collaboration_count: 1,
        latest_release_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      },

      // ESTABLISHED ARTISTS
      {
        id: 'established_1',
        name: 'Maya Rivers',
        username: '@mayarivers',
        bio: 'Grammy-nominated R&B artist exploring Web3 music distribution',
        genre: 'R&B',
        location: 'Atlanta, GA',
        avatar_url: 'https://via.placeholder.com/80/50E3C2/FFFFFF?text=MR',
        tier: ArtistTier.ESTABLISHED,
        fan_count: 2850,
        total_streams: 450000,
        monthly_listeners: 85000,
        verification_status: 'verified',
        social_growth_rate: 23.5,
        engagement_score: 94,
        trending_score: 88,
        featured_since: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
        boost_level: 'spotlight',
        has_tokenized_content: true,
        token_symbol: 'MAYA',
        token_price: 2.5,
        token_holder_count: 312,
        content_nfts: [
          {
            id: 'nft_maya_1',
            title: 'Soulful Nights (Live Session)',
            type: TokenizedContentType.LIVE_PERFORMANCE,
            description: 'Intimate acoustic performance recorded in Nashville',
            price: 3.0,
            currency: 'BEZY',
            thumbnail_url: 'https://via.placeholder.com/140/50C2E3/FFFFFF?text=LIVE',
            token_id: 'maya_001',
            owner_count: 156,
            max_supply: 500,
            royalty_percentage: 15,
            created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            is_exclusive: true,
            unlock_conditions: {
              min_fan_tier: 'gold'
            }
          },
          {
            id: 'nft_maya_2',
            title: 'Behind the Magic (Documentary)',
            type: TokenizedContentType.BEHIND_THE_SCENES,
            description: '30-minute documentary about the creative process',
            price: 1.5,
            currency: 'BEZY',
            thumbnail_url: 'https://via.placeholder.com/140/E350C2/FFFFFF?text=DOC',
            token_id: 'maya_002',
            owner_count: 89,
            royalty_percentage: 12,
            created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            is_exclusive: false
          }
        ],
        weekly_streams: 12000,
        track_count: 24,
        collaboration_count: 8,
        latest_release_date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];

    const samplePlaylists: FeaturedPlaylist[] = [
      {
        id: 'playlist_1',
        title: 'Rising Stars 2024',
        description: 'Handpicked emerging artists making waves this year',
        cover_url: 'https://example.com/rising-stars.jpg',
        curator: 'editorial',
        track_count: 25,
        total_duration: 5400, // 90 minutes
        featured_artists: ['emerging_1', 'emerging_2'],
        tags: ['emerging', 'indie', 'electronic'],
        created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      }
    ];

    await this.saveFeaturedArtists(sampleArtists);
    await AsyncStorage.setItem(this.STORAGE_KEY_PLAYLISTS, JSON.stringify(samplePlaylists));

    console.log('🎯 Initialized sample featured artists data');
  }
}

export const featuredArtistsService = new FeaturedArtistsService();