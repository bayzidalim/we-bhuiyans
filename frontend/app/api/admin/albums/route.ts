/**
 * GET  /api/admin/albums  — list all albums with photo count
 * POST /api/admin/albums  — create a new album
 * Replaces: backend/src/routes/admin.js → GET/POST /albums
 */

import { NextResponse } from 'next/server';
import { requireAdmin, badRequest, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { data, error } = await supabaseAdmin
    .from('photo_albums')
    .select(`
      *,
      photos!cover_photo_id ( secure_url ),
      photo_count:photos(count)
    `)
    .order('created_at', { ascending: false });

  if (error) return serverError('Failed to load albums', error.message);

  const albums = (data ?? []).map((a: any) => ({
    ...a,
    cover_url: a.photos?.secure_url ?? null,
    photos: undefined,
  }));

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

  return NextResponse.json(data, { status: 201 });
}
