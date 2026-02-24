# Tapestry Profile Database Setup

This document explains how to set up the Tapestry profiles table in your Supabase database.

## Quick Setup (Copy-Paste Method)

1. Go to your Supabase project dashboard
2. Click **SQL Editor** in the left sidebar
3. Click **New Query**
4. Copy and paste the SQL below
5. Click **Run**

## SQL Migration

```sql
-- Create tapestry_profiles table for Tapestry profile integration
CREATE TABLE IF NOT EXISTS public.tapestry_profiles (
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
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_user_id ON public.tapestry_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_tapestry_id ON public.tapestry_profiles(tapestry_id);
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_username ON public.tapestry_profiles(username);
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_wallet_address ON public.tapestry_profiles(wallet_address);
CREATE INDEX IF NOT EXISTS idx_tapestry_profiles_updated_at ON public.tapestry_profiles(updated_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE public.tapestry_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Public profiles are viewable by everyone
CREATE POLICY "Tapestry profiles are viewable by everyone" ON public.tapestry_profiles
    FOR SELECT USING (true);

-- Users can only update their own profile
CREATE POLICY "Users can update their own tapestry profile" ON public.tapestry_profiles
    FOR UPDATE USING (auth.uid() = user_id);

-- Users can only delete their own profile
CREATE POLICY "Users can delete their own tapestry profile" ON public.tapestry_profiles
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
    BEFORE UPDATE ON public.tapestry_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_tapestry_profiles_updated_at();
```

## Verification

After running the migration, verify the table was created:

1. In Supabase, go to **Table Editor** in the left sidebar
2. You should see `tapestry_profiles` in the table list
3. Click on it to verify the columns were created correctly

## Table Structure

| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| user_id | UUID | Foreign key to auth.users |
| tapestry_id | TEXT | Unique Tapestry identifier |
| username | TEXT | User's username |
| wallet_address | TEXT | Solana wallet address |
| blockchain | TEXT | Blockchain network (default: solana) |
| bio | TEXT | User bio |
| profile_image | TEXT | Avatar image URL |
| custom_properties | JSONB | Custom profile data |
| social_counts | JSONB | Followers/following/posts |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

## Row Level Security (RLS)

- ✅ Public profiles are viewable by everyone
- ✅ Users can only update their own profile
- ✅ Users can only delete their own profile

## Indexes

Performance indexes are created for:
- user_id (lookup by user)
- tapestry_id (lookup by Tapestry ID)
- username (search by username)
- wallet_address (lookup by wallet)
- updated_at (recent profiles)

## Migration File

The migration is also saved in: `database/migrations/002_create_tapestry_profiles_table.sql`

If you use a database migration tool, run:
```bash
# Example with Supabase CLI
supabase db push
```
