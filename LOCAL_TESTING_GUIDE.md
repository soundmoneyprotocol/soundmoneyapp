# 🧪 Local Solana Testing Guide

## ✅ Your Setup Complete!

You now have:

```
Wallet Address:    FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v
BZY Token Mint:    CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap
Network:           Localhost (http://localhost:8899)
BZY Supply:        27,000,000
```

---

## 🚀 How to Test (3 Steps)

### Step 1: Start Local Solana Validator (Terminal 1)

Keep this running in the background:

```bash
solana-test-validator
```

**You should see:**
```
Ledger location: ...
Log: ...
Identity: ...
Genesis Hash: ...
```

### Step 2: Start Your React Native App (Terminal 2)

```bash
cd /Users/casmirpatterson/soundmoneyapp

# Clear cache and reinstall (recommended first time)
npm install
npx expo start --clear

# Then press:
# i - for iOS Simulator
# a - for Android Emulator
# Or scan QR code with Expo Go app
```

### Step 3: Test in the App

1. **Open your app** in simulator
2. **Navigate to Wallets/Accounts** section
3. **Click "Connect Phantom Wallet"** or equivalent
4. **You should see:**
   - ✅ Wallet address: `FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v`
   - ✅ Network: `Local (Test)`
   - ✅ SOL Balance: ~500 SOL

5. **Click "Tokens"** to see token operations
6. **In Balances tab, you should see:**
   - ✅ SOL: ~500
   - ✅ BZY: 27000000
   - ✅ USDC: 0

---

## 🔍 Verify Everything Works

### Check Local Validator is Running

```bash
# In another terminal
curl http://localhost:8899 -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getHealth","params":[]}'

# Should return: {"result":"ok"}
```

### Check Token on Local Explorer

```bash
# View your wallet
solana address
# Output: FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v

# Check balance
solana balance
# Output: 500 SOL

# Check BZY supply
spl-token supply CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap
# Output: 27000000
```

---

## 📊 Configuration

Your app is configured with:

**RPC Endpoint:**
```
http://localhost:8899
```

**BZY Token Mint:**
```
CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap
```

**Test Wallet:**
```
FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v
```

---

## ✨ What You Can Test Now

✅ **Wallet Connection**
- Connect to test wallet
- Show wallet address
- Display network status

✅ **Token Balances**
- View SOL balance (500 SOL)
- View BZY balance (27M BZY)
- See balances update in real-time

✅ **Token Operations**
- Send SOL (mock)
- Send BZY (mock)
- Swap tokens (mock)
- Network switching

✅ **Streaming Payments**
- Start BZY streaming
- Set rate per second
- See active streams
- Stop streaming

---

## 🛠️ Troubleshooting

### App Won't Start
```bash
# Clear everything and reinstall
rm -rf node_modules package-lock.json
npm install
npx expo start --clear
```

### "Cannot find module" errors
```bash
# Make sure you're in the right directory
cd /Users/casmirpatterson/soundmoneyapp

# Reinstall dependencies
npm install

# Start with clear cache
npx expo start --clear
```

### Validator won't start
```bash
# Make sure Solana CLI is installed
solana --version

# Try with reset
solana-test-validator --reset-ledger
```

### Wallet address not showing
```bash
# Check if wallet is being set in service
# Look at console logs in Expo
# Should see: "✅ Connected to wallet: FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v"
```

### BZY balance shows 0
```bash
# Check if token account exists
spl-token accounts CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap

# Check supply
spl-token supply CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap
# Should show: 27000000
```

---

## 📋 Testing Checklist

```
SETUP:
☐ Solana validator running (solana-test-validator)
☐ App starts without errors
☐ Console shows no error messages
☐ .env has correct BZY_MINT_ADDRESS

WALLET CONNECTION:
☐ Can connect wallet
☐ Wallet address displays: FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v
☐ Network shows: Local (Test)
☐ Status: Connected (green indicator)

TOKEN BALANCES:
☐ SOL balance shows: ~500
☐ BZY balance shows: 27000000
☐ USDC balance shows: 0
☐ Balances update correctly

TOKEN OPERATIONS:
☐ Send tab appears
☐ Can enter amount and address
☐ Swap tab appears
☐ Can get swap quotes
☐ Network switching works
☐ Can switch to devnet/testnet (read-only)

STREAMING PAYMENTS:
☐ Streaming modal opens
☐ Can enter recipient address
☐ Can enter rate (BZY/sec)
☐ Can set duration
☐ Shows total amount
☐ Can start streaming
☐ Active streams display
```

---

## 🎯 Next Steps

### Immediate (Now)
1. ✅ Start validator: `solana-test-validator`
2. ✅ Start app: `npm start`
3. ✅ Test wallet connection
4. ✅ Verify balances show

### Short Term (Next)
1. Test token send functionality
2. Test swap quotes
3. Test network switching
4. Test streaming payments

### Medium Term
1. Integrate with Privy authentication
2. Deploy to devnet with real faucets
3. Test with real Phantom wallet
4. Add transaction signing

### Long Term
1. Deploy to testnet
2. Production Phantom App ID
3. Real transaction signing
4. Jupiter swap integration

---

## 📖 Key Files Updated

```
✅ src/services/solanaTokenService.ts
   - Uses localhost RPC
   - BZY mint: CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap

✅ src/services/phantomWalletService.ts
   - Test wallet: FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v
   - Uses localhost network

✅ src/navigation/RootNavigator.tsx
   - Removed PhantomProvider (not available yet)
   - Uses service wrapper instead

✅ .env
   - EXPO_PUBLIC_SOLANA_NETWORK=local
   - EXPO_PUBLIC_SOLANA_RPC=http://localhost:8899
   - EXPO_PUBLIC_BZY_MINT_ADDRESS=CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap
```

---

## 🚀 You're Ready!

Everything is configured and ready to test. Just run:

**Terminal 1:**
```bash
solana-test-validator
```

**Terminal 2:**
```bash
cd /Users/casmirpatterson/soundmoneyapp
npm start
```

Then open your app and start testing! 🎉

---

**Questions?** Check the console logs in Expo - they'll show exactly what's happening with the RPC calls and wallet operations.

**Good luck!** 🚀
