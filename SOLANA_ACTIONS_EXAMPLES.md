# Solana Actions - Implementation Examples

## Complete Working Examples

This document shows practical implementations using the `solanaActionsService` for common SoundMoney use cases.

---

## Example 1: Simple SOL Tip Action

**Use Case**: Artists receive tips from fans

```typescript
// File: backend/src/routes/actionsExamples.ts

import { Router, Request, Response } from 'express';
import { solanaActionsService } from '../services/solanaActionsService';

const router = Router();

/**
 * GET /api/actions/examples/tip
 * Display tip options
 *
 * URL: http://localhost:3001/api/actions/examples/tip?artistName=Drake&artistWallet=FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v
 */
router.get('/examples/tip', async (req: Request, res: Response) => {
  try {
    const { artistName, artistWallet } = req.query;

    // Validate inputs
    if (!artistName || !artistWallet) {
      return res.status(400).json({
        message: 'Missing required parameters: artistName, artistWallet',
      });
    }

    // Validate wallet address
    if (!solanaActionsService.isValidAddress(String(artistWallet))) {
      return res.status(400).json({
        message: 'Invalid artist wallet address',
      });
    }

    // Return metadata with preset amounts
    const metadata = solanaActionsService.createSolTransferMetadata(
      `Tip ${artistName}`,
      '💎',
      `Send SOL directly to ${artistName}. Show your support!`,
      [
        {
          label: 'Tip 0.5 SOL',
          href: `/api/actions/examples/tip?artistName=${artistName}&artistWallet=${artistWallet}&amount=0.5`,
        },
        {
          label: 'Tip 1 SOL',
          href: `/api/actions/examples/tip?artistName=${artistName}&artistWallet=${artistWallet}&amount=1`,
        },
        {
          label: 'Tip 5 SOL',
          href: `/api/actions/examples/tip?artistName=${artistName}&artistWallet=${artistWallet}&amount=5`,
        },
        {
          label: 'Custom Amount',
          href: `/api/actions/examples/tip?artistName=${artistName}&artistWallet=${artistWallet}&amount={amount}`,
          parameters: [
            solanaActionsService.createParameter(
              'amount',
              'Amount in SOL',
              '^[0-9]+(\\.[0-9]{1,4})?$',
              'Positive number up to 4 decimals',
              true
            ),
          ],
        },
      ]
    );

    res.json(metadata);
  } catch (error) {
    console.error('Tip metadata error:', error);
    res.status(500).json({
      message: 'Failed to generate tip action',
    });
  }
});

/**
 * POST /api/actions/examples/tip
 * Create unsigned tip transaction
 */
router.post('/examples/tip', async (req: Request, res: Response) => {
  try {
    const { account, artistWallet, amount } = req.body;

    // Validate inputs
    const validation = solanaActionsService.validateParams(
      { account, artistWallet, amount },
      ['account', 'artistWallet', 'amount']
    );

    if (!validation.valid) {
      return res.status(400).json({
        message: validation.error,
      });
    }

    // Validate addresses
    if (!solanaActionsService.isValidAddress(account)) {
      return res.status(400).json({ message: 'Invalid account address' });
    }

    if (!solanaActionsService.isValidAddress(artistWallet)) {
      return res.status(400).json({ message: 'Invalid artist wallet' });
    }

    // Check balance
    const balance = await solanaActionsService.getBalance(account);
    const tipAmount = parseFloat(amount);

    if (balance < tipAmount) {
      return res.status(400).json({
        message: `Insufficient balance. You have ${balance.toFixed(4)} SOL, need ${tipAmount} SOL`,
      });
    }

    // Create transaction
    const transaction = await solanaActionsService.createSolTransferTransaction(
      account,
      artistWallet,
      tipAmount
    );

    res.json({
      transaction,
      message: `Tipping ${tipAmount} SOL to artist`,
    });
  } catch (error) {
    console.error('Tip transaction error:', error);
    res.status(500).json({
      message: error instanceof Error ? error.message : 'Failed to create transaction',
    });
  }
});

/**
 * Test this example:
 *
 * GET: http://localhost:3001/api/actions/examples/tip?artistName=Drake&artistWallet=FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v
 *
 * POST:
 * curl -X POST http://localhost:3001/api/actions/examples/tip \
 *   -H "Content-Type: application/json" \
 *   -d '{
 *     "account": "4ZuPNrQA957BaKRWeGdFb9Rn5hSo1pumVBgkkyRtuSSz",
 *     "artistWallet": "FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v",
 *     "amount": "1"
 *   }'
 */

export default router;
```

---

## Example 2: BEZY Token Transfer Action

**Use Case**: Send BEZY tokens to other users

```typescript
/**
 * GET /api/actions/examples/send-bezy
 * Display BEZY token send options
 */
router.get('/examples/send-bezy', async (req: Request, res: Response) => {
  try {
    const metadata = solanaActionsService.createTokenTransferMetadata(
      'Send BEZY Tokens',
      '📤',
      'Send BEZY tokens to another user. Community-driven token.',
      'BEZY',
      [
        {
          label: 'Send Custom Amount',
          href: '/api/actions/examples/send-bezy?recipient={recipient}&amount={amount}',
          parameters: [
            solanaActionsService.createParameter(
              'recipient',
              'Recipient Solana address',
              '^[1-9A-HJ-NP-Z]{32,44}$',
              'Valid Solana address (44 characters)',
              true
            ),
            solanaActionsService.createParameter(
              'amount',
              'Amount in BEZY',
              '^[0-9]+(\\.[0-9]{1,6})?$',
              'Positive number, max 6 decimals',
              true
            ),
          ],
        },
      ]
    );

    res.json(metadata);
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate send action' });
  }
});

/**
 * POST /api/actions/examples/send-bezy
 * Create BEZY token transfer transaction
 */
router.post('/examples/send-bezy', async (req: Request, res: Response) => {
  try {
    const { account, recipient, amount } = req.body;

    // Validate
    const validation = solanaActionsService.validateParams(
      { account, recipient, amount },
      ['account', 'recipient', 'amount']
    );

    if (!validation.valid) {
      return res.status(400).json({ message: validation.error });
    }

    if (!solanaActionsService.isValidAddress(account)) {
      return res.status(400).json({ message: 'Invalid sender address' });
    }

    if (!solanaActionsService.isValidAddress(recipient)) {
      return res.status(400).json({ message: 'Invalid recipient address' });
    }

    // In production, you would:
    // 1. Fetch sender's BEZY token account
    // 2. Fetch recipient's BEZY token account
    // 3. Check sender's balance
    // 4. Create token transfer instruction

    const bezyMint = 'CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap';
    // const senderTokenAccount = await getAssociatedTokenAddress(new PublicKey(bezyMint), new PublicKey(account));
    // const recipientTokenAccount = await getAssociatedTokenAddress(new PublicKey(bezyMint), new PublicKey(recipient));

    // For demo, use placeholder token accounts
    const senderTokenAccount = '7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh';
    const recipientTokenAccount = 'PLACEHOLDER_RECIPIENT_TOKEN_ACCOUNT';

    const transaction = await solanaActionsService.createTokenTransferTransaction(
      senderTokenAccount,
      recipientTokenAccount,
      account,
      parseFloat(amount),
      6 // BEZY has 6 decimals
    );

    res.json({
      transaction,
      message: `Sending ${amount} BEZY to ${recipient.slice(0, 8)}...`,
    });
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : 'Failed to create transaction',
    });
  }
});
```

---

## Example 3: Multi-Step Action (Chaining)

**Use Case**: Vote on playlist (with optional approval step)

```typescript
/**
 * Step 1: GET /api/actions/examples/vote-playlist
 * Display voting options
 */
router.get('/examples/vote-playlist', async (req: Request, res: Response) => {
  try {
    const { proposalId } = req.query;

    if (!proposalId) {
      return res.status(400).json({
        message: 'Missing proposalId parameter',
      });
    }

    // Check if proposal exists (in production)
    // const proposal = await getProposal(String(proposalId));

    const metadata = {
      title: 'Vote on Playlist',
      icon: '🗳️',
      description: 'Cast your token-weighted vote to include/exclude songs',
      label: 'Vote',
      links: {
        actions: [
          {
            label: 'Vote Include',
            href: `/api/actions/examples/vote-playlist?proposalId=${proposalId}&vote=include`,
          },
          {
            label: 'Vote Exclude',
            href: `/api/actions/examples/vote-playlist?proposalId=${proposalId}&vote=exclude`,
          },
        ],
      },
    };

    res.json(metadata);
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate voting action' });
  }
});

/**
 * Step 2: POST /api/actions/examples/vote-playlist
 * Create voting transaction with optional chaining
 */
router.post('/examples/vote-playlist', async (req: Request, res: Response) => {
  try {
    const { account, proposalId, vote } = req.body;

    const validation = solanaActionsService.validateParams(
      { account, proposalId, vote },
      ['account', 'proposalId', 'vote']
    );

    if (!validation.valid) {
      return res.status(400).json({ message: validation.error });
    }

    if (vote !== 'include' && vote !== 'exclude') {
      return res.status(400).json({ message: 'Vote must be include or exclude' });
    }

    // Create voting transaction (mock for example)
    // In production, build custom instruction for Realms governance
    const { blockhash } = await (require('@solana/web3.js').Connection.prototype.getLatestBlockhash || (() => ({ blockhash: 'mock' })))();

    const transaction = Buffer.from('mock_transaction').toString('base64');

    // Check if another action should follow
    const includesApproval = vote === 'include'; // Example logic

    if (includesApproval) {
      // Chain to a second action (e.g., confirmation)
      return res.json(
        solanaActionsService.createChainResponse(
          transaction,
          `Vote recorded: ${vote}. Confirm action to continue.`,
          `/api/actions/examples/vote-confirm?proposalId=${proposalId}`
        )
      );
    }

    // End chain
    res.json(
      solanaActionsService.createCompletionResponse(
        transaction,
        `Your vote (${vote}) has been recorded`
      )
    );
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : 'Failed to create vote',
    });
  }
});

/**
 * Step 3 (optional chained action): Confirmation
 */
router.post('/examples/vote-confirm', async (req: Request, res: Response) => {
  try {
    const { account, proposalId } = req.body;

    // Create confirmation transaction
    const transaction = Buffer.from('mock_confirmation').toString('base64');

    res.json(
      solanaActionsService.createCompletionResponse(
        transaction,
        'Vote confirmed! Check the explorer to see your transaction.'
      )
    );
  } catch (error) {
    res.status(500).json({ message: 'Confirmation failed' });
  }
});
```

---

## Example 4: Error Handling & Input Validation

**Use Case**: Robust error responses with helpful messages

```typescript
/**
 * POST /api/actions/examples/buy-ticket
 * Complete example with all error cases
 */
router.post('/examples/buy-ticket', async (req: Request, res: Response) => {
  try {
    const { account, eventId, tier } = req.body;

    // 1. Validate required fields
    if (!account || !eventId || !tier) {
      return res.status(400).json({
        message: 'Missing required fields: account, eventId, tier',
      });
    }

    // 2. Validate address format
    if (!solanaActionsService.isValidAddress(account)) {
      return res.status(400).json({
        message: `"${account}" is not a valid Solana address`,
      });
    }

    // 3. Validate tier selection
    const validTiers = ['general', 'vip', 'premium'];
    if (!validTiers.includes(tier.toLowerCase())) {
      return res.status(400).json({
        message: `Invalid ticket tier. Must be one of: ${validTiers.join(', ')}`,
      });
    }

    // 4. Check if event exists
    const ticketPrices: Record<string, number> = {
      general: 5,
      vip: 15,
      premium: 50,
    };

    const price = ticketPrices[tier.toLowerCase()];

    // 5. Check account balance
    const balance = await solanaActionsService.getBalance(account);
    if (balance < price) {
      return res.status(400).json({
        message: `Insufficient SOL. Ticket costs ${price} SOL, you have ${balance.toFixed(4)} SOL.
                  Please fund your wallet and try again.`,
      });
    }

    // 6. Create transaction
    const vendorWallet = 'FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v';
    const transaction = await solanaActionsService.createSolTransferTransaction(
      account,
      vendorWallet,
      price
    );

    // 7. Successful response
    res.json({
      transaction,
      message: `${tier.toUpperCase()} ticket (${price} SOL) - Event ID: ${eventId}`,
    });
  } catch (error) {
    console.error('Ticket purchase error:', error);

    // Generic error response
    res.status(500).json({
      message: 'An error occurred processing your ticket purchase. Please try again.',
    });
  }
});
```

---

## Testing These Examples

### Using cURL

```bash
# Test tip action GET
curl "http://localhost:3001/api/actions/examples/tip?artistName=Drake&artistWallet=FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v"

# Test tip action POST
curl -X POST http://localhost:3001/api/actions/examples/tip \
  -H "Content-Type: application/json" \
  -d '{
    "account": "4ZuPNrQA957BaKRWeGdFb9Rn5hSo1pumVBgkkyRtuSSz",
    "artistWallet": "FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v",
    "amount": "1"
  }'
```

### Using Blinks Inspector

1. Visit https://www.blinks.xyz/inspector
2. Enter your action URL: `http://localhost:3001/api/actions/examples/tip?artistName=Drake&artistWallet=FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v`
3. Click "Fetch Action"
4. Review metadata
5. Click an action button
6. Enter account address
7. See full request/response

### Using Solana Action Protocol

```
solana-action:http://localhost:3001/api/actions/examples/tip?artistName=Drake&artistWallet=FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v
```

Open this in a Blinks-compatible client (Dialect, Magic Eden, etc.)

---

## Integration into SoundMoney

### Step 1: Add Routes

```typescript
// In backend/src/server.ts

import actionsExamplesRoutes from './routes/actionsExamples';

app.use('/api/actions', actionsExamplesRoutes);
```

### Step 2: Add to actions.json

```typescript
// In backend/src/server.ts or separate endpoint

app.get('/actions.json', (req, res) => {
  res.json({
    rules: [
      {
        pathPattern: '/tip/*',
        apiPath: '/api/actions/examples/tip/*',
      },
      {
        pathPattern: '/send-bezy/*',
        apiPath: '/api/actions/examples/send-bezy/*',
      },
      {
        pathPattern: '/vote/*',
        apiPath: '/api/actions/examples/vote-playlist/*',
      },
      {
        pathPattern: '/buy-ticket/*',
        apiPath: '/api/actions/examples/buy-ticket/*',
      },
    ],
  });
});
```

### Step 3: Share Blink URLs

```javascript
// Generate shareable action URLs
const blinkUrl = solanaActionsService.generateActionUrl(
  'https://api.soundmoney.com',
  '/api/actions/examples/tip',
  {
    artistName: 'Drake',
    artistWallet: 'FMxPWXwfFjzimZKyo6i144D8FMoLPjoBX4VP2DzXTP2v',
  }
);

// Share on social media
// Twitter: Check out my music: [blink_url]
// Discord: Listen to my latest: [blink_url]
```

---

## Performance Optimization

### Caching Metadata

```typescript
import NodeCache from 'node-cache';

const cache = new NodeCache({ stdTTL: 300 }); // 5 min cache

router.get('/examples/tip', (req, res) => {
  const cacheKey = `tip_${req.query.artistWallet}`;
  const cached = cache.get(cacheKey);

  if (cached) {
    return res.json(cached);
  }

  // ... generate metadata ...

  cache.set(cacheKey, metadata);
  res.json(metadata);
});
```

### Rate Limiting

```typescript
import rateLimit from 'express-rate-limit';

const actionLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // Limit each IP to 100 requests per windowMs
});

app.post('/api/actions/examples/*', actionLimiter, (req, res) => {
  // Handle request
});
```

---

**Ready to implement? Start with Example 1 (Simple Tip) and expand from there!**
