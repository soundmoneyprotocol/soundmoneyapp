// Load environment variables FIRST
import dotenv from 'dotenv';
import path from 'path';

// Specify the exact path to .env file
const envPath = path.resolve(__dirname, '../.env');
console.log('🔧 Loading .env from:', envPath);
dotenv.config({ path: envPath });

// Initialize Orbit Flare EARLY
import { orbitFlareProvider } from './config/orbitFlareConfig';
console.log('\n🌐 Initializing Orbit Flare Configuration...');
orbitFlareProvider.testConnection().catch((error) => {
  console.error('⚠️ Orbit Flare initialization warning:', error);
});

// Debug environment variables
console.log('\n🔍 Environment Debug:');
console.log('SUPABASE_URL:', process.env.SUPABASE_URL ? '✅ Set' : '❌ Missing');
console.log('SUPABASE_SERVICE_KEY:', process.env.SUPABASE_SERVICE_KEY ? '✅ Set' : '❌ Missing');
console.log('STRIPE_SECRET_KEY:', process.env.STRIPE_SECRET_KEY ? '✅ Set' : '❌ Missing');
console.log('PRIVY_CONFIG:', process.env.APP_ID ? '✅ Set' : '❌ Missing');
console.log('ZEROX_API_KEY:', process.env.ZEROX_API_KEY ? '✅ Set' : '⚠️ Missing');
console.log('ZERION_API_KEY:', process.env.ZERION_API_KEY ? '✅ Set' : '⚠️ Missing');
console.log('SOLANA_RPC_URL:', process.env.SOLANA_RPC_URL ? '✅ Set' : '❌ Missing');

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler, asyncHandler } from './middleware/errorHandler';
import { authMiddleware } from './middleware/auth';
import { rateLimitMiddleware } from './middleware/rateLimit';

// Import routes
import authRoutes from './routes/auth';
import oauthRoutes from './routes/oauth';
import paymentRoutes from './routes/payments';
import webhookRoutes from './routes/webhooks';
import userRoutes from './routes/users';
import bezyRoutes from './routes/bezy';
import burnAirdropRoutes from './routes/burnAirdrop';
import subscriptionRoutes from './routes/subscriptions';
import privacyRoutes from './routes/privacy';
import marketDataRoutes from './routes/marketData';
import privyRoutes from './routes/privy';
import zeroxRoutes from './routes/zerox';
import aiTradingRoutes from './routes/aiTrading';
import solanaActionsRoutes from './routes/solanaActions';
import orbitFlareTestRoutes from './routes/orbitFlareTest';
import playlistGovernanceRoutes from './routes/playlistGovernance';
import realmsIntegrationRoutes from './routes/realmsIntegration';
import spotifyImportRoutes from './routes/spotifyImport';

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:8081'],
  credentials: true,
}));

// Logging middleware
app.use(morgan('combined'));

// Rate limiting
app.use('/api', rateLimitMiddleware);

// Body parsing middleware
// Note: webhooks need raw body, so we handle it separately
app.use('/webhooks', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV,
    orbitFlare: orbitFlareProvider.getConfig(),
  });
});

// Public burn/airdrop endpoints (no auth required for network info) - MUST come before protected routes
app.get('/api/burn-airdrop/public/network/info', asyncHandler(async (req, res) => {
  const { sagaService } = await import('./services/sagaService');
  const { solanaTokenService } = await import('./services/solanaTokenService');

  const [sagaNetwork, solanaNetwork] = await Promise.all([
    sagaService.getNetworkInfo(),
    solanaTokenService.getNetworkInfo(),
  ]);

  res.json({
    success: true,
    data: {
      saga: sagaNetwork,
      solana: solanaNetwork,
    },
  });
}));

// API routes
app.use('/api/auth', authRoutes);
// OAuth routes (no auth required - these are redirects from OAuth providers)
app.use('/api/oauth', oauthRoutes);
// Privy routes - email/social auth don't require auth, other endpoints do
app.use('/api/privy/auth', privyRoutes);
app.use('/api/privy', authMiddleware, privyRoutes);
app.use('/api/payments', authMiddleware, paymentRoutes);
app.use('/api/users', authMiddleware, userRoutes);
app.use('/api/bezy', authMiddleware, bezyRoutes);
app.use('/api/burn-airdrop', authMiddleware, burnAirdropRoutes);
app.use('/api/subscriptions', authMiddleware, subscriptionRoutes);
app.use('/api/privacy', authMiddleware, privacyRoutes);
app.use('/api/market-data', marketDataRoutes);
// 0x Protocol routes (quotes don't need auth, price/swap execution do)
app.use('/api/zerox', zeroxRoutes);
// AI Trading routes (powered by Zerion data + Claude analysis)
app.use('/api/ai-trading', aiTradingRoutes);
// Solana Actions/Blinks routes (no auth required - public shareable links)
app.use('/api/solana-actions', solanaActionsRoutes);
// Orbit Flare connection test routes (no auth required - public status)
app.use('/api/orbit-flare', orbitFlareTestRoutes);
// Playlist Governance routes (requires auth for voting)
app.use('/api/playlists/governance', authMiddleware, playlistGovernanceRoutes);
// Realms Integration routes (Solana on-chain governance)
app.use('/api/realms', authMiddleware, realmsIntegrationRoutes);
// Spotify Import routes (requires auth for user-specific track data)
app.use('/api/spotify', authMiddleware, spotifyImportRoutes);
// Webhook routes (no auth required)
app.use('/webhooks', webhookRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
    method: req.method,
  });
});

// Error handling middleware
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`
🚀 SoundMoney Backend API Server Started
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🌐 Server:          http://localhost:${PORT}
📊 Health:          http://localhost:${PORT}/health
🔗 API:             http://localhost:${PORT}/api
🎵 OAuth:           http://localhost:${PORT}/api/oauth
🪝 Webhooks:        http://localhost:${PORT}/webhooks
🔐 Privy:           http://localhost:${PORT}/api/privy
💱 0x Trading:      http://localhost:${PORT}/api/zerox
🤖 AI Trading:      http://localhost:${PORT}/api/ai-trading
🔗 Blinks:          http://localhost:${PORT}/api/solana-actions
🌐 Orbit Flare:     http://localhost:${PORT}/api/orbit-flare
🏛️  Governance:      http://localhost:${PORT}/api/playlists/governance
🏛️  Realms:          http://localhost:${PORT}/api/realms
🎵 Spotify Import:  http://localhost:${PORT}/api/spotify
🏗️  Environment:     ${process.env.NODE_ENV}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  `);
});

export default app;
