/**
 * Arweave Storage Service
 * Permanent, immutable storage for music, metadata, and app data
 * Platform: https://www.arweave.org
 */

export interface ArweaveStorageConfig {
  appName: string;
  appVersion: string;
  walletAddress: string;
  network: 'mainnet' | 'testnet';
  rpc?: string;
}

// Arweave Path Prefixes - Organized folder structure for permanent storage
export const ARWEAVE_PATH_PREFIXES = {
  // Music Content - Permanent storage
  MUSIC: 'music',
  TRACKS: 'music/tracks',
  TRACK_METADATA: 'music/metadata',
  COVER_ART: 'music/covers',
  ALBUM_ART: 'music/albums',
  ARTIST_IMAGES: 'music/artists',
  PLAYLISTS: 'music/playlists',

  // User Data - Immutable profiles and history
  USERS: 'users',
  USER_PROFILES: 'users/profiles',
  USER_IDENTITIES: 'users/identities',
  USER_ACTIVITY_LOG: 'users/activity',
  USER_PREFERENCES: 'users/preferences',
  USER_LISTENING_HISTORY: 'users/listening-history',
  USER_EARNINGS_HISTORY: 'users/earnings',

  // Artist Data - Permanent artist records
  ARTISTS: 'artists',
  ARTIST_PROFILES: 'artists/profiles',
  ARTIST_DISCOGRAPHY: 'artists/discography',
  ARTIST_ANALYTICS: 'artists/analytics',
  ARTIST_CREDENTIALS: 'artists/credentials',
  ARTIST_REVENUE_RECORDS: 'artists/revenue',

  // Transaction & Payment Records
  TRANSACTIONS: 'transactions',
  PAYMENT_RECORDS: 'transactions/payments',
  STREAMING_RECORDS: 'transactions/streaming',
  TIPS_LEDGER: 'transactions/tips',
  PURCHASES_LEDGER: 'transactions/purchases',
  POOL_STAKES_LEDGER: 'transactions/stakes',
  TOKEN_TRANSFERS: 'transactions/tokens',

  // SmartWeave Contracts
  CONTRACTS: 'contracts',
  ARTIST_POOL_CONTRACTS: 'contracts/artist-pools',
  TOKEN_CONTRACTS: 'contracts/tokens',
  GOVERNANCE_CONTRACTS: 'contracts/governance',
  PAYMENT_CONTRACTS: 'contracts/payments',

  // Application Data
  APP: 'app',
  APP_CONFIG: 'app/config',
  APP_SCHEMA: 'app/schema',
  APP_SNAPSHOTS: 'app/snapshots',
  APP_STATE: 'app/state',

  // Permaweb - Fully decentralized app
  PERMAWEB: 'permaweb',
  PERMAWEB_APP: 'permaweb/app',
  PERMAWEB_ASSETS: 'permaweb/assets',
  PERMAWEB_PAGES: 'permaweb/pages',

  // Database - GraphQL queryable data
  DATABASE: 'database',
  TRACKS_DB: 'database/tracks',
  USERS_DB: 'database/users',
  ARTISTS_DB: 'database/artists',
  PLAYLISTS_DB: 'database/playlists',
  TRANSACTIONS_DB: 'database/transactions',

  // Archive & Backups
  ARCHIVE: 'archive',
  BACKUP_SNAPSHOTS: 'archive/snapshots',
  HISTORICAL_DATA: 'archive/history',
  MIGRATION_DATA: 'archive/migrations',

  // Metadata & Documentation
  METADATA: 'metadata',
  MANIFEST: 'metadata/manifest',
  LICENSE: 'metadata/license',
  DOCUMENTATION: 'metadata/documentation',
  CHANGELOG: 'metadata/changelog',

  // Temporary & Cache
  TEMP: 'temp',
  UPLOAD_STAGING: 'temp/staging',
} as const;

class ArweaveStorageService {
  private config: ArweaveStorageConfig | null = null;
  private baseUrl: string = 'https://arweave.net';

  /**
   * Initialize Arweave storage service with configuration
   */
  initialize(config: ArweaveStorageConfig): void {
    this.config = config;
    this.baseUrl = config.network === 'testnet'
      ? config.rpc || 'https://testnet.arweave.net'
      : 'https://arweave.net';
    console.log(
      `✅ Arweave Storage Service initialized for app: ${config.appName} v${config.appVersion}`
    );
  }

  /**
   * Generate Arweave storage path for a file
   */
  generateStoragePath(prefix: string, fileName: string): string {
    return `${prefix}/${fileName}`;
  }

  /**
   * Generate Arweave URL for viewing file
   */
  generateArweaveUrl(transactionId: string): string {
    return `${this.baseUrl}/${transactionId}`;
  }

  /**
   * Generate Arweave gateway URL for file access
   */
  generateGatewayUrl(transactionId: string): string {
    return `https://arweave.net/${transactionId}`;
  }

  /**
   * Get path for music track
   */
  getTrackPath(artistId: string, trackId: string, fileName: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.TRACKS,
      `${artistId}/${trackId}/${fileName}`
    );
  }

  /**
   * Get path for track metadata
   */
  getTrackMetadataPath(trackId: string, fileName: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.TRACK_METADATA,
      `${trackId}/${fileName}`
    );
  }

  /**
   * Get path for cover art
   */
  getCoverArtPath(trackId: string, fileName: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.COVER_ART,
      `${trackId}/${fileName}`
    );
  }

  /**
   * Get path for artist image
   */
  getArtistImagePath(artistId: string, fileName: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.ARTIST_IMAGES,
      `${artistId}/${fileName}`
    );
  }

  /**
   * Get path for user profile (immutable record)
   */
  getUserProfilePath(userId: string, fileName: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.USER_PROFILES,
      `${userId}/${fileName}`
    );
  }

  /**
   * Get path for user listening history (immutable log)
   */
  getUserListeningHistoryPath(userId: string, date: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.USER_LISTENING_HISTORY,
      `${userId}/${date}/history.json`
    );
  }

  /**
   * Get path for user earnings record (immutable proof)
   */
  getUserEarningsPath(userId: string, period: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.USER_EARNINGS_HISTORY,
      `${userId}/${period}/earnings.json`
    );
  }

  /**
   * Get path for artist profile
   */
  getArtistProfilePath(artistId: string, fileName: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.ARTIST_PROFILES,
      `${artistId}/${fileName}`
    );
  }

  /**
   * Get path for artist discography (complete immutable record)
   */
  getArtistDiscographyPath(artistId: string, fileName: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.ARTIST_DISCOGRAPHY,
      `${artistId}/${fileName}`
    );
  }

  /**
   * Get path for payment record (immutable ledger entry)
   */
  getPaymentRecordPath(transactionHash: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.PAYMENT_RECORDS,
      `${transactionHash}.json`
    );
  }

  /**
   * Get path for streaming record (immutable log)
   */
  getStreamingRecordPath(trackId: string, date: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.STREAMING_RECORDS,
      `${trackId}/${date}/streams.json`
    );
  }

  /**
   * Get path for tip ledger (immutable record)
   */
  getTipLedgerPath(tipperId: string, artistId: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.TIPS_LEDGER,
      `${tipperId}/${artistId}/tips.json`
    );
  }

  /**
   * Get path for purchase ledger (immutable proof of ownership)
   */
  getPurchaseLedgerPath(buyerId: string, trackId: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.PURCHASES_LEDGER,
      `${buyerId}/${trackId}/purchase.json`
    );
  }

  /**
   * Get path for token transfer record (immutable transaction)
   */
  getTokenTransferPath(fromAddress: string, toAddress: string, txHash: string): string {
    return this.generateStoragePath(
      ARWEAVE_PATH_PREFIXES.TOKEN_TRANSFERS,
      `${fromAddress}/${toAddress}/${txHash}.json`
    );
  }

  /**
   * Get path for SmartWeave contract source
   */
  getSmartWeavePath(contractType: string, contractId: string, fileName: string): string {
    const prefix =
      contractType === 'artist-pools'
        ? ARWEAVE_PATH_PREFIXES.ARTIST_POOL_CONTRACTS
        : contractType === 'governance'
          ? ARWEAVE_PATH_PREFIXES.GOVERNANCE_CONTRACTS
          : contractType === 'payments'
            ? ARWEAVE_PATH_PREFIXES.PAYMENT_CONTRACTS
            : ARWEAVE_PATH_PREFIXES.TOKEN_CONTRACTS;

    return this.generateStoragePath(prefix, `${contractId}/${fileName}`);
  }

  /**
   * Get path for GraphQL queryable database
   */
  getDatabasePath(dataType: string, id: string): string {
    const prefix =
      dataType === 'tracks'
        ? ARWEAVE_PATH_PREFIXES.TRACKS_DB
        : dataType === 'users'
          ? ARWEAVE_PATH_PREFIXES.USERS_DB
          : dataType === 'artists'
            ? ARWEAVE_PATH_PREFIXES.ARTISTS_DB
            : dataType === 'playlists'
              ? ARWEAVE_PATH_PREFIXES.PLAYLISTS_DB
              : ARWEAVE_PATH_PREFIXES.TRANSACTIONS_DB;

    return this.generateStoragePath(prefix, `${id}.json`);
  }

  /**
   * Get path for permaweb (fully decentralized web app)
   */
  getPermawebPath(type: 'app' | 'assets' | 'pages', fileName: string): string {
    const prefix =
      type === 'app'
        ? ARWEAVE_PATH_PREFIXES.PERMAWEB_APP
        : type === 'assets'
          ? ARWEAVE_PATH_PREFIXES.PERMAWEB_ASSETS
          : ARWEAVE_PATH_PREFIXES.PERMAWEB_PAGES;

    return this.generateStoragePath(prefix, fileName);
  }

  /**
   * Generate manifest for Arweave app
   */
  generateManifest(): object {
    if (!this.config) {
      throw new Error('Arweave service not initialized');
    }

    return {
      manifest: 'arweave/paths',
      version: '0.2.0',
      index: {
        path: 'index.html',
      },
      paths: {
        'api': {
          roles: ['api'],
        },
        'database': {
          roles: ['database'],
        },
        'tracks': {
          roles: ['music'],
        },
        'users': {
          roles: ['profiles'],
        },
      },
    };
  }

  /**
   * Generate SmartWeave contract init state
   */
  generateSmartWeavInitState(): object {
    if (!this.config) {
      throw new Error('Arweave service not initialized');
    }

    return {
      name: 'SoundMoney SmartWeave Contract',
      symbol: 'SMWE',
      owner: this.config.walletAddress,
      balances: {
        [this.config.walletAddress]: 1000000,
      },
      allowances: {},
      creator: this.config.walletAddress,
      version: '1.0.0',
    };
  }

  /**
   * Validate file size (in MB)
   */
  validateFileSize(fileSizeInBytes: number, maxSizeInMB: number = 500): boolean {
    const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
    return fileSizeInBytes <= maxSizeInBytes;
  }

  /**
   * Validate file type for storage
   */
  validateFileType(fileName: string, allowedTypes: string[]): boolean {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    return allowedTypes.includes(ext);
  }

  /**
   * Generate unique identifier for Arweave transaction
   */
  generateTransactionId(): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    return `${timestamp}-${random}`;
  }

  /**
   * Get Arweave service config
   */
  getConfig(): ArweaveStorageConfig | null {
    return this.config;
  }

  /**
   * Get all available path prefixes
   */
  getPathPrefixes() {
    return ARWEAVE_PATH_PREFIXES;
  }

  /**
   * Get Arweave network info
   */
  getNetworkInfo(): object {
    return {
      network: this.config?.network || 'mainnet',
      baseUrl: this.baseUrl,
      gateway: 'https://arweave.net',
      features: {
        permanentStorage: true,
        immutableRecords: true,
        smartContracts: true,
        graphql: true,
        permaweb: true,
      },
    };
  }
}

export const arweaveStorageService = new ArweaveStorageService();
