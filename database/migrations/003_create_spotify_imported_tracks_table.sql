-- Migration: Create spotify_imported_tracks table for Spotify track imports
-- Created: 2026-03-04
-- Purpose: Store user's imported Spotify tracks with stream-to-BEZY conversion

CREATE TABLE IF NOT EXISTS spotify_imported_tracks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Spotify track metadata
    spotify_track_id TEXT NOT NULL,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    album TEXT,
    genre TEXT,
    duration_ms INTEGER DEFAULT 0,

    -- Spotify audio features
    popularity INTEGER DEFAULT 0, -- 0-100 scale from Spotify
    energy DECIMAL(3, 2) DEFAULT 0,
    danceability DECIMAL(3, 2) DEFAULT 0,
    acousticness DECIMAL(3, 2) DEFAULT 0,

    -- Image and URLs
    album_art_url TEXT,
    spotify_url TEXT,
    preview_url TEXT,

    -- Stream-to-BEZY conversion
    popularity_stream_estimate BIGINT DEFAULT 0, -- Estimated streams based on popularity
    bezy_conversion_rate DECIMAL(10, 6) DEFAULT 0.0000001, -- BEZY per stream
    total_estimated_bezy DECIMAL(18, 8) DEFAULT 0,

    -- Import tracking
    imported_at TIMESTAMPTZ DEFAULT NOW(),
    last_synced_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- User interactions
    is_favorite BOOLEAN DEFAULT FALSE,
    notes TEXT,

    -- Unique constraint: user can only import same Spotify track once
    CONSTRAINT spotify_imported_tracks_user_spotify_id_unique UNIQUE(user_id, spotify_track_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_spotify_imported_tracks_user_id ON spotify_imported_tracks(user_id);
CREATE INDEX IF NOT EXISTS idx_spotify_imported_tracks_spotify_track_id ON spotify_imported_tracks(spotify_track_id);
CREATE INDEX IF NOT EXISTS idx_spotify_imported_tracks_popularity ON spotify_imported_tracks(popularity DESC);
CREATE INDEX IF NOT EXISTS idx_spotify_imported_tracks_imported_at ON spotify_imported_tracks(imported_at DESC);
CREATE INDEX IF NOT EXISTS idx_spotify_imported_tracks_bezy ON spotify_imported_tracks(total_estimated_bezy DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE spotify_imported_tracks ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Users can only access their own tracks
CREATE POLICY "Users can view their own spotify tracks" ON spotify_imported_tracks
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own spotify tracks" ON spotify_imported_tracks
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own spotify tracks" ON spotify_imported_tracks
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own spotify tracks" ON spotify_imported_tracks
    FOR DELETE USING (auth.uid() = user_id);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_spotify_imported_tracks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at on row updates
CREATE TRIGGER update_spotify_imported_tracks_updated_at
    BEFORE UPDATE ON spotify_imported_tracks
    FOR EACH ROW
    EXECUTE FUNCTION update_spotify_imported_tracks_updated_at();

-- Comments for documentation
COMMENT ON TABLE spotify_imported_tracks IS 'Stores user-imported Spotify tracks with stream estimates and BEZY conversions';
COMMENT ON COLUMN spotify_imported_tracks.popularity IS 'Spotify popularity score (0-100)';
COMMENT ON COLUMN spotify_imported_tracks.popularity_stream_estimate IS 'Estimated streams based on popularity metrics';
COMMENT ON COLUMN spotify_imported_tracks.bezy_conversion_rate IS 'BEZY tokens earned per stream';
COMMENT ON COLUMN spotify_imported_tracks.total_estimated_bezy IS 'Total BEZY value based on estimated streams';
