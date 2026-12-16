/**
 * GET    /api/admin/photos/[id]  — single photo
 * PUT    /api/admin/photos/[id]  — update photo metadata
 * DELETE /api/admin/photos/[id]  — delete photo record
 * Replaces: backend/src/routes/admin.js
 */

import { NextResponse } from 'next/server';
import { requireAdmin, notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { revalidateMedia } from '@/app/lib/revalidatePublic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;

  const { data, error } = await supabaseAdmin
    .from('photos')
    .select('*, photo_albums!photos_album_id_fkey ( title )')
    .eq('id', id)
    .single();

  if (error || !data) return notFound('Photo not found');

  return NextResponse.json({
    ...data,
    album_title: (data as any).photo_albums?.title ?? null,
    photo_albums: undefined,
  });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;
  const body = await request.json();
  const { album_id, caption, tags } = body;

  const { data, error } = await supabaseAdmin
    .from('photos')
    .update({ album_id: album_id ?? null, caption: caption ?? null, tags: tags ?? null, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error || !data) return notFound('Photo not found');
  revalidateMedia();
  return NextResponse.json(data);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;

  const { data, error } = await supabaseAdmin
    .from('photos')
    .delete()
    .eq('id', id)
    .select('id, public_id')
    .single();

  if (error) return serverError('Failed to delete photo', error.message);
  if (!data) return notFound('Photo not found');

  // Return public_id so the caller can clean up Cloudinary if needed
  revalidateMedia();
  return NextResponse.json({ message: 'Photo deleted', id, public_id: data.public_id });
}
