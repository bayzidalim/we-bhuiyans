/**
 * GET /api/media/albums
 * Returns all photo albums with cover photo and count.
 * Public read-only media endpoint.
 * Replaces: backend/src/routes/public_media.js → GET /albums
 */

import { NextResponse } from 'next/server';
import { serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

interface AlbumWithCover {
  id: string;
  title: string;
  description: string | null;
  created_at: string;
  cover_photo_id: string | null;
  photos?: Array<{
    secure_url: string | null;
    width: number | null;
    height: number | null;
  }> | null;
}

export async function GET() {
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
    console.error('[media/albums] Supabase error:', {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });
    return serverError('Failed to load albums', error.message);
  }

  // Reshape to match the original API shape
  const albums = await Promise.all(
    ((data ?? []) as AlbumWithCover[]).map(async (album) => {
      const coverPhoto = album.photos?.[0] ?? null;
      const { count } = await supabaseAdmin
        .from('photos')
        .select('*', { count: 'exact', head: true })
        .eq('album_id', album.id);

      return {
        id: album.id,
        title: album.title,
        description: album.description,
        created_at: album.created_at,
        cover_url: coverPhoto?.secure_url ?? null,
        cover_width: coverPhoto?.width ?? null,
        cover_height: coverPhoto?.height ?? null,
        photo_count: count ?? 0,
      };
    })
  );

  return NextResponse.json(albums);
}
