/**
 * GET /api/media/albums
 * Returns all photo albums with cover photo and count.
 * Public read-only media endpoint.
 * Replaces: backend/src/routes/public_media.js → GET /albums
 */

import { NextResponse } from 'next/server';
import { serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { PUBLIC_LIST_CACHE } from '@/app/lib/httpCache';

interface AlbumCoverPhoto {
  secure_url: string | null;
  width: number | null;
  height: number | null;
}

interface AlbumWithCover {
  id: string;
  title: string;
  description: string | null;
  created_at: string;
  cover_photo_id: string | null;
  photos?: AlbumCoverPhoto | AlbumCoverPhoto[] | null;
}

export async function GET() {
  // Albums + the album_id of every photo go out in one parallel wave; the
  // per-album photo counts are derived in JS instead of firing one COUNT
  // query per album (which used to be N+1 round trips).
  const [albumsRes, photoAlbumIdsRes] = await Promise.all([
    supabaseAdmin
      .from('photo_albums')
      .select(`
        id,
        title,
        description,
        created_at,
        cover_photo_id,
        photos!cover_photo_id ( secure_url, width, height )
      `)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('photos')
      .select('album_id')
      .not('album_id', 'is', null),
  ]);

  const { data, error } = albumsRes;

  if (error) {
    console.error('[media/albums] Supabase error:', {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });
    return serverError('Failed to load albums', error.message);
  }

  const photoCounts = new Map<string, number>();
  for (const row of (photoAlbumIdsRes.data ?? []) as Array<{ album_id: string | null }>) {
    if (!row.album_id) continue;
    photoCounts.set(row.album_id, (photoCounts.get(row.album_id) ?? 0) + 1);
  }

  // Reshape to match the original API shape
  const albums = ((data ?? []) as AlbumWithCover[]).map((album) => {
    const embeddedCover = album.photos;
    const coverPhoto = Array.isArray(embeddedCover)
      ? embeddedCover[0] ?? null
      : embeddedCover ?? null;

    return {
      id: album.id,
      title: album.title,
      description: album.description,
      created_at: album.created_at,
      cover_url: coverPhoto?.secure_url ?? null,
      cover_width: coverPhoto?.width ?? null,
      cover_height: coverPhoto?.height ?? null,
      photo_count: photoCounts.get(album.id) ?? 0,
    };
  });

  return NextResponse.json(albums, {
    headers: { 'Cache-Control': PUBLIC_LIST_CACHE },
  });
}
