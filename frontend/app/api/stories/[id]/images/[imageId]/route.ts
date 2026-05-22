/**
 * DELETE /api/stories/[id]/images/[imageId]
 * Removes a story image record. The Cloudinary asset is left untouched.
 */

import { NextResponse } from 'next/server';
import { requireAdmin, notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; imageId: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id, imageId } = await params;

  const { data, error } = await supabaseAdmin
    .from('story_images')
    .delete()
    .eq('id', imageId)
    .eq('story_id', id)
    .select('id')
    .single();

  if (error?.code === 'PGRST116') return notFound('Story image not found');
  if (error) return serverError('Failed to delete story image', error.message);
  if (!data) return notFound('Story image not found');

  return NextResponse.json({ message: 'Story image deleted', id: data.id });
}
