-- BEZY Burn/Airdrop Database Schema
-- Run this in your Supabase SQL editor to create the necessary tables

-- 1. Burn/Airdrop Sessions Table
-- Tracks the overall burn-to-airdrop process for each user
CREATE TABLE IF NOT EXISTS burn_airdrop_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    burn_transaction_id UUID REFERENCES burn_transactions(id),
    airdrop_transaction_id UUID REFERENCES airdrop_transactions(id),
    saga_wallet_address TEXT NOT NULL,
    solana_wallet_address TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('initiated', 'burn_pending', 'burn_confirmed', 'airdrop_pending', 'completed', 'failed')),
    burn_amount NUMERIC NOT NULL DEFAULT 4000,
    airdrop_amount NUMERIC NOT NULL DEFAULT 40000,
    session_data JSONB DEFAULT '{}',
    error_message TEXT,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Burn Transactions Table
-- Tracks BEZY token burns on SAGA blockchain
CREATE TABLE IF NOT EXISTS burn_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    saga_wallet_address TEXT NOT NULL,
    saga_tx_hash TEXT NOT NULL UNIQUE,
    burn_amount NUMERIC NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'failed')),
    block_number BIGINT,
    gas_used TEXT,
    gas_price TEXT,
    error_message TEXT,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Airdrop Transactions Table
-- Tracks BEZY token airdrops on Solana blockchain
CREATE TABLE IF NOT EXISTS airdrop_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    burn_transaction_id UUID NOT NULL REFERENCES burn_transactions(id) ON DELETE CASCADE,
    solana_wallet_address TEXT NOT NULL,
    solana_tx_signature TEXT UNIQUE,
    airdrop_amount NUMERIC NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    mint_address TEXT,
    token_account_address TEXT,
    fees_paid NUMERIC DEFAULT 0,
    error_message TEXT,
    executed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_burn_airdrop_sessions_user_id ON burn_airdrop_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_burn_airdrop_sessions_status ON burn_airdrop_sessions(status);
CREATE INDEX IF NOT EXISTS idx_burn_airdrop_sessions_created_at ON burn_airdrop_sessions(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_burn_transactions_user_id ON burn_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_burn_transactions_status ON burn_transactions(status);
CREATE INDEX IF NOT EXISTS idx_burn_transactions_saga_tx_hash ON burn_transactions(saga_tx_hash);
CREATE INDEX IF NOT EXISTS idx_burn_transactions_created_at ON burn_transactions(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_airdrop_transactions_user_id ON airdrop_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_airdrop_transactions_status ON airdrop_transactions(status);
CREATE INDEX IF NOT EXISTS idx_airdrop_transactions_burn_transaction_id ON airdrop_transactions(burn_transaction_id);
CREATE INDEX IF NOT EXISTS idx_airdrop_transactions_solana_tx_signature ON airdrop_transactions(solana_tx_signature);
CREATE INDEX IF NOT EXISTS idx_airdrop_transactions_created_at ON airdrop_transactions(created_at DESC);

-- Triggers to automatically update updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_burn_airdrop_sessions_updated_at
    BEFORE UPDATE ON burn_airdrop_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_burn_transactions_updated_at
    BEFORE UPDATE ON burn_transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_airdrop_transactions_updated_at
    BEFORE UPDATE ON airdrop_transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies
-- Enable RLS on all tables
ALTER TABLE burn_airdrop_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE burn_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE airdrop_transactions ENABLE ROW LEVEL SECURITY;

-- Policies for burn_airdrop_sessions
CREATE POLICY "Users can view their own burn airdrop sessions"
    ON burn_airdrop_sessions FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own burn airdrop sessions"
    ON burn_airdrop_sessions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own burn airdrop sessions"
    ON burn_airdrop_sessions FOR UPDATE
    USING (auth.uid() = user_id);

-- Policies for burn_transactions
CREATE POLICY "Users can view their own burn transactions"
    ON burn_transactions FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own burn transactions"
    ON burn_transactions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own burn transactions"
    ON burn_transactions FOR UPDATE
    USING (auth.uid() = user_id);

-- Policies for airdrop_transactions
CREATE POLICY "Users can view their own airdrop transactions"
    ON airdrop_transactions FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own airdrop transactions"
    ON airdrop_transactions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own airdrop transactions"
    ON airdrop_transactions FOR UPDATE
    USING (auth.uid() = user_id);

-- Service role policies for backend operations
CREATE POLICY "Service role can manage all burn airdrop sessions"
    ON burn_airdrop_sessions FOR ALL
    USING (current_setting('request.jwt.claims', true)::json->>'role' = 'service_role');

CREATE POLICY "Service role can manage all burn transactions"
    ON burn_transactions FOR ALL
    USING (current_setting('request.jwt.claims', true)::json->>'role' = 'service_role');

CREATE POLICY "Service role can manage all airdrop transactions"
    ON airdrop_transactions FOR ALL
    USING (current_setting('request.jwt.claims', true)::json->>'role' = 'service_role');

-- Views for analytics and reporting
CREATE OR REPLACE VIEW burn_airdrop_analytics AS
SELECT
    DATE_TRUNC('day', created_at) as date,
    COUNT(*) as total_sessions,
    COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_sessions,
    COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_sessions,
    SUM(burn_amount) as total_burned,
    SUM(airdrop_amount) as total_airdropped,
    AVG(EXTRACT(EPOCH FROM (completed_at - created_at))/60) as avg_completion_time_minutes
FROM burn_airdrop_sessions
GROUP BY DATE_TRUNC('day', created_at)
ORDER BY date DESC;

-- Comments for documentation
COMMENT ON TABLE burn_airdrop_sessions IS 'Tracks the overall burn-to-airdrop process for BEZY tokens';
COMMENT ON TABLE burn_transactions IS 'Records BEZY token burns on SAGA blockchain';
COMMENT ON TABLE airdrop_transactions IS 'Records BEZY token airdrops on Solana blockchain';

COMMENT ON COLUMN burn_airdrop_sessions.status IS 'Session status: initiated -> burn_pending -> burn_confirmed -> airdrop_pending -> completed/failed';
COMMENT ON COLUMN burn_transactions.saga_tx_hash IS 'SAGA blockchain transaction hash for the burn';
COMMENT ON COLUMN airdrop_transactions.solana_tx_signature IS 'Solana blockchain transaction signature for the airdrop';