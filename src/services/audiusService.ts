/**
 * Audius API Service
 * Fetches real music tracks from the Audius decentralized music platform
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
   * Get trending tracks from Audius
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
      console.log(`✅ Audius: Retrieved ${data.data.length} trending tracks`);
      return data.data || [];
    } catch (error) {
      console.error('❌ Audius: Error fetching trending tracks:', error);
      return [];
    }
  }

  /**
   * Search tracks by genre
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
        allTracks.push(...(data.data || []));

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
   * Get underground trending tracks (emerging artists)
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
      console.log(`✅ Audius: Retrieved ${data.data.length} underground trending tracks`);
      return data.data || [];
    } catch (error) {
      console.error('❌ Audius: Error fetching underground trending tracks:', error);
      return [];
    }
  }

  /**
   * Get a specific track by ID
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
      console.log(`✅ Audius: Retrieved track "${data.data.title}"`);
      return data.data || null;
    } catch (error) {
      console.error(`❌ Audius: Error fetching track ${trackId}:`, error);
      return null;
    }
  }

  /**
   * Get stream URL for a track
   */
  getStreamUrl(trackId: string): string {
    // Audius provides stream URLs via this endpoint pattern
    return `${AUDIUS_API_BASE}/tracks/${trackId}/stream?app_name=${APP_NAME}`;
  }

  /**
   * Get the best available audio URL from a track
   * Priority: preview_url (direct MP3) > stream_url > constructed endpoint
   */
  private getBestAudioUrl(audiusTrack: AudiusTrack): string {
    // Priority 1: preview_url - direct MP3 from Audius, usually 30 seconds
    if (audiusTrack.preview_url) {
      console.log(`🎵 Using preview URL for "${audiusTrack.title}"`);
      return audiusTrack.preview_url;
    }

    // Priority 2: stream_url - full track stream if available from API
    if (audiusTrack.stream_url) {
      console.log(`🎵 Using stream URL for "${audiusTrack.title}"`);
      return audiusTrack.stream_url;
    }

    // Priority 3: Construct stream endpoint (fallback)
    console.log(`⚠️ Constructing stream endpoint for "${audiusTrack.title}"`);
    return this.getStreamUrl(audiusTrack.id);
  }

  /**
   * Convert Audius track to app format
   */
  convertToAppTrack(audiusTrack: AudiusTrack) {
    const durationSeconds = Math.floor(audiusTrack.duration / 1000);
    const minutes = Math.floor(durationSeconds / 60);
    const seconds = durationSeconds % 60;
    const durationFormatted = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    // Get the best available audio URL
    const audioUrl = this.getBestAudioUrl(audiusTrack);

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
      audioUrl: audioUrl, // Now uses best available URL
      preview: audioUrl,
    };
  }
}

export const audiusService = new AudiusService();
export type { AudiusTrack };
