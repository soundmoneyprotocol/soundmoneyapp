# BEZY Token Deployment Guide - Solana Devnet

## Overview

This guide walks through deploying 27,000,000 BEZY tokens to the Solana devnet using Orbit Flare RPC.

**Deployment Details:**
- **Token Mint**: `CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap`
- **Destination Account**: `7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh`
- **Amount to Mint**: 27,000,000 BEZY
- **Decimals**: 6
- **Network**: Solana Devnet
- **RPC Endpoint**: http://fra.rpc.orbitflare.com (Orbit Flare)

---

## Prerequisites

### 1. Generate Deployer Keypair

You need a keypair to sign the mint transaction. The keypair will be the mint authority.

**Option A: Generate New Keypair**
```bash
cd backend
npm run generate-keypair
```

This will:
- Generate a new keypair
- Save it to `./keys/deployer.json`
- Output the public key (share this with the team)
- Output the secret key (keep PRIVATE)

**Option B: Use Provided Keypair**

If you have an existing keypair in JSON format:
```bash
# Copy your keypair to keys/deployer.json
cp /path/to/your/keypair.json backend/keys/deployer.json
chmod 600 backend/keys/deployer.json
```

### 2. Fund the Keypair

The deployer keypair needs SOL for transaction fees (~0.05 SOL).

**Get devnet SOL:**
```bash
# Using Solana CLI
solana airdrop 2 <PUBLIC_KEY> --url https://api.devnet.solana.com

# Or use the Solana faucet:
# https://faucet.solana.com/
```

### 3. Verify Accounts Exist

Before deployment, verify:
- ✅ BEZY mint exists: `CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap`
- ✅ Destination token account exists: `7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh`
- ✅ Deployer is the mint authority

**Check with Solana CLI:**
```bash
# View mint info
solana account CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap --url https://api.devnet.solana.com

# View token account
solana account 7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh --url https://api.devnet.solana.com
```

---

## Deployment Steps

### Step 1: Install Dependencies

```bash
cd backend
npm install
```

### Step 2: Update Environment Variables

Ensure `.env` contains the correct values:
```bash
# backend/.env
SOLANA_RPC_URL=http://fra.rpc.orbitflare.com
SOLANA_CLUSTER=devnet
DEPLOYER_KEYPAIR_PATH=./keys/deployer.json
```

### Step 3: Prepare the Keypair File

```bash
# Ensure the keys directory exists with proper permissions
mkdir -p backend/keys
chmod 700 backend/keys

# Copy your deployer keypair
cp your-keypair.json backend/keys/deployer.json
chmod 600 backend/keys/deployer.json
```

### Step 4: Run Deployment Script

```bash
cd backend

# Using TypeScript Node (ts-node)
npx ts-node scripts/deployBEZY.ts

# Or using compiled JavaScript (if available)
node dist/scripts/deployBEZY.js
```

### Step 5: Monitor the Script Output

The script will:
1. 🔌 Test RPC connection
2. 🔑 Load the deployer keypair
3. 💸 Check deployer balance
4. 🔍 Verify BEZY mint exists
5. 🔍 Verify destination account exists
6. 💎 Mint 27,000,000 BEZY tokens
7. ✅ Verify the final balance

**Expected Output:**
```
🚀 BEZY Token Deployment Script
═══════════════════════════════════════════════════════
📊 Network:                devnet
🌐 RPC Endpoint:           http://fra.rpc.orbitflare.com
💰 BEZY Mint Address:      CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap
📬 Destination Account:    7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh
📈 Amount to Mint:         27,000,000 BEZY
🔢 Decimals:               6
═══════════════════════════════════════════════════════

🔌 Testing RPC connection...
✅ Connected to Solana X.XX.X

🔑 Loading deployer keypair from: ./keys/deployer.json
✅ Loaded deployer: YOUR_PUBLIC_KEY

💸 Deployer balance: X.XXXX SOL

🔍 Verifying BEZY mint: CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap
✅ Mint verified
   Supply: 0 BEZY

🔍 Verifying destination account: 7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh
✅ Destination account verified
   Current balance: 0 BEZY

💎 Minting 27,000,000 BEZY tokens...
✅ Mint transaction signed: TRANSACTION_SIGNATURE

🔍 Verifying mint...
✅ Final balance: 27000000 BEZY

🎉 Deployment successful!
═══════════════════════════════════════════════════════
Transaction Signature: TRANSACTION_SIGNATURE
Explorer: https://explorer.solana.com/tx/TRANSACTION_SIGNATURE?cluster=devnet
═══════════════════════════════════════════════════════
```

---

## Verification

### 1. Check Token Account Balance
```bash
solana account 7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh \
  --url https://api.devnet.solana.com
```

Should show:
- **Token**: CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap
- **Balance**: 27,000,000 BEZY

### 2. Check Mint Supply
```bash
solana account CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap \
  --url https://api.devnet.solana.com
```

Should show:
- **Supply**: 27,000,000 (27000000000000 in base units with 6 decimals)

### 3. View on Solana Explorer
Visit: https://explorer.solana.com/

Search for:
- Mint: `CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap`
- Token Account: `7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh`

---

## Troubleshooting

### Error: "Keypair file not found"
- Ensure `backend/keys/deployer.json` exists
- Update `DEPLOYER_KEYPAIR_PATH` in `.env` if using custom location

### Error: "Mint account not found"
- Verify mint address: `CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap`
- Check it exists on devnet: `solana account CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap --url https://api.devnet.solana.com`

### Error: "Destination account not found"
- Verify account address: `7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh`
- Create token account if needed:
  ```bash
  spl-token create-account CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap \
    --url https://api.devnet.solana.com
  ```

### Error: "Insufficient SOL balance"
- Airdrop more SOL to deployer:
  ```bash
  solana airdrop 5 <DEPLOYER_PUBLIC_KEY> --url https://api.devnet.solana.com
  ```

### RPC Connection Timeout
- Check Orbit Flare is accessible: `curl http://fra.rpc.orbitflare.com/health`
- Try fallback RPC: `https://api.devnet.solana.com`
- Update `SOLANA_RPC_URL` in `.env`

---

## Environment Configuration

### backend/.env
```bash
# Solana Configuration
SOLANA_RPC_URL=http://fra.rpc.orbitflare.com
SOLANA_CLUSTER=devnet
EXPO_PUBLIC_SOLANA_RPC=http://fra.rpc.orbitflare.com
EXPO_PUBLIC_SOLANA_NETWORK=devnet
EXPO_PUBLIC_BZY_MINT_ADDRESS=CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap

# Deployment
DEPLOYER_KEYPAIR_PATH=./keys/deployer.json

# Orbit Flare
ORBIT_FLARE_ID=ORBIT-ZGOFVK-203687-994549
ORBIT_FLARE_RPC=http://fra.rpc.orbitflare.com
ORBIT_FLARE_ENDPOINT=http://fra.rpc.orbitflare.com
```

---

## Additional Resources

### Solana Documentation
- [SPL Token Program](https://spl.solana.com/token)
- [Solana Devnet Faucet](https://faucet.solana.com/)
- [Solana Explorer](https://explorer.solana.com/)

### Orbit Flare
- Endpoint: http://fra.rpc.orbitflare.com
- Flare ID: ORBIT-ZGOFVK-203687-994549
- Region: Frankfurt (EU)

### BEZY Token
- Mint Authority: `FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v` (your deployer)
- Program: TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA

---

## Security Notes

⚠️ **CRITICAL**: Never commit the `backend/keys/deployer.json` file to version control.

Add to `.gitignore`:
```bash
backend/keys/
backend/keys/*.json
*.key
*.secret
```

The file is automatically excluded in most setups, but verify:
```bash
git status
# Should NOT show backend/keys/deployer.json
```

---

## Next Steps

Once deployment is complete:

1. ✅ Update `EXPO_PUBLIC_BZY_MINT_ADDRESS` in frontend `.env`
2. ✅ Update backend services to use the deployed token
3. ✅ Test token transfers with real BEZY on devnet
4. ✅ Verify voting power calculations in BEZY Playlist Voting system
5. ✅ Prepare for mainnet deployment

---

**Last Updated**: February 26, 2026
**Network**: Solana Devnet
**Mint**: CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap
