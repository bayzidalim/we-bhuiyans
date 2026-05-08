/**
 * POST /api/admin/notifications/read-all
 * Mark all unread notifications as read.
 * Replaces: backend/src/routes/notifications.js → POST /read-all
 */

import { NextResponse } from 'next/server';
import { requireAdmin, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function POST(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { data, error } = await supabaseAdmin
    .from('notifications')
    .update({ is_read: true })
    .eq('is_read', false)
    .select('id');

  if (error) return serverError('Failed to mark all notifications as read', error.message);

  const updated = data?.length ?? 0;
  return NextResponse.json({
    success: true,
    updated,
    message: updated > 0
      ? `Marked ${updated} notification(s) as read`
      : 'No unread notifications',
  });
}
