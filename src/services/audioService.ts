/**
 * Audio Playback Service
 * Handles playback of music tracks and live events
 * Uses expo-av for cross-platform audio support
 */

import { Audio } from 'expo-av';
import { AVPlaybackStatus } from 'expo-av';

export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  duration?: number;
  url: string;
}

export interface PlaybackStatus {
  isLoaded: boolean;
  isPlaying: boolean;
  isBuffering: boolean;
  durationMillis?: number;
  positionMillis?: number;
  error?: string;
}

class AudioService {
  private sound: Audio.Sound | null = null;
  private statusCallbacks: ((status: PlaybackStatus) => void)[] = [];
  private currentTrack: AudioTrack | null = null;
  private audioModeInitialized = false;

  constructor() {
    this.initializeAudioMode();
  }

  private async initializeAudioMode() {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        staysActiveInBackground: true,
      });
      this.audioModeInitialized = true;
      console.log('✅ Audio mode initialized');
    } catch (error) {
      console.error('❌ Failed to initialize audio mode:', error);
    }
  }

  /**
   * Subscribe to playback status updates
   */
  onStatusUpdate(callback: (status: PlaybackStatus) => void) {
    this.statusCallbacks.push(callback);
    return () => {
      this.statusCallbacks = this.statusCallbacks.filter(cb => cb !== callback);
    };
  }

  /**
   * Emit status update to all subscribers
   */
  private emitStatus(status: PlaybackStatus) {
    this.statusCallbacks.forEach(callback => callback(status));
  }

  /**
   * Load and play a track
   */
  async play(track: AudioTrack): Promise<boolean> {
    try {
      // Stop and unload previous sound if exists
      if (this.sound) {
        try {
          await this.sound.unloadAsync();
        } catch (e) {
          // Already unloaded or error
        }
        this.sound = null;
      }

      this.currentTrack = track;

      console.log(`🎵 Loading track: ${track.title}`);
      this.emitStatus({
        isLoaded: false,
        isPlaying: false,
        isBuffering: true,
      });

      // Create and load sound
      const sound = new Audio.Sound();

      // Set up status listener
      sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
        if (status.isLoaded) {
          this.emitStatus({
            isLoaded: true,
            isPlaying: status.isPlaying,
            isBuffering: false,
            durationMillis: status.durationMillis,
            positionMillis: status.positionMillis,
          });
        } else if (status.error) {
          this.emitStatus({
            isLoaded: false,
            isPlaying: false,
            isBuffering: false,
            error: status.error,
          });
        }
      });

      // Load the audio file
      await sound.loadAsync({ uri: track.url });
      this.sound = sound;

      console.log(`✅ Track loaded: ${track.title}`);

      // Play immediately
      await sound.playAsync();
      this.emitStatus({
        isLoaded: true,
        isPlaying: true,
        isBuffering: false,
        durationMillis: sound.getStatus().isLoaded ? sound.getStatus().durationMillis : undefined,
        positionMillis: 0,
      });

      return true;
    } catch (error) {
      console.error('❌ Failed to play track:', error);
      this.emitStatus({
        isLoaded: false,
        isPlaying: false,
        isBuffering: false,
        error: String(error),
      });
      return false;
    }
  }

  /**
   * Pause current playback
   */
  async pause(): Promise<boolean> {
    try {
      if (!this.sound) return false;

      const status = await this.sound.getStatusAsync();
      if (status.isLoaded && status.isPlaying) {
        await this.sound.pauseAsync();
        this.emitStatus({
          isLoaded: true,
          isPlaying: false,
          isBuffering: false,
          durationMillis: status.durationMillis,
          positionMillis: status.positionMillis,
        });
        console.log('⏸️  Paused');
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Failed to pause:', error);
      return false;
    }
  }

  /**
   * Resume playback
   */
  async resume(): Promise<boolean> {
    try {
      if (!this.sound) return false;

      const status = await this.sound.getStatusAsync();
      if (status.isLoaded && !status.isPlaying) {
        await this.sound.playAsync();
        this.emitStatus({
          isLoaded: true,
          isPlaying: true,
          isBuffering: false,
          durationMillis: status.durationMillis,
          positionMillis: status.positionMillis,
        });
        console.log('▶️  Resumed');
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Failed to resume:', error);
      return false;
    }
  }

  /**
   * Stop and unload current playback
   */
  async stop(): Promise<boolean> {
    try {
      if (!this.sound) return false;

      const status = await this.sound.getStatusAsync();
      if (status.isLoaded) {
        await this.sound.stopAsync();
        await this.sound.unloadAsync();
      }

      this.sound = null;
      this.currentTrack = null;

      this.emitStatus({
        isLoaded: false,
        isPlaying: false,
        isBuffering: false,
        durationMillis: 0,
        positionMillis: 0,
      });

      console.log('⏹️  Stopped');
      return true;
    } catch (error) {
      console.error('❌ Failed to stop:', error);
      return false;
    }
  }

  /**
   * Seek to a specific position
   */
  async seek(positionMillis: number): Promise<boolean> {
    try {
      if (!this.sound) return false;

      const status = await this.sound.getStatusAsync();
      if (status.isLoaded) {
        await this.sound.setPositionAsync(positionMillis);
        this.emitStatus({
          isLoaded: true,
          isPlaying: status.isPlaying,
          isBuffering: false,
          durationMillis: status.durationMillis,
          positionMillis: positionMillis,
        });
        console.log(`⏩ Seeked to ${positionMillis}ms`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Failed to seek:', error);
      return false;
    }
  }

  /**
   * Toggle play/pause
   */
  async togglePlayPause(): Promise<boolean> {
    try {
      if (!this.sound) return false;

      const status = await this.sound.getStatusAsync();
      if (status.isLoaded) {
        if (status.isPlaying) {
          return await this.pause();
        } else {
          return await this.resume();
        }
      }
      return false;
    } catch (error) {
      console.error('❌ Failed to toggle play/pause:', error);
      return false;
    }
  }

  /**
   * Get current playback status
   */
  async getStatus(): Promise<PlaybackStatus> {
    try {
      if (!this.sound) {
        return {
          isLoaded: false,
          isPlaying: false,
          isBuffering: false,
        };
      }

      const status = await this.sound.getStatusAsync();
      if (status.isLoaded) {
        return {
          isLoaded: true,
          isPlaying: status.isPlaying,
          isBuffering: false,
          durationMillis: status.durationMillis,
          positionMillis: status.positionMillis,
        };
      }

      return {
        isLoaded: false,
        isPlaying: false,
        isBuffering: false,
      };
    } catch (error) {
      console.error('❌ Failed to get status:', error);
      return {
        isLoaded: false,
        isPlaying: false,
        isBuffering: false,
        error: String(error),
      };
    }
  }

  /**
   * Get current track
   */
  getCurrentTrack(): AudioTrack | null {
    return this.currentTrack;
  }

  /**
   * Check if a track is currently playing
   */
  isPlaying(trackId: string): boolean {
    return this.currentTrack?.id === trackId && this.sound !== null;
  }

  /**
   * Clean up resources
   */
  async cleanup() {
    try {
      await this.stop();
      console.log('🧹 Audio service cleaned up');
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }
}

export const audioService = new AudioService();
