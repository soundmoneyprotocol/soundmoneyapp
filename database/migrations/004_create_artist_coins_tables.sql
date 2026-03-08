-- Migration 004: Artist Coins Trading System
-- Bonding curve + post-graduation AMM for BEZY-paired artist tokens

-- =====================================================
-- ENUMS
-- =====================================================

CREATE TYPE coin_status AS ENUM ('bonding', 'graduating', 'graduated', 'paused');
CREATE TYPE trade_type AS ENUM ('buy', 'sell');
CREATE TYPE trade_status AS ENUM ('pending', 'confirmed', 'failed');
CREATE TYPE perk_type AS ENUM ('exclusive_track', 'badge', 'dm_access', 'discord_role', 'early_access');
CREATE TYPE curve_phase AS ENUM ('bonding', 'amm');

-- =====================================================
-- ARTIST_COINS
-- One row per artist coin. Tracks both bonding curve
-- and post-graduation AMM state in the same record.
-- =====================================================

CREATE TABLE public.artist_coins (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id       UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,

  -- Identity
  name            TEXT NOT NULL,
  ticker          TEXT NOT NULL,                     -- e.g. "SONIC"
  description     TEXT,
  image_url       TEXT,

  -- Tokenomics (fixed at creation)
  total_supply    BIGINT NOT NULL DEFAULT 1000000000, -- 1B
  curve_supply    BIGINT NOT NULL DEFAULT 250000000,  -- 25% on bonding curve
  artist_supply   BIGINT NOT NULL DEFAULT 500000000,  -- 50% vested to artist
  lp_supply       BIGINT NOT NULL DEFAULT 200000000,  -- 20% into AMM at graduation
  reward_supply   BIGINT NOT NULL DEFAULT 50000000,   -- 5% reward pool

  -- Bonding curve state
  curve_supply_sold   BIGINT NOT NULL DEFAULT 0,      -- how many sold so far
  bezy_raised         BIGINT NOT NULL DEFAULT 0,      -- BEZY collected (in micro-BEZY, 6 decimals)

  -- Graduation thresholds (in micro-BEZY)
  initial_market_cap  BIGINT NOT NULL DEFAULT 10000000000,     -- 10,000 BEZY
  graduation_market_cap BIGINT NOT NULL DEFAULT 1000000000000, -- 1,000,000 BEZY

  -- Status
  status          coin_status NOT NULL DEFAULT 'bonding',
  graduated_at    TIMESTAMP WITH TIME ZONE,

  -- Post-graduation AMM reserves (x*y=k)
  amm_bezy_reserve  BIGINT NOT NULL DEFAULT 0,
  amm_coin_reserve  BIGINT NOT NULL DEFAULT 0,

  -- Trading fee config
  trading_fee_bps   INTEGER NOT NULL DEFAULT 100,     -- 100 bps = 1%
  artist_fee_share  NUMERIC(5,4) NOT NULL DEFAULT 0.5, -- 50% of fee to artist

  -- Solana (populated when on-chain)
  mint_address    TEXT,                               -- SPL mint pubkey
  on_chain        BOOLEAN NOT NULL DEFAULT false,

  -- Stats (denormalized for leaderboard queries)
  holder_count    INTEGER NOT NULL DEFAULT 0,
  volume_24h      BIGINT NOT NULL DEFAULT 0,          -- in micro-BEZY
  price_change_24h NUMERIC(10,4) NOT NULL DEFAULT 0,  -- percentage

  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT ticker_format CHECK (ticker ~ '^[A-Z0-9]{2,10}$'),
  CONSTRAINT curve_supply_bounds CHECK (curve_supply_sold <= curve_supply),
  CONSTRAINT fee_bps_bounds CHECK (trading_fee_bps BETWEEN 0 AND 1000)
);

CREATE UNIQUE INDEX idx_artist_coins_ticker ON public.artist_coins (UPPER(ticker));
CREATE INDEX idx_artist_coins_artist_id ON public.artist_coins (artist_id);
CREATE INDEX idx_artist_coins_status ON public.artist_coins (status);
CREATE INDEX idx_artist_coins_volume ON public.artist_coins (volume_24h DESC);
CREATE INDEX idx_artist_coins_market_cap ON public.artist_coins (bezy_raised DESC);

ALTER TABLE public.artist_coins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Artist coins are publicly viewable"
  ON public.artist_coins FOR SELECT USING (true);

CREATE POLICY "Artists can create their own coin"
  ON public.artist_coins FOR INSERT
  WITH CHECK (auth.uid() = artist_id);

CREATE POLICY "Artists can update their own coin metadata"
  ON public.artist_coins FOR UPDATE
  USING (auth.uid() = artist_id);

-- =====================================================
-- COIN_HOLDINGS
-- Each user's balance per coin.
-- =====================================================

CREATE TABLE public.coin_holdings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  coin_id         UUID NOT NULL REFERENCES public.artist_coins(id) ON DELETE RESTRICT,

  balance         BIGINT NOT NULL DEFAULT 0,         -- coin units (6 decimals)
  avg_buy_price   BIGINT NOT NULL DEFAULT 0,         -- micro-BEZY per coin
  total_invested  BIGINT NOT NULL DEFAULT 0,         -- total micro-BEZY spent
  total_returned  BIGINT NOT NULL DEFAULT 0,         -- total micro-BEZY received from sells

  first_bought_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT coin_holdings_unique UNIQUE (user_id, coin_id),
  CONSTRAINT balance_non_negative CHECK (balance >= 0)
);

CREATE INDEX idx_coin_holdings_user_id ON public.coin_holdings (user_id);
CREATE INDEX idx_coin_holdings_coin_id ON public.coin_holdings (coin_id);
CREATE INDEX idx_coin_holdings_balance ON public.coin_holdings (balance DESC);

ALTER TABLE public.coin_holdings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own holdings"
  ON public.coin_holdings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System manages holdings via service role"
  ON public.coin_holdings FOR ALL
  USING (auth.uid() = user_id);

-- =====================================================
-- COIN_TRADES
-- Immutable log of every buy/sell.
-- =====================================================

CREATE TABLE public.coin_trades (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  coin_id           UUID NOT NULL REFERENCES public.artist_coins(id) ON DELETE RESTRICT,

  trade_type        trade_type NOT NULL,
  phase             curve_phase NOT NULL DEFAULT 'bonding',

  -- Amounts (all in base units, 6 decimals)
  coin_amount       BIGINT NOT NULL,                 -- coins bought/sold
  bezy_amount       BIGINT NOT NULL,                 -- BEZY in or out (before fee)
  price_per_coin    BIGINT NOT NULL,                 -- micro-BEZY per coin

  -- Fees
  fee_bezy          BIGINT NOT NULL DEFAULT 0,       -- total fee in micro-BEZY
  artist_fee_bezy   BIGINT NOT NULL DEFAULT 0,       -- artist's cut
  treasury_fee_bezy BIGINT NOT NULL DEFAULT 0,       -- platform treasury cut

  -- Slippage / execution
  slippage_bps      INTEGER,
  price_impact_bps  INTEGER,

  status            trade_status NOT NULL DEFAULT 'confirmed',

  -- On-chain reference (populated in phase 2)
  tx_signature      TEXT,

  created_at        TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT amounts_positive CHECK (coin_amount > 0 AND bezy_amount > 0)
);

CREATE INDEX idx_coin_trades_coin_id ON public.coin_trades (coin_id, created_at DESC);
CREATE INDEX idx_coin_trades_user_id ON public.coin_trades (user_id, created_at DESC);
CREATE INDEX idx_coin_trades_created_at ON public.coin_trades (created_at DESC);

ALTER TABLE public.coin_trades ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Trades are publicly viewable"
  ON public.coin_trades FOR SELECT USING (true);

CREATE POLICY "Users can insert their own trades"
  ON public.coin_trades FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- COIN_PERKS
-- Defined by artist: hold X coins → unlock Y perk.
-- =====================================================

CREATE TABLE public.coin_perks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coin_id         UUID NOT NULL REFERENCES public.artist_coins(id) ON DELETE CASCADE,
  artist_id       UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

  perk_type       perk_type NOT NULL,
  title           TEXT NOT NULL,
  description     TEXT,
  min_balance     BIGINT NOT NULL,                   -- min coins to hold (6 decimals)

  -- Perk payload (flexible per type)
  perk_data       JSONB NOT NULL DEFAULT '{}',
  -- e.g. { "track_id": "...", "discord_url": "...", "badge_id": "..." }

  active          BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT min_balance_positive CHECK (min_balance > 0)
);

CREATE INDEX idx_coin_perks_coin_id ON public.coin_perks (coin_id, min_balance ASC);

ALTER TABLE public.coin_perks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Perks are publicly viewable"
  ON public.coin_perks FOR SELECT USING (true);

CREATE POLICY "Artists manage their own perks"
  ON public.coin_perks FOR ALL
  USING (auth.uid() = artist_id);

-- =====================================================
-- COIN_VESTING
-- Artist's 50% supply unlocks over 5 years.
-- =====================================================

CREATE TABLE public.coin_vesting (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coin_id         UUID NOT NULL REFERENCES public.artist_coins(id) ON DELETE CASCADE,
  artist_id       UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

  total_locked    BIGINT NOT NULL,                   -- total coins in vesting
  amount_claimed  BIGINT NOT NULL DEFAULT 0,

  start_date      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  cliff_date      TIMESTAMP WITH TIME ZONE NOT NULL,  -- e.g. 6 months out
  vest_end_date   TIMESTAMP WITH TIME ZONE NOT NULL,  -- e.g. 5 years out

  last_claimed_at TIMESTAMP WITH TIME ZONE,
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT vesting_unique UNIQUE (coin_id, artist_id),
  CONSTRAINT claimed_lte_locked CHECK (amount_claimed <= total_locked),
  CONSTRAINT cliff_after_start CHECK (cliff_date > start_date),
  CONSTRAINT end_after_cliff CHECK (vest_end_date > cliff_date)
);

ALTER TABLE public.coin_vesting ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Artists can view their own vesting"
  ON public.coin_vesting FOR SELECT
  USING (auth.uid() = artist_id);

-- =====================================================
-- ARTIST_EARNINGS
-- Running tally of BEZY earned from trading fees.
-- =====================================================

CREATE TABLE public.artist_coin_earnings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id       UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  coin_id         UUID NOT NULL REFERENCES public.artist_coins(id) ON DELETE CASCADE,
  trade_id        UUID NOT NULL REFERENCES public.coin_trades(id) ON DELETE CASCADE,

  bezy_earned     BIGINT NOT NULL,                   -- micro-BEZY from this trade's fee
  cumulative_bezy BIGINT NOT NULL DEFAULT 0,         -- running total for this coin

  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT unique_trade_earning UNIQUE (trade_id)
);

CREATE INDEX idx_artist_coin_earnings_artist ON public.artist_coin_earnings (artist_id);
CREATE INDEX idx_artist_coin_earnings_coin ON public.artist_coin_earnings (coin_id);

ALTER TABLE public.artist_coin_earnings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Artists can view their own earnings"
  ON public.artist_coin_earnings FOR SELECT
  USING (auth.uid() = artist_id);

-- =====================================================
-- TRIGGERS: updated_at
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER artist_coins_updated_at
  BEFORE UPDATE ON public.artist_coins
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER coin_holdings_updated_at
  BEFORE UPDATE ON public.coin_holdings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =====================================================
-- FUNCTION: get_coin_price
-- Returns current price in micro-BEZY based on phase.
-- Bonding curve: quadratic. AMM: x*y=k spot price.
-- =====================================================

CREATE OR REPLACE FUNCTION get_coin_price(p_coin_id UUID)
RETURNS BIGINT AS $$
DECLARE
  v_coin        public.artist_coins%ROWTYPE;
  v_progress    NUMERIC;
  v_price       BIGINT;
BEGIN
  SELECT * INTO v_coin FROM public.artist_coins WHERE id = p_coin_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Coin not found: %', p_coin_id;
  END IF;

  IF v_coin.status = 'graduated' THEN
    -- AMM spot price: bezy_reserve / coin_reserve
    IF v_coin.amm_coin_reserve = 0 THEN
      RETURN 0;
    END IF;
    v_price := v_coin.amm_bezy_reserve / v_coin.amm_coin_reserve;
  ELSE
    -- Bonding curve: quadratic interpolation between initial and graduation market cap
    v_progress := v_coin.curve_supply_sold::NUMERIC / v_coin.curve_supply::NUMERIC;
    v_price := (
      v_coin.initial_market_cap +
      (v_coin.graduation_market_cap - v_coin.initial_market_cap) * (v_progress ^ 2)
    ) / v_coin.curve_supply;
  END IF;

  RETURN GREATEST(v_price, 1); -- minimum 1 micro-BEZY
END;
$$ LANGUAGE plpgsql STABLE;

-- =====================================================
-- FUNCTION: graduate_coin
-- Flips status to 'graduated' and seeds the AMM pool.
-- Called automatically when bezy_raised >= graduation_market_cap.
-- =====================================================

CREATE OR REPLACE FUNCTION graduate_coin(p_coin_id UUID)
RETURNS VOID AS $$
DECLARE
  v_coin public.artist_coins%ROWTYPE;
BEGIN
  SELECT * INTO v_coin FROM public.artist_coins WHERE id = p_coin_id FOR UPDATE;

  IF v_coin.status != 'bonding' THEN
    RETURN; -- already graduated or paused
  END IF;

  IF v_coin.bezy_raised < v_coin.graduation_market_cap THEN
    RETURN; -- not ready yet
  END IF;

  UPDATE public.artist_coins SET
    status           = 'graduated',
    graduated_at     = NOW(),
    -- Seed AMM: 80% of raised BEZY + LP supply of coins
    amm_bezy_reserve = (v_coin.bezy_raised * 8 / 10),
    amm_coin_reserve = v_coin.lp_supply
  WHERE id = p_coin_id;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE public.artist_coins IS 'Artist coins with bonding curve + AMM state';
COMMENT ON TABLE public.coin_holdings IS 'User coin balances per artist coin';
COMMENT ON TABLE public.coin_trades IS 'Immutable trade log for all buy/sell activity';
COMMENT ON TABLE public.coin_perks IS 'Fan perks unlocked by holding artist coins';
COMMENT ON TABLE public.coin_vesting IS 'Artist token vesting schedule (50% over 5 years)';
COMMENT ON TABLE public.artist_coin_earnings IS 'Artist trading fee earnings per trade';
COMMENT ON COLUMN public.artist_coins.bezy_raised IS 'Micro-BEZY (6 decimals): 1 BEZY = 1_000_000';
COMMENT ON COLUMN public.artist_coins.volume_24h IS 'Denormalized 24h volume, refreshed by cron or trigger';
COMMENT ON FUNCTION get_coin_price IS 'Returns current price in micro-BEZY. Quadratic bonding curve pre-graduation, x*y=k spot price post-graduation';
COMMENT ON FUNCTION graduate_coin IS 'Seals bonding curve and seeds AMM pool. Safe to call multiple times.';
