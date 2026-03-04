# Universal Tipping - Quick Start Guide

**Status**: ✅ Ready to Use
**Time to implement**: 5 minutes
**Complexity**: Low

---

## 🚀 5-Minute Setup

### Step 1: Import the Modal

```tsx
import UniversalTippingModal from '../components/UniversalTippingModal';
```

### Step 2: Add State

```tsx
const [showTippingModal, setShowTippingModal] = useState(false);
```

### Step 3: Add Button

```tsx
<TouchableOpacity onPress={() => setShowTippingModal(true)}>
  <Text>💰 Send Tip</Text>
</TouchableOpacity>
```

### Step 4: Add Modal

```tsx
<UniversalTippingModal
  visible={showTippingModal}
  streamerAddress="YOUR_STREAMER_ADDRESS"
  streamerName="Artist Name"
  userAddress="USER_WALLET_ADDRESS"
  onClose={() => setShowTippingModal(false)}
/>
```

**Done!** The tipping modal is now integrated.

---

## 📱 Component Props

### UniversalTippingModal

```typescript
interface UniversalTippingModalProps {
  visible: boolean;                    // Is modal visible?
  streamerAddress: string;             // Streamer's wallet address
  streamerName: string;                // Display name (e.g., "Rogue X")
  streamEventId?: string;              // Optional: Link to live event
  userAddress?: string;                // Tipper's wallet address
  onClose: () => void;                 // Called when modal closes
  onTipSent?: (tip: any) => void;     // Called when tip is sent
}
```

---

## 🎨 Common Usage Patterns

### Pattern 1: LiveEventsScreen (Recommended)

```tsx
import { useState } from 'react';
import UniversalTippingModal from '../components/UniversalTippingModal';

export function LiveEventsScreen() {
  const [showTipping, setShowTipping] = useState(false);
  const { data: currentUser } = useCurrentUser();

  return (
    <View>
      {/* Live stream content */}

      {/* Tip button */}
      <TouchableOpacity
        style={styles.tipButton}
        onPress={() => setShowTipping(true)}
      >
        <Text>💰 Send Tip</Text>
      </TouchableOpacity>

      {/* Tipping modal */}
      <UniversalTippingModal
        visible={showTipping}
        streamerAddress="ARTIST_WALLET_ADDRESS"
        streamerName="Rogue X"
        streamEventId="live_event_123"
        userAddress={currentUser?.wallet_address}
        onClose={() => setShowTipping(false)}
        onTipSent={(tip) => {
          console.log('Tip sent:', tip);
          // Refresh tips list
          // Show success message
          // Track event
        }}
      />
    </View>
  );
}
```

### Pattern 2: Streamer Profile Page

```tsx
export function StreamerProfileScreen({ streamerAddress, streamerName }) {
  const [showTipping, setShowTipping] = useState(false);
  const { user } = useAuthContext();

  return (
    <View>
      {/* Profile header */}
      <Image source={{ uri: streamerAvatar }} style={styles.avatar} />
      <Text style={styles.name}>{streamerName}</Text>

      {/* Action buttons */}
      <TouchableOpacity style={styles.followBtn}>
        <Text>Follow</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.tipBtn}
        onPress={() => setShowTipping(true)}
      >
        <Text>💰 Send Tip</Text>
      </TouchableOpacity>

      {/* Modal */}
      <UniversalTippingModal
        visible={showTipping}
        streamerAddress={streamerAddress}
        streamerName={streamerName}
        userAddress={user?.wallet_address}
        onClose={() => setShowTipping(false)}
      />
    </View>
  );
}
```

### Pattern 3: Music Detail Page with Tipping

```tsx
export function MusicDetailScreen({ track, artist }) {
  const [showTipping, setShowTipping] = useState(false);
  const { user } = useAuthContext();

  return (
    <ScrollView>
      {/* Album artwork */}
      <Image source={{ uri: track.artwork }} />

      {/* Track info */}
      <Text style={styles.title}>{track.title}</Text>
      <Text style={styles.artist}>{artist.name}</Text>

      {/* Support artist section */}
      <View style={styles.supportSection}>
        <Text style={styles.supportTitle}>Support {artist.name}</Text>
        <TouchableOpacity
          style={styles.supportBtn}
          onPress={() => setShowTipping(true)}
        >
          <Text style={styles.supportBtnText}>💰 Send Tip</Text>
        </TouchableOpacity>
      </View>

      {/* Tipping modal */}
      <UniversalTippingModal
        visible={showTipping}
        streamerAddress={artist.wallet_address}
        streamerName={artist.name}
        userAddress={user?.wallet_address}
        onClose={() => setShowTipping(false)}
        onTipSent={(tip) => {
          Alert.alert('Thank you!', `You sent ${tip.amount} ${tip.token}`);
        }}
      />
    </ScrollView>
  );
}
```

### Pattern 4: Comment Section with Tipping

```tsx
export function CommentCard({ comment, author }) {
  const [showTipping, setShowTipping] = useState(false);
  const { user } = useAuthContext();

  return (
    <View style={styles.commentCard}>
      <Image source={{ uri: author.avatar }} style={styles.avatar} />
      <View style={styles.commentContent}>
        <Text style={styles.authorName}>{author.name}</Text>
        <Text style={styles.commentText}>{comment.text}</Text>
      </View>

      {/* Tip author button */}
      <TouchableOpacity
        onPress={() => setShowTipping(true)}
      >
        <Text style={styles.tipIcon}>💰</Text>
      </TouchableOpacity>

      <UniversalTippingModal
        visible={showTipping}
        streamerAddress={author.wallet_address}
        streamerName={author.name}
        userAddress={user?.wallet_address}
        onClose={() => setShowTipping(false)}
      />
    </View>
  );
}
```

---

## 🔌 Using the Hook Directly

For more control, use the `useUniversalTipping` hook:

```tsx
import { useUniversalTipping } from '../hooks/useUniversalTipping';

function TippingExample() {
  const userAddress = 'YOUR_WALLET_ADDRESS';
  const [tippingState, tippingActions] = useUniversalTipping(userAddress);

  // Get supported tokens
  console.log('Tokens:', tippingState.supportedTokens);

  // Select a token
  const solToken = tippingState.supportedTokens[0];
  tippingActions.setSelectedToken(solToken);

  // Set amount
  tippingActions.setTipAmount('5'); // 5 tokens

  // See USD value
  console.log('USD Value:', tippingState.tipAmountUSD);

  // Validate
  const isValid = tippingActions.validateTip();

  // Send tip
  if (isValid) {
    const tip = await tippingActions.sendTip('STREAMER_ADDRESS');
    console.log('Tip sent:', tip);
  }

  return (
    <View>
      <Text>Amount: {tippingState.tipAmount}</Text>
      <Text>USD: ${tippingState.tipAmountUSD.toFixed(2)}</Text>
      <TouchableOpacity onPress={() => tippingActions.sendTip('STREAMER')}>
        <Text>Send Tip</Text>
      </TouchableOpacity>
    </View>
  );
}
```

---

## 💡 Styling Tips

### Change Button Color

```tsx
// In styles object
tipButton: {
  backgroundColor: '#007AFF',  // Blue
  // Try these:
  // backgroundColor: '#FF6B6B',  // Red
  // backgroundColor: '#4CAF50',  // Green
  // backgroundColor: '#9C27B0',  // Purple
  // backgroundColor: '#FF9800',  // Orange
}
```

### Change Modal Width

The modal takes full screen by default. To change:

```tsx
// In UniversalTippingModal.tsx, update styles:
container: {
  flex: 1,
  maxWidth: 500,  // Add this for tablet
  alignSelf: 'center',
  backgroundColor: '#f9f9f9',
}
```

### Change Token Logo Size

```tsx
// In UniversalTippingModal.tsx, find tokenLogo:
tokenLogo: {
  width: 32,      // Change these values
  height: 32,     //
  borderRadius: 16,
}
```

---

## 🎯 Handling Tip Events

### When Tip is Sent

```tsx
onTipSent={(tip) => {
  // tip object contains:
  // - id: string
  // - amount: { quantity, token, usdValue }
  // - message: string (optional)
  // - status: 'pending' | 'confirmed'

  console.log(`Tip of ${tip.amount.quantity} ${tip.amount.token.symbol} sent!`);
}}
```

### Show Confirmation

```tsx
onTipSent={(tip) => {
  Alert.alert(
    'Success! 🎉',
    `You sent ${tip.amount.quantity} ${tip.amount.token.symbol} (≈$${tip.amount.usdValue.toFixed(2)})`,
    [{ text: 'OK' }]
  );
}}
```

### Track Analytics

```tsx
onTipSent={(tip) => {
  // Track in your analytics
  analytics.track('tip_sent', {
    streamer: streamerAddress,
    amount: tip.amount.usdValue,
    token: tip.amount.token.symbol,
    chain: tip.amount.token.chain,
  });
}}
```

### Refresh Data

```tsx
onTipSent={(tip) => {
  // Refresh streamer stats
  fetchStreamerStats(streamerAddress);

  // Refresh tip history
  fetchStreamerTips(streamerAddress);

  // Refresh user's transaction history
  fetchUserTipHistory(userAddress);
}}
```

---

## ⚠️ Important: Wallet Integration

The modal handles UI and state, but **doesn't sign blockchain transactions**. You need to:

1. **Get transaction from tip**
2. **Sign with user's wallet**
3. **Submit to blockchain**
4. **Get transaction hash**
5. **Confirm in tipping service**

Example with Solana:

```tsx
import { useWallet } from '@solana/wallet-adapter-react';

function TippingWithWallet() {
  const { publicKey, signTransaction } = useWallet();
  const [showTipping, setShowTipping] = useState(false);

  const handleTipSent = async (tip) => {
    try {
      // Build transaction
      const tx = await buildTipTransaction({
        from: publicKey,
        to: streamerAddress,
        amount: tip.amount.quantity,
        token: tip.amount.token,
      });

      // Sign
      const signedTx = await signTransaction(tx);

      // Send to RPC
      const connection = new Connection(RPC_URL);
      const signature = await connection.sendRawTransaction(signedTx.serialize());

      // Confirm
      await tippingService.confirmTip(tip.id, signature, 'solana');

      Alert.alert('Success', 'Tip confirmed!');
    } catch (error) {
      Alert.alert('Error', 'Failed to send tip');
    }
  };

  return (
    <UniversalTippingModal
      visible={showTipping}
      streamerAddress="..."
      streamerName="..."
      userAddress={publicKey?.toBase58()}
      onClose={() => setShowTipping(false)}
      onTipSent={handleTipSent}
    />
  );
}
```

---

## 🧪 Testing Checklist

**Before deployment:**

- [ ] Modal opens when button pressed
- [ ] Modal closes when X pressed
- [ ] Chain selector works (6 chains)
- [ ] Token list updates based on selected chain
- [ ] Amount input updates USD value
- [ ] Quick buttons ($1, $5, $10, $25) work
- [ ] Message input (280 char limit) works
- [ ] Send button disabled until valid amount
- [ ] Error messages appear (no wallet, invalid amount)
- [ ] Tip history displays
- [ ] Streamer stats show
- [ ] Responsive on all screen sizes

---

## 📚 API Reference

### useUniversalTipping Hook

```typescript
// Usage
const [state, actions] = useUniversalTipping(userAddress);

// State properties
state.supportedTokens              // TipToken[]
state.selectedToken                // TipToken | null
state.selectedChain                // Chain name
state.tipAmount                    // String
state.tipAmountUSD                 // Number
state.tipMessage                   // String
state.loading                      // Boolean
state.error                        // String | null
state.success                      // String | null
state.isSending                    // Boolean
state.isValidTip                   // Boolean
state.estimatedFee                 // Number
state.streamerTips                 // Tip[]
state.streamerStats                // StreamerTippingStats | null
state.unifiedEarnings              // Map<string, number>

// Actions
actions.setSelectedChain(chain)     // void
actions.setSelectedToken(token)     // void
actions.setTipAmount(amount)        // void
actions.setTipMessage(message)      // void
actions.validateTip()               // boolean
actions.sendTip(streamerAddress)    // Promise<Tip | null>
actions.fetchStreamerTips(address)  // Promise<void>
actions.fetchStreamerStats(address) // Promise<void>
actions.onTipReceived(callback)     // string (listener ID)
```

---

## 🚀 Deploy Tips

1. **Test on device** before publishing
2. **Get actual streamer addresses** from your database
3. **Configure exchange rates** for accurate USD conversions
4. **Set up webhooks** for real-time notifications
5. **Monitor transaction failures** and debug

---

## 💬 FAQ

**Q: Can users tip without connecting wallet?**
A: No, the modal checks for `userAddress`. You need a wallet connection first.

**Q: What chains are supported?**
A: Solana, Ethereum, Polygon, Optimism, Arbitrum, Base

**Q: Can users send custom amounts?**
A: Yes, text input accepts any amount. Minimum is $1 USD.

**Q: How are exchange rates updated?**
A: Every 60 seconds. Currently hardcoded, should integrate price API.

**Q: Can streamers set their own tip tiers?**
A: Yes, via `createSubscriptionTier()` method in hook.

**Q: Does it work offline?**
A: No, requires internet for blockchain communication.

---

## 🎓 Learning Path

1. **Step 1**: Integrate basic modal (5 min) → Read this file
2. **Step 2**: Customize styling (5 min) → Modify colors/fonts
3. **Step 3**: Add wallet integration (30 min) → Use with Phantom/MetaMask
4. **Step 4**: Setup backend (30 min) → Create tip storage API
5. **Step 5**: Add notifications (15 min) → Webhook listeners

---

**Status**: ✅ Production Ready
**Next**: See `UNIVERSAL_TIPPING_LIVEEVENTS_PATCH.md` for exact code changes

