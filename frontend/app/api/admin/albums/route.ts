/**
 * GET  /api/admin/albums  — list all albums with photo count
 * POST /api/admin/albums  — create a new album
 * Replaces: backend/src/routes/admin.js → GET/POST /albums
 */

import { NextResponse } from 'next/server';
import { requireAdmin, badRequest, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { revalidateMedia } from '@/app/lib/revalidatePublic';

interface AlbumWithCover {
  id: string;
  title: string;
  description: string | null;
  cover_photo_id: string | null;
  created_at: string;
  updated_at?: string | null;
  created_by?: string | null;
  photos?: CoverPhoto | CoverPhoto[] | null;
}

interface CoverPhoto {
  secure_url: string | null;
}

function getCoverPhoto(photos: AlbumWithCover['photos']) {
  return Array.isArray(photos) ? photos[0] ?? null : photos ?? null;
}

export async function GET(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { data, error } = await supabaseAdmin
    .from('photo_albums')
    .select(`
      *,
      photos!cover_photo_id ( secure_url )
    `)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[admin/albums] Supabase error:', {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });
    return serverError('Failed to load albums', error.message);
  }

  const albums = await Promise.all(
    ((data ?? []) as AlbumWithCover[]).map(async (album) => {
      const coverPhoto = getCoverPhoto(album.photos);
      const { count, error: countError } = await supabaseAdmin
        .from('photos')
        .select('id', { count: 'exact', head: true })
        .eq('album_id', album.id);

      if (countError) {
        console.error('[admin/albums] Photo count error:', {
          albumId: album.id,
          message: countError.message,
          details: countError.details,
          hint: countError.hint,
          code: countError.code,
        });
      }

      return {
        id: album.id,
        title: album.title,
        description: album.description,
        cover_photo_id: album.cover_photo_id,
        created_at: album.created_at,
        updated_at: album.updated_at,
        created_by: album.created_by,
        cover_url: coverPhoto?.secure_url ?? null,
        photo_count: countError ? 0 : count ?? 0,
      };
    })
  );

  return NextResponse.json(albums);
}

export async function POST(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;
  const { user } = adminResult;

  const body = await request.json();
  const { title, description } = body;

  if (!title) return badRequest('Title is required');

  const { data, error } = await supabaseAdmin
    .from('photo_albums')
    .insert({ title, description: description ?? null, created_by: user.id })
    .select()
    .single();

  if (error) return serverError('Failed to create album', error.message);

  // Fire-and-forget notification
  void (async () => {
    try {
      await supabaseAdmin.from('notifications').insert({
        type: 'media_upload',
        title: 'New Album Created',
        message: `A new album was created: "${data.title}"`,
        metadata: { mediaType: 'album', resourceId: data.id, uploadedBy: user.id },
      });
    } catch { /* non-blocking */ }
  })();

  revalidateMedia();
  return NextResponse.json(data, { status: 201 });
}
