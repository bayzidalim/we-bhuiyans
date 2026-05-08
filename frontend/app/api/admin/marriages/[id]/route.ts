/**
 * DELETE /api/admin/marriages/[id]
 * Delete a marriage record.
 * Replaces: backend/src/routes/admin.js → DELETE /marriages/:id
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
    .from('marriages')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) return serverError('Database error', error.message);
  if (!data) return notFound('Marriage not found');
  return NextResponse.json({ message: 'Marriage deleted', id });
}
