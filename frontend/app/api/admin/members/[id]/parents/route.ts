/**
 * PATCH /api/admin/members/[id]/parents
 * Link a parent to a child member (set father_id or mother_id).
 * Replaces: backend/src/routes/admin.js → PATCH /members/:id/parents
 */

import { NextResponse } from 'next/server';
import { requireAdmin, badRequest, notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;
  const body = await request.json();
  const { parent_id, role } = body;

  if (!parent_id || !['father', 'mother'].includes(role)) {
    return badRequest('Valid parent_id and role (father or mother) are required');
  }

  const column = role === 'father' ? 'father_id' : 'mother_id';

  const { data, error } = await supabaseAdmin
    .from('family_members')
    .update({ [column]: parent_id })
    .eq('id', id)
    .select()
    .single();

  if (error || !data) return notFound('Child member not found');
  return NextResponse.json(data);
}
