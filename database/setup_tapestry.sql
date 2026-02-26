-- Setup Tapestry Profiles Table in Supabase
-- Copy and paste this entire script into your Supabase SQL Editor and run it

CREATE TABLE IF NOT EXISTS public.tapestry_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    tapestry_id TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL,
    wallet_address TEXT NOT NULL,
    blockchain TEXT DEFAULT 'solana',
    bio TEXT,
    profile_image TEXT,
    custom_properties JSONB DEFAULT '{}',
    social_counts JSONB DEFAULT '{"posts": 0, "followers": 0, "following": 0}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT tapestry_profiles_user_id_unique UNIQUE(user_id),
    CONSTRAINT tapestry_profiles_wallet_unique UNIQUE(wallet_address)
);

CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_user_id ON public.tapestry_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_tapestry_id ON public.tapestry_profiles(tapestry_id);
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_username ON public.tapestry_profiles(username);
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_wallet_address ON public.tapestry_profiles(wallet_address);
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_updated_at ON public.tapestry_profiles(updated_at DESC);

ALTER TABLE public.tapestry_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tapestry profiles are viewable by everyone" ON public.tapestry_profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can update their own tapestry profile" ON public.tapestry_profiles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own tapestry profile" ON public.tapestry_profiles
    FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION update_tapestry_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_tapestry_profiles_updated_at
    BEFORE UPDATE ON public.tapestry_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_tapestry_profiles_updated_at();
