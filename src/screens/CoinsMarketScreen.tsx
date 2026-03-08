import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Image,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../theme/colors';
import { useCoinMarket } from './useCoinTrading';
import { coinTradingService, ArtistCoinRow } from '../services/coinTradingService';
import { bondingCurveService } from '../services/bondingCurveService';

type SortOption = 'volume_24h' | 'bezy_raised' | 'created_at' | 'holder_count';

interface Props {
  navigation?: any;
}

const SORT_TABS: { label: string; value: SortOption }[] = [
  { label: 'Trending', value: 'volume_24h' },
  { label: 'Market Cap', value: 'bezy_raised' },
  { label: 'New', value: 'created_at' },
  { label: 'Holders', value: 'holder_count' },
];

// ─── Bonding curve progress bar ───────────────────────────────────────────────

const ProgressBar = ({ progress, graduated }: { progress: number; graduated: boolean }) => (
  <View style={styles.progressWrap}>
    <View style={styles.progressTrack}>
      <View
        style={[
          styles.progressFill,
          {
            width: `${Math.min(progress, 100)}%`,
            backgroundColor: graduated ? colors.brand.primary : colors.brand.accent,
          },
        ]}
      />
    </View>
    <Text style={styles.progressLabel}>
      {graduated ? '🎓 Graduated' : `${progress.toFixed(0)}%`}
    </Text>
  </View>
);

// ─── Single coin row ──────────────────────────────────────────────────────────

const CoinRow = ({
  coin,
  rank,
  onPress,
}: {
  coin: ArtistCoinRow;
  rank: number;
  onPress: () => void;
}) => {
  const price = coinTradingService.getCurrentPrice(coin);
  const priceBezy = bondingCurveService.toBezy(price);
  const progress = coinTradingService.getGraduationProgress(coin);
  const graduated = coin.status === 'graduated';
  const change = coin.price_change_24h;
  const changeColor = change >= 0 ? colors.success : colors.error;
  const changeStr = `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`;
  const volumeBezy = bondingCurveService.toBezy(BigInt(coin.volume_24h));

  return (
    <TouchableOpacity style={styles.coinRow} onPress={onPress} activeOpacity={0.75}>
      {/* Rank */}
      <Text style={styles.rank}>{rank}</Text>

      {/* Avatar / image */}
      <View style={styles.avatarWrap}>
        {coin.image_url ? (
          <Image source={{ uri: coin.image_url }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]}>
            <Text style={styles.avatarLetter}>{coin.ticker[0]}</Text>
          </View>
        )}
        {graduated && <View style={styles.graduatedDot} />}
      </View>

      {/* Name + progress */}
      <View style={styles.coinInfo}>
        <View style={styles.coinNameRow}>
          <Text style={styles.coinName}>{coin.name}</Text>
          <Text style={styles.coinTicker}>{coin.ticker}</Text>
        </View>
        <ProgressBar progress={progress} graduated={graduated} />
        <Text style={styles.holders}>{coin.holder_count.toLocaleString()} holders</Text>
      </View>

      {/* Price + stats */}
      <View style={styles.coinStats}>
        <Text style={styles.price}>
          {priceBezy < 0.000001 ? '<0.000001' : priceBezy.toFixed(6)} ᴮ
        </Text>
        <Text style={[styles.change, { color: changeColor }]}>{changeStr}</Text>
        <Text style={styles.volume}>
          {volumeBezy >= 1000
            ? `${(volumeBezy / 1000).toFixed(1)}K`
            : volumeBezy.toFixed(0)} ᴮ vol
        </Text>
      </View>
    </TouchableOpacity>
  );
};

// ─── Main screen ──────────────────────────────────────────────────────────────

export const CoinsMarketScreen: React.FC<Props> = ({ navigation }) => {
  const [sortBy, setSortBy] = useState<SortOption>('volume_24h');
  const [search, setSearch] = useState('');
  const { coins, loading, error, refresh } = useCoinMarket(sortBy);

  const filtered = search.trim()
    ? coins.filter(
        c =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.ticker.toLowerCase().includes(search.toLowerCase())
      )
    : coins;

  const bonding = filtered.filter(c => c.status === 'bonding' || c.status === 'graduating');
  const graduated = filtered.filter(c => c.status === 'graduated');

  const openCoin = (coin: ArtistCoinRow) => {
    navigation?.navigate('ArtistCoin', { coinId: coin.id, ticker: coin.ticker });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Artist Coins</Text>
          <TouchableOpacity
            style={styles.launchBtn}
            onPress={() => navigation?.navigate('CreateCoin')}
          >
            <Text style={styles.launchBtnText}>+ Launch</Text>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search coins..."
            placeholderTextColor={colors.text.tertiary}
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearSearch}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Sort tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabs}
        >
          {SORT_TABS.map(tab => (
            <TouchableOpacity
              key={tab.value}
              style={[styles.tab, sortBy === tab.value && styles.tabActive]}
              onPress={() => setSortBy(tab.value)}
            >
              <Text style={[styles.tabText, sortBy === tab.value && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand.accent} size="large" />
          <Text style={styles.loadingText}>Loading coins...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={refresh}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyEmoji}>🪙</Text>
          <Text style={styles.emptyText}>
            {search ? 'No coins match your search' : 'No coins yet. Be the first to launch!'}
          </Text>
          {!search && (
            <TouchableOpacity
              style={styles.launchBtnLarge}
              onPress={() => navigation?.navigate('CreateCoin')}
            >
              <Text style={styles.launchBtnText}>Launch a Coin</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={c => c.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          onRefresh={refresh}
          refreshing={loading}
          ListHeaderComponent={
            <>
              {bonding.length > 0 && (
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionDot} />
                  <Text style={styles.sectionTitle}>Bonding Curve</Text>
                  <Text style={styles.sectionCount}>{bonding.length}</Text>
                </View>
              )}
            </>
          }
          renderItem={({ item, index }) => {
            const isFirstGraduated =
              item.status === 'graduated' &&
              (index === 0 || filtered[index - 1].status !== 'graduated');

            return (
              <>
                {isFirstGraduated && (
                  <View style={styles.sectionHeader}>
                    <View style={[styles.sectionDot, { backgroundColor: colors.brand.primary }]} />
                    <Text style={styles.sectionTitle}>Graduated — Open Market</Text>
                    <Text style={styles.sectionCount}>{graduated.length}</Text>
                  </View>
                )}
                <CoinRow
                  coin={item}
                  rank={index + 1}
                  onPress={() => openCoin(item)}
                />
              </>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h2,
    color: colors.text.primary,
  },
  launchBtn: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
  },
  launchBtnLarge: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 24,
    marginTop: spacing.lg,
  },
  launchBtnText: {
    color: colors.text.inverse,
    fontWeight: '700',
    fontSize: 14,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    height: 44,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: colors.text.primary,
    fontSize: 15,
  },
  clearSearch: {
    color: colors.text.secondary,
    fontSize: 14,
    padding: spacing.xs,
  },
  tabs: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  tab: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  tabActive: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  tabText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  tabTextActive: {
    color: colors.text.inverse,
  },
  list: {
    paddingBottom: spacing.xxl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.brand.accent,
    marginRight: spacing.sm,
  },
  sectionTitle: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '600',
    flex: 1,
  },
  sectionCount: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
  coinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.secondary,
  },
  rank: {
    ...typography.caption,
    color: colors.text.tertiary,
    width: 24,
    fontWeight: '600',
  },
  avatarWrap: {
    position: 'relative',
    marginRight: spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarPlaceholder: {
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  avatarLetter: {
    color: colors.brand.accent,
    fontWeight: '700',
    fontSize: 18,
  },
  graduatedDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.brand.primary,
    borderWidth: 2,
    borderColor: colors.background.primary,
  },
  coinInfo: {
    flex: 1,
    marginRight: spacing.sm,
  },
  coinNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 4,
  },
  coinName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  coinTicker: {
    fontSize: 11,
    color: colors.text.tertiary,
    fontWeight: '500',
    backgroundColor: colors.background.tertiary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 4,
  },
  progressTrack: {
    flex: 1,
    height: 4,
    backgroundColor: colors.background.tertiary,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressLabel: {
    fontSize: 10,
    color: colors.text.tertiary,
    fontWeight: '500',
    minWidth: 48,
  },
  holders: {
    fontSize: 11,
    color: colors.text.tertiary,
  },
  coinStats: {
    alignItems: 'flex-end',
    minWidth: 80,
  },
  price: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: 2,
  },
  change: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  volume: {
    fontSize: 10,
    color: colors.text.tertiary,
  },
  // States
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  loadingText: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.md,
  },
  errorText: {
    ...typography.body,
    color: colors.error,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  retryBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  retryText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  emptyText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
  },
});
