/**
 * GET  /api/admin/photos          — list photos with optional album filter
 * POST /api/admin/photos          — save photo metadata after Cloudinary upload
 * Replaces: backend/src/routes/admin.js → GET/POST /photos
 */

import { NextResponse } from 'next/server';
import { requireAdmin, badRequest, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { revalidateMedia } from '@/app/lib/revalidatePublic';

export async function GET(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { searchParams } = new URL(request.url);
  const album_id = searchParams.get('album_id');
  const limit = parseInt(searchParams.get('limit') ?? '50');
  const offset = parseInt(searchParams.get('offset') ?? '0');

  let query = supabaseAdmin
    .from('photos')
    .select('*, photo_albums!photos_album_id_fkey ( title )', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (album_id) query = query.eq('album_id', album_id);

  const { data, error, count } = await query;

  if (error) return serverError('Failed to load photos', error.message);

  const photos = (data ?? []).map((p: any) => ({
    ...p,
    album_title: p.photo_albums?.title ?? null,
    photo_albums: undefined,
  }));

  return NextResponse.json({ photos, total: count ?? 0, limit, offset });
}

export async function POST(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;
  const { user } = adminResult;

  const body = await request.json();
  const { album_id, public_id, secure_url, width, height, format, caption, tags } = body;

  if (!public_id || !secure_url || !width || !height || !format) {
    return badRequest('Missing required fields: public_id, secure_url, width, height, format');
  }

  const { data, error } = await supabaseAdmin
    .from('photos')
    .insert({
      album_id: album_id ?? null,
      public_id,
      secure_url,
      width,
      height,
      format,
      caption: caption ?? null,
      tags: tags ?? null,
      uploaded_by: user.id,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'Photo with this public_id already exists' }, { status: 400 });
    }
    return serverError('Failed to save photo', error.message);
  }

  // Fire-and-forget notification
  void (async () => {
    try {
      await supabaseAdmin.from('notifications').insert({
        type: 'media_upload',
        title: 'New Photo Uploaded',
        message: `A new photo was uploaded${album_id ? ' to an album' : ''}`,
        metadata: { mediaType: 'photo', resourceId: data.id, albumId: album_id ?? null, uploadedBy: user.id },
      });
    } catch { /* non-blocking */ }
  })();


  revalidateMedia();
  return NextResponse.json(data, { status: 201 });
}
