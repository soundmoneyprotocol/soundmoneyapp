import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { coinTradingService, ArtistCoinRow } from '../services/coinTradingService';
import { bondingCurveService, TradeQuote, COIN_DEFAULTS } from '../services/bondingCurveService';

// ─── Market list hook ─────────────────────────────────────────────────────────

type SortOption = 'volume_24h' | 'bezy_raised' | 'created_at' | 'holder_count';

export function useCoinMarket(sortBy: SortOption = 'volume_24h') {
  const [coins, setCoins] = useState<ArtistCoinRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await coinTradingService.getMarketList({ sortBy, limit: 100 });
      setCoins(data);
    } catch (e: any) {
      setError(e.message ?? 'Failed to load coins');
    } finally {
      setLoading(false);
    }
  }, [sortBy]);

  useEffect(() => { load(); }, [load]);

  return { coins, loading, error, refresh: load };
}

// ─── Single coin + trading hook ───────────────────────────────────────────────

export type TradeMode = 'buy' | 'sell';

export function useCoinTrading(coinId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [coin, setCoin] = useState<ArtistCoinRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Trade form state
  const [mode, setMode] = useState<TradeMode>('buy');
  const [bezInput, setBezInput] = useState(''); // BEZY amount for buy
  const [coinInput, setCoinInput] = useState(''); // coin amount for sell
  const [quote, setQuote] = useState<TradeQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [tradeLoading, setTradeLoading] = useState(false);
  const [tradeError, setTradeError] = useState<string | null>(null);
  const [tradeSuccess, setTradeSuccess] = useState<string | null>(null);

  // User's holding for this coin
  const [holding, setHolding] = useState<{ balance: bigint; avgBuyPrice: bigint } | null>(null);

  const quoteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Load coin ─────────────────────────────────────────────────────────────

  const loadCoin = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await coinTradingService.getCoin(coinId);
      if (!data) throw new Error('Coin not found');
      setCoin(data);
    } catch (e: any) {
      setError(e.message ?? 'Failed to load coin');
    } finally {
      setLoading(false);
    }
  }, [coinId]);

  // ── Load user's holding ───────────────────────────────────────────────────

  const loadHolding = useCallback(async () => {
    if (!userId) return;
    const holdings = await coinTradingService.getUserHoldings(userId);
    const match = holdings.find(h => h.coin.id === coinId);
    setHolding(match ? { balance: match.holding.balance, avgBuyPrice: match.holding.avgBuyPrice } : null);
  }, [coinId, userId]);

  useEffect(() => {
    loadCoin();
    loadHolding();
  }, [loadCoin, loadHolding]);

  // ── Live quote (debounced 400ms) ──────────────────────────────────────────

  useEffect(() => {
    if (quoteTimer.current) clearTimeout(quoteTimer.current);
    setQuote(null);
    setTradeError(null);

    const inputStr = mode === 'buy' ? bezInput : coinInput;
    if (!inputStr || !coin) return;

    const amount = parseFloat(inputStr);
    if (isNaN(amount) || amount <= 0) return;

    quoteTimer.current = setTimeout(async () => {
      try {
        setQuoteLoading(true);
        let q: TradeQuote;
        if (mode === 'buy') {
          const microBez = bondingCurveService.fromBezy(amount);
          q = await coinTradingService.quoteBuy(coinId, microBez);
        } else {
          // coin input is in whole coins
          const microCoins = BigInt(Math.round(amount * 1_000_000));
          q = await coinTradingService.quoteSell(coinId, microCoins);
        }
        setQuote(q);
      } catch (e: any) {
        setTradeError(e.message ?? 'Failed to get quote');
      } finally {
        setQuoteLoading(false);
      }
    }, 400);

    return () => { if (quoteTimer.current) clearTimeout(quoteTimer.current); };
  }, [bezInput, coinInput, mode, coin, coinId]);

  // ── Execute trade ─────────────────────────────────────────────────────────

  const executeTrade = useCallback(async () => {
    if (!userId || !quote || !coin) return;
    setTradeLoading(true);
    setTradeError(null);
    setTradeSuccess(null);

    try {
      if (mode === 'buy') {
        const microBez = bondingCurveService.fromBezy(parseFloat(bezInput));
        const minOut = (quote.coinAmount * 95n) / 100n; // 5% slippage
        const result = await coinTradingService.executeBuy(userId, coinId, microBez, minOut);
        const coinsReceived = bondingCurveService.formatCoins(result.trade.coinAmount, coin.ticker);
        setTradeSuccess(
          result.graduated
            ? `Bought ${coinsReceived}! 🎓 Coin graduated to open market!`
            : `Bought ${coinsReceived}!`
        );
        setBezInput('');
      } else {
        const microCoins = BigInt(Math.round(parseFloat(coinInput) * 1_000_000));
        const minBez = (quote.bezAmount * 95n) / 100n;
        const result = await coinTradingService.executeSell(userId, coinId, microCoins, minBez);
        const bezReceived = bondingCurveService.formatBezy(result.trade.bezAmount);
        setTradeSuccess(`Sold for ${bezReceived}`);
        setCoinInput('');
      }
      setQuote(null);
      await loadCoin();
      await loadHolding();
    } catch (e: any) {
      setTradeError(e.message ?? 'Trade failed');
    } finally {
      setTradeLoading(false);
    }
  }, [userId, quote, coin, mode, bezInput, coinInput, coinId, loadCoin, loadHolding]);

  // ── Derived values ────────────────────────────────────────────────────────

  const currentPrice = coin ? coinTradingService.getCurrentPrice(coin) : 0n;
  const graduationProgress = coin ? coinTradingService.getGraduationProgress(coin) : 0;
  const priceDisplay = bondingCurveService.toBezy(currentPrice).toFixed(6);
  const holdingBalance = holding ? Number(holding.balance) / 1_000_000 : 0;

  return {
    coin,
    loading,
    error,
    refresh: loadCoin,

    // Price & progress
    currentPrice,
    priceDisplay,
    graduationProgress,

    // User holding
    holdingBalance,

    // Trade form
    mode,
    setMode,
    bezInput,
    setBezInput,
    coinInput,
    setCoinInput,
    quote,
    quoteLoading,

    // Trade execution
    executeTrade,
    tradeLoading,
    tradeError,
    tradeSuccess,
    clearTradeMessages: () => { setTradeError(null); setTradeSuccess(null); },

    // Helpers
    formatBezy: bondingCurveService.formatBezy,
    formatCoins: (amount: bigint) => bondingCurveService.formatCoins(amount, coin?.ticker ?? ''),
  };
}

// ─── Holdings hook ────────────────────────────────────────────────────────────

export function useMyHoldings() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [holdings, setHoldings] = useState<Awaited<ReturnType<typeof coinTradingService.getUserHoldings>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) { setLoading(false); setHoldings([]); return; }
    try {
      setLoading(true);
      setError(null);
      const data = await coinTradingService.getUserHoldings(userId);
      setHoldings(data);
    } catch (e: any) {
      setError(e.message ?? 'Failed to load holdings');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const totalValueBezy = holdings.reduce((sum, h) => sum + h.currentValue, 0n);

  return { holdings, loading, error, refresh: load, totalValueBezy };
}
