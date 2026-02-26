import { Connection, clusterApiUrl } from '@solana/web3.js';

/**
 * Orbit Flare RPC Configuration
 * Provides Solana devnet connection via Orbit Flare endpoint
 */

export interface OrbitFlareConfig {
  endpoint: string;
  cluster: 'devnet' | 'testnet' | 'mainnet-beta';
  flareId: string;
  network: string;
}

export class OrbitFlareProvider {
  private config: OrbitFlareConfig;
  private connection: Connection | null = null;

  constructor() {
    this.config = {
      endpoint: process.env.ORBIT_FLARE_RPC || process.env.EXPO_PUBLIC_SOLANA_RPC || 'http://fra.rpc.orbitflare.com',
      cluster: (process.env.SOLANA_CLUSTER || 'devnet') as 'devnet' | 'testnet' | 'mainnet-beta',
      flareId: process.env.ORBIT_FLARE_ID || 'ORBIT-ZGOFVK-203687-994549',
      network: process.env.EXPO_PUBLIC_SOLANA_NETWORK || 'devnet',
    };

    console.log('🌐 Orbit Flare Configuration:');
    console.log(`   Endpoint: ${this.config.endpoint}`);
    console.log(`   Cluster: ${this.config.cluster}`);
    console.log(`   Flare ID: ${this.config.flareId}`);
    console.log(`   Network: ${this.config.network}`);
  }

  /**
   * Get Solana connection instance with Orbit Flare endpoint
   */
  getConnection(): Connection {
    if (!this.connection) {
      this.connection = new Connection(this.config.endpoint, {
        commitment: 'confirmed',
        confirmTransactionInitialTimeout: 60000,
      });
    }
    return this.connection;
  }

  /**
   * Test connection to Orbit Flare
   */
  async testConnection(): Promise<{
    success: boolean;
    blockHeight?: number;
    network?: string;
    endpoint?: string;
    error?: string;
  }> {
    try {
      const connection = this.getConnection();
      const blockHeight = await connection.getBlockHeight();
      const version = await connection.getVersion();

      console.log(`✅ Orbit Flare connection successful!`);
      console.log(`   Block Height: ${blockHeight}`);
      console.log(`   Solana Version: ${version['solana-core']}`);

      return {
        success: true,
        blockHeight,
        network: this.config.network,
        endpoint: this.config.endpoint,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`❌ Failed to connect to Orbit Flare: ${errorMessage}`);

      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Get connection info
   */
  getConfig(): OrbitFlareConfig {
    return this.config;
  }

  /**
   * Update endpoint (for testing/fallback)
   */
  setEndpoint(endpoint: string): void {
    this.config.endpoint = endpoint;
    this.connection = null; // Reset connection to use new endpoint
    console.log(`🔄 Orbit Flare endpoint updated to: ${endpoint}`);
  }

  /**
   * Get Orbit Flare headers for authenticated requests
   */
  getHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'X-Orbit-Flare-ID': this.config.flareId,
    };
  }

  /**
   * Get fallback RPC endpoints
   */
  static getFallbackEndpoints(): string[] {
    return [
      'http://fra.rpc.orbitflare.com', // Primary Orbit Flare
      'https://api.devnet.solana.com', // Public Solana devnet
      'https://devnet.helius-rpc.com', // Helius devnet
    ];
  }

  /**
   * Try multiple endpoints in sequence
   */
  async findWorkingEndpoint(): Promise<string> {
    const endpoints = OrbitFlareProvider.getFallbackEndpoints();

    for (const endpoint of endpoints) {
      try {
        const connection = new Connection(endpoint, 'confirmed');
        const blockHeight = await connection.getBlockHeight();
        console.log(`✅ Found working endpoint: ${endpoint} (Block: ${blockHeight})`);
        this.setEndpoint(endpoint);
        return endpoint;
      } catch (error) {
        console.warn(`⚠️ Endpoint ${endpoint} failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    throw new Error('No working Solana RPC endpoint found');
  }
}

// Export singleton instance
export const orbitFlareProvider = new OrbitFlareProvider();

// Export convenience function
export function getConnection(): Connection {
  return orbitFlareProvider.getConnection();
}

// Export config
export const getOrbitFlareConfig = (): OrbitFlareConfig => {
  return orbitFlareProvider.getConfig();
};
