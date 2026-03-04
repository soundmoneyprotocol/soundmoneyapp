/**
 * Spotify Import Routes
 * Handles Spotify track imports and BEZY conversions
 */

import { Router, Request, Response } from 'express';
import { supabase } from '../services/supabase';

const router = Router();

/**
 * GET /api/spotify/imported-tracks
 * Get user's imported Spotify tracks
 */
router.get('/imported-tracks', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { data, error } = await supabase
      .from('spotify_imported_tracks')
      .select('*')
      .eq('user_id', userId)
      .order('imported_at', { ascending: false });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.json({
      success: true,
      count: data?.length || 0,
      tracks: data || [],
    });
  } catch (error) {
    console.error('Error fetching imported tracks:', error);
    res.status(500).json({ error: 'Failed to fetch imported tracks' });
  }
});

/**
 * GET /api/spotify/imported-tracks/:id
 * Get a specific imported track
 */
router.get('/imported-tracks/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const trackId = req.params.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { data, error } = await supabase
      .from('spotify_imported_tracks')
      .select('*')
      .eq('id', trackId)
      .eq('user_id', userId)
      .single();

    if (error) {
      return res.status(404).json({ error: 'Track not found' });
    }

    res.json({
      success: true,
      track: data,
    });
  } catch (error) {
    console.error('Error fetching imported track:', error);
    res.status(500).json({ error: 'Failed to fetch track' });
  }
});

/**
 * GET /api/spotify/import-stats
 * Get statistics for imported tracks
 */
router.get('/import-stats', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { data, error } = await supabase
      .from('spotify_imported_tracks')
      .select('*')
      .eq('user_id', userId);

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    const tracks = data || [];
    const totalBezy = tracks.reduce((sum: number, t: any) => sum + (t.total_estimated_bezy || 0), 0);
    const avgPopularity = tracks.length > 0
      ? tracks.reduce((sum: number, t: any) => sum + (t.popularity || 0), 0) / tracks.length
      : 0;

    const topTrack = tracks.length > 0
      ? tracks.reduce((max: any, t: any) => (t.total_estimated_bezy || 0) > (max?.total_estimated_bezy || 0) ? t : max)
      : null;

    res.json({
      success: true,
      stats: {
        totalTracks: tracks.length,
        totalEstimatedBezy: Math.round(totalBezy * 100) / 100,
        averagePopularity: Math.round(avgPopularity),
        topTrack: topTrack ? {
          id: topTrack.id,
          title: topTrack.title,
          artist: topTrack.artist,
          bezy: Math.round(topTrack.total_estimated_bezy * 100) / 100,
        } : null,
      },
    });
  } catch (error) {
    console.error('Error fetching import stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

/**
 * POST /api/spotify/import-top-tracks
 * Import user's top Spotify tracks
 */
router.post('/import-top-tracks', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { limit = 20, timeRange = 'medium_term' } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (limit < 1 || limit > 50) {
      return res.status(400).json({ error: 'Limit must be between 1 and 50' });
    }

    if (!['short_term', 'medium_term', 'long_term'].includes(timeRange)) {
      return res.status(400).json({ error: 'Invalid time range' });
    }

    // This endpoint typically calls the frontend service
    // In a real implementation, you'd integrate with Spotify API here or call frontend

    res.json({
      success: true,
      message: 'Import initiated. Please wait for import to complete on client.',
    });
  } catch (error) {
    console.error('Error initiating import:', error);
    res.status(500).json({ error: 'Failed to initiate import' });
  }
});

/**
 * POST /api/spotify/import-saved-tracks
 * Import user's saved Spotify tracks
 */
router.post('/import-saved-tracks', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { limit = 50 } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (limit < 1 || limit > 50) {
      return res.status(400).json({ error: 'Limit must be between 1 and 50' });
    }

    res.json({
      success: true,
      message: 'Import initiated. Please wait for import to complete on client.',
    });
  } catch (error) {
    console.error('Error initiating import:', error);
    res.status(500).json({ error: 'Failed to initiate import' });
  }
});

/**
 * DELETE /api/spotify/imported-tracks/:id
 * Delete an imported track
 */
router.delete('/imported-tracks/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const trackId = req.params.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // First verify ownership
    const { data: track, error: fetchError } = await supabase
      .from('spotify_imported_tracks')
      .select('user_id')
      .eq('id', trackId)
      .single();

    if (fetchError || !track || track.user_id !== userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Delete the track
    const { error: deleteError } = await supabase
      .from('spotify_imported_tracks')
      .delete()
      .eq('id', trackId);

    if (deleteError) {
      return res.status(400).json({ error: deleteError.message });
    }

    res.json({ success: true, message: 'Track deleted' });
  } catch (error) {
    console.error('Error deleting imported track:', error);
    res.status(500).json({ error: 'Failed to delete track' });
  }
});

/**
 * PATCH /api/spotify/imported-tracks/:id
 * Update an imported track (e.g., mark as favorite, add notes)
 */
router.patch('/imported-tracks/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const trackId = req.params.id;
    const { isFavorite, notes } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // First verify ownership
    const { data: track, error: fetchError } = await supabase
      .from('spotify_imported_tracks')
      .select('user_id')
      .eq('id', trackId)
      .single();

    if (fetchError || !track || track.user_id !== userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Update the track
    const updateData: any = {};
    if (typeof isFavorite === 'boolean') updateData.is_favorite = isFavorite;
    if (typeof notes === 'string') updateData.notes = notes;

    const { data, error } = await supabase
      .from('spotify_imported_tracks')
      .update(updateData)
      .eq('id', trackId)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.json({
      success: true,
      track: data,
    });
  } catch (error) {
    console.error('Error updating imported track:', error);
    res.status(500).json({ error: 'Failed to update track' });
  }
});

export default router;
