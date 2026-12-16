/**
 * GET    /api/stories/[id]   — single published story
 * PUT    /api/stories/[id]   — update story (admin required)
 * DELETE /api/stories/[id]   — delete story (admin required)
 * Replaces: backend/src/routes/stories.js
 */

import { NextResponse } from 'next/server';
import { requireAdmin, notFound } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { revalidateStories } from '@/app/lib/revalidatePublic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const includeUnpublished = searchParams.get('include_unpublished') === 'true';

  if (includeUnpublished) {
    const adminResult = await requireAdmin(request);
    if (adminResult instanceof NextResponse) return adminResult;
  }

  let query = supabaseAdmin
    .from('stories')
    .select('*')
    .eq('id', id);

  if (!includeUnpublished) {
    query = query.eq('published', true);
  }

  const { data: story, error } = await query.single();

  if (error || !story) return notFound('Story not found');

  // Fetch associated images
  const { data: images } = await supabaseAdmin
    .from('story_images')
    .select('id, public_id, secure_url, width, height, caption')
    .eq('story_id', id);

  return NextResponse.json({ ...story, images: images ?? [] });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;
  const body = await request.json();
  const { title, content, language, published } = body;

  const { data, error } = await supabaseAdmin
    .from('stories')
    .update({
      ...(title !== undefined && { title }),
      ...(content !== undefined && { content }),
      ...(language !== undefined && { language }),
      ...(published !== undefined && { published }),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error || !data) return notFound('Story not found');
  revalidateStories();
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
    .from('stories')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error || !data) return notFound('Story not found');
  revalidateStories();
  return NextResponse.json({ message: 'Story deleted', id: data.id });
}
