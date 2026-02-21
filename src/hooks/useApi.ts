import { useState, useEffect, useCallback } from 'react';
import { apiService, type ApiResponse } from '../services/apiService';
import { supabase } from '../services/supabaseService';

interface UseApiResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

// COMMENTED OUT: BZY price hook - will be re-enabled when BZY is live on mainnet
// Hook for BEZY price
// export function useBezyPrice(): UseApiResult<{ price_usd: number; last_updated: string }> {
//   const [data, setData] = useState<{ price_usd: number; last_updated: string } | null>(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//
//   const fetchData = useCallback(async () => {
//     try {
//       setLoading(true);
//       setError(null);
//
//       const result = await apiService.getBezyPrice();
//       if (result.success) {
//         setData(result.data!);
//       } else {
//         setError(result.error || 'Failed to fetch BEZY price');
//       }
//     } catch (err) {
//       setError(err instanceof Error ? err.message : 'Failed to fetch data');
//     } finally {
//       setLoading(false);
//     }
//   }, []);
//
//   useEffect(() => {
//     fetchData();
//   }, [fetchData]);
//
//   return { data, loading, error, refetch: fetchData };
// }

// Fallback hook for BEZY price - returns default values
export function useBezyPrice(): UseApiResult<{ price_usd: number; last_updated: string }> {
  const [data] = useState<{ price_usd: number; last_updated: string }>({
    price_usd: 0.02,
    last_updated: new Date().toISOString(),
  });

  return {
    data,
    loading: false,
    error: null,
    refetch: async () => {}
  };
}

// Hook for BEZY balance
export function useBezyBalance(userId?: string): UseApiResult<{
  balance: number;
  locked_balance: number;
  total_earned: number;
  total_spent: number;
  last_updated: string;
}> {
  const [data, setData] = useState<{
    balance: number;
    locked_balance: number;
    total_earned: number;
    total_spent: number;
    last_updated: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await apiService.getBezyBalance(userId);
      if (result.success) {
        setData(result.data!);
      } else {
        setError(result.error || 'Failed to fetch BEZY balance');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

// Hook for transaction history
export function useTransactionHistory(userId?: string, limit = 20) {
  const [data, setData] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await apiService.getTransactionHistory(userId, limit);
      if (result.success) {
        setData(result.data!);
      } else {
        setError(result.error || 'Failed to fetch transaction history');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, [userId, limit]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

// Hook for current user
export function useCurrentUser() {
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUser = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Get the current session first
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        setUser(null);
        setLoading(false);
        return;
      }

      // Get detailed user profile from backend API
      const result = await apiService.getCurrentUser();
      if (result.success) {
        setUser(result.data);
      } else {
        // Fallback to Supabase auth user data
        setUser(session.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch user');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        fetchUser();
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchUser]);

  return { user, loading, error, refetch: fetchUser };
}

// Hook for health check - disabled by default to prevent network errors during initialization
// Only use if you have a backend API running at localhost:3001
export function useHealthCheck(enabled: boolean = false) {
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(!enabled); // Not loading if disabled

  useEffect(() => {
    if (!enabled) {
      setIsHealthy(null);
      return;
    }

    const checkHealth = async () => {
      try {
        const result = await apiService.healthCheck();
        setIsHealthy(result.success);
      } catch {
        setIsHealthy(false);
      } finally {
        setLoading(false);
      }
    };

    checkHealth();
  }, [enabled]);

  return { isHealthy, loading };
}

// Generic hook for API calls
export function useApiCall<T>(
  apiCall: () => Promise<ApiResponse<T>>,
  dependencies: any[] = []
): UseApiResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await apiCall();
      if (result.success) {
        setData(result.data!);
      } else {
        setError(result.error || 'API call failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, dependencies);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}
