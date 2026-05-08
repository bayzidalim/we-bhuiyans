/**
 * GET /api/admin/notifications
 * List notifications with pagination and optional unread filter.
 * Replaces: backend/src/routes/notifications.js → GET /
 */

import { NextResponse } from 'next/server';
import { requireAdmin, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { searchParams } = new URL(request.url);
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '20'), 100);
  const offset = parseInt(searchParams.get('offset') ?? '0');
  const unreadOnly = searchParams.get('unread_only') === 'true';

  let query = supabaseAdmin
    .from('notifications')
    .select('id, type, title, message, metadata, is_read, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (unreadOnly) query = query.eq('is_read', false);

  const { data, error, count } = await query;
  if (error) return serverError('Failed to load notifications', error.message);

  // Get unread count separately
  const { count: unreadCount } = await supabaseAdmin
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('is_read', false);

  return NextResponse.json({
    notifications: data ?? [],
    pagination: {
      total: count ?? 0,
      unread: unreadCount ?? 0,
      limit,
      offset,
    },
  });
}
