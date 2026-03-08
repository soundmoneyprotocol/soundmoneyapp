-- Migration 005: RPC helper functions for artist coin holder counts
-- Called from coinTradingService after buy/sell to keep holder_count in sync

CREATE OR REPLACE FUNCTION increment_holder_count(p_coin_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.artist_coins
  SET holder_count = holder_count + 1
  WHERE id = p_coin_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION decrement_holder_count(p_coin_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.artist_coins
  SET holder_count = GREATEST(holder_count - 1, 0)
  WHERE id = p_coin_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 24h volume refresh: run via Supabase cron (pg_cron) or Edge Function scheduler
-- Recalculates volume_24h for all coins from the trade log
CREATE OR REPLACE FUNCTION refresh_coin_volume_24h()
RETURNS VOID AS $$
BEGIN
  UPDATE public.artist_coins ac
  SET volume_24h = COALESCE(v.volume, 0)
  FROM (
    SELECT
      coin_id,
      SUM(bezy_amount) AS volume
    FROM public.coin_trades
    WHERE
      status = 'confirmed'
      AND created_at > NOW() - INTERVAL '24 hours'
    GROUP BY coin_id
  ) v
  WHERE ac.id = v.coin_id;

  -- Zero out coins with no trades in 24h
  UPDATE public.artist_coins
  SET volume_24h = 0
  WHERE id NOT IN (
    SELECT DISTINCT coin_id
    FROM public.coin_trades
    WHERE created_at > NOW() - INTERVAL '24 hours'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Schedule volume refresh every 5 minutes (requires pg_cron extension in Supabase)
-- Enable in Supabase Dashboard → Database → Extensions → pg_cron, then run:
--
-- SELECT cron.schedule(
--   'refresh-coin-volume',
--   '*/5 * * * *',
--   'SELECT refresh_coin_volume_24h()'
-- );
