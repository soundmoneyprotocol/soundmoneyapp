/**
 * Solana Mobile Publishing Service
 * Organizes app publishing and distribution on Solana Mobile ecosystem
 * Platform: https://publish.solanamobile.com/dashboard
 */

export interface SolanaMobilePublishingConfig {
  appId: string;
  publisherName: string;
  appVersion: string;
  platform: 'android' | 'ios' | 'web';
}

// Solana Mobile Publishing Path Prefixes - Organized folder structure
export const SOLANA_MOBILE_PATH_PREFIXES = {
  // App Builds & Releases
  BUILDS: 'builds',
  ANDROID_BUILDS: 'builds/android',
  IOS_BUILDS: 'builds/ios',
  WEB_BUILDS: 'builds/web',
  RELEASES: 'releases',
  STABLE_RELEASES: 'releases/stable',
  BETA_RELEASES: 'releases/beta',
  ALPHA_RELEASES: 'releases/alpha',

  // App Metadata & Configuration
  METADATA: 'metadata',
  APP_MANIFEST: 'metadata/manifest',
  APP_ICONS: 'metadata/icons',
  APP_SCREENSHOTS: 'metadata/screenshots',
  APP_DESCRIPTIONS: 'metadata/descriptions',
  APP_PRIVACY_POLICY: 'metadata/privacy',
  APP_TERMS_SERVICE: 'metadata/terms',

  // Wallet Integration
  WALLET: 'wallet',
  WALLET_INTEGRATION: 'wallet/integration',
  WALLET_CONFIG: 'wallet/config',
  WALLET_TRANSACTIONS: 'wallet/transactions',
  SOL_TRANSACTIONS: 'wallet/transactions/sol',
  TOKEN_TRANSACTIONS: 'wallet/transactions/tokens',

  // Solana Network Integration
  SOLANA: 'solana',
  PROGRAM_DEPLOYMENTS: 'solana/programs',
  DEVNET_PROGRAMS: 'solana/programs/devnet',
  TESTNET_PROGRAMS: 'solana/programs/testnet',
  MAINNET_PROGRAMS: 'solana/programs/mainnet',
  RPC_CONFIG: 'solana/rpc',

  // Analytics & Monitoring
  ANALYTICS: 'analytics',
  INSTALL_METRICS: 'analytics/installs',
  USAGE_METRICS: 'analytics/usage',
  CRASH_REPORTS: 'analytics/crashes',
  PERFORMANCE_LOGS: 'analytics/performance',
  USER_ENGAGEMENT: 'analytics/engagement',

  // User Data & Profiles
  USERS: 'users',
  USER_PROFILES: 'users/profiles',
  USER_WALLETS: 'users/wallets',
  USER_PREFERENCES: 'users/preferences',
  USER_ACTIVITY: 'users/activity',

  // Music Content (SoundMoney specific)
  CONTENT: 'content',
  MUSIC_TRACKS: 'content/tracks',
  COVER_ART: 'content/covers',
  METADATA_TRACKS: 'content/metadata',
  STREAMING_CONFIG: 'content/streaming',

  // Payments & Monetization
  PAYMENTS: 'payments',
  PAYMENT_RECEIPTS: 'payments/receipts',
  TRANSACTION_LOGS: 'payments/transactions',
  REVENUE_REPORTS: 'payments/revenue',
  WALLET_PAYOUTS: 'payments/payouts',
  BZY_TOKEN_TRANSFERS: 'payments/bzy',

  // Developer Tools & SDKs
  DEVELOPER: 'developer',
  SDK_RELEASES: 'developer/sdk',
  API_DOCS: 'developer/docs',
  SAMPLE_APPS: 'developer/samples',
  DEBUG_LOGS: 'developer/debug',

  // Distribution & App Store
  DISTRIBUTION: 'distribution',
  PLAYSTORE: 'distribution/playstore',
  APPSTORE: 'distribution/appstore',
  SAGA_STORE: 'distribution/saga-store',
  TESTFLIGHT: 'distribution/testflight',

  // Temporary & Cache
  TEMP: 'temp',
  BUILD_CACHE: 'temp/cache',
  UPLOAD_STAGING: 'temp/staging',
  LOGS: 'temp/logs',
} as const;

class SolanaMobilePublishingService {
  private config: SolanaMobilePublishingConfig | null = null;

  /**
   * Initialize Solana Mobile publishing service with app configuration
   */
  initialize(config: SolanaMobilePublishingConfig): void {
    this.config = config;
    console.log(
      `✅ Solana Mobile Publishing Service initialized for app: ${config.appId} v${config.appVersion}`
    );
  }

  /**
   * Generate publishing path for a file
   */
  generatePublishingPath(prefix: string, fileName: string): string {
    return `${prefix}/${fileName}`;
  }

  /**
   * Get path for Android build
   */
  getAndroidBuildPath(version: string, fileName: string): string {
    return this.generatePublishingPath(
      SOLANA_MOBILE_PATH_PREFIXES.ANDROID_BUILDS,
      `v${version}/${fileName}`
    );
  }

  /**
   * Get path for iOS build
   */
  getIOSBuildPath(version: string, fileName: string): string {
    return this.generatePublishingPath(
      SOLANA_MOBILE_PATH_PREFIXES.IOS_BUILDS,
      `v${version}/${fileName}`
    );
  }

  /**
   * Get path for web build
   */
  getWebBuildPath(version: string, fileName: string): string {
    return this.generatePublishingPath(
      SOLANA_MOBILE_PATH_PREFIXES.WEB_BUILDS,
      `v${version}/${fileName}`
    );
  }

  /**
   * Get path for app release
   */
  getReleasePath(releaseType: 'stable' | 'beta' | 'alpha', version: string, fileName: string): string {
    const prefix =
      releaseType === 'stable'
        ? SOLANA_MOBILE_PATH_PREFIXES.STABLE_RELEASES
        : releaseType === 'beta'
          ? SOLANA_MOBILE_PATH_PREFIXES.BETA_RELEASES
          : SOLANA_MOBILE_PATH_PREFIXES.ALPHA_RELEASES;

    return this.generatePublishingPath(prefix, `v${version}/${fileName}`);
  }

  /**
   * Get path for app icon
   */
  getAppIconPath(size: string, fileName: string): string {
    return this.generatePublishingPath(
      SOLANA_MOBILE_PATH_PREFIXES.APP_ICONS,
      `${size}/${fileName}`
    );
  }

  /**
   * Get path for app screenshot
   */
  getAppScreenshotPath(deviceType: string, fileName: string): string {
    return this.generatePublishingPath(
      SOLANA_MOBILE_PATH_PREFIXES.APP_SCREENSHOTS,
      `${deviceType}/${fileName}`
    );
  }

  /**
   * Get path for wallet transaction
   */
  getWalletTransactionPath(transactionType: 'sol' | 'tokens', txHash: string): string {
    const prefix =
      transactionType === 'sol'
        ? SOLANA_MOBILE_PATH_PREFIXES.SOL_TRANSACTIONS
        : SOLANA_MOBILE_PATH_PREFIXES.TOKEN_TRANSACTIONS;

    return this.generatePublishingPath(prefix, `${txHash}.json`);
  }

  /**
   * Get path for Solana program deployment
   */
  getProgramDeploymentPath(network: 'devnet' | 'testnet' | 'mainnet', programId: string): string {
    const prefix =
      network === 'devnet'
        ? SOLANA_MOBILE_PATH_PREFIXES.DEVNET_PROGRAMS
        : network === 'testnet'
          ? SOLANA_MOBILE_PATH_PREFIXES.TESTNET_PROGRAMS
          : SOLANA_MOBILE_PATH_PREFIXES.MAINNET_PROGRAMS;

    return this.generatePublishingPath(prefix, `${programId}/deployment.json`);
  }

  /**
   * Get path for music track
   */
  getMusicTrackPath(artistId: string, trackId: string, fileName: string): string {
    return this.generatePublishingPath(
      SOLANA_MOBILE_PATH_PREFIXES.MUSIC_TRACKS,
      `${artistId}/${trackId}/${fileName}`
    );
  }

  /**
   * Get path for track cover art
   */
  getTrackCoverPath(trackId: string, fileName: string): string {
    return this.generatePublishingPath(
      SOLANA_MOBILE_PATH_PREFIXES.COVER_ART,
      `${trackId}/${fileName}`
    );
  }

  /**
   * Get path for payment receipt
   */
  getPaymentReceiptPath(userId: string, transactionId: string): string {
    return this.generatePublishingPath(
      SOLANA_MOBILE_PATH_PREFIXES.PAYMENT_RECEIPTS,
      `${userId}/${transactionId}.pdf`
    );
  }

  /**
   * Get path for BZY token transfer
   */
  getBZYTokenTransferPath(fromAddress: string, toAddress: string, txHash: string): string {
    return this.generatePublishingPath(
      SOLANA_MOBILE_PATH_PREFIXES.BZY_TOKEN_TRANSFERS,
      `${fromAddress}/${toAddress}/${txHash}.json`
    );
  }

  /**
   * Get path for revenue report
   */
  getRevenueReportPath(period: string, fileName: string): string {
    return this.generatePublishingPath(
      SOLANA_MOBILE_PATH_PREFIXES.REVENUE_REPORTS,
      `${period}/${fileName}`
    );
  }

  /**
   * Get path for analytics metrics
   */
  getAnalyticsMetricPath(metricType: 'installs' | 'usage' | 'crashes' | 'performance', date: string): string {
    const prefix =
      metricType === 'installs'
        ? SOLANA_MOBILE_PATH_PREFIXES.INSTALL_METRICS
        : metricType === 'usage'
          ? SOLANA_MOBILE_PATH_PREFIXES.USAGE_METRICS
          : metricType === 'crashes'
            ? SOLANA_MOBILE_PATH_PREFIXES.CRASH_REPORTS
            : SOLANA_MOBILE_PATH_PREFIXES.PERFORMANCE_LOGS;

    return this.generatePublishingPath(prefix, `${date}/metrics.json`);
  }

  /**
   * Generate timestamped filename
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
  validateFileSize(fileSizeInBytes: number, maxSizeInMB: number = 1000): boolean {
    const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
    return fileSizeInBytes <= maxSizeInBytes;
  }

  /**
   * Validate file type for publishing
   */
  validateFileType(fileName: string, allowedTypes: string[]): boolean {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    return allowedTypes.includes(ext);
  }

  /**
   * Get publishing service config
   */
  getConfig(): SolanaMobilePublishingConfig | null {
    return this.config;
  }

  /**
   * Get all available path prefixes
   */
  getPathPrefixes() {
    return SOLANA_MOBILE_PATH_PREFIXES;
  }

  /**
   * Generate app manifest configuration
   */
  generateAppManifest(): object {
    if (!this.config) {
      throw new Error('Publishing service not initialized');
    }

    return {
      appId: this.config.appId,
      name: 'SoundMoney',
      version: this.config.appVersion,
      publisher: this.config.publisherName,
      platforms: ['android', 'ios', 'web'],
      features: {
        musicStreaming: true,
        walletIntegration: true,
        solanaProgramInteraction: true,
        tokenPayments: true,
      },
      permissions: {
        media: true,
        contacts: false,
        location: false,
        camera: true,
      },
    };
  }
}

export const solanaMobilePublishingService = new SolanaMobilePublishingService();
