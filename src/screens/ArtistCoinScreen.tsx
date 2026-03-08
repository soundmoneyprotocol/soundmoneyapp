import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { useCoinTrading } from './useCoinTrading';
import { bondingCurveService } from '../services/bondingCurveService';
import { coinTradingService } from '../services/coinTradingService';

interface Props {
  navigation?: any;
  route?: {
    params?: {
      coinId: string;
      ticker?: string;
    };
  };
}

// ─── Graduation progress bar ──────────────────────────────────────────────────

const GraduationProgress = ({
  progress,
  graduated,
}: {
  progress: number;
  graduated: boolean;
}) => (
  <View style={styles.gradSection}>
    {graduated ? (
      <View style={styles.gradBadge}>
        <Text style={styles.gradBadgeText}>🎓 Open Market — Graduated</Text>
      </View>
    ) : (
      <>
        <View style={styles.gradRow}>
          <Text style={styles.gradLabel}>Bonding curve progress</Text>
          <Text style={styles.gradPct}>{progress.toFixed(1)}%</Text>
        </View>
        <View style={styles.gradTrack}>
          <View
            style={[
              styles.gradFill,
              { width: `${Math.min(progress, 100)}%` },
            ]}
          />
        </View>
        <View style={styles.gradMarkers}>
          <Text style={styles.gradMarker}>10K ᴮ</Text>
          <Text style={styles.gradMarker}>Graduates at 1M ᴮ →</Text>
        </View>
      </>
    )}
  </View>
);

// ─── Fee breakdown row ────────────────────────────────────────────────────────

const FeeRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.feeRow}>
    <Text style={styles.feeLabel}>{label}</Text>
    <Text style={styles.feeValue}>{value}</Text>
  </View>
);

// ─── Recent trade item ────────────────────────────────────────────────────────

const TradeItem = ({ trade, ticker }: { trade: any; ticker: string }) => {
  const isBuy = trade.trade_type === 'buy';
  const coinAmt = (BigInt(trade.coin_amount) / 1_000_000n).toLocaleString();
  const bezAmt = bondingCurveService.toBezy(BigInt(trade.bezy_amount)).toFixed(2);
  const user = trade.users?.username ?? 'anon';
  const date = new Date(trade.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View style={styles.tradeItem}>
      <View style={[styles.tradeBadge, { backgroundColor: isBuy ? '#00FF8820' : '#FF444420' }]}>
        <Text style={[styles.tradeBadgeText, { color: isBuy ? colors.success : colors.error }]}>
          {isBuy ? 'BUY' : 'SELL'}
        </Text>
      </View>
      <View style={styles.tradeDetails}>
        <Text style={styles.tradeUser}>{user}</Text>
        <Text style={styles.tradeAmounts}>
          {coinAmt} {ticker} · {bezAmt} ᴮ
        </Text>
      </View>
      <Text style={styles.tradeTime}>{date}</Text>
    </View>
  );
};

// ─── Main screen ──────────────────────────────────────────────────────────────

export const ArtistCoinScreen: React.FC<Props> = ({ navigation, route }) => {
  const coinId = route?.params?.coinId ?? '';
  const { user } = useAuth();

  const {
    coin,
    loading,
    error,
    refresh,
    currentPrice,
    priceDisplay,
    graduationProgress,
    holdingBalance,
    mode,
    setMode,
    bezInput,
    setBezInput,
    coinInput,
    setCoinInput,
    quote,
    quoteLoading,
    executeTrade,
    tradeLoading,
    tradeError,
    tradeSuccess,
    clearTradeMessages,
    formatBezy,
    formatCoins,
  } = useCoinTrading(coinId);

  const [recentTrades, setRecentTrades] = React.useState<any[]>([]);
  const [perks, setPerks] = React.useState<any[]>([]);
  const [tradesLoading, setTradesLoading] = React.useState(true);

  // Load recent trades
  useEffect(() => {
    if (!coinId) return;
    setTradesLoading(true);
    Promise.all([
      coinTradingService.getTradeHistory(coinId, 20),
      user?.id ? coinTradingService.getUnlockedPerks(user.id, coinId) : Promise.resolve([]),
    ]).then(([trades, unlockedPerks]) => {
      setRecentTrades(trades);
      setPerks(unlockedPerks);
    }).finally(() => setTradesLoading(false));
  }, [coinId, user?.id]);

  // Show success/error alerts
  useEffect(() => {
    if (tradeSuccess) {
      Alert.alert('Trade Confirmed', tradeSuccess, [
        { text: 'OK', onPress: clearTradeMessages },
      ]);
    }
  }, [tradeSuccess]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand.accent} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !coin) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.errorText}>{error ?? 'Coin not found'}</Text>
          <TouchableOpacity onPress={refresh} style={styles.retryBtn}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const graduated = coin.status === 'graduated';
  const canTrade = !!user;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Back + header */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation?.goBack()} style={styles.backBtn}>
            <Text style={styles.backBtnText}>←</Text>
          </TouchableOpacity>
          <View style={styles.coinHeaderInfo}>
            {coin.image_url ? (
              <Image source={{ uri: coin.image_url }} style={styles.coinAvatar} />
            ) : (
              <View style={[styles.coinAvatar, styles.coinAvatarPlaceholder]}>
                <Text style={styles.coinAvatarLetter}>{coin.ticker[0]}</Text>
              </View>
            )}
            <View>
              <Text style={styles.coinName}>{coin.name}</Text>
              <Text style={styles.coinTicker}>${coin.ticker}</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: graduated ? '#00D9FF20' : '#00FF8820' }]}>
            <Text style={[styles.statusText, { color: graduated ? colors.brand.primary : colors.brand.accent }]}>
              {graduated ? 'AMM' : 'BONDING'}
            </Text>
          </View>
        </View>

        {/* Price */}
        <View style={styles.priceSection}>
          <Text style={styles.priceValue}>{priceDisplay} ᴮ</Text>
          <Text style={[
            styles.priceChange,
            { color: coin.price_change_24h >= 0 ? colors.success : colors.error },
          ]}>
            {coin.price_change_24h >= 0 ? '+' : ''}{coin.price_change_24h.toFixed(2)}% (24h)
          </Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Market Cap</Text>
              <Text style={styles.statValue}>
                {bondingCurveService.toBezy(BigInt(coin.bezy_raised)).toFixed(0)} ᴮ
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>24h Volume</Text>
              <Text style={styles.statValue}>
                {bondingCurveService.toBezy(BigInt(coin.volume_24h)).toFixed(0)} ᴮ
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Holders</Text>
              <Text style={styles.statValue}>{coin.holder_count.toLocaleString()}</Text>
            </View>
          </View>
        </View>

        {/* Graduation progress */}
        <GraduationProgress progress={graduationProgress} graduated={graduated} />

        {/* Your holding */}
        {holdingBalance > 0 && (
          <View style={styles.holdingCard}>
            <Text style={styles.holdingLabel}>Your Balance</Text>
            <Text style={styles.holdingValue}>
              {holdingBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${coin.ticker}
            </Text>
          </View>
        )}

        {/* Trade panel */}
        <View style={styles.tradePanel}>
          {/* Buy / Sell toggle */}
          <View style={styles.modeToggle}>
            <TouchableOpacity
              style={[styles.modeBtn, mode === 'buy' && styles.modeBtnActiveBuy]}
              onPress={() => setMode('buy')}
            >
              <Text style={[styles.modeBtnText, mode === 'buy' && styles.modeBtnTextActive]}>
                Buy
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeBtn, mode === 'sell' && styles.modeBtnActiveSell]}
              onPress={() => setMode('sell')}
            >
              <Text style={[styles.modeBtnText, mode === 'sell' && styles.modeBtnTextActive]}>
                Sell
              </Text>
            </TouchableOpacity>
          </View>

          {/* Input */}
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.tradeInput}
              placeholder={mode === 'buy' ? 'BEZY to spend' : `${coin.ticker} to sell`}
              placeholderTextColor={colors.text.tertiary}
              keyboardType="decimal-pad"
              value={mode === 'buy' ? bezInput : coinInput}
              onChangeText={mode === 'buy' ? setBezInput : setCoinInput}
            />
            <Text style={styles.inputUnit}>{mode === 'buy' ? 'ᴮ' : `$${coin.ticker}`}</Text>
          </View>

          {/* Quick amounts (buy mode only) */}
          {mode === 'buy' && (
            <View style={styles.quickAmounts}>
              {['10', '50', '100', '500'].map(amt => (
                <TouchableOpacity
                  key={amt}
                  style={styles.quickBtn}
                  onPress={() => setBezInput(amt)}
                >
                  <Text style={styles.quickBtnText}>{amt} ᴮ</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Quote */}
          {quoteLoading && (
            <View style={styles.quoteWrap}>
              <ActivityIndicator color={colors.brand.accent} size="small" />
              <Text style={styles.quoteLoading}>Getting quote...</Text>
            </View>
          )}

          {quote && !quoteLoading && (
            <View style={styles.quoteBox}>
              <FeeRow
                label={mode === 'buy' ? 'You receive' : 'You receive'}
                value={
                  mode === 'buy'
                    ? formatCoins(quote.coinAmount)
                    : formatBezy(quote.bezAmount)
                }
              />
              <FeeRow
                label="Price per coin"
                value={`${bondingCurveService.toBezy(quote.pricePerCoin).toFixed(6)} ᴮ`}
              />
              <FeeRow
                label="Fee (1%)"
                value={formatBezy(quote.fee)}
              />
              <FeeRow
                label="→ Artist"
                value={formatBezy(quote.artistFee)}
              />
              <FeeRow
                label="→ Treasury"
                value={formatBezy(quote.treasuryFee)}
              />
              {quote.willGraduate && (
                <View style={styles.graduationWarning}>
                  <Text style={styles.graduationWarningText}>
                    🎓 This buy will graduate ${coin.ticker} to open market!
                  </Text>
                </View>
              )}
              {graduated && quote.priceImpactBps > 200n && (
                <View style={styles.impactWarning}>
                  <Text style={styles.impactWarningText}>
                    ⚠️ High price impact: {Number(quote.priceImpactBps) / 100}%
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Error */}
          {tradeError && (
            <Text style={styles.tradeError}>{tradeError}</Text>
          )}

          {/* Submit */}
          {canTrade ? (
            <TouchableOpacity
              style={[
                styles.submitBtn,
                { backgroundColor: mode === 'buy' ? colors.brand.accent : colors.error },
                (!quote || tradeLoading) && styles.submitBtnDisabled,
              ]}
              onPress={executeTrade}
              disabled={!quote || tradeLoading}
            >
              {tradeLoading ? (
                <ActivityIndicator color="#000" size="small" />
              ) : (
                <Text style={styles.submitBtnText}>
                  {mode === 'buy' ? `Buy $${coin.ticker}` : `Sell $${coin.ticker}`}
                </Text>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.connectBtn}
              onPress={() => navigation?.navigate('Auth')}
            >
              <Text style={styles.connectBtnText}>Sign in to trade</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Fan perks */}
        {perks.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Perks 🎁</Text>
            {perks.map(perk => (
              <View key={perk.id} style={styles.perkCard}>
                <Text style={styles.perkTitle}>{perk.title}</Text>
                <Text style={styles.perkDesc}>{perk.description}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Recent trades */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Trades</Text>
          {tradesLoading ? (
            <ActivityIndicator color={colors.brand.accent} style={{ marginTop: spacing.md }} />
          ) : recentTrades.length === 0 ? (
            <Text style={styles.noTrades}>No trades yet. Be the first!</Text>
          ) : (
            recentTrades.map(trade => (
              <TradeItem key={trade.id} trade={trade} ticker={coin.ticker} />
            ))
          )}
        </View>

        {/* Tokenomics info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tokenomics</Text>
          <View style={styles.tokeGrid}>
            <View style={styles.tokeItem}>
              <Text style={styles.tokePct}>50%</Text>
              <Text style={styles.tokeLabel}>Artist{'\n'}(5yr vest)</Text>
            </View>
            <View style={styles.tokeItem}>
              <Text style={styles.tokePct}>25%</Text>
              <Text style={styles.tokeLabel}>Bonding{'\n'}Curve</Text>
            </View>
            <View style={styles.tokeItem}>
              <Text style={styles.tokePct}>20%</Text>
              <Text style={styles.tokeLabel}>Liquidity{'\n'}Pool</Text>
            </View>
            <View style={styles.tokeItem}>
              <Text style={styles.tokePct}>5%</Text>
              <Text style={styles.tokeLabel}>Reward{'\n'}Pool</Text>
            </View>
          </View>
          <Text style={styles.tokeNote}>
            1% trading fee — 50% to artist, 50% to platform treasury
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: spacing.xxl },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  errorText: { ...typography.body, color: colors.error, textAlign: 'center', marginBottom: spacing.md },
  retryBtn: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 20, borderWidth: 1, borderColor: colors.border.primary },
  retryText: { ...typography.caption, color: colors.text.secondary, fontWeight: '600' },

  // Header
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  backBtnText: { color: colors.text.primary, fontSize: 20, fontWeight: '600' },
  coinHeaderInfo: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  coinAvatar: { width: 40, height: 40, borderRadius: 20 },
  coinAvatarPlaceholder: {
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  coinAvatarLetter: { color: colors.brand.accent, fontWeight: '700', fontSize: 16 },
  coinName: { ...typography.body, color: colors.text.primary, fontWeight: '700' },
  coinTicker: { ...typography.caption, color: colors.text.secondary },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: { fontSize: 11, fontWeight: '700' },

  // Price
  priceSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.secondary,
  },
  priceValue: {
    fontSize: 36,
    fontWeight: '800',
    color: colors.text.primary,
    lineHeight: 44,
  },
  priceChange: {
    ...typography.caption,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 32, backgroundColor: colors.border.secondary },
  statLabel: { fontSize: 10, color: colors.text.tertiary, marginBottom: 4 },
  statValue: { ...typography.caption, color: colors.text.primary, fontWeight: '700' },

  // Graduation
  gradSection: {
    margin: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.background.card,
    borderRadius: 12,
  },
  gradBadge: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  gradBadgeText: {
    color: colors.brand.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  gradRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  gradLabel: { ...typography.caption, color: colors.text.secondary },
  gradPct: { ...typography.caption, color: colors.brand.accent, fontWeight: '700' },
  gradTrack: {
    height: 8,
    backgroundColor: colors.background.tertiary,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  gradFill: {
    height: '100%',
    backgroundColor: colors.brand.accent,
    borderRadius: 4,
  },
  gradMarkers: { flexDirection: 'row', justifyContent: 'space-between' },
  gradMarker: { fontSize: 10, color: colors.text.tertiary },

  // Holding
  holdingCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    padding: spacing.md,
    backgroundColor: '#00FF8810',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#00FF8830',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  holdingLabel: { ...typography.caption, color: colors.brand.accent },
  holdingValue: { ...typography.body, color: colors.brand.accent, fontWeight: '700' },

  // Trade panel
  tradePanel: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
    marginBottom: spacing.md,
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.background.tertiary,
    borderRadius: 10,
    padding: 3,
    marginBottom: spacing.md,
  },
  modeBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  modeBtnActiveBuy: { backgroundColor: colors.brand.accent },
  modeBtnActiveSell: { backgroundColor: colors.error },
  modeBtnText: { ...typography.caption, color: colors.text.secondary, fontWeight: '600' },
  modeBtnTextActive: { color: colors.text.inverse, fontWeight: '700' },

  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.tertiary,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    height: 52,
    marginBottom: spacing.sm,
  },
  tradeInput: {
    flex: 1,
    color: colors.text.primary,
    fontSize: 18,
    fontWeight: '600',
  },
  inputUnit: { color: colors.text.secondary, fontWeight: '600' },

  quickAmounts: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  quickBtn: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  quickBtnText: { fontSize: 12, color: colors.text.secondary, fontWeight: '500' },

  quoteWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  quoteLoading: { ...typography.caption, color: colors.text.secondary },

  quoteBox: {
    backgroundColor: colors.background.primary,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 6,
  },
  feeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  feeLabel: { ...typography.caption, color: colors.text.secondary },
  feeValue: { ...typography.caption, color: colors.text.primary, fontWeight: '600' },

  graduationWarning: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: '#00D9FF15',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#00D9FF30',
  },
  graduationWarningText: { fontSize: 12, color: colors.brand.primary, fontWeight: '600', textAlign: 'center' },

  impactWarning: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: '#FFD70015',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFD70030',
  },
  impactWarningText: { fontSize: 12, color: colors.warning, fontWeight: '600', textAlign: 'center' },

  tradeError: { ...typography.caption, color: colors.error, marginBottom: spacing.sm, textAlign: 'center' },

  submitBtn: {
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnDisabled: { opacity: 0.45 },
  submitBtnText: { fontSize: 16, fontWeight: '700', color: colors.text.inverse },

  connectBtn: {
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  connectBtnText: { ...typography.body, color: colors.text.secondary, fontWeight: '600' },

  // Sections
  section: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  sectionTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.md,
  },

  // Perks
  perkCard: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: '#FFD70030',
  },
  perkTitle: { ...typography.caption, color: colors.warning, fontWeight: '700', marginBottom: 4 },
  perkDesc: { ...typography.caption, color: colors.text.secondary },

  // Trades
  noTrades: { ...typography.caption, color: colors.text.tertiary, textAlign: 'center', paddingVertical: spacing.md },
  tradeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.secondary,
    gap: spacing.md,
  },
  tradeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  tradeBadgeText: { fontSize: 11, fontWeight: '700' },
  tradeDetails: { flex: 1 },
  tradeUser: { ...typography.caption, color: colors.text.primary, fontWeight: '600', marginBottom: 2 },
  tradeAmounts: { fontSize: 11, color: colors.text.secondary },
  tradeTime: { fontSize: 11, color: colors.text.tertiary },

  // Tokenomics
  tokeGrid: {
    flexDirection: 'row',
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  tokeItem: { flex: 1, alignItems: 'center' },
  tokePct: { fontSize: 20, fontWeight: '800', color: colors.brand.accent, marginBottom: 4 },
  tokeLabel: { fontSize: 10, color: colors.text.secondary, textAlign: 'center', lineHeight: 14 },
  tokeNote: { fontSize: 11, color: colors.text.tertiary, textAlign: 'center', lineHeight: 16 },
});
