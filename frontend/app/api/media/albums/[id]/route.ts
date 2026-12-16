/**
 * GET /api/media/albums/[id]
 * Returns a single album with all its photos.
 * Public read-only media endpoint.
 * Replaces: backend/src/routes/public_media.js → GET /albums/:id
 */

import { NextResponse } from 'next/server';
import { notFound, serverError } from '@/app/lib/authHelpers';
import { PUBLIC_ITEM_CACHE } from '@/app/lib/httpCache';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Fetch album and photos in parallel
  const [albumRes, photosRes] = await Promise.all([
    supabaseAdmin
      .from('photo_albums')
      .select('id, title, description, created_at')
      .eq('id', id)
      .single(),
    supabaseAdmin
      .from('photos')
      .select('id, public_id, secure_url, width, height, format, caption, tags, created_at')
      .eq('album_id', id)
      .order('created_at', { ascending: false }),
  ]);

  if (albumRes.error || !albumRes.data) return notFound('Album not found');
  if (photosRes.error) return serverError('Failed to load photos', photosRes.error.message);

  return NextResponse.json({
    ...albumRes.data,
    photos: photosRes.data ?? [],
  }, {
    headers: { 'Cache-Control': PUBLIC_ITEM_CACHE },
  });
}
