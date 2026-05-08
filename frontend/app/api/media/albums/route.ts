/**
 * GET /api/media/albums
 * Returns all photo albums with cover photo and count.
 * Requires authentication (family members only).
 * Replaces: backend/src/routes/public_media.js → GET /albums
 */

import { NextResponse } from 'next/server';
import { requireAuth, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(request: Request) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { data, error } = await supabaseAdmin
    .from('photo_albums')
    .select(`
      id,
      title,
      description,
      created_at,
      cover_photo_id,
      photos!cover_photo_id ( secure_url, width, height )
    `)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[media/albums]', error.message);
    return serverError('Failed to load albums', error.message);
  }

  // Reshape to match the original API shape
  const albums = await Promise.all(
    (data ?? []).map(async (album: any) => {
      const { count } = await supabaseAdmin
        .from('photos')
        .select('*', { count: 'exact', head: true })
        .eq('album_id', album.id);

      return {
        id: album.id,
        title: album.title,
        description: album.description,
        created_at: album.created_at,
        cover_url: album.photos?.secure_url ?? null,
        cover_width: album.photos?.width ?? null,
        cover_height: album.photos?.height ?? null,
        photo_count: count ?? 0,
      };
    })
  );

  return NextResponse.json(albums);
}
