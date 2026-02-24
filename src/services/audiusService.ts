/**
 * Audius API Service
 * Fetches real music tracks from the Audius decentralized music platform
 * Documentation: https://docs.audius.org/developers/api
 */

interface AudiusTrack {
  id: string;
  title: string;
  duration: number; // in milliseconds
  genre: string;
  user: {
    id: string;
    name: string;
    handle: string;
    avatar_url?: string;
  };
  artwork: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
  play_count: number;
  favorite_count: number;
  description?: string;
  preview_url?: string;
  stream_url?: string;
}

interface ApiResponse<T> {
  data: T;
}

const AUDIUS_API_BASE = 'https://api.audius.co/v1';
const APP_NAME = 'soundmoneyapp';

// Genre mapping for Audius
const GENRE_MAPPING: Record<string, string[]> = {
  electronic: ['Electronic', 'House', 'Techno', 'Dubstep'],
  hiphop: ['Hip-Hop/Rap', 'Trap', 'Boom Bap'],
  rock: ['Rock', 'Alternative', 'Indie', 'Metal'],
  jazz: ['Jazz', 'Funk', 'Soul'],
  pop: ['Pop', 'Indie Pop', 'Synth Pop'],
};

class AudiusService {
  /**
   * Get trending tracks from Audius with stream URLs
   */
  async getTrendingTracks(limit = 20, offset = 0): Promise<AudiusTrack[]> {
    try {
      console.log('🎵 Audius: Fetching trending tracks...');
      const response = await fetch(
        `${AUDIUS_API_BASE}/tracks/trending?limit=${limit}&offset=${offset}&app_name=${APP_NAME}`
      );

      if (!response.ok) {
        throw new Error(`Audius API error: ${response.status}`);
      }

      const data: ApiResponse<AudiusTrack[]> = await response.json();

      // Enhance tracks with proper stream URLs
      const enhancedTracks = data.data.map(track => this.enrichTrackWithStreamUrl(track));

      console.log(`✅ Audius: Retrieved ${enhancedTracks.length} trending tracks`);
      return enhancedTracks || [];
    } catch (error) {
      console.error('❌ Audius: Error fetching trending tracks:', error);
      return [];
    }
  }

  /**
   * Search tracks by genre with stream URLs
   */
  async searchTracksByGenre(genre: string, limit = 20): Promise<AudiusTrack[]> {
    try {
      const genres = GENRE_MAPPING[genre] || [genre];
      const allTracks: AudiusTrack[] = [];

      // Search for each genre variant
      for (const genreQuery of genres) {
        console.log(`🎵 Audius: Searching for "${genreQuery}" tracks...`);
        const response = await fetch(
          `${AUDIUS_API_BASE}/tracks/search?query=${encodeURIComponent(genreQuery)}&limit=${limit}&app_name=${APP_NAME}`
        );

        if (!response.ok) {
          console.warn(`⚠️ Audius: Error searching genre ${genreQuery}`);
          continue;
        }

        const data: ApiResponse<AudiusTrack[]> = await response.json();
        const enhancedTracks = (data.data || []).map(track => this.enrichTrackWithStreamUrl(track));
        allTracks.push(...enhancedTracks);

        if (allTracks.length >= limit) {
          break;
        }
      }

      console.log(`✅ Audius: Retrieved ${allTracks.length} tracks for genre "${genre}"`);
      return allTracks.slice(0, limit);
    } catch (error) {
      console.error(`❌ Audius: Error searching genre "${genre}":`, error);
      return [];
    }
  }

  /**
   * Get underground trending tracks with stream URLs
   */
  async getUndergroundTrendingTracks(limit = 20, offset = 0): Promise<AudiusTrack[]> {
    try {
      console.log('🎵 Audius: Fetching underground trending tracks...');
      const response = await fetch(
        `${AUDIUS_API_BASE}/tracks/trending/underground?limit=${limit}&offset=${offset}&app_name=${APP_NAME}`
      );

      if (!response.ok) {
        throw new Error(`Audius API error: ${response.status}`);
      }

      const data: ApiResponse<AudiusTrack[]> = await response.json();
      const enhancedTracks = data.data.map(track => this.enrichTrackWithStreamUrl(track));

      console.log(`✅ Audius: Retrieved ${enhancedTracks.length} underground trending tracks`);
      return enhancedTracks || [];
    } catch (error) {
      console.error('❌ Audius: Error fetching underground trending tracks:', error);
      return [];
    }
  }

  /**
   * Get a specific track by ID with stream URL
   */
  async getTrackById(trackId: string): Promise<AudiusTrack | null> {
    try {
      console.log(`🎵 Audius: Fetching track ${trackId}...`);
      const response = await fetch(
        `${AUDIUS_API_BASE}/tracks/${trackId}?app_name=${APP_NAME}`
      );

      if (!response.ok) {
        throw new Error(`Audius API error: ${response.status}`);
      }

      const data: ApiResponse<AudiusTrack> = await response.json();
      const enrichedTrack = this.enrichTrackWithStreamUrl(data.data);

      console.log(`✅ Audius: Retrieved track "${enrichedTrack.title}"`);
      return enrichedTrack || null;
    } catch (error) {
      console.error(`❌ Audius: Error fetching track ${trackId}:`, error);
      return null;
    }
  }

  /**
   * Enrich track with proper stream URL
   * Audius API stream endpoint that works on mobile
   */
  private enrichTrackWithStreamUrl(track: AudiusTrack): AudiusTrack {
    // Construct a stream URL that works on mobile devices
    // The /stream endpoint on Audius API provides direct audio access
    const streamUrl = `${AUDIUS_API_BASE}/tracks/${track.id}/stream?app_name=${APP_NAME}`;

    return {
      ...track,
      stream_url: track.stream_url || streamUrl,
      preview_url: track.preview_url || streamUrl,
    };
  }

  /**
   * Get stream URL for a track
   */
  getStreamUrl(trackId: string): string {
    return `${AUDIUS_API_BASE}/tracks/${trackId}/stream?app_name=${APP_NAME}`;
  }

  /**
   * Convert Audius track to app format with working stream URL
   */
  convertToAppTrack(audiusTrack: AudiusTrack) {
    const durationSeconds = Math.floor(audiusTrack.duration / 1000);
    const minutes = Math.floor(durationSeconds / 60);
    const seconds = durationSeconds % 60;
    const durationFormatted = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    // Use stream_url or preview_url, both should be available now
    const audioUrl = audiusTrack.stream_url || audiusTrack.preview_url || this.getStreamUrl(audiusTrack.id);

    return {
      id: audiusTrack.id,
      title: audiusTrack.title,
      artist: audiusTrack.user.name,
      artistHandle: audiusTrack.user.handle,
      genre: audiusTrack.genre || 'Uncategorized',
      duration: durationFormatted,
      durationMs: audiusTrack.duration,
      streamPrice: '0.001', // 0.001 BZY per second
      coverArt: audiusTrack.artwork?.['480x480'] || '🎵',
      isPlaying: false,
      isImported: false,
      playCount: audiusTrack.play_count,
      favoriteCount: audiusTrack.favorite_count,
      description: audiusTrack.description,
      audiusId: audiusTrack.id,
      audioUrl: audioUrl,
      preview: audioUrl,
    };
  }
}

export const audiusService = new AudiusService();
export type { AudiusTrack };
