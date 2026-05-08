/**
 * GET /api/media/photos
 * Returns recent photos with pagination.
 * Requires authentication.
 * Replaces: backend/src/routes/public_media.js → GET /photos
 */

import { NextResponse } from 'next/server';
import { requireAuth, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(request: Request) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { searchParams } = new URL(request.url);
  const limit = Math.min(Math.max(parseInt(searchParams.get('limit') ?? '50'), 1), 100);
  const offset = Math.max(parseInt(searchParams.get('offset') ?? '0'), 0);

  const { data, error } = await supabaseAdmin
    .from('photos')
    .select(`
      id, public_id, secure_url, width, height, format, caption, tags, created_at,
      photo_albums ( id, title )
    `)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error('[media/photos]', error.message);
    return serverError('Failed to load photos', error.message);
  }

  // Reshape to match original API: flatten album fields
  const photos = (data ?? []).map((p: any) => ({
    ...p,
    album_id: p.photo_albums?.id ?? null,
    album_title: p.photo_albums?.title ?? null,
    photo_albums: undefined,
  }));

  return NextResponse.json(photos);
}
