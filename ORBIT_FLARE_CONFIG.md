# Orbit Flare RPC Configuration Guide

## Overview

Orbit Flare is a high-performance RPC provider for Solana that provides:
- Fast and reliable Devnet connectivity
- Geographic distribution (FRA - Frankfurt)
- Advanced monitoring and analytics
- Dedicated support

**Configuration Details:**
- **Endpoint**: `http://fra.rpc.orbitflare.com`
- **Flare ID**: `ORBIT-ZGOFVK-203687-994549`
- **Network**: Solana Devnet
- **Status**: Active and Configured

## Setup

### 1. Environment Variables

The Orbit Flare endpoint has been configured in both frontend and backend:

**Frontend (`.env`):**
```env
EXPO_PUBLIC_SOLANA_RPC=http://fra.rpc.orbitflare.com
EXPO_PUBLIC_SOLANA_NETWORK=devnet
EXPO_PUBLIC_ORBIT_FLARE_ID=ORBIT-ZGOFVK-203687-994549
EXPO_PUBLIC_ORBIT_FLARE_RPC=http://fra.rpc.orbitflare.com
```

**Backend (`.env`):**
```env
SOLANA_RPC_URL=http://fra.rpc.orbitflare.com
EXPO_PUBLIC_SOLANA_RPC=http://fra.rpc.orbitflare.com
SOLANA_CLUSTER=devnet
ORBIT_FLARE_ID=ORBIT-ZGOFVK-203687-994549
ORBIT_FLARE_RPC=http://fra.rpc.orbitflare.com
```

### 2. Backend Service Integration

The backend uses a centralized `OrbitFlareProvider` class for managing connections:

**Location**: `backend/src/config/orbitFlareConfig.ts`

```typescript
import { orbitFlareProvider } from './config/orbitFlareConfig';

// Get connection instance
const connection = orbitFlareProvider.getConnection();

// Test connection
const result = await orbitFlareProvider.testConnection();
console.log(`Block height: ${result.blockHeight}`);
```

### 3. Key Features

**Automatic Connection Management:**
- Maintains singleton Solana connection
- Handles connection failures with fallback endpoints
- Provides health checking and monitoring

**Fallback Support:**
- Primary: `http://fra.rpc.orbitflare.com` (Orbit Flare)
- Secondary: `https://api.devnet.solana.com` (Public Solana)
- Tertiary: `https://devnet.helius-rpc.com` (Helius)

**Configuration Flexibility:**
- Easy endpoint switching
- Environment-based configuration
- Support for multiple networks (devnet/testnet/mainnet)

## API Endpoints

All Orbit Flare test endpoints are available at `/api/orbit-flare/`:

### 1. Health Check

**Endpoint**: `GET /api/orbit-flare/health`

**Description**: Check if Orbit Flare is connected and operational

**Response**:
```bash
curl http://localhost:3001/api/orbit-flare/health
```

```json
{
  "status": "healthy",
  "message": "Orbit Flare connection is working",
  "blockHeight": 299850123,
  "network": "devnet",
  "endpoint": "http://fra.rpc.orbitflare.com",
  "timestamp": "2026-02-26T10:30:00.000Z"
}
```

### 2. Get Configuration

**Endpoint**: `GET /api/orbit-flare/config`

**Description**: View current Orbit Flare configuration

**Response**:
```bash
curl http://localhost:3001/api/orbit-flare/config
```

```json
{
  "success": true,
  "config": {
    "endpoint": "http://fra.rpc.orbitflare.com",
    "cluster": "devnet",
    "flareId": "ORBIT-ZGOFVK-203687-994549",
    "network": "devnet"
  }
}
```

### 3. Get Block Height

**Endpoint**: `GET /api/orbit-flare/block-height`

**Description**: Get current block height and slot from Orbit Flare

**Response**:
```bash
curl http://localhost:3001/api/orbit-flare/block-height
```

```json
{
  "success": true,
  "blockHeight": 299850123,
  "slot": 299850123,
  "endpoint": "http://fra.rpc.orbitflare.com",
  "timestamp": "2026-02-26T10:30:00.000Z"
}
```

### 4. Get Solana Version

**Endpoint**: `GET /api/orbit-flare/version`

**Description**: Get Solana version information from Orbit Flare

**Response**:
```bash
curl http://localhost:3001/api/orbit-flare/version
```

```json
{
  "success": true,
  "version": {
    "solana-core": "1.18.0"
  },
  "endpoint": "http://fra.rpc.orbitflare.com",
  "timestamp": "2026-02-26T10:30:00.000Z"
}
```

### 5. Get Supply Information

**Endpoint**: `GET /api/orbit-flare/supply`

**Description**: Get total, circulating, and non-circulating SOL supply

**Response**:
```bash
curl http://localhost:3001/api/orbit-flare/supply
```

```json
{
  "success": true,
  "supply": {
    "total": 580000000.0,
    "circulating": 450000000.0,
    "nonCirculating": 130000000.0
  },
  "endpoint": "http://fra.rpc.orbitflare.com",
  "timestamp": "2026-02-26T10:30:00.000Z"
}
```

### 6. Find Working Endpoint

**Endpoint**: `POST /api/orbit-flare/find-endpoint`

**Description**: Automatically find a working RPC endpoint from fallback list

**Response**:
```bash
curl -X POST http://localhost:3001/api/orbit-flare/find-endpoint
```

```json
{
  "success": true,
  "message": "Found working endpoint",
  "endpoint": "http://fra.rpc.orbitflare.com",
  "timestamp": "2026-02-26T10:30:00.000Z"
}
```

### 7. Complete Status Check

**Endpoint**: `GET /api/orbit-flare/status`

**Description**: Get comprehensive Orbit Flare status and network information

**Response**:
```bash
curl http://localhost:3001/api/orbit-flare/status
```

```json
{
  "success": true,
  "status": "online",
  "configuration": {
    "endpoint": "http://fra.rpc.orbitflare.com",
    "cluster": "devnet",
    "flareId": "ORBIT-ZGOFVK-203687-994549",
    "network": "devnet"
  },
  "network": {
    "blockHeight": 299850123,
    "version": "1.18.0",
    "totalSupply": 580000000.0,
    "circulatingSupply": 450000000.0
  },
  "timestamp": "2026-02-26T10:30:00.000Z"
}
```

## Testing the Connection

### 1. Quick Health Check

```bash
# Test connection status
curl http://localhost:3001/api/orbit-flare/health

# Expected output: { "status": "healthy", ... }
```

### 2. Full Status Report

```bash
# Get complete status
curl http://localhost:3001/api/orbit-flare/status

# View all configuration details, network status, and versions
```

### 3. Monitor Block Height

```bash
# Check current block height
curl http://localhost:3001/api/orbit-flare/block-height | jq '.blockHeight'

# Should return a large number (e.g., 299850123)
```

### 4. Verify Connectivity Loop

```bash
# Test every 5 seconds for 1 minute
for i in {1..12}; do
  echo "Check $i:"
  curl -s http://localhost:3001/api/orbit-flare/block-height | jq '.blockHeight'
  sleep 5
done
```

## Integration with Services

### Using in Backend Services

```typescript
// Import the provider
import { orbitFlareProvider } from './config/orbitFlareConfig';

// Get connection
const connection = orbitFlareProvider.getConnection();

// Use in Solana operations
const blockHeight = await connection.getBlockHeight();
const slot = await connection.getSlot();
const balance = await connection.getBalance(publicKey);
```

### Using in Realms Governance

```typescript
// Realms service automatically uses Orbit Flare
import { RealmsGovernanceService } from './services/realmsGovernanceService';

const realmsService = new RealmsGovernanceService(
  orbitFlareProvider.getConnection(),
  config
);
```

### Using in BEZY Voting

```typescript
// Voting service uses Orbit Flare connection
import { BezyPlaylistVotingService } from './services/bezyPlaylistVotingService';

const votingService = new BezyPlaylistVotingService(
  orbitFlareProvider.getConnection(),
  'devnet'
);
```

## Connection Fallback Logic

If Orbit Flare becomes unavailable, the system automatically:

1. **Detects failure** during `testConnection()`
2. **Logs warning** with error details
3. **Optionally switches** to fallback endpoint via `findWorkingEndpoint()`
4. **Maintains operation** without manual intervention

```typescript
// Automatic fallback
try {
  const endpoint = await orbitFlareProvider.findWorkingEndpoint();
  console.log(`Switched to: ${endpoint}`);
} catch (error) {
  console.error('All endpoints unavailable:', error);
}
```

## Monitoring & Health

### Server Health Endpoint

The main `/health` endpoint now includes Orbit Flare status:

```bash
curl http://localhost:3001/health
```

```json
{
  "status": "healthy",
  "timestamp": "2026-02-26T10:30:00.000Z",
  "version": "1.0.0",
  "environment": "development",
  "orbitFlare": {
    "endpoint": "http://fra.rpc.orbitflare.com",
    "cluster": "devnet",
    "flareId": "ORBIT-ZGOFVK-203687-994549",
    "network": "devnet"
  }
}
```

### Logging

Orbit Flare status is logged at server startup:

```
🌐 Orbit Flare Configuration:
   Endpoint: http://fra.rpc.orbitflare.com
   Cluster: devnet
   Flare ID: ORBIT-ZGOFVK-203687-994549
   Network: devnet
```

## Configuration in Different Environments

### Development (Current)
```env
SOLANA_RPC_URL=http://fra.rpc.orbitflare.com
SOLANA_CLUSTER=devnet
```

### Staging (Future)
```env
SOLANA_RPC_URL=https://fra.rpc.orbitflare.com  # HTTPS
SOLANA_CLUSTER=testnet
```

### Production (Future)
```env
SOLANA_RPC_URL=https://mainnet.orbitflare.com
SOLANA_CLUSTER=mainnet-beta
```

## Performance Metrics

**Expected Performance:**
- Block retrieval: ~50-100ms
- Supply query: ~100-150ms
- Version check: ~50ms
- Average latency: 100-200ms

**Frankfurt Region Advantage:**
- Optimized for European users
- Lower latency to EU services
- Regional redundancy

## Troubleshooting

### Issue: "No working endpoint found"

**Cause**: All endpoints unavailable
**Solution**: Check internet connection and endpoint status

```bash
# Test specific endpoint
curl -i http://fra.rpc.orbitflare.com/ -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}'
```

### Issue: "Connection timeout"

**Cause**: Network connectivity problem
**Solution**: Check firewall and proxy settings

```bash
# Test with explicit timeout
curl --max-time 5 http://localhost:3001/api/orbit-flare/health
```

### Issue: "Invalid block height"

**Cause**: Network desynchronization
**Solution**: Wait for network sync or switch endpoint

```bash
# Trigger fallback
curl -X POST http://localhost:3001/api/orbit-flare/find-endpoint
```

## Next Steps

1. ✅ Orbit Flare configured
2. ✅ Test routes deployed
3. ✅ Fallback system ready
4. **Next**: Test with real BEZY operations
5. **Next**: Monitor performance metrics
6. **Next**: Configure mainnet endpoint (when ready)

## References

- **Orbit Flare**: RPC Provider for Solana
- **Flare ID**: `ORBIT-ZGOFVK-203687-994549`
- **Endpoint**: `http://fra.rpc.orbitflare.com`
- **Documentation**: See backend config and routes

## Support

For issues with Orbit Flare:
1. Check `/api/orbit-flare/status` endpoint
2. Review error logs in server console
3. Test fallback endpoints
4. Contact Orbit Flare support if endpoint is down
