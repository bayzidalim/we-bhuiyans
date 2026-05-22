/**
 * PATCH  /api/admin/platform-members/[id]  — update platform member fields
 * DELETE /api/admin/platform-members/[id]  — delete platform member
 * Replaces: backend/src/routes/admin.js
 */

import { NextResponse } from 'next/server';
import { requireAdmin, notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

const ALLOWED_FIELDS = ['full_name', 'role', 'status'] as const;

function normalizeStatus(status: unknown) {
  if (status === 'approved') return 'active';
  return status;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;
  const body = await request.json();

  // Only allow whitelisted fields
  const updates: Record<string, unknown> = {};
  for (const key of ALLOWED_FIELDS) {
    if (key in body) updates[key] = key === 'status' ? normalizeStatus(body[key]) : body[key];
  }

  if ('role' in updates) {
    updates.is_admin = updates.role === 'admin';
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ message: 'No updates' });
  }

  const { data, error } = await supabaseAdmin
    .from('platform_members')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error || !data) return notFound('Platform member not found');
  return NextResponse.json(data);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;

  const { error } = await supabaseAdmin
    .from('platform_members')
    .delete()
    .eq('id', id);

  if (error) return serverError('Database error', error.message);
  return NextResponse.json({ success: true });
}
