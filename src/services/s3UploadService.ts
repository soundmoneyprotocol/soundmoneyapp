/**
 * AWS S3 Upload Service
 * Organizes uploads with proper path prefixes for different content types
 */

export interface S3UploadConfig {
  bucketName: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
}

// S3 Path Prefixes - Organized folder structure
export const S3_PATH_PREFIXES = {
  // User uploads
  USERS: 'users',
  USER_AVATARS: 'users/avatars',
  USER_COVERS: 'users/covers',

  // Music files
  MUSIC: 'music',
  UPLOADED_TRACKS: 'music/uploads',
  ARTIST_TRACKS: 'music/artists',
  PURCHASED_TRACKS: 'music/purchased',

  // Media content
  MEDIA: 'media',
  COVER_ART: 'media/covers',
  ALBUM_ART: 'media/albums',
  ARTIST_IMAGES: 'media/artists',

  // Artist related
  ARTISTS: 'artists',
  ARTIST_POOLS: 'artists/pools',
  ARTIST_ANALYTICS: 'artists/analytics',

  // Playlists
  PLAYLISTS: 'playlists',
  PLAYLIST_COVERS: 'playlists/covers',

  // Live events
  LIVE_EVENTS: 'events',
  LIVE_RECORDINGS: 'events/recordings',
  EVENT_THUMBNAILS: 'events/thumbnails',

  // Metadata
  METADATA: 'metadata',
  TRACK_METADATA: 'metadata/tracks',
  USER_DATA: 'metadata/users',

  // Temporary files
  TEMP: 'temp',
  UPLOADS_IN_PROGRESS: 'temp/uploads',
} as const;

class S3UploadService {
  private config: S3UploadConfig | null = null;

  /**
   * Initialize S3 service with credentials
   */
  initialize(config: S3UploadConfig): void {
    this.config = config;
    console.log(`✅ S3 Service initialized for bucket: ${config.bucketName} in region: ${config.region}`);
  }

  /**
   * Generate S3 URL for a file
   */
  generateS3Url(prefix: string, fileName: string): string {
    if (!this.config) {
      throw new Error('S3 service not initialized');
    }

    const bucketUrl = `https://${this.config.bucketName}.s3.${this.config.region}.amazonaws.com`;
    const filePath = `${prefix}/${fileName}`;
    return `${bucketUrl}/${filePath}`;
  }

  /**
   * Generate full S3 path for upload
   */
  generateS3Path(prefix: string, fileName: string): string {
    return `${prefix}/${fileName}`;
  }

  /**
   * Get S3 path for user avatar
   */
  getUserAvatarPath(userId: string, fileName: string): string {
    return this.generateS3Path(S3_PATH_PREFIXES.USER_AVATARS, `${userId}/${fileName}`);
  }

  /**
   * Get S3 path for user cover image
   */
  getUserCoverPath(userId: string, fileName: string): string {
    return this.generateS3Path(S3_PATH_PREFIXES.USER_COVERS, `${userId}/${fileName}`);
  }

  /**
   * Get S3 path for uploaded track
   */
  getTrackUploadPath(userId: string, trackId: string, fileName: string): string {
    return this.generateS3Path(S3_PATH_PREFIXES.UPLOADED_TRACKS, `${userId}/${trackId}/${fileName}`);
  }

  /**
   * Get S3 path for cover art
   */
  getCoverArtPath(trackId: string, fileName: string): string {
    return this.generateS3Path(S3_PATH_PREFIXES.COVER_ART, `${trackId}/${fileName}`);
  }

  /**
   * Get S3 path for artist image
   */
  getArtistImagePath(artistId: string, fileName: string): string {
    return this.generateS3Path(S3_PATH_PREFIXES.ARTIST_IMAGES, `${artistId}/${fileName}`);
  }

  /**
   * Get S3 path for playlist cover
   */
  getPlaylistCoverPath(playlistId: string, fileName: string): string {
    return this.generateS3Path(S3_PATH_PREFIXES.PLAYLIST_COVERS, `${playlistId}/${fileName}`);
  }

  /**
   * Get S3 path for live event recording
   */
  getLiveRecordingPath(eventId: string, fileName: string): string {
    return this.generateS3Path(S3_PATH_PREFIXES.LIVE_RECORDINGS, `${eventId}/${fileName}`);
  }

  /**
   * Get S3 path for event thumbnail
   */
  getEventThumbnailPath(eventId: string, fileName: string): string {
    return this.generateS3Path(S3_PATH_PREFIXES.EVENT_THUMBNAILS, `${eventId}/${fileName}`);
  }

  /**
   * Get temporary upload path (for multi-part uploads)
   */
  getTempUploadPath(sessionId: string, fileName: string): string {
    return this.generateS3Path(S3_PATH_PREFIXES.UPLOADS_IN_PROGRESS, `${sessionId}/${fileName}`);
  }

  /**
   * Generate timestamped filename to avoid collisions
   */
  generateFileName(originalName: string): string {
    const timestamp = Date.now();
    const ext = originalName.split('.').pop() || '';
    const baseName = originalName.replace(/\.[^/.]+$/, '');
    return `${baseName}-${timestamp}.${ext}`;
  }

  /**
   * Validate file size (in MB)
   */
  validateFileSize(fileSizeInBytes: number, maxSizeInMB: number = 500): boolean {
    const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
    return fileSizeInBytes <= maxSizeInBytes;
  }

  /**
   * Validate file type
   */
  validateFileType(fileName: string, allowedTypes: string[]): boolean {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    return allowedTypes.includes(ext);
  }

  /**
   * Get S3 config
   */
  getConfig(): S3UploadConfig | null {
    return this.config;
  }

  /**
   * Get all available path prefixes
   */
  getPathPrefixes() {
    return S3_PATH_PREFIXES;
  }
}

export const s3UploadService = new S3UploadService();
