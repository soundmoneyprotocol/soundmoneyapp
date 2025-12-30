-- Migration: Create user_tracks table for storing imported music files
-- Created: 2024-12-29
-- Purpose: Store user's imported audio files for streaming with BZY earnings

CREATE TABLE IF NOT EXISTS user_tracks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Track metadata
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    album TEXT,
    genre TEXT,
    duration_seconds INTEGER DEFAULT 0,

    -- File information
    filename TEXT NOT NULL,
    file_uri TEXT NOT NULL, -- Local file path in app storage
    file_size_bytes BIGINT DEFAULT 0,
    mime_type TEXT,

    -- Timestamps
    imported_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- Additional metadata
    play_count INTEGER DEFAULT 0,
    last_played_at TIMESTAMPTZ,
    is_favorite BOOLEAN DEFAULT FALSE,

    -- Indexes for performance
    CONSTRAINT user_tracks_user_id_filename_unique UNIQUE(user_id, filename)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_user_tracks_user_id ON user_tracks(user_id);
CREATE INDEX IF NOT EXISTS idx_user_tracks_genre ON user_tracks(genre);
CREATE INDEX IF NOT EXISTS idx_user_tracks_artist ON user_tracks(artist);
CREATE INDEX IF NOT EXISTS idx_user_tracks_imported_at ON user_tracks(imported_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_tracks_play_count ON user_tracks(play_count DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE user_tracks ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Users can only access their own tracks
CREATE POLICY "Users can view their own tracks" ON user_tracks
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own tracks" ON user_tracks
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own tracks" ON user_tracks
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own tracks" ON user_tracks
    FOR DELETE USING (auth.uid() = user_id);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_user_tracks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at on row updates
CREATE TRIGGER update_user_tracks_updated_at
    BEFORE UPDATE ON user_tracks
    FOR EACH ROW
    EXECUTE FUNCTION update_user_tracks_updated_at();

-- Comments for documentation
COMMENT ON TABLE user_tracks IS 'Stores user-imported audio files for streaming with BZY earnings';
COMMENT ON COLUMN user_tracks.file_uri IS 'Local file path in app document storage';
COMMENT ON COLUMN user_tracks.duration_seconds IS 'Track duration in seconds for streaming calculations';
COMMENT ON COLUMN user_tracks.play_count IS 'Number of times track has been played';
COMMENT ON COLUMN user_tracks.is_favorite IS 'User favorite status for track';