/**
 * POST /api/admin/notifications/[id]/read
 * Mark a single notification as read (idempotent).
 * Replaces: backend/src/routes/notifications.js → POST /:id/read
 */

import { NextResponse } from 'next/server';
import { requireAdmin, notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;

  const { data, error } = await supabaseAdmin
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)
    .select('id, is_read')
    .single();

  if (error) return serverError('Failed to mark notification as read', error.message);
  if (!data) return notFound('Notification not found');

  return NextResponse.json({ success: true, notification: data });
}
