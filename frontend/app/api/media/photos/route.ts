/**
 * GET /api/media/photos
 * Returns recent photos with pagination.
 * Public read-only media endpoint.
 * Replaces: backend/src/routes/public_media.js → GET /photos
 */

import { NextResponse } from 'next/server';
import { serverError } from '@/app/lib/authHelpers';
import { PUBLIC_LIST_CACHE } from '@/app/lib/httpCache';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

interface PhotoWithAlbum {
  id: string;
  public_id: string;
  secure_url: string;
  width: number;
  height: number;
  format: string;
  caption: string | null;
  tags: string[] | null;
  created_at: string;
  photo_albums?: PhotoAlbumEmbed | PhotoAlbumEmbed[] | null;
}

interface PhotoAlbumEmbed {
  id: string;
  title: string;
}

function getPhotoAlbum(album: PhotoWithAlbum['photo_albums']): PhotoAlbumEmbed | null {
  return Array.isArray(album) ? album[0] ?? null : album ?? null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = Math.min(Math.max(parseInt(searchParams.get('limit') ?? '50'), 1), 100);
  const offset = Math.max(parseInt(searchParams.get('offset') ?? '0'), 0);

  const { data, error } = await supabaseAdmin
    .from('photos')
    .select(`
      id, public_id, secure_url, width, height, format, caption, tags, created_at,
      photo_albums!photos_album_id_fkey ( id, title )
    `)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error('[media/photos] Supabase error:', {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });
    return serverError('Failed to load photos', error.message);
  }

  // Reshape to match original API: flatten album fields
  const photos = ((data ?? []) as PhotoWithAlbum[]).map((p) => {
    const album = getPhotoAlbum(p.photo_albums);

    return {
      ...p,
      album_id: album?.id ?? null,
      album_title: album?.title ?? null,
      photo_albums: undefined,
    };
  });

  return NextResponse.json(photos, {
    headers: { 'Cache-Control': PUBLIC_LIST_CACHE },
  });
}
