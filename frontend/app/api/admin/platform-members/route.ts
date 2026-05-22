/**
 * GET  /api/admin/platform-members  — list all platform members
 * POST /api/admin/platform-members  — create or upsert a platform member
 * Replaces: backend/src/routes/admin.js
 */

import { NextResponse } from 'next/server';
import { requireAdmin, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

const ACTIVE_STATUSES = new Set(['active', 'approved']);

interface PlatformMemberRow {
  status: string;
  [key: string]: unknown;
}

function normalizeStatus(status: unknown) {
  if (typeof status !== 'string') return 'pending';
  if (status === 'approved') return 'active';
  return status;
}

export async function GET(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { data, error } = await supabaseAdmin
    .from('platform_members')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return serverError('Database error', error.message);

  const members = ((data ?? []) as PlatformMemberRow[]).map((m) => ({
    ...m,
    status: ACTIVE_STATUSES.has(m.status) ? 'active' : m.status,
  }));

  return NextResponse.json(members);
}

export async function POST(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const body = await request.json();
  const { full_name, email, role, status, auth_user_id } = body;
  const normalizedRole = role ?? 'guest';
  const normalizedStatus = normalizeStatus(status);

  const { data, error } = await supabaseAdmin
    .from('platform_members')
    .upsert(
      {
        full_name,
        email,
        role: normalizedRole,
        status: normalizedStatus,
        is_admin: normalizedRole === 'admin',
        auth_user_id: auth_user_id ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'email' }
    )
    .select()
    .single();

  if (error) return serverError('Database error', error.message);
  return NextResponse.json(data, { status: 201 });
}
