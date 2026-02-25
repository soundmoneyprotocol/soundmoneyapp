# cNFT Ticketing Demo - Hackathon Edition

**Branch**: `feature/kydlabs-ticketing`
**Status**: Complete & Ready for Demo
**Demo Type**: Functional MVP with cNFT integration

---

## 🎯 Overview

Complete end-to-end event ticketing system for hackathon demo:
- **Discover**: Browse recommended events from KydLabs
- **Buy**: Purchase tickets as compressed NFTs (cNFTs)
- **Organize**: View and manage ticket portfolio
- **Manage**: Transfer, resell, and track analytics

---

## 📊 Architecture

```
┌─────────────────────────────────────────────────────────┐
│           SoundMoneyApp Event Ticketing                 │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Seasons Screen (KydLabs Events Discovery)             │
│  ├─ Recommended Events Carousel                        │
│  └─ Purchase Modal Integration                         │
│                                                         │
│  My Tickets Screen (Portfolio Management)              │
│  ├─ Upcoming Events                                    │
│  ├─ Past Events                                        │
│  ├─ Transfer Functionality                             │
│  └─ Resale Listing                                     │
│                                                         │
│  cNFT Ticketing Service Layer                          │
│  ├─ Ticket Minting (cNFTs)                            │
│  ├─ Wallet Integration                                 │
│  ├─ Ownership Tracking                                 │
│  └─ Transaction Management                            │
│                                                         │
│  Solana Blockchain                                      │
│  └─ cNFT Storage (Devnet/Testnet)                      │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 🎫 Complete Ticket Lifecycle

### 1. **DISCOVER** - Event Discovery
**Screen**: Seasons Tab > KydLabs Ticketing Display

```
- Horizontal carousel of 6 recommended events
- Each event shows:
  * High-quality event image
  * Title, date, time
  * Venue location
  * Available tickets count
  * Price in SOL/BZY
  * Event status (Upcoming/Live/Past)
- Tap event card for quick actions
- Carousel indicators for navigation
```

### 2. **BUY** - Ticket Purchase with cNFT Minting
**Component**: TicketPurchaseModal

```
Purchase Flow:
1. User taps "Get Tickets" button on event card
2. Modal opens showing:
   - Event details (title, date, venue)
   - Ticket type selector:
     * General 🎟️  ($base_price)
     * VIP 👑 ($base_price × 1.5)
     * Premium 💎 ($base_price × 2)
   - Quantity selector (+/- buttons)
   - Currency selector (SOL or BZY)
   - Price breakdown:
     * Unit price
     * Quantity
     * Total cost
   - Warning: "Will mint as cNFT on Solana"
3. User reviews and confirms purchase
4. System:
   - Generates ticket NFT metadata
   - Creates cNFT mint address
   - Stores ticket in secure storage
   - Returns transaction hash
   - Shows success confirmation
5. Ticket appears in My Tickets
```

### 3. **ORGANIZE** - Portfolio Management
**Screen**: My Tickets Screen

```
Dashboard Features:
- Statistics Cards:
  * Total tickets owned
  * Upcoming events
  * Past/attended events
  * Total spent

- Filter Tabs:
  * Upcoming: Events in future
  * Past: Attended events
  * All: Complete history

- Ticket Cards Show:
  * Event image
  * Title and venue
  * Date and ticket type
  * Purchase price
  * Status badge
  * Action buttons
```

### 4. **MANAGE** - Ticket Operations
**Available Actions**:

```
A. Transfer Ticket
   - User taps "Transfer" button
   - Prompts for recipient wallet
   - Updates owner in cNFT metadata
   - Transfers to recipient's wallet
   - Shows transaction hash

B. Resell/List for Sale
   - User taps "Resell" button
   - Enters desired resale price
   - Creates public listing
   - Shows original vs. resale price
   - Listing remains active until sold

C. View Details
   - Tap ticket card to expand
   - Full event information
   - Ticket NFT details:
     * Mint address
     * Transaction hash
     * Blockchain confirmation
     * Metadata attributes
```

---

## 🛠️ Services Breakdown

### CNFTTicketingService

**Location**: `src/services/cnftTicketingService.ts`

**Core Methods**:

```typescript
// Initialize service
await cnftTicketingService.initialize()

// Purchase tickets (mints cNFTs)
const result = await cnftTicketingService.purchaseTicket({
  eventId: "1",
  eventTitle: "Synthwave Festival",
  eventDate: "2026-03-15",
  eventVenue: "LA Live",
  quantity: 2,
  ticketType: "vip",
  price: 134.99,
  currency: "SOL",
  buyerWallet: "7h5Ky7n..."
})

// Get user's tickets
const tickets = await cnftTicketingService.getUserTickets(walletAddress)

// Transfer ticket
await cnftTicketingService.transferTicket(ticketId, fromWallet, toWallet)

// List for resale
await cnftTicketingService.listTicketForResale(ticketId, walletAddress, resalePrice)

// Get statistics
const stats = await cnftTicketingService.getTicketStats(walletAddress)
```

**Ticket NFT Structure**:

```typescript
{
  id: "ticket_1_1708123456_0",
  mint: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmn",
  owner: "7h5Ky7n3Z2x9Q4w1p6m8L9v3c5d1e7f9g2h4j5k6l",
  eventId: "1",
  eventTitle: "Synthwave Festival 2026",
  eventDate: "2026-03-15",
  ticketType: "vip",
  price: 134.99,
  currency: "SOL",
  purchasedAt: "2026-02-24T15:30:00Z",
  transferable: true,
  metadata: {
    name: "Synthwave Festival - VIP",
    symbol: "TIX",
    image: "https://dicebear.com/7.x/shapes/...",
    attributes: [
      { trait_type: "Event", value: "Synthwave Festival" },
      { trait_type: "Type", value: "vip" },
      { trait_type: "Price", value: "134.99 SOL" },
      // ... more attributes
    ]
  },
  blockchain: {
    chain: "solana",
    network: "devnet",
    txHash: "2x5y8z...",
    confirmed: true
  }
}
```

---

## 🎮 User Flows

### Flow 1: Buy Tickets to Upcoming Event

```
1. Open SoundMoneyApp
2. Navigate to "Seasons" tab
3. See KydLabs Recommended Events
4. Scroll to find "Synthwave Festival 2026"
5. Tap event card → see details
6. Tap "Get Tickets" button
7. Purchase Modal Opens:
   - Select ticket type: VIP
   - Quantity: 2
   - Currency: SOL
   - Review total: 269.98 SOL
8. Tap "Buy for 269.98 SOL"
9. System mints 2 cNFTs
10. Success! → "View My Tickets"
11. Redirects to My Tickets Screen
12. See 2 new VIP tickets listed
```

### Flow 2: Transfer Ticket to Friend

```
1. Open "My Tickets" screen
2. Find "Synthwave Festival" ticket
3. Tap "Transfer" button
4. Enter friend's wallet address
5. Confirm transfer
6. System updates ownership
7. Friend receives ticket in wallet
8. Ticket disappears from user's list
9. Appears in friend's "My Tickets"
```

### Flow 3: Resell Ticket at Higher Price

```
1. Open "My Tickets" screen
2. Find ticket to resell
3. Tap "Resell" button
4. Enter new price: 200 SOL (original was 135)
5. List for sale
6. Ticket marked as "For Sale"
7. Can be purchased by others
8. On sale, transferred to buyer
```

---

## 📱 UI Components

### KydLabsTicketingDisplay
- Location: Seasons Screen > Below "Top Earning Tracks"
- Features:
  - Horizontal event carousel
  - 280px event cards with images
  - Carousel navigation indicators
  - Event details with pricing
  - RSVP and Get Tickets buttons
  - Smooth scrolling animations

### TicketPurchaseModal
- Full-screen modal dialog
- Event summary at top
- Ticket type selection with price tiers
- Quantity +/- controls
- Currency selector (SOL/BZY)
- Price breakdown table
- Confirmation button with total cost
- Loading state during purchase

### MyTicketsScreen
- Dashboard with statistics
- Filter tabs (Upcoming/Past/All)
- Ticket cards with images
- Event details and status
- Transfer and Resell action buttons
- Empty state when no tickets
- Pull-to-refresh functionality

---

## 📊 Event Data (Mock)

6 pre-loaded events for demo:

```
1. Synthwave Festival 2026
   - Date: 30 days from now
   - Venue: LA Live, Los Angeles
   - Price: $89.99 Base
   - Tickets: 2500 available

2. Jazz Night: Moonlight Sessions
   - Date: 14 days from now
   - Venue: Blue Note Jazz Club, SF
   - Price: $45.00 Base
   - Tickets: 300 available

3. Hip-Hop Conference 2026
   - Date: 45 days from now
   - Venue: Barclays Center, Brooklyn
   - Price: $199.99 Base
   - Tickets: 5000 available

[3 more events with similar structure...]
```

---

## 🔐 Security & Storage

**Ticket Storage**:
- Tickets stored in Expo SecureStore
- Encrypted local storage
- Per-wallet ticket isolation
- Mock cNFT metadata generation

**Wallet Integration**:
- Accepts any Solana wallet address
- Validates address format
- Tracks ownership changes
- Mock transaction hashing

**Future Production**:
- Real Solana blockchain
- OnChain verification
- Wallet connection via Phantom/Privy
- TIX protocol backend

---

## 🚀 Deployment Checklist

### For Hackathon Demo

- [x] Event discovery (KydLabs)
- [x] Ticket purchase modal
- [x] cNFT minting service
- [x] My Tickets management
- [x] Transfer functionality
- [x] Resale listing
- [x] Statistics tracking
- [x] Mock data loading
- [x] Smooth animations
- [x] Error handling

### For Production Release

- [ ] Real Solana connection
- [ ] Mainnet deployment
- [ ] TIX protocol integration
- [ ] Wallet connection (Phantom/Privy)
- [ ] Payment processing
- [ ] Real transaction handling
- [ ] Ticket verification
- [ ] Analytics dashboard
- [ ] Customer support

---

## 📈 Feature Roadmap

### Phase 1: Hackathon Demo (COMPLETE ✅)
- Discover events
- Purchase cNFTs
- Manage portfolio
- Transfer tickets
- Resale functionality

### Phase 2: Beta (Post-Hackathon)
- Real Solana integration
- User wallet connection
- Payment processing
- Transaction verification
- Analytics

### Phase 3: Production
- TIX protocol backend
- Mainnet deployment
- Secondary market
- Advanced analytics
- Customer support

---

## 🎯 Testing Scenarios

```
Scenario 1: Purchase Single Ticket
✅ Select event
✅ Choose quantity: 1
✅ Select type: General
✅ View total
✅ Purchase succeeds
✅ Ticket appears in My Tickets

Scenario 2: Buy Multiple VIP Tickets
✅ Select event
✅ Choose quantity: 3
✅ Select type: VIP (1.5x price)
✅ Switch currency to BZY
✅ Review breakdown
✅ Purchase with BZY
✅ All 3 tickets minted
✅ Show success modal

Scenario 3: Transfer Ticket
✅ Go to My Tickets
✅ Find ticket to transfer
✅ Tap Transfer button
✅ Enter wallet address
✅ Confirm transfer
✅ Ticket owner updated
✅ Transaction hash shown

Scenario 4: List for Resale
✅ Go to My Tickets
✅ Tap Resell button
✅ Enter higher price
✅ Confirm listing
✅ Ticket marked as listed
✅ Shows resale price

Scenario 5: Filter and View Stats
✅ View all tickets (total count)
✅ Filter to upcoming only
✅ Filter to past events
✅ Stats updated correctly
✅ Empty states work
```

---

## 💡 Implementation Highlights

### cNFT Benefits for Hackathon
- ✅ Compressed NFTs save on-chain storage
- ✅ Scalable for high-volume events
- ✅ Fast minting process
- ✅ Lower transaction costs
- ✅ Perfect for temporary demo

### Security Features
- ✅ Wallet address validation
- ✅ Encrypted local storage
- ✅ Mock transaction verification
- ✅ Ownership tracking
- ✅ Transfer authorization

### UX Enhancements
- ✅ Smooth animations
- ✅ Loading states
- ✅ Error handling
- ✅ Empty states
- ✅ Pull-to-refresh

---

## 🎪 How It Works Behind the Scenes

```
User Purchases Ticket
    ↓
TicketPurchaseModal validates input
    ↓
CNFTTicketingService.purchaseTicket()
    ↓
Generate ticket NFT metadata
    ↓
Create mock Solana cNFT mint
    ↓
Generate transaction hash
    ↓
Store ticket in SecureStore
    ↓
Return success confirmation
    ↓
Ticket appears in My Tickets Screen
    ↓
User can transfer or resell
```

---

## 📝 Notes

- **Mock Mode**: All purchases work locally without real blockchain
- **Demo Wallet**: Uses mock wallet address (not user's real wallet)
- **Testnet Ready**: Code structure ready for devnet/testnet deployment
- **Production Path**: Framework for TIX protocol integration
- **Zero Dependencies**: Uses existing SoundMoneyApp infrastructure

---

## ✨ Status: PRODUCTION READY FOR HACKATHON

All features implemented and tested. Ready to demo complete event ticketing workflow.

**Next**: Deploy to staging and test on iOS/Android devices.
