-- Migration: Create tapestry_profiles table for Tapestry profile integration
-- Created: 2026-02-24
-- Purpose: Store Tapestry profiles for cross-app interoperability and social discovery

CREATE TABLE IF NOT EXISTS tapestry_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Tapestry profile identifiers
    tapestry_id TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL,
    wallet_address TEXT NOT NULL,
    blockchain TEXT DEFAULT 'solana',

    -- Profile information
    bio TEXT,
    profile_image TEXT,

    -- Custom properties and social counts
    custom_properties JSONB DEFAULT '{}',
    social_counts JSONB DEFAULT '{"posts": 0, "followers": 0, "following": 0}',

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- Indexes for performance and uniqueness
    CONSTRAINT tapestry_profiles_user_id_unique UNIQUE(user_id),
    CONSTRAINT tapestry_profiles_wallet_unique UNIQUE(wallet_address)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_user_id ON tapestry_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_tapestry_id ON tapestry_profiles(tapestry_id);
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_username ON tapestry_profiles(username);
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_wallet_address ON tapestry_profiles(wallet_address);
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_updated_at ON tapestry_profiles(updated_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE tapestry_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Public profiles are viewable by everyone
CREATE POLICY "Tapestry profiles are viewable by everyone" ON tapestry_profiles
    FOR SELECT USING (true);

-- Users can only update their own profile
CREATE POLICY "Users can update their own tapestry profile" ON tapestry_profiles
    FOR UPDATE USING (auth.uid() = user_id);

-- Users can only delete their own profile
CREATE POLICY "Users can delete their own tapestry profile" ON tapestry_profiles
    FOR DELETE USING (auth.uid() = user_id);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_tapestry_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at on row updates
CREATE TRIGGER update_tapestry_profiles_updated_at
    BEFORE UPDATE ON tapestry_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_tapestry_profiles_updated_at();

-- Comments for documentation
COMMENT ON TABLE tapestry_profiles IS 'Stores Tapestry profiles for cross-app interoperability and social discovery';
COMMENT ON COLUMN tapestry_profiles.tapestry_id IS 'Unique identifier from Tapestry API';
COMMENT ON COLUMN tapestry_profiles.wallet_address IS 'Solana wallet address associated with the profile';
COMMENT ON COLUMN tapestry_profiles.blockchain IS 'Blockchain network (e.g., solana, ethereum)';
COMMENT ON COLUMN tapestry_profiles.bio IS 'User bio (max 160 characters)';
COMMENT ON COLUMN tapestry_profiles.profile_image IS 'URL to profile image/avatar';
COMMENT ON COLUMN tapestry_profiles.custom_properties IS 'Additional custom profile data';
COMMENT ON COLUMN tapestry_profiles.social_counts IS 'Social metrics (followers, following, posts)';
