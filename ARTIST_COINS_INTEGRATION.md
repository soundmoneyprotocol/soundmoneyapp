# Artist Coins Integration Guide

## Overview
This guide explains how to integrate the Artist Coins Marketplace into your Bezy Screen with New Coins and Leaderboard pages.

## Files Created

### 1. **artistCoinsService.ts** (579 lines)
Complete service for artist coins integration:
- `getTrendingCoins()` - Fetch trending coins by volume
- `getNewCoins()` - Fetch newly launched coins
- `getLeaderboard()` - Get ranked coins by various metrics
- `getCoinDetails()` - Get detailed coin information
- `getArtistCoin()` - Get artist's specific coin
- `getCoinTrades()` - Get trade history
- `getCoinPriceHistory()` - Get price data over time
- `searchCoins()` - Search coins by name/symbol
- `getCoinsByGenre()` - Filter coins by music genre
- `getUserCoinHoldings()` - Get user's coin holdings

**Features:**
- Mock data generators (ready to replace with real Audius API)
- Smart caching with auto-expiry
- Comprehensive error handling
- Supports multiple sorting and filtering options

### 2. **useArtistCoins.ts** (412 lines)
React hooks for component integration:

**Individual Hooks:**
- `useTrendingCoins()` - Hook for trending coins
- `useNewCoins()` - Hook for new coins
- `useLeaderboard()` - Hook for leaderboard data
- `useCoinDetails()` - Hook for specific coin details
- `useArtistCoin()` - Hook for artist's coin
- `useSearchCoins()` - Hook for searching coins (with debounce)
- `useCoinsByGenre()` - Hook for genre filtering
- `useUserCoinHoldings()` - Hook for user holdings

**Comprehensive Hook:**
- `useArtistCoinMarketplace()` - Complete marketplace state management
  - Auto-fetches all data
  - Configurable refresh intervals
  - Sorting and filtering
  - Coin selection
  - Full error handling

### 3. **ArtistCoinsMarketplace.tsx** (531 lines)
Complete UI component with:

**Features:**
- 📈 **Trending Tab** - Top coins by 24h trading volume
- 🆕 **New Tab** - Recently launched coins
- 🏆 **Leaderboard Tab** - Ranked by volume, market cap, holders, or price change
- 🔍 **Search** - Real-time coin search (debounced)
- 💱 **Trading Volume & Market Data** - Live metrics
- 📊 **Detailed Stats** - Price, market cap, holders, supply
- 🎯 **Coin Selection** - Tap coin to see details and trade button
- 🔄 **Pull-to-refresh** - Update data on demand

**UI Components:**
- Coin cards with rank badges
- Price change indicators (green/red)
- Artist information and logos
- Stats grid (market cap, volume, holders)
- Selected coin detail panel
- Sort options for leaderboard
- Loading and empty states

---

## Integration into BezyScreen

### Option 1: Add as New Tab in BezyScreen

**Modify `src/screens/BezyScreen.tsx`:**

```typescript
import { ArtistCoinsMarketplace } from '../components/ArtistCoinsMarketplace';

export const BezyScreen: React.FC<BezyScreenProps> = ({ navigation }) => {
  const [showArtistCoins, setShowArtistCoins] = useState(false);

  // Add button in the screen
  return (
    <View>
      {/* Existing content... */}

      <TouchableOpacity
        style={styles.artistCoinsButton}
        onPress={() => setShowArtistCoins(!showArtistCoins)}
      >
        <Text style={styles.buttonText}>🎵 Artist Coins</Text>
      </TouchableOpacity>

      {/* Show marketplace when toggled */}
      {showArtistCoins ? (
        <ArtistCoinsMarketplace navigation={navigation} />
      ) : (
        // Original BEZY content...
      )}
    </View>
  );
};
```

### Option 2: Add as New Navigation Screen

**Create `src/screens/ArtistCoinsScreen.tsx`:**

```typescript
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArtistCoinsMarketplace } from '../components/ArtistCoinsMarketplace';

export const ArtistCoinsScreen = ({ navigation }) => {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ArtistCoinsMarketplace navigation={navigation} />
    </SafeAreaView>
  );
};
```

Then add to `AppNavigator.tsx`:
```typescript
import { ArtistCoinsScreen } from '../screens/ArtistCoinsScreen';

// In Tab.Navigator
<Tab.Screen
  name="ArtistCoins"
  component={ArtistCoinsScreen}
  options={{
    tabBarIcon: ({ color }) => (
      <TabIcon emoji="🎵" color={color} />
    ),
  }}
/>
```

### Option 3: Add to Existing Bezy Screen as Section

**In `BezyScreen.tsx`, add to ScrollView:**

```typescript
<ScrollView contentContainerStyle={styles.scrollContent}>
  {/* Existing BEZY content... */}

  {/* Artist Coins Section */}
  <View style={styles.artistCoinsSection}>
    <Text style={styles.sectionTitle}>Artist Coins Marketplace</Text>
    <ArtistCoinsMarketplace navigation={navigation} />
  </View>
</ScrollView>
```

---

## API Integration

The service currently uses **mock data**. To connect to real Audius API:

### Update `artistCoinsService.ts`:

1. **Get Audius API Key:**
   - Visit https://docs.audius.org
   - Register for API access
   - Get your API key

2. **Add Real Endpoint Methods:**

```typescript
// Replace mock methods with real API calls
private async fetchTrendingCoins(limit: number): Promise<ArtistCoin[]> {
  try {
    const response = await fetch(
      `https://api.audius.co/v1/coins/trending?limit=${limit}&api_key=${AUDIUS_API_KEY}`
    );
    const data = await response.json();
    return data.data.map(coin => this.parseAudiusCoin(coin));
  } catch (error) {
    console.error('Failed to fetch coins:', error);
    throw error;
  }
}

private parseAudiusCoin(auditCoin: any): ArtistCoin {
  return {
    id: audiusCoin.id,
    name: audiusCoin.name,
    symbol: audiusCoin.symbol,
    // ... map all fields
  };
}
```

3. **Add Environment Variable:**
```bash
# .env
EXPO_PUBLIC_AUDIUS_API_KEY=your_api_key_here
```

---

## Usage Examples

### Basic Implementation

```typescript
import { useArtistCoinMarketplace } from '../hooks/useArtistCoins';

export const MyCoinsComponent = () => {
  const marketplace = useArtistCoinMarketplace({
    autoFetch: true,
    refreshInterval: 30000,
    leaderboardSortBy: 'volume',
    coinsLimit: 50,
  });

  return (
    <FlatList
      data={marketplace.trendingCoins}
      renderItem={({ item }) => (
        <CoinCard
          coin={item}
          onPress={() => marketplace.selectCoin(item)}
        />
      )}
    />
  );
};
```

### Search Implementation

```typescript
import { useSearchCoins } from '../hooks/useArtistCoins';

export const SearchCoins = () => {
  const { results, search, clearSearch, loading } = useSearchCoins();

  return (
    <>
      <TextInput
        placeholder="Search coins..."
        onChangeText={(text) => search(text, 20)}
      />
      <FlatList data={results} renderItem={...} />
    </>
  );
};
```

### Leaderboard Implementation

```typescript
import { useLeaderboard } from '../hooks/useArtistCoins';

export const CoinLeaderboard = () => {
  const { leaderboard, loading, refetch } = useLeaderboard(
    'volume',
    50,
    '24h',
    true
  );

  return (
    <View>
      <Text>Top Coins by Volume</Text>
      <FlatList
        data={leaderboard}
        renderItem={({ item }) => (
          <LeaderboardRow entry={item} />
        )}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refetch} />
        }
      />
    </View>
  );
};
```

---

## Features Overview

### ✅ Implemented
- ✓ Trending coins list
- ✓ New coins discovery
- ✓ Leaderboard with multiple sort options
- ✓ Coin details and trading data
- ✓ Real-time search
- ✓ Genre filtering
- ✓ User coin holdings
- ✓ Smart caching
- ✓ Pull-to-refresh
- ✓ Responsive UI

### 🔄 Ready for Enhancement
- [ ] Real Audius API integration
- [ ] Trading functionality
- [ ] Portfolio tracking
- [ ] Price charts and history
- [ ] Alerts and notifications
- [ ] Social sharing
- [ ] Artist verification badge
- [ ] Community metrics

---

## Performance Optimization

### Caching Strategy
```typescript
// 5-minute cache expiry
private cacheExpiry = 5 * 60 * 1000;

// Cache before returning
this.coinsCache.set(coinId, coin);

// Use cache if fresh
if (Date.now() - this.lastCacheFetch < this.cacheExpiry) {
  return this.leaderboardCache;
}
```

### Request Debouncing
```typescript
// Search with 300ms debounce
const searchTimeoutRef = useRef<NodeJS.Timeout>();

searchTimeoutRef.current = setTimeout(async () => {
  const results = await artistCoinsService.searchCoins(query);
  setResults(results);
}, 300);
```

### Lazy Loading
```typescript
// Only fetch when needed
if (autoFetch) {
  fetchAll();
}

// Auto-refresh on interval
const interval = setInterval(fetchAll, refreshInterval);
```

---

## Testing

### Test Trending Coins
```typescript
const coins = await artistCoinsService.getTrendingCoins(10);
expect(coins.length).toBeLessThanOrEqual(10);
expect(coins[0].price_usd).toBeGreaterThan(0);
```

### Test Search
```typescript
const results = await artistCoinsService.searchCoins('drake', 20);
expect(results.length).toBeGreaterThan(0);
expect(results[0].artist_name.toLowerCase()).toContain('drake');
```

### Test Leaderboard
```typescript
const leaderboard = await artistCoinsService.getLeaderboard('volume', 50);
expect(leaderboard.length).toBeLessThanOrEqual(50);
expect(leaderboard[0].trading_volume_24h >= leaderboard[1].trading_volume_24h).toBe(true);
```

---

## Troubleshooting

### No coins displaying
- Check if `autoFetch` is enabled in hook options
- Verify API connectivity
- Check browser console for errors
- Clear cache: `artistCoinsService.clearCache()`

### Search not working
- Ensure query length is >= 2 characters
- Check debounce delay (300ms default)
- Verify API endpoint is reachable

### Slow loading
- Increase cache expiry time
- Reduce `coinsLimit` in hook options
- Implement pagination (future enhancement)

---

## Next Steps

1. **Integrate into BezyScreen** - Choose one of the 3 options above
2. **Connect Real API** - Replace mock data with Audius API calls
3. **Add Trading** - Implement buy/sell functionality
4. **Portfolio Tracking** - Show user's held coins
5. **Notifications** - Alert on price movements
6. **Social Features** - Share coins with friends

---

## References

- Audius Artist Coins: https://audius.co/coins
- Audius API Docs: https://docs.audius.org
- Audius Blog: https://blog.audius.co

**Status:** Ready for Integration ✅
**Last Updated:** 2026-02-20
