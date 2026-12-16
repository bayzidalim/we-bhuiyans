/**
 * GET    /api/admin/albums/[id]  — single album with photos
 * PUT    /api/admin/albums/[id]  — update album
 * DELETE /api/admin/albums/[id]  — delete album
 * Replaces: backend/src/routes/admin.js
 */

import { NextResponse } from 'next/server';
import { requireAdmin, badRequest, notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { revalidateMedia } from '@/app/lib/revalidatePublic';

interface CoverPhoto {
  secure_url: string | null;
}

interface AlbumWithCover {
  photos?: CoverPhoto | CoverPhoto[] | null;
}

function getCoverPhoto(photos: AlbumWithCover['photos']) {
  return Array.isArray(photos) ? photos[0] ?? null : photos ?? null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;

  const [albumRes, photosRes] = await Promise.all([
    supabaseAdmin
      .from('photo_albums')
      .select('*, photos!cover_photo_id ( secure_url )')
      .eq('id', id)
      .single(),
    supabaseAdmin
      .from('photos')
      .select('*')
      .eq('album_id', id)
      .order('created_at', { ascending: false }),
  ]);

  if (albumRes.error || !albumRes.data) return notFound('Album not found');

  const album = albumRes.data as typeof albumRes.data & AlbumWithCover;
  const coverPhoto = getCoverPhoto(album.photos);

  return NextResponse.json({
    ...album,
    cover_url: coverPhoto?.secure_url ?? null,
    photos: photosRes.data ?? [],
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
  const { title, description, cover_photo_id } = body;

  if (!title) return badRequest('Title is required');

  const { data, error } = await supabaseAdmin
    .from('photo_albums')
    .update({ title, description: description ?? null, cover_photo_id: cover_photo_id ?? null, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error || !data) return notFound('Album not found');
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
    .from('photo_albums')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) return serverError('Failed to delete album', error.message);
  if (!data) return notFound('Album not found');
  revalidateMedia();
  return NextResponse.json({ message: 'Album deleted', id });
}
