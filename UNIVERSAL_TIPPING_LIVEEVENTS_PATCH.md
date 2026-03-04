# LiveEventsScreen Integration Patch

**File**: `src/screens/LiveEventsScreen.tsx`
**Changes**: Add tipping modal integration
**Lines to modify**: 3 locations
**Time to implement**: 5 minutes

---

## 📍 Location 1: Add Import Statement

**File**: `src/screens/LiveEventsScreen.tsx`
**Line**: After existing imports (around line 20)

**ADD THIS**:
```tsx
import UniversalTippingModal from '../components/UniversalTippingModal';
```

**Context** (existing imports around this area):
```tsx
import { supabase } from '../services/supabaseService';
import { audioService } from '../services/audioService';
import { streamingHistoryService } from '../services/streamingHistoryService';
// ADD THE NEW IMPORT HERE ↓
import UniversalTippingModal from '../components/UniversalTippingModal';
```

---

## 📍 Location 2: Add State Variables

**File**: `src/screens/LiveEventsScreen.tsx`
**Line**: After existing state declarations (around line 45)

**ADD THESE**:
```tsx
// Universal Tipping
const [showTippingModal, setShowTippingModal] = useState(false);
```

**Context** (existing state around this area):
```tsx
const [showCelebration, setShowCelebration] = useState(false);
const [sessionEarnings, setSessionEarnings] = useState<{bzy: number, usd: number} | null>(null);
const animatedValue = useRef(new Animated.Value(0)).current;
// ADD THE NEW STATE HERE ↓
const [showTippingModal, setShowTippingModal] = useState(false);
```

---

## 📍 Location 3: Add Tip Button & Modal

**File**: `src/screens/LiveEventsScreen.tsx`
**Line**: In the artist actions section (around line 341-359)

**CHANGE THIS** (existing code):
```tsx
<View style={styles.artistActions}>
  <TouchableOpacity
    style={[
      styles.followButton,
      isFollowing && styles.followingButton
    ]}
    onPress={handleFollow}
  >
    <Text style={[
      styles.followButtonText,
      isFollowing && styles.followingButtonText
    ]}>
      {isFollowing ? 'Following' : 'Follow'}
    </Text>
  </TouchableOpacity>
  <View style={styles.liveNowBadge}>
    <Text style={styles.liveNowText}>live now</Text>
  </View>
</View>
```

**TO THIS** (with new tip button):
```tsx
<View style={styles.artistActions}>
  <TouchableOpacity
    style={[
      styles.followButton,
      isFollowing && styles.followingButton
    ]}
    onPress={handleFollow}
  >
    <Text style={[
      styles.followButtonText,
      isFollowing && styles.followingButtonText
    ]}>
      {isFollowing ? 'Following' : 'Follow'}
    </Text>
  </TouchableOpacity>

  {/* NEW: Send Tip Button */}
  <TouchableOpacity
    style={styles.tipButton}
    onPress={() => setShowTippingModal(true)}
  >
    <Text style={styles.tipButtonText}>💰 Tip</Text>
  </TouchableOpacity>

  <View style={styles.liveNowBadge}>
    <Text style={styles.liveNowText}>live now</Text>
  </View>
</View>
```

---

## 📍 Location 4: Add Modal at Bottom of JSX

**File**: `src/screens/LiveEventsScreen.tsx`
**Line**: Before the closing `</SafeAreaView>` tag (around line 1520)

**ADD THIS**:
```tsx
      {/* Universal Tipping Modal */}
      <UniversalTippingModal
        visible={showTippingModal}
        streamerAddress="5u3bvxZsPfVBhgJ2qR7jzK1mL8qNpDc9w4tVxC2nKwEz" // TODO: Replace with actual streamer address
        streamerName={LIVE_EVENT.artist}
        streamEventId={LIVE_EVENT.id}
        userAddress={currentUser?.wallet_address || undefined}
        onClose={() => setShowTippingModal(false)}
        onTipSent={(tip) => {
          console.log('✅ Tip sent:', tip);
          // Optional: Show success animation or notification
          // Optional: Refresh streamer stats
        }}
      />
    </SafeAreaView>
```

**Context** (end of render):
```tsx
        {/* End of main ScrollView content */}
      </ScrollView>

      {/* Celebration overlay (existing) */}
      {showCelebration && (
        {/* ... */}
      )}

      {/* NEW: Universal Tipping Modal goes here ↓ */}
      <UniversalTippingModal
        visible={showTippingModal}
        streamerAddress="5u3bvxZsPfVBhgJ2qR7jzK1mL8qNpDc9w4tVxC2nKwEz"
        streamerName={LIVE_EVENT.artist}
        streamEventId={LIVE_EVENT.id}
        userAddress={currentUser?.wallet_address || undefined}
        onClose={() => setShowTippingModal(false)}
        onTipSent={(tip) => {
          console.log('✅ Tip sent:', tip);
        }}
      />
    </SafeAreaView>
```

---

## 📍 Location 5: Add Styles

**File**: `src/screens/LiveEventsScreen.tsx`
**Line**: In the `StyleSheet.create()` at the bottom

**ADD THESE**:
```tsx
tipButton: {
  paddingHorizontal: 14,
  paddingVertical: 8,
  backgroundColor: '#FF6B6B',
  borderRadius: 8,
  marginLeft: 8,
  justifyContent: 'center',
  alignItems: 'center',
},
tipButtonText: {
  fontSize: 13,
  fontWeight: '600',
  color: '#fff',
},
```

**Context** (in styles object):
```tsx
const styles = StyleSheet.create({
  // ... existing styles ...

  followButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.brand.accent,
  },
  followingButton: {
    backgroundColor: colors.brand.accent,
  },

  // ADD NEW STYLES HERE ↓
  tipButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#FF6B6B',
    borderRadius: 8,
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tipButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },

  // ... rest of styles ...
});
```

---

## ✅ Quick Integration Checklist

- [ ] Add import for `UniversalTippingModal`
- [ ] Add `showTippingModal` state variable
- [ ] Add tip button next to follow button
- [ ] Add modal at bottom of JSX
- [ ] Add styles for tip button
- [ ] Test that modal opens when button pressed
- [ ] Test that modal closes when X pressed
- [ ] Update `streamerAddress` with actual address (see notes below)

---

## ⚠️ Important Notes

### 1. Streamer Address
The `streamerAddress` prop needs to be the actual wallet address of the streamer (Rogue X in this case):

```tsx
// Currently:
streamerAddress="5u3bvxZsPfVBhgJ2qR7jzK1mL8qNpDc9w4tVxC2nKwEz"

// Should be replaced with the actual streamer's wallet from your database:
streamerAddress={LIVE_EVENT.streamerAddress || '5u3bvxZsPfVBhgJ2qR7jzK1mL8qNpDc9w4tVxC2nKwEz'}
```

### 2. User Address
The `userAddress` comes from your auth context:

```tsx
// Option 1: From useCurrentUser hook (existing)
const { data: currentUser } = useCurrentUser();
userAddress={currentUser?.wallet_address}

// Option 2: From useAuth context (if different)
const { user } = useAuthContext();
userAddress={user?.wallet_address}

// Option 3: From Solana wallet context
const { publicKey } = useWallet();
userAddress={publicKey?.toBase58()}
```

### 3. Styling Customization

The tip button color is set to `#FF6B6B` (red). You can change it to match your theme:

```tsx
// Blue
backgroundColor: '#007AFF'

// Green
backgroundColor: '#4CAF50'

// Purple
backgroundColor: '#9C27B0'

// Orange
backgroundColor: '#FF9800'
```

---

## 🔄 Full Diff Summary

```diff
+ import UniversalTippingModal from '../components/UniversalTippingModal';

  const [isFollowing, setIsFollowing] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
+ const [showTippingModal, setShowTippingModal] = useState(false);

  <View style={styles.artistActions}>
    <TouchableOpacity ... >Follow</TouchableOpacity>
+   <TouchableOpacity style={styles.tipButton} onPress={() => setShowTippingModal(true)}>
+     <Text style={styles.tipButtonText}>💰 Tip</Text>
+   </TouchableOpacity>
    <View style={styles.liveNowBadge}>...</View>
  </View>

  </ScrollView>

+ <UniversalTippingModal
+   visible={showTippingModal}
+   streamerAddress="..."
+   streamerName={LIVE_EVENT.artist}
+   streamEventId={LIVE_EVENT.id}
+   userAddress={currentUser?.wallet_address}
+   onClose={() => setShowTippingModal(false)}
+   onTipSent={(tip) => console.log('Tip sent:', tip)}
+ />
</SafeAreaView>
```

---

## 🧪 After Integration

Once integrated, you should:

1. **Test the button**: Tap "💰 Tip" button on LiveEventsScreen
2. **Verify modal opens**: Modal should slide up
3. **Test chain selector**: Select different chains (Solana, Ethereum, etc.)
4. **Test token picker**: Select different tokens
5. **Test amount input**: Enter amounts and see USD conversion
6. **Test quick buttons**: Tap $1, $5, $10, $25 buttons
7. **Test send**: (Will need wallet integration for actual blockchain sending)

---

## 🚀 Next: Wallet Integration

To actually send tips on the blockchain, you need to:

1. **Get transaction from modal's `onTipSent` callback**
2. **Build Solana/Ethereum transaction** using your wallet SDK
3. **Sign with user's wallet** (Phantom, MetaMask, etc.)
4. **Submit transaction** and get signature
5. **Call `confirmTip()`** with transaction hash to mark as confirmed

Example:
```tsx
onTipSent={async (tip) => {
  try {
    // Build transaction
    const tx = await buildTippingTransaction(tip);

    // Sign with wallet
    const signature = await wallet.sign(tx);

    // Confirm in modal
    await tippingActions.confirmTip(
      tip.id,
      signature,
      tip.amount.token.chain
    );
  } catch (error) {
    console.error('Failed to send tip:', error);
  }
}}
```

---

## 📞 Support

For questions or issues with integration:
- Check `UNIVERSAL_TIPPING_INTEGRATION.md` for detailed docs
- Review `src/hooks/useUniversalTipping.ts` for hook API
- Review `src/components/UniversalTippingModal.tsx` for modal props

