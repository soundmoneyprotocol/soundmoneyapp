// Load environment variables FIRST
import dotenv from 'dotenv';
import path from 'path';

// Specify the exact path to .env file
const envPath = path.resolve(__dirname, '../.env');
console.log('🔧 Loading .env from:', envPath);
dotenv.config({ path: envPath });

// Debug environment variables
console.log('🔍 Environment Debug:');
console.log('SUPABASE_URL:', process.env.SUPABASE_URL ? '✅ Set' : '❌ Missing');
console.log('SUPABASE_SERVICE_KEY:', process.env.SUPABASE_SERVICE_KEY ? '✅ Set' : '❌ Missing');
console.log('STRIPE_SECRET_KEY:', process.env.STRIPE_SECRET_KEY ? '✅ Set' : '❌ Missing');

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler, asyncHandler } from './middleware/errorHandler';
import { authMiddleware } from './middleware/auth';
import { rateLimitMiddleware } from './middleware/rateLimit';

// Import routes
import authRoutes from './routes/auth';
import paymentRoutes from './routes/payments';
import webhookRoutes from './routes/webhooks';
import userRoutes from './routes/users';
import bezyRoutes from './routes/bezy';
import burnAirdropRoutes from './routes/burnAirdrop';
import subscriptionRoutes from './routes/subscriptions';
import privacyRoutes from './routes/privacy';
import marketDataRoutes from './routes/marketData';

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
app.use('/api/payments', authMiddleware, paymentRoutes);
app.use('/api/users', authMiddleware, userRoutes);
app.use('/api/bezy', authMiddleware, bezyRoutes);
app.use('/api/burn-airdrop', authMiddleware, burnAirdropRoutes);
app.use('/api/subscriptions', authMiddleware, subscriptionRoutes);
app.use('/api/privacy', authMiddleware, privacyRoutes);
app.use('/api/market-data', marketDataRoutes);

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
🌐 Server:     http://localhost:${PORT}
📊 Health:     http://localhost:${PORT}/health
🔗 API:        http://localhost:${PORT}/api
🪝 Webhooks:   http://localhost:${PORT}/webhooks
🏗️  Environment: ${process.env.NODE_ENV}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  `);

  // Validate environment variables
  const requiredEnvVars = [
    'SUPABASE_URL',
    'SUPABASE_SERVICE_KEY',
    'STRIPE_SECRET_KEY'
  ];

  const blockchainEnvVars = [
    'SAGA_RPC_URL',
    'BEZY_SAGA_CONTRACT',
    'BEZY_BURN_PRIVATE_KEY',
    'SOLANA_RPC_URL',
    'BEZY_AIRDROP_PRIVATE_KEY'
  ];

  const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);
  const missingBlockchainVars = blockchainEnvVars.filter(envVar => !process.env[envVar]);

  if (missingEnvVars.length > 0) {
    console.warn(`⚠️  Missing required environment variables: ${missingEnvVars.join(', ')}`);
  } else {
    console.log('✅ All required environment variables are set');
  }

  if (missingBlockchainVars.length > 0) {
    console.warn(`⚠️  Missing blockchain environment variables: ${missingBlockchainVars.join(', ')}`);
    console.warn('🔥 Burn/airdrop functionality will run in simulation mode');
  } else {
    console.log('🔗 Blockchain configuration complete - SAGA and Solana services ready');
  }
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Server terminated');
  process.exit(0);
});

export default app;