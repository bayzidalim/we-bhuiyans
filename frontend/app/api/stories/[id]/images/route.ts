/**
 * GET  /api/stories/[id]/images
 * POST /api/stories/[id]/images
 * Attach an image record to a story (admin required).
 * Replaces: backend/src/routes/stories.js → POST /:id/images
 */

import { NextResponse } from 'next/server';
import { requireAdmin, badRequest, notFound, serverError } from '@/app/lib/authHelpers';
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

  let storyQuery = supabaseAdmin
    .from('stories')
    .select('id')
    .eq('id', id);

  if (!includeUnpublished) {
    storyQuery = storyQuery.eq('published', true);
  }

  const { data: story } = await storyQuery.single();
  if (!story) return notFound('Story not found');

  const { data, error } = await supabaseAdmin
    .from('story_images')
    .select('id, public_id, secure_url, width, height, caption, created_at')
    .eq('story_id', id)
    .order('created_at', { ascending: true });

  if (error) return serverError('Database error', error.message);
  return NextResponse.json(data ?? []);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;
  const body = await request.json();
  const { public_id, secure_url, width, height, caption } = body;

  if (!public_id || !secure_url || !width || !height) {
    return badRequest('Missing required image fields: public_id, secure_url, width, height');
  }

  // Verify story exists
  const { data: story } = await supabaseAdmin
    .from('stories')
    .select('id')
    .eq('id', id)
    .single();

  if (!story) return notFound('Story not found');

  const { data, error } = await supabaseAdmin
    .from('story_images')
    .insert({ story_id: id, public_id, secure_url, width, height, caption: caption ?? null })
    .select()
    .single();

  if (error) return serverError('Database error', error.message);
  revalidateStories();
  return NextResponse.json(data, { status: 201 });
}
