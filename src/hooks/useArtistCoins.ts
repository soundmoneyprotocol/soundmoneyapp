/**
 * useArtistCoins Hook
 * React hook for managing artist coins data and interactions
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { artistCoinsService, ArtistCoin, LeaderboardEntry } from '../services/artistCoinsService';

export interface UseArtistCoinsState {
  trendingCoins: ArtistCoin[];
  newCoins: ArtistCoin[];
  leaderboard: LeaderboardEntry[];
  loading: boolean;
  error: Error | null;
  selectedCoin: ArtistCoin | null;
  refreshing: boolean;
}

interface UseArtistCoinsOptions {
  autoFetch?: boolean;
  refreshInterval?: number;
  leaderboardSortBy?: 'volume' | 'market_cap' | 'holders' | 'price_change' | 'time';
  leaderboardTimeframe?: '24h' | '7d' | '30d' | 'all';
  coinsLimit?: number;
}

/**
 * Hook for fetching trending coins
 */
export const useTrendingCoins = (limit: number = 20, autoFetch: boolean = true) => {
  const [coins, setCoins] = useState<ArtistCoin[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchCoins = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await artistCoinsService.getTrendingCoins(limit);
      setCoins(data);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch trending coins');
      setError(error);
      console.error('Error fetching trending coins:', error);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    if (autoFetch) {
      fetchCoins();
    }
  }, [autoFetch, fetchCoins]);

  return { coins, loading, error, refetch: fetchCoins };
};

/**
 * Hook for fetching new coins
 */
export const useNewCoins = (limit: number = 20, days: number = 7, autoFetch: boolean = true) => {
  const [coins, setCoins] = useState<ArtistCoin[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchCoins = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await artistCoinsService.getNewCoins(limit, days);
      setCoins(data);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch new coins');
      setError(error);
      console.error('Error fetching new coins:', error);
    } finally {
      setLoading(false);
    }
  }, [limit, days]);

  useEffect(() => {
    if (autoFetch) {
      fetchCoins();
    }
  }, [autoFetch, fetchCoins]);

  return { coins, loading, error, refetch: fetchCoins };
};

/**
 * Hook for fetching leaderboard
 */
export const useLeaderboard = (
  sortBy: 'volume' | 'market_cap' | 'holders' | 'price_change' | 'time' = 'volume',
  limit: number = 50,
  timeframe: '24h' | '7d' | '30d' | 'all' = '24h',
  autoFetch: boolean = true
) => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchLeaderboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await artistCoinsService.getLeaderboard(sortBy, limit, timeframe);
      setLeaderboard(data);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch leaderboard');
      setError(error);
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
    }
  }, [sortBy, limit, timeframe]);

  useEffect(() => {
    if (autoFetch) {
      fetchLeaderboard();
    }
  }, [autoFetch, fetchLeaderboard]);

  return { leaderboard, loading, error, refetch: fetchLeaderboard };
};

/**
 * Hook for fetching coin details
 */
export const useCoinDetails = (coinId: string | null) => {
  const [coin, setCoin] = useState<ArtistCoin | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchCoin = useCallback(async () => {
    if (!coinId) {
      setCoin(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await artistCoinsService.getCoinDetails(coinId);
      setCoin(data);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch coin details');
      setError(error);
      console.error('Error fetching coin details:', error);
    } finally {
      setLoading(false);
    }
  }, [coinId]);

  useEffect(() => {
    fetchCoin();
  }, [fetchCoin]);

  return { coin, loading, error, refetch: fetchCoin };
};

/**
 * Hook for fetching artist's coin
 */
export const useArtistCoin = (artist_id: string | null) => {
  const [coin, setCoin] = useState<ArtistCoin | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchCoin = useCallback(async () => {
    if (!artist_id) {
      setCoin(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await artistCoinsService.getArtistCoin(artist_id);
      setCoin(data);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch artist coin');
      setError(error);
      console.error('Error fetching artist coin:', error);
    } finally {
      setLoading(false);
    }
  }, [artist_id]);

  useEffect(() => {
    fetchCoin();
  }, [fetchCoin]);

  return { coin, loading, error, refetch: fetchCoin };
};

/**
 * Hook for searching coins
 */
export const useSearchCoins = () => {
  const [results, setResults] = useState<ArtistCoin[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout>();

  const search = useCallback(async (query: string, limit: number = 20) => {
    if (!query || query.length < 2) {
      setResults([]);
      return;
    }

    // Debounce search
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    setLoading(true);
    setError(null);

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const data = await artistCoinsService.searchCoins(query, limit);
        setResults(data);
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Search failed');
        setError(error);
        console.error('Search error:', error);
      } finally {
        setLoading(false);
      }
    }, 300); // Debounce delay
  }, []);

  const clearSearch = useCallback(() => {
    setResults([]);
    setError(null);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
  }, []);

  return { results, loading, error, search, clearSearch };
};

/**
 * Hook for fetching coins by genre
 */
export const useCoinsByGenre = (genre: string | null, limit: number = 20) => {
  const [coins, setCoins] = useState<ArtistCoin[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchCoins = useCallback(async () => {
    if (!genre) {
      setCoins([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await artistCoinsService.getCoinsByGenre(genre, limit);
      setCoins(data);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch coins');
      setError(error);
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }, [genre, limit]);

  useEffect(() => {
    fetchCoins();
  }, [fetchCoins]);

  return { coins, loading, error, refetch: fetchCoins };
};

/**
 * Hook for fetching user's coin holdings
 */
export const useUserCoinHoldings = (user_id: string | null) => {
  const [holdings, setHoldings] = useState<ArtistCoin[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchHoldings = useCallback(async () => {
    if (!user_id) {
      setHoldings([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await artistCoinsService.getUserCoinHoldings(user_id);
      setHoldings(data);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch holdings');
      setError(error);
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }, [user_id]);

  useEffect(() => {
    fetchHoldings();
  }, [fetchHoldings]);

  return { holdings, loading, error, refetch: fetchHoldings };
};

/**
 * Comprehensive hook for coin marketplace
 */
export const useArtistCoinMarketplace = (options: UseArtistCoinsOptions = {}) => {
  const {
    autoFetch = true,
    refreshInterval = 30000,
    leaderboardSortBy = 'volume',
    leaderboardTimeframe = '24h',
    coinsLimit = 20,
  } = options;

  const [state, setState] = useState<UseArtistCoinsState>({
    trendingCoins: [],
    newCoins: [],
    leaderboard: [],
    loading: false,
    error: null,
    selectedCoin: null,
    refreshing: false,
  });

  const isMountedRef = useRef(true);

  const { coins: trending, loading: trendingLoading, error: trendingError } = useTrendingCoins(
    coinsLimit,
    false
  );
  const { coins: newCoins, loading: newLoading, error: newError } = useNewCoins(coinsLimit, 7, false);
  const {
    leaderboard,
    loading: leaderboardLoading,
    error: leaderboardError,
  } = useLeaderboard(leaderboardSortBy, coinsLimit, leaderboardTimeframe, false);

  const fetchAll = useCallback(async () => {
    if (!isMountedRef.current) return;

    setState((prev) => ({ ...prev, loading: true }));

    try {
      const [trendingData, newCoinsData, leaderboardData] = await Promise.all([
        artistCoinsService.getTrendingCoins(coinsLimit),
        artistCoinsService.getNewCoins(coinsLimit),
        artistCoinsService.getLeaderboard(leaderboardSortBy, coinsLimit, leaderboardTimeframe),
      ]);

      if (isMountedRef.current) {
        setState((prev) => ({
          ...prev,
          trendingCoins: trendingData,
          newCoins: newCoinsData,
          leaderboard: leaderboardData,
          error: null,
          loading: false,
        }));
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to fetch marketplace data');
      if (isMountedRef.current) {
        setState((prev) => ({
          ...prev,
          error: err,
          loading: false,
        }));
      }
    }
  }, [coinsLimit, leaderboardSortBy, leaderboardTimeframe]);

  const selectCoin = useCallback((coin: ArtistCoin | null) => {
    setState((prev) => ({ ...prev, selectedCoin: coin }));
  }, []);

  const refresh = useCallback(async () => {
    setState((prev) => ({ ...prev, refreshing: true }));
    await fetchAll();
    setState((prev) => ({ ...prev, refreshing: false }));
  }, [fetchAll]);

  useEffect(() => {
    isMountedRef.current = true;

    if (autoFetch) {
      fetchAll();

      const interval = setInterval(fetchAll, refreshInterval);

      return () => {
        clearInterval(interval);
        isMountedRef.current = false;
      };
    }

    return () => {
      isMountedRef.current = false;
    };
  }, [autoFetch, fetchAll, refreshInterval]);

  return {
    ...state,
    refetch: fetchAll,
    refresh,
    selectCoin,
  };
};
