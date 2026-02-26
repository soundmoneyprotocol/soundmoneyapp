# BEZY Deployment - Quick Start Guide

## Summary

Deployment infrastructure is ready to mint 27,000,000 BEZY tokens on Solana devnet.

**Addresses:**
- **BEZY Mint**: `CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap`
- **Destination Account**: `7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh`
- **Mint Authority**: `FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v`
- **Token Program**: `TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`

**Network Configuration:**
- Network: Solana Devnet
- RPC Endpoint: http://fra.rpc.orbitflare.com (Orbit Flare)
- Fallback: https://api.devnet.solana.com

---

## 3-Step Quick Deploy

### Step 1: Generate Keypair (if needed)
```bash
cd backend
npm run generate-keypair
# Saves to: backend/keys/deployer.json
```

### Step 2: Verify Setup
```bash
npm run verify-bezy-setup
# Checks RPC, accounts, and balances
```

### Step 3: Deploy
```bash
npm run deploy-bezy
# Mints 27M BEZY tokens
```

---

## What Was Created

### Scripts
- `backend/scripts/generateKeypair.ts` - Generate deployer keypair
- `backend/scripts/verifyBEZYSetup.ts` - Verify all prerequisites
- `backend/scripts/deployBEZY.ts` - Execute token mint

### Documentation
- `BEZY_DEPLOYMENT_GUIDE.md` - Complete guide with troubleshooting
- `BEZY_DEPLOYMENT_QUICK_START.md` - This file

### Configuration
- Updated `backend/.env` with BEZY token configuration
- Updated `.env` with devnet RPC settings
- Updated `backend/package.json` with deployment scripts

---

## Environment Variables Set

```bash
# Token Configuration
EXPO_PUBLIC_BZY_MINT_ADDRESS=CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap
BEZY_SOLANA_MINT=CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap
BEZY_TOKEN_ACCOUNT=7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh

# Deployment Configuration
DEPLOYER_KEYPAIR_PATH=./keys/deployer.json
BEZY_MINT_AUTHORITY=FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v

# Network Configuration
SOLANA_RPC_URL=http://fra.rpc.orbitflare.com
SOLANA_CLUSTER=devnet
EXPO_PUBLIC_SOLANA_RPC=http://fra.rpc.orbitflare.com
EXPO_PUBLIC_SOLANA_NETWORK=devnet
```

---

## Key Files

```
backend/
├── scripts/
│   ├── deployBEZY.ts          (Main deployment script - 140 lines)
│   ├── generateKeypair.ts     (Keypair generation - 80 lines)
│   └── verifyBEZYSetup.ts     (Setup verification - 200 lines)
├── .env                       (Updated with BEZY config)
└── package.json               (Added deploy scripts)

BEZY_DEPLOYMENT_GUIDE.md       (Complete documentation)
BEZY_DEPLOYMENT_QUICK_START.md (This file)
```

---

## Next Steps

1. **Generate Keypair**
   ```bash
   cd backend && npm run generate-keypair
   ```
   - Creates `backend/keys/deployer.json`
   - Get public key from output

2. **Fund Keypair**
   - Request devnet SOL airdrop:
   ```bash
   solana airdrop 2 <PUBLIC_KEY> --url https://api.devnet.solana.com
   ```

3. **Verify Setup**
   ```bash
   npm run verify-bezy-setup
   ```
   - Should show all green checks (✅)

4. **Deploy**
   ```bash
   npm run deploy-bezy
   ```
   - Returns transaction signature
   - Verify on https://explorer.solana.com/

---

## Verification

After deployment, check on Solana Explorer:
- **Mint**: https://explorer.solana.com/address/CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap?cluster=devnet
- **Token Account**: https://explorer.solana.com/address/7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh?cluster=devnet

Expected:
- Mint Supply: 27,000,000 BEZY
- Token Account Balance: 27,000,000 BEZY

---

## Security

⚠️ **NEVER commit the keypair file:**
- `.gitignore` includes `backend/keys/*.json`
- File is mode 600 (read-only for owner)
- Keep secret key PRIVATE

---

## Troubleshooting

**Error**: "Keypair file not found"
- Run: `npm run generate-keypair`
- Or copy existing keypair to `backend/keys/deployer.json`

**Error**: "Insufficient SOL"
- Airdrop more SOL: `solana airdrop 5 <KEY> --url https://api.devnet.solana.com`

**Error**: "RPC timeout"
- Check Orbit Flare: `curl http://fra.rpc.orbitflare.com/health`
- Use fallback: Update `SOLANA_RPC_URL` to Solana public RPC

---

**Ready to deploy? Run: `npm run deploy-bezy`**

For more details, see: [BEZY_DEPLOYMENT_GUIDE.md](./BEZY_DEPLOYMENT_GUIDE.md)
