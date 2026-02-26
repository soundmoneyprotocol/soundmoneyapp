import express, { Router, Request, Response } from 'express';
import { orbitFlareProvider } from '../config/orbitFlareConfig';

const router: Router = express.Router();

/**
 * GET /api/orbit-flare/health
 * Check Orbit Flare connection health
 */
router.get('/health', async (_req: Request, res: Response) => {
  try {
    const result = await orbitFlareProvider.testConnection();

    if (result.success) {
      res.json({
        status: 'healthy',
        message: 'Orbit Flare connection is working',
        blockHeight: result.blockHeight,
        network: result.network,
        endpoint: result.endpoint,
        timestamp: new Date().toISOString(),
      });
    } else {
      res.status(503).json({
        status: 'unhealthy',
        message: 'Orbit Flare connection failed',
        error: result.error,
        timestamp: new Date().toISOString(),
      });
    }
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Failed to check Orbit Flare health',
      error: error instanceof Error ? error.message : String(error),
    });
  }
});

/**
 * GET /api/orbit-flare/config
 * Get current Orbit Flare configuration
 */
router.get('/config', (_req: Request, res: Response) => {
  try {
    const config = orbitFlareProvider.getConfig();
    res.json({
      success: true,
      config: {
        endpoint: config.endpoint,
        cluster: config.cluster,
        flareId: config.flareId,
        network: config.network,
      },
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get config',
    });
  }
});

/**
 * GET /api/orbit-flare/block-height
 * Get current block height from Orbit Flare
 */
router.get('/block-height', async (_req: Request, res: Response) => {
  try {
    const connection = orbitFlareProvider.getConnection();
    const blockHeight = await connection.getBlockHeight();
    const slot = await connection.getSlot();

    res.json({
      success: true,
      blockHeight,
      slot,
      endpoint: orbitFlareProvider.getConfig().endpoint,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get block height',
    });
  }
});

/**
 * GET /api/orbit-flare/version
 * Get Solana version from Orbit Flare
 */
router.get('/version', async (_req: Request, res: Response) => {
  try {
    const connection = orbitFlareProvider.getConnection();
    const version = await connection.getVersion();

    res.json({
      success: true,
      version,
      endpoint: orbitFlareProvider.getConfig().endpoint,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get version',
    });
  }
});

/**
 * GET /api/orbit-flare/supply
 * Get total supply information from Orbit Flare
 */
router.get('/supply', async (_req: Request, res: Response) => {
  try {
    const connection = orbitFlareProvider.getConnection();
    const supply = await connection.getSupply();

    res.json({
      success: true,
      supply: {
        total: supply.value.total,
        circulating: supply.value.circulating,
        nonCirculating: supply.value.nonCirculating,
      },
      endpoint: orbitFlareProvider.getConfig().endpoint,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get supply',
    });
  }
});

/**
 * POST /api/orbit-flare/find-endpoint
 * Find working endpoint from fallback list
 */
router.post('/find-endpoint', async (_req: Request, res: Response) => {
  try {
    const endpoint = await orbitFlareProvider.findWorkingEndpoint();

    res.json({
      success: true,
      message: 'Found working endpoint',
      endpoint,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to find working endpoint',
    });
  }
});

/**
 * GET /api/orbit-flare/status
 * Complete status check
 */
router.get('/status', async (_req: Request, res: Response) => {
  try {
    const connection = orbitFlareProvider.getConnection();
    const config = orbitFlareProvider.getConfig();

    const [blockHeight, version, supply] = await Promise.all([
      connection.getBlockHeight(),
      connection.getVersion(),
      connection.getSupply(),
    ]);

    res.json({
      success: true,
      status: 'online',
      configuration: {
        endpoint: config.endpoint,
        cluster: config.cluster,
        flareId: config.flareId,
        network: config.network,
      },
      network: {
        blockHeight,
        version: version['solana-core'],
        totalSupply: supply.value.total,
        circulatingSupply: supply.value.circulating,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'offline',
      error: error instanceof Error ? error.message : 'Connection failed',
      timestamp: new Date().toISOString(),
    });
  }
});

export default router;
