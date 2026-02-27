/**
 * Hook for Audius playlist integration
 */

import { useState, useCallback, useEffect } from 'react';

export interface PlaylistTrack {
  id: string;
  title: string;
  artist: string;
  duration: number;
}

export interface PlaylistMetadata {
  id: string;
  name: string;
  description: string;
  creator: string;
  creatorId: string;
  trackCount: number;
  coverUrl?: string;
  url: string;
}

export const useAudiusPlaylist = (playlistId: string) => {
  const [playlist, setPlaylist] = useState<PlaylistMetadata | null>(null);
  const [tracks, setTracks] = useState<PlaylistTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPlaylist = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `https://api.audius.co/v1/playlists/${playlistId}`
      );

      if (!response.ok) throw new Error('Failed to fetch playlist');

      const data = await response.json();
      const playlistData = data.data;

      const playlistMeta: PlaylistMetadata = {
        id: playlistData.id,
        name: playlistData.name,
        description: playlistData.description,
        creator: playlistData.user.handle,
        creatorId: playlistData.user.id,
        trackCount: playlistData.track_count,
        coverUrl: playlistData.artwork?.['480x480'] || playlistData.artwork?.['1000x1000'],
        url: `https://audius.co/${playlistData.user.handle}/playlist/${playlistData.id}`,
      };

      const playlistTracks: PlaylistTrack[] = (playlistData.playlist_contents || []).map(
        (item: any) => ({
          id: item.track.id,
          title: item.track.title,
          artist: item.track.user?.handle || 'Unknown',
          duration: item.track.duration || 0,
        })
      );

      setPlaylist(playlistMeta);
      setTracks(playlistTracks);

      console.log(`✅ Loaded playlist: ${playlistMeta.name}`);
      return { playlist: playlistMeta, tracks: playlistTracks };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      console.error('❌ Error loading playlist:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [playlistId]);

  useEffect(() => {
    fetchPlaylist();
  }, [fetchPlaylist]);

  const openOnAudius = useCallback(() => {
    if (playlist) {
      const url = playlist.url;
      console.log(`🎵 Opening Audius: ${url}`);
      // In a real app, you'd use Linking.openURL(url)
    }
  }, [playlist]);

  const getTrackCount = useCallback(() => {
    return tracks.length;
  }, [tracks]);

  const getTotalDuration = useCallback(() => {
    return tracks.reduce((total, track) => total + track.duration, 0);
  }, [tracks]);

  return {
    playlist,
    tracks,
    loading,
    error,
    fetchPlaylist,
    openOnAudius,
    getTrackCount,
    getTotalDuration,
  };
};
