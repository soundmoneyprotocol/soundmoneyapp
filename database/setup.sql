-- SoundMoney Database Setup Script
-- Run this in your Supabase SQL Editor

-- Create custom types
CREATE TYPE transaction_status AS ENUM ('pending', 'processing', 'completed', 'failed', 'cancelled');
CREATE TYPE transaction_type AS ENUM ('purchase', 'stream', 'reward', 'withdrawal');

-- =====================================================
-- USERS TABLE
-- =====================================================
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  wallet_address TEXT,
  email TEXT,
  username TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  website TEXT,
  social_links JSONB DEFAULT '{}',
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT username_length CHECK (char_length(username) >= 3),
  CONSTRAINT username_format CHECK (username ~ '^[a-zA-Z0-9_]+$')
);

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users
CREATE POLICY "Public profiles are viewable by everyone"
  ON public.users FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON public.users FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.users FOR UPDATE
  USING (auth.uid() = id);

-- =====================================================
-- TRANSACTIONS TABLE
-- =====================================================
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  stripe_payment_intent_id TEXT,
  stripe_charge_id TEXT,
  superfluid_stream_id TEXT,
  blockchain_tx_hash TEXT,
  amount_usd DECIMAL(10, 2) NOT NULL CHECK (amount_usd > 0),
  bezy_tokens INTEGER NOT NULL CHECK (bezy_tokens > 0),
  status transaction_status DEFAULT 'pending',
  transaction_type transaction_type NOT NULL,
  payment_method JSONB,
  metadata JSONB DEFAULT '{}',
  error_message TEXT,
  processed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for transactions
CREATE POLICY "Users can view their own transactions"
  ON public.transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own transactions"
  ON public.transactions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can update transactions"
  ON public.transactions FOR UPDATE
  USING (true); -- We'll handle this with service role

-- =====================================================
-- BEZY BALANCES TABLE
-- =====================================================
CREATE TABLE public.bezy_balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  balance DECIMAL(15, 2) DEFAULT 0 CHECK (balance >= 0),
  locked_balance DECIMAL(15, 2) DEFAULT 0 CHECK (locked_balance >= 0),
  total_earned DECIMAL(15, 2) DEFAULT 0 CHECK (total_earned >= 0),
  total_spent DECIMAL(15, 2) DEFAULT 0 CHECK (total_spent >= 0),
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.bezy_balances ENABLE ROW LEVEL SECURITY;

-- RLS Policies for balances
CREATE POLICY "Users can view their own balance"
  ON public.bezy_balances FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can manage balances"
  ON public.bezy_balances FOR ALL
  USING (true); -- Handle with service role

-- =====================================================
-- STREAMING SESSIONS TABLE
-- =====================================================
CREATE TABLE public.streaming_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  artist_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  track_id TEXT,
  track_name TEXT,
  artist_name TEXT,
  stream_rate_per_second DECIMAL(10, 8) NOT NULL,
  total_streamed DECIMAL(15, 8) DEFAULT 0,
  session_duration INTEGER DEFAULT 0, -- in seconds
  superfluid_stream_id TEXT,
  status TEXT DEFAULT 'active',
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.streaming_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for streaming sessions
CREATE POLICY "Users can view their streaming sessions"
  ON public.streaming_sessions FOR SELECT
  USING (auth.uid() = user_id OR auth.uid() = artist_id);

-- =====================================================
-- PAYMENT METHODS TABLE
-- =====================================================
CREATE TABLE public.payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  stripe_payment_method_id TEXT NOT NULL,
  type TEXT NOT NULL, -- 'card', 'bank_account', etc.
  last_four TEXT,
  brand TEXT,
  exp_month INTEGER,
  exp_year INTEGER,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

-- RLS Policies for payment methods
CREATE POLICY "Users can manage their own payment methods"
  ON public.payment_methods FOR ALL
  USING (auth.uid() = user_id);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================
CREATE INDEX idx_users_username ON public.users(username);
CREATE INDEX idx_users_email ON public.users(email);
CREATE INDEX idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX idx_transactions_status ON public.transactions(status);
CREATE INDEX idx_transactions_created_at ON public.transactions(created_at DESC);
CREATE INDEX idx_transactions_stripe_payment_intent ON public.transactions(stripe_payment_intent_id);
CREATE INDEX idx_bezy_balances_user_id ON public.bezy_balances(user_id);
CREATE INDEX idx_streaming_sessions_user_id ON public.streaming_sessions(user_id);
CREATE INDEX idx_streaming_sessions_artist_id ON public.streaming_sessions(artist_id);
CREATE INDEX idx_payment_methods_user_id ON public.payment_methods(user_id);

-- =====================================================
-- FUNCTIONS AND TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at
    BEFORE UPDATE ON public.transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to create user profile after signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, username, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );

  -- Create initial BEZY balance
  INSERT INTO public.bezy_balances (user_id, balance, locked_balance, total_earned, total_spent)
  VALUES (NEW.id, 0, 0, 0, 0);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update balance after transaction
CREATE OR REPLACE FUNCTION update_bezy_balance_on_transaction()
RETURNS TRIGGER AS $$
BEGIN
  -- Only update balance when transaction is completed
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    IF NEW.transaction_type IN ('purchase', 'reward') THEN
      -- Add tokens
      UPDATE public.bezy_balances
      SET
        balance = balance + NEW.bezy_tokens,
        total_earned = total_earned + NEW.bezy_tokens,
        last_updated = NOW()
      WHERE user_id = NEW.user_id;
    ELSIF NEW.transaction_type = 'withdrawal' THEN
      -- Subtract tokens
      UPDATE public.bezy_balances
      SET
        balance = balance - NEW.bezy_tokens,
        total_spent = total_spent + NEW.bezy_tokens,
        last_updated = NOW()
      WHERE user_id = NEW.user_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for balance updates
CREATE TRIGGER update_balance_on_transaction_complete
  AFTER UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION update_bezy_balance_on_transaction();

-- =====================================================
-- VIEWS FOR ANALYTICS
-- =====================================================

-- User stats view
CREATE VIEW user_stats AS
SELECT
  u.id,
  u.username,
  u.email,
  bb.balance,
  bb.total_earned,
  bb.total_spent,
  COUNT(t.id) as total_transactions,
  COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_transactions,
  COUNT(ss.id) as total_streams
FROM public.users u
LEFT JOIN public.bezy_balances bb ON u.id = bb.user_id
LEFT JOIN public.transactions t ON u.id = t.user_id
LEFT JOIN public.streaming_sessions ss ON u.id = ss.user_id
GROUP BY u.id, u.username, u.email, bb.balance, bb.total_earned, bb.total_spent;

-- Transaction summary view
CREATE VIEW transaction_summary AS
SELECT
  DATE_TRUNC('day', created_at) as date,
  transaction_type,
  status,
  COUNT(*) as transaction_count,
  SUM(amount_usd) as total_amount_usd,
  SUM(bezy_tokens) as total_bezy_tokens
FROM public.transactions
GROUP BY DATE_TRUNC('day', created_at), transaction_type, status
ORDER BY date DESC;

-- =====================================================
-- SECURITY POLICIES
-- =====================================================

-- Enable realtime for specific tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bezy_balances;
ALTER PUBLICATION supabase_realtime ADD TABLE public.streaming_sessions;

-- Grant permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- =====================================================
-- INITIAL DATA
-- =====================================================

-- Insert some test data (optional)
-- INSERT INTO public.users (id, email, username, full_name)
-- VALUES ('00000000-0000-0000-0000-000000000000', 'test@soundmoney.app', 'testuser', 'Test User');