/**
 * DELETE /api/admin/posts/[id]
 * Delete a member post.
 * Replaces: backend/src/routes/admin.js → DELETE /posts/:id
 */

import { NextResponse } from 'next/server';
import { requireAdmin, notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;

  const { data, error } = await supabaseAdmin
    .from('member_posts')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) return serverError('Database error', error.message);
  if (!data) return notFound('Post not found');
  return NextResponse.json({ message: 'Post deleted', id });
}
