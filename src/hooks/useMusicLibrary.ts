import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabaseService';
import { useCurrentUser } from './useApi';
import * as FileSystem from 'expo-file-system';

export interface UserTrack {
  id: string;
  user_id: string;
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  duration_seconds: number;
  filename: string;
  file_uri: string;
  file_size_bytes: number;
  mime_type?: string;
  imported_at: string;
  created_at: string;
  updated_at: string;
  play_count: number;
  last_played_at?: string;
  is_favorite: boolean;
}

interface UseMusicLibraryResult {
  tracks: UserTrack[];
  loading: boolean;
  error: string | null;
  refreshTracks: () => Promise<void>;
  getTracksByGenre: (genre: string) => UserTrack[];
  getFavoriteTracks: () => UserTrack[];
  getRecentTracks: (limit?: number) => UserTrack[];
  updateTrackPlayCount: (trackId: string) => Promise<void>;
  toggleFavorite: (trackId: string) => Promise<void>;
  deleteTrack: (trackId: string) => Promise<boolean>;
  updateTrackMetadata: (trackId: string, metadata: Partial<UserTrack>) => Promise<boolean>;
  getTotalLibraryStats: () => {
    totalTracks: number;
    totalDuration: number;
    totalSize: number;
    genres: string[];
    artists: string[];
  };
}

export const useMusicLibrary = (): UseMusicLibraryResult => {
  const { user } = useCurrentUser();
  const [tracks, setTracks] = useState<UserTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTracks = useCallback(async () => {
    if (!user?.id) {
      setTracks([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('user_tracks')
        .select('*')
        .eq('user_id', user.id)
        .order('imported_at', { ascending: false });

      if (fetchError) {
        console.error('Error fetching tracks:', fetchError);
        setError('Failed to load music library');
        return;
      }

      // Verify that files still exist on device
      const validTracks: UserTrack[] = [];
      for (const track of data || []) {
        try {
          const fileInfo = await FileSystem.getInfoAsync(track.file_uri);
          if (fileInfo.exists) {
            validTracks.push(track);
          } else {
            // File no longer exists, could remove from DB or mark as missing
            console.warn(`Track file missing: ${track.filename}`);
          }
        } catch (fileError) {
          console.warn(`Error checking file: ${track.filename}`, fileError);
          // Keep track in list but user will get error when trying to play
          validTracks.push(track);
        }
      }

      setTracks(validTracks);
    } catch (err) {
      console.error('Error in fetchTracks:', err);
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const refreshTracks = useCallback(async () => {
    await fetchTracks();
  }, [fetchTracks]);

  const getTracksByGenre = useCallback((genre: string): UserTrack[] => {
    return tracks.filter(track =>
      track.genre?.toLowerCase() === genre.toLowerCase()
    );
  }, [tracks]);

  const getFavoriteTracks = useCallback((): UserTrack[] => {
    return tracks.filter(track => track.is_favorite);
  }, [tracks]);

  const getRecentTracks = useCallback((limit: number = 10): UserTrack[] => {
    return tracks
      .filter(track => track.last_played_at)
      .sort((a, b) =>
        new Date(b.last_played_at!).getTime() - new Date(a.last_played_at!).getTime()
      )
      .slice(0, limit);
  }, [tracks]);

  const updateTrackPlayCount = useCallback(async (trackId: string): Promise<void> => {
    try {
      const track = tracks.find(t => t.id === trackId);
      if (!track) return;

      const { error } = await supabase
        .from('user_tracks')
        .update({
          play_count: track.play_count + 1,
          last_played_at: new Date().toISOString(),
        })
        .eq('id', trackId);

      if (error) {
        console.error('Error updating play count:', error);
        return;
      }

      // Update local state
      setTracks(prev => prev.map(t =>
        t.id === trackId
          ? {
              ...t,
              play_count: t.play_count + 1,
              last_played_at: new Date().toISOString()
            }
          : t
      ));
    } catch (err) {
      console.error('Error updating track play count:', err);
    }
  }, [tracks]);

  const toggleFavorite = useCallback(async (trackId: string): Promise<void> => {
    try {
      const track = tracks.find(t => t.id === trackId);
      if (!track) return;

      const newFavoriteStatus = !track.is_favorite;

      const { error } = await supabase
        .from('user_tracks')
        .update({ is_favorite: newFavoriteStatus })
        .eq('id', trackId);

      if (error) {
        console.error('Error toggling favorite:', error);
        return;
      }

      // Update local state
      setTracks(prev => prev.map(t =>
        t.id === trackId ? { ...t, is_favorite: newFavoriteStatus } : t
      ));
    } catch (err) {
      console.error('Error toggling favorite:', err);
    }
  }, [tracks]);

  const deleteTrack = useCallback(async (trackId: string): Promise<boolean> => {
    try {
      const track = tracks.find(t => t.id === trackId);
      if (!track) return false;

      // Delete from database
      const { error } = await supabase
        .from('user_tracks')
        .delete()
        .eq('id', trackId);

      if (error) {
        console.error('Error deleting track from database:', error);
        return false;
      }

      // Delete file from device
      try {
        const fileInfo = await FileSystem.getInfoAsync(track.file_uri);
        if (fileInfo.exists) {
          await FileSystem.deleteAsync(track.file_uri);
        }
      } catch (fileError) {
        console.warn('Could not delete file:', fileError);
        // Continue even if file deletion fails
      }

      // Update local state
      setTracks(prev => prev.filter(t => t.id !== trackId));
      return true;
    } catch (err) {
      console.error('Error deleting track:', err);
      return false;
    }
  }, [tracks]);

  const updateTrackMetadata = useCallback(async (
    trackId: string,
    metadata: Partial<UserTrack>
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('user_tracks')
        .update(metadata)
        .eq('id', trackId);

      if (error) {
        console.error('Error updating track metadata:', error);
        return false;
      }

      // Update local state
      setTracks(prev => prev.map(t =>
        t.id === trackId ? { ...t, ...metadata } : t
      ));
      return true;
    } catch (err) {
      console.error('Error updating track metadata:', err);
      return false;
    }
  }, []);

  const getTotalLibraryStats = useCallback(() => {
    const totalTracks = tracks.length;
    const totalDuration = tracks.reduce((sum, track) => sum + track.duration_seconds, 0);
    const totalSize = tracks.reduce((sum, track) => sum + track.file_size_bytes, 0);

    const genres = Array.from(new Set(
      tracks
        .map(track => track.genre)
        .filter(Boolean)
        .map(genre => genre!)
    )).sort();

    const artists = Array.from(new Set(
      tracks
        .map(track => track.artist)
        .filter(Boolean)
    )).sort();

    return {
      totalTracks,
      totalDuration,
      totalSize,
      genres,
      artists,
    };
  }, [tracks]);

  // Fetch tracks when user changes or on mount
  useEffect(() => {
    fetchTracks();
  }, [fetchTracks]);

  // Set up real-time subscription for track changes
  useEffect(() => {
    if (!user?.id) return;

    const subscription = supabase
      .channel('user_tracks_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_tracks',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          console.log('Track database change detected:', payload);
          // Refresh tracks when changes occur
          refreshTracks();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [user?.id, refreshTracks]);

  return {
    tracks,
    loading,
    error,
    refreshTracks,
    getTracksByGenre,
    getFavoriteTracks,
    getRecentTracks,
    updateTrackPlayCount,
    toggleFavorite,
    deleteTrack,
    updateTrackMetadata,
    getTotalLibraryStats,
  };
};