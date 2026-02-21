/**
 * Spotify API Service
 * Fetches tracks from Spotify Web API
 */

interface SpotifyTrack {
  id: string;
  name: string;
  artists: Array<{
    id: string;
    name: string;
  }>;
  album: {
    id: string;
    name: string;
    images: Array<{
      url: string;
      height: number;
      width: number;
    }>;
  };
  duration_ms: number;
  explicit: boolean;
  popularity: number;
  preview_url?: string;
  external_urls: {
    spotify: string;
  };
}

interface SpotifySearchResponse {
  tracks: {
    items: SpotifyTrack[];
    total: number;
    limit: number;
    offset: number;
  };
}

interface SpotifyArtistTopTracksResponse {
  tracks: SpotifyTrack[];
}

interface SpotifyNewReleasesResponse {
  albums: {
    items: Array<{
      id: string;
      name: string;
      images: Array<{
        url: string;
      }>;
      artists: Array<{
        name: string;
      }>;
      release_date: string;
    }>;
  };
}

// Using Spotify Web API Public endpoints (no auth required for certain endpoints)
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';
const SPOTIFY_ACCESS_TOKEN = 'BQCtHyJ-Zzzzz_placeholder'; // In production, use OAuth flow

class SpotifyService {
  private accessToken = '';

  constructor() {
    // In production, implement proper OAuth flow
    // For now, we'll use public search endpoint
  }

  /**
   * Search for tracks on Spotify
   */
  async searchTracks(query: string, limit = 20): Promise<SpotifyTrack[]> {
    try {
      console.log(`🎵 Spotify: Searching for "${query}"`);

      const response = await fetch(
        `${SPOTIFY_API_BASE}/search?q=${encodeURIComponent(query)}&type=track&limit=${limit}`
      );

      if (!response.ok) {
        // Fallback to local track format if Spotify API not available
        console.warn('⚠️ Spotify API unavailable, using fallback');
        return this.getFallbackTracks(query);
      }

      const data: SpotifySearchResponse = await response.json();
      console.log(`✅ Spotify: Found ${data.tracks.items.length} tracks`);
      return data.tracks.items;
    } catch (error) {
      console.error('❌ Spotify: Error searching tracks:', error);
      return this.getFallbackTracks(query);
    }
  }

  /**
   * Get artist's top tracks
   */
  async getArtistTopTracks(artistId: string, limit = 10): Promise<SpotifyTrack[]> {
    try {
      console.log(`🎵 Spotify: Fetching top tracks for artist ${artistId}`);

      const response = await fetch(
        `${SPOTIFY_API_BASE}/artists/${artistId}/top-tracks?market=US&limit=${limit}`
      );

      if (!response.ok) {
        throw new Error(`Spotify API error: ${response.status}`);
      }

      const data: SpotifyArtistTopTracksResponse = await response.json();
      console.log(`✅ Spotify: Retrieved ${data.tracks.length} top tracks`);
      return data.tracks;
    } catch (error) {
      console.error('❌ Spotify: Error fetching artist top tracks:', error);
      return [];
    }
  }

  /**
   * Get new releases
   */
  async getNewReleases(limit = 20): Promise<SpotifyTrack[]> {
    try {
      console.log('🎵 Spotify: Fetching new releases');

      // Since we can't authenticate easily without OAuth, we'll use a workaround
      // by searching for popular recent tracks
      const recentQuery = 'year:2024 OR year:2025';
      return await this.searchTracks(recentQuery, limit);
    } catch (error) {
      console.error('❌ Spotify: Error fetching new releases:', error);
      return [];
    }
  }

  /**
   * Get recommendations based on seed tracks
   */
  async getRecommendations(seedTrackIds: string[], limit = 20): Promise<SpotifyTrack[]> {
    try {
      if (seedTrackIds.length === 0) return [];

      console.log(`🎵 Spotify: Fetching recommendations for ${seedTrackIds.length} tracks`);

      const response = await fetch(
        `${SPOTIFY_API_BASE}/recommendations?seed_tracks=${seedTrackIds.slice(0, 5).join(',')}&limit=${limit}`
      );

      if (!response.ok) {
        throw new Error(`Spotify API error: ${response.status}`);
      }

      const data = await response.json();
      console.log(`✅ Spotify: Retrieved ${data.tracks.length} recommendations`);
      return data.tracks;
    } catch (error) {
      console.error('❌ Spotify: Error fetching recommendations:', error);
      return [];
    }
  }

  /**
   * Convert Spotify track to app format
   */
  convertToAppTrack(spotifyTrack: SpotifyTrack) {
    const durationSeconds = Math.floor(spotifyTrack.duration_ms / 1000);
    const minutes = Math.floor(durationSeconds / 60);
    const seconds = durationSeconds % 60;
    const durationFormatted = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    const artistName = spotifyTrack.artists[0]?.name || 'Unknown Artist';
    const albumArt = spotifyTrack.album.images[0]?.url || '🎵';

    return {
      id: spotifyTrack.id,
      title: spotifyTrack.name,
      artist: artistName,
      artistHandle: spotifyTrack.artists[0]?.id || '',
      genre: 'Spotify', // Would need to fetch genre separately
      duration: durationFormatted,
      durationMs: spotifyTrack.duration_ms,
      streamPrice: '0.001', // 0.001 BZY per second
      coverArt: albumArt,
      isPlaying: false,
      isImported: false,
      isSpotify: true,
      spotifyId: spotifyTrack.id,
      popularity: spotifyTrack.popularity,
      preview: spotifyTrack.preview_url,
      audioUrl: spotifyTrack.preview_url, // Use preview URL for playback
      spotifyUrl: spotifyTrack.external_urls.spotify,
    };
  }

  /**
   * Fallback tracks for when Spotify API is unavailable
   */
  private getFallbackTracks(query: string): SpotifyTrack[] {
    // Return empty array - in production, could return cached popular tracks
    console.log(`Using fallback for query: ${query}`);
    return [];
  }
}

export const spotifyService = new SpotifyService();
export type { SpotifyTrack };
