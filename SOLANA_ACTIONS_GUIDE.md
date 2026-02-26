# Solana Actions & Blinks Implementation Guide

## Overview

**Solana Actions** are specification-compliant APIs that return blockchain transactions for users to preview and sign. **Blinks** (blockchain links) wrap Actions in shareable, metadata-rich links that work across wallets, Discord, Twitter, and more.

This guide covers implementing Solana Actions in the SoundMoney backend using Express.js.

---

## Architecture Overview

### Request-Response Flow

```
Client → GET /action metadata
↓
Server → Returns action details (title, icon, buttons)
↓
User → Clicks action button
↓
Client → POST account + parameters
↓
Server → Returns unsigned transaction (base64)
↓
Wallet → User signs transaction
↓
Blockchain → Transaction broadcasts
```

### Core Concepts

1. **Actions**: HTTP endpoints returning transactions
2. **Blinks**: Shareable links to Actions with rich metadata
3. **Metadata**: Title, icon, description, available buttons
4. **Parameters**: User input fields (text, numbers, dropdowns)
5. **Chaining**: Sequential actions for complex workflows

---

## API Specification

### GET Endpoint - Fetch Metadata

**Purpose**: Return action metadata and available options

**URL**: `GET https://api.example.com/api/actions/donate`

**Query Parameters** (examples):
```
?artistId=123&artistName=KODAK
```

**Response Structure**:
```json
{
  "title": "Buy Kodak Tokens",
  "icon": "https://example.com/icon.png",
  "description": "Support Kodak with artist coin",
  "label": "Buy Token",
  "links": {
    "actions": [
      {
        "label": "Buy 100 Tokens",
        "href": "/api/actions/donate?artistId=123&amount=100"
      },
      {
        "label": "Custom Amount",
        "href": "/api/actions/donate?artistId=123&amount={amount}"
      }
    ]
  }
}
```

### POST Endpoint - Create Transaction

**Purpose**: Return unsigned transaction for user to sign

**URL**: `POST https://api.example.com/api/actions/donate`

**Request Body**:
```json
{
  "account": "4ZuPNrQA957BaKRWeGdFb9Rn5hSo1pumVBgkkyRtuSSz"
}
```

**Response Structure**:
```json
{
  "transaction": "AQAAAA...(base64 transaction)...",
  "message": "Transfer 1 SOL to Drake"
}
```

### CORS Headers (Required)

All endpoints must respond to OPTIONS requests:
```javascript
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});
```

---

## Implementation Examples

### Example 1: Simple Tip Action

```typescript
// GET endpoint - Return metadata
router.get('/tip', (req: Request, res: Response) => {
  const { artistName, artistWallet } = req.query;

  res.json({
    title: `Tip ${artistName}`,
    icon: '💎',
    description: `Send SOL directly to ${artistName}`,
    label: `Tip ${artistName}`,
    links: {
      actions: [
        {
          label: 'Tip 1 SOL',
          href: `/api/actions/tip?amount=1&wallet=${artistWallet}`,
        },
        {
          label: 'Tip 5 SOL',
          href: `/api/actions/tip?amount=5&wallet=${artistWallet}`,
        },
        {
          label: 'Custom Amount',
          href: `/api/actions/tip?amount={amount}&wallet=${artistWallet}`,
        },
      ],
    },
  });
});

// POST endpoint - Return transaction
router.post('/tip', async (req: Request, res: Response) => {
  const { account, amount, wallet } = req.body;

  // Validate inputs
  if (!account || !amount || !wallet) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    // Create transaction
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: new PublicKey(account),
        toPubkey: new PublicKey(wallet),
        lamports: Math.floor(parseFloat(amount) * LAMPORTS_PER_SOL),
      })
    );

    // Return base64 encoded transaction
    const serialized = transaction.serialize({ requireAllSignatures: false });
    const base64 = Buffer.from(serialized).toString('base64');

    res.json({
      transaction: base64,
      message: `Tip ${amount} SOL to ${artistName}`,
    });
  } catch (error) {
    res.status(500).json({ error: 'Transaction creation failed' });
  }
});
```

### Example 2: Token Transfer with User Input

```typescript
router.get('/send-token', (req: Request, res: Response) => {
  res.json({
    title: 'Send BEZY Token',
    icon: '📤',
    description: 'Send BEZY tokens to another wallet',
    label: 'Send BEZY',
    links: {
      actions: [
        {
          label: 'Send Custom Amount',
          href: '/api/actions/send-token?recipient={recipient}&amount={amount}',
          parameters: [
            {
              name: 'recipient',
              label: 'Recipient wallet address',
              pattern: '^[1-9A-HJ-NP-Z]{32,44}$',
              patternDescription: 'Valid Solana address',
              required: true,
            },
            {
              name: 'amount',
              label: 'Amount (BEZY)',
              pattern: '^[0-9]+(\\.[0-9]{1,6})?$',
              patternDescription: 'Positive number up to 6 decimals',
              required: true,
            },
          ],
        },
      ],
    },
  });
});

router.post('/send-token', async (req: Request, res: Response) => {
  const { account, recipient, amount } = req.body;

  try {
    // Create token transfer instruction
    const transaction = new Transaction().add(
      createTransferInstruction(
        new PublicKey(userTokenAccount),
        new PublicKey(recipientTokenAccount),
        new PublicKey(account),
        BigInt(Math.floor(parseFloat(amount) * 1e6)), // 6 decimals
        []
      )
    );

    const serialized = transaction.serialize({ requireAllSignatures: false });
    const base64 = Buffer.from(serialized).toString('base64');

    res.json({
      transaction: base64,
      message: `Transfer ${amount} BEZY to ${recipient}`,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create transaction' });
  }
});
```

### Example 3: Vote on Playlist

```typescript
router.get('/vote-playlist', (req: Request, res: Response) => {
  const { proposalId } = req.query;

  res.json({
    title: 'Vote on Playlist',
    icon: '🗳️',
    description: 'Cast your vote on the token-curated playlist',
    label: 'Vote',
    links: {
      actions: [
        {
          label: 'Vote Include',
          href: `/api/actions/vote-playlist?proposalId=${proposalId}&vote=include`,
        },
        {
          label: 'Vote Exclude',
          href: `/api/actions/vote-playlist?proposalId=${proposalId}&vote=exclude`,
        },
      ],
    },
  });
});

router.post('/vote-playlist', async (req: Request, res: Response) => {
  const { account, proposalId, vote } = req.body;

  try {
    // Create custom instruction for voting
    const voteInstruction = new TransactionInstruction({
      keys: [
        { pubkey: new PublicKey(account), isSigner: true, isWritable: true },
        { pubkey: new PublicKey(proposalId), isSigner: false, isWritable: true },
      ],
      programId: new PublicKey(REALMS_PROGRAM_ID),
      data: Buffer.from([voteType === 'include' ? 1 : 0]),
    });

    const transaction = new Transaction().add(voteInstruction);

    const serialized = transaction.serialize({ requireAllSignatures: false });
    const base64 = Buffer.from(serialized).toString('base64');

    res.json({
      transaction: base64,
      message: `Cast vote: ${vote}`,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create transaction' });
  }
});
```

---

## actions.json Configuration

The `actions.json` file maps your website routes to Action endpoints.

**Location**: `https://yourdomain.com/actions.json`

**Example Configuration**:
```json
{
  "rules": [
    {
      "pathPattern": "/donate/*",
      "apiPath": "/api/actions/donate/*"
    },
    {
      "pathPattern": "/vote/*",
      "apiPath": "/api/actions/vote/*"
    },
    {
      "pathPattern": "/trade/*",
      "apiPath": "https://api.example.com/actions/trade/*"
    }
  ]
}
```

**Path Pattern Operators**:
- `*` - Matches single path segment
- `**` - Matches zero or more segments (must be last)

**Endpoint for serving actions.json**:
```typescript
app.get('/actions.json', (req: Request, res: Response) => {
  res.json({
    rules: [
      {
        pathPattern: '/donate/*',
        apiPath: '/api/solana-actions/donate/*',
      },
      {
        pathPattern: '/vote/*',
        apiPath: '/api/solana-actions/vote/*',
      },
      {
        pathPattern: '/tip/*',
        apiPath: '/api/solana-actions/tip/*',
      },
    ],
  });
});
```

---

## SoundMoney Use Cases

### 1. Artist Tip Blink

**URL**: `solana-action:https://api.soundmoney.com/api/actions/tip?artistId=123&artistName=Drake`

**Features**:
- Preset amounts (1 SOL, 5 SOL)
- Custom amount input
- Direct SOL transfer to artist wallet

### 2. BEZY Token Vote

**URL**: `solana-action:https://api.soundmoney.com/api/actions/vote?proposalId=456`

**Features**:
- Vote Include/Exclude
- Token-weighted voting power
- Automatic reward calculation

### 3. Event Ticket Purchase

**URL**: `solana-action:https://api.soundmoney.com/api/actions/buy-ticket?eventId=789`

**Features**:
- Select ticket tier (General/VIP/Premium)
- Choose payment (SOL/BEZY)
- Preview transaction before signing

### 4. Playlist Token Purchase

**URL**: `solana-action:https://api.soundmoney.com/api/actions/buy-playlist-token?playlistId=101`

**Features**:
- Buy playlist governance tokens
- Lock-up period selection
- Staking rewards preview

---

## Testing & Deployment

### Local Testing

1. **Start your backend**:
   ```bash
   cd backend && npm run dev
   ```

2. **Use Blinks Inspector** (https://www.blinks.xyz/inspector):
   - Enter your action URL
   - Preview metadata
   - Test transaction creation
   - See full request/response

3. **Test with `solana-action:` protocol**:
   ```
   solana-action:http://localhost:3001/api/solana-actions/tip?artistId=123
   ```

### Production Deployment

1. **Ensure HTTPS** - Actions require HTTPS in production
2. **CORS Configuration** - All endpoints must allow cross-origin requests
3. **Test with Blinks** - Visit https://dial.to/ to test live links
4. **Monitor Performance** - Log all transaction creation requests

### Example Test Flow

```bash
# 1. Get metadata
curl http://localhost:3001/api/solana-actions/tip?artistId=123

# 2. Create transaction
curl -X POST http://localhost:3001/api/solana-actions/tip \
  -H "Content-Type: application/json" \
  -d '{
    "account": "4ZuPNrQA957BaKRWeGdFb9Rn5hSo1pumVBgkkyRtuSSz",
    "artistId": "123",
    "amount": "1"
  }'

# 3. Verify response contains base64 transaction
```

---

## Best Practices

### Security

✅ **DO:**
- Validate all user inputs server-side
- Use `requireAllSignatures: false` for unsigned transactions
- Verify account ownership for sensitive operations
- Rate limit transaction creation endpoints
- Log all action requests for auditing

❌ **DON'T:**
- Modify `feePayer` or `recentBlockhash` after client receives transaction
- Expose private keys or secret data in error messages
- Trust client-provided transaction data
- Allow unsigned transactions with sensitive permissions

### UX Design

✅ **DO:**
- Use action-oriented button labels ("Tip 1 SOL", not "Transaction")
- Show exact amounts in responses
- Provide clear error messages with actionable solutions
- Chain actions for multi-step workflows
- Include helpful descriptions

❌ **DON'T:**
- Use generic labels ("Execute", "Submit")
- Leave users guessing about transaction effects
- Create actions with no description
- Build complex workflows as single action
- Forget to test on mobile wallets

### Performance

✅ **DO:**
- Cache metadata responses (use HTTP caching headers)
- Optimize transaction creation (< 200ms ideal)
- Return early on validation failures
- Use connection pooling for RPC requests
- Monitor endpoint response times

❌ **DON'T:**
- Create transactions synchronously
- Make redundant RPC calls
- Fetch data unnecessarily
- Leave connections unclosed
- Ignore timeout errors

---

## Error Handling

### Common Errors

```typescript
// Invalid account format
if (!isValidSolanaAddress(account)) {
  return res.status(400).json({
    message: 'Invalid Solana wallet address',
  });
}

// Insufficient funds
if (balance < amount) {
  return res.status(400).json({
    message: `Insufficient balance. Need ${amount} SOL, have ${balance}`,
  });
}

// Transaction creation failure
try {
  const tx = createTransaction(...);
} catch (error) {
  return res.status(500).json({
    message: 'Transaction creation failed: ' + error.message,
  });
}
```

### GET Response Error Field

For non-fatal errors that shouldn't prevent UI rendering:

```typescript
router.get('/vote', (req, res) => {
  const { proposalId } = req.query;

  // Proposal not found but endpoint is working
  if (!proposalExists(proposalId)) {
    return res.json({
      title: 'Vote on Proposal',
      error: {
        message: `Proposal ${proposalId} not found`,
      },
      label: 'Vote',
      links: { actions: [] }, // Empty actions
    });
  }

  // Normal response
  res.json({
    title: 'Vote on Proposal',
    label: 'Vote',
    links: { actions: [...] },
  });
});
```

---

## Action Chaining

Chain multiple actions for complex workflows:

```typescript
// Step 1: Approve token spending
const approveAction = {
  href: '/api/actions/approve-spending',
  type: 'post',
};

// Step 2: Execute vote (after approval)
const voteAction = {
  href: '/api/actions/vote',
  type: 'post',
};

// First response includes link to next action
router.post('/approve-spending', (req, res) => {
  const transaction = createApprovalTx(...);

  res.json({
    transaction: Buffer.from(transaction.serialize()).toString('base64'),
    links: {
      next: voteAction, // Client follows to /vote after signing
    },
  });
});
```

---

## Integration Checklist

- [ ] Install `@solana/actions` package
- [ ] Create GET endpoints for each action
- [ ] Create POST endpoints for transaction creation
- [ ] Add CORS middleware with proper headers
- [ ] Implement input validation
- [ ] Add error handling with structured responses
- [ ] Set up `actions.json` file
- [ ] Test with Blinks Inspector
- [ ] Deploy to production (HTTPS)
- [ ] Monitor transaction creation metrics
- [ ] Document action URLs for sharing
- [ ] Test on mobile wallet extensions

---

## Resources

- **Solana Actions Spec**: https://solana.com/docs/clients/javascript#actions
- **Blinks Inspector**: https://www.blinks.xyz/inspector
- **Blinks Directory**: https://dial.to/
- **Express.js Guide**: https://expressjs.com/
- **@solana/actions SDK**: https://github.com/solana-developers/solana-actions
- **Example Implementations**: https://github.com/solana-developers/solana-actions/tree/main/examples

---

## Current SoundMoney Implementation

**Existing Endpoints** (in `backend/src/routes/solanaActions.ts`):
- `GET /api/solana-actions/buy` - Buy artist tokens
- `POST /api/solana-actions/buy` - Create buy transaction
- `GET /api/solana-actions/sell` - Sell artist tokens
- `POST /api/solana-actions/sell` - Create sell transaction
- `GET /api/solana-actions/tip` - Tip artist
- `POST /api/solana-actions/tip` - Create tip transaction
- `GET /api/solana-actions/swap` - Swap tokens
- `POST /api/solana-actions/swap` - Create swap transaction

**Service** (in `backend/src/services/solanaBlinkService.ts`):
- `generateBuyBlinkMetadata()` - Buy action metadata
- `generateSellBlinkMetadata()` - Sell action metadata
- `generateTipBlinkMetadata()` - Tip action metadata
- `buildBuyTransaction()` - Create buy transaction
- `buildSellTransaction()` - Create sell transaction
- `buildTipTransaction()` - Create tip transaction

---

## Next Steps

1. **Enable voting actions** - Integrate BEZY playlist voting
2. **Add event ticket actions** - Blink for ticket purchases
3. **Implement action chaining** - Multi-step governance flows
4. **Deploy actions.json** - Map routes to Action endpoints
5. **Test with Blinks** - Verify on wallet extensions
6. **Monitor metrics** - Track action usage and conversion

---

**Last Updated**: February 26, 2026
**Version**: 1.0
**Status**: Ready for implementation
