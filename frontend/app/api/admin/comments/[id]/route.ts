/**
 * DELETE /api/admin/comments/[id]
 * Delete a comment (admin moderation safety valve).
 * Replaces: backend/src/routes/admin.js → DELETE /comments/:id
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
    .from('post_comments')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) return serverError('Database error', error.message);
  if (!data) return notFound('Comment not found');
  return NextResponse.json({ message: 'Comment deleted', id });
}
