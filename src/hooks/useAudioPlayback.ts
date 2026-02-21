/**
 * Audio Playback Hook
 * Manages audio playback state and UI updates
 */

import { useEffect, useState, useCallback } from 'react';
import { audioService, AudioTrack, PlaybackStatus } from '../services/audioService';

export interface AudioPlaybackState {
  isLoaded: boolean;
  isPlaying: boolean;
  isBuffering: boolean;
  durationMillis?: number;
  positionMillis?: number;
  error?: string;
  currentTrackId?: string;
}

export const useAudioPlayback = () => {
  const [status, setStatus] = useState<AudioPlaybackState>({
    isLoaded: false,
    isPlaying: false,
    isBuffering: false,
  });

  // Subscribe to audio service status updates
  useEffect(() => {
    const unsubscribe = audioService.onStatusUpdate((newStatus: PlaybackStatus) => {
      setStatus(prev => ({
        ...prev,
        ...newStatus,
        currentTrackId: audioService.getCurrentTrack()?.id,
      }));
    });

    return () => unsubscribe();
  }, []);

  /**
   * Play a track with audio URL
   */
  const playTrack = useCallback(async (track: AudioTrack) => {
    const success = await audioService.play(track);
    if (success) {
      setStatus(prev => ({
        ...prev,
        currentTrackId: track.id,
      }));
    }
    return success;
  }, []);

  /**
   * Pause current playback
   */
  const pausePlayback = useCallback(async () => {
    return await audioService.pause();
  }, []);

  /**
   * Resume playback
   */
  const resumePlayback = useCallback(async () => {
    return await audioService.resume();
  }, []);

  /**
   * Stop and unload playback
   */
  const stopPlayback = useCallback(async () => {
    return await audioService.stop();
  }, []);

  /**
   * Toggle play/pause
   */
  const togglePlayback = useCallback(async () => {
    return await audioService.togglePlayPause();
  }, []);

  /**
   * Seek to position
   */
  const seek = useCallback(async (positionMillis: number) => {
    return await audioService.seek(positionMillis);
  }, []);

  /**
   * Format milliseconds to MM:SS format
   */
  const formatTime = useCallback((milliseconds?: number): string => {
    if (!milliseconds) return '0:00';
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, []);

  /**
   * Get progress percentage
   */
  const getProgress = useCallback((): number => {
    if (!status.durationMillis || !status.positionMillis) return 0;
    return (status.positionMillis / status.durationMillis) * 100;
  }, [status.durationMillis, status.positionMillis]);

  return {
    // Status
    status,
    isLoaded: status.isLoaded,
    isPlaying: status.isPlaying,
    isBuffering: status.isBuffering,
    currentDuration: status.durationMillis,
    currentPosition: status.positionMillis,
    error: status.error,

    // Controls
    playTrack,
    pausePlayback,
    resumePlayback,
    stopPlayback,
    togglePlayback,
    seek,

    // Utilities
    formatTime,
    getProgress,
  };
};
