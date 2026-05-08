/**
 * GET  /api/admin/platform-members  — list all platform members
 * POST /api/admin/platform-members  — create or upsert a platform member
 * Replaces: backend/src/routes/admin.js
 */

import { NextResponse } from 'next/server';
import { requireAdmin, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { data, error } = await supabaseAdmin
    .from('platform_members')
    .select(`
      *,
      family_members!claimed_tree_person_id ( full_name )
    `)
    .order('created_at', { ascending: false });

  if (error) return serverError('Database error', error.message);

  const members = (data ?? []).map((m: any) => ({
    ...m,
    tree_person_name: m.family_members?.full_name ?? null,
    family_members: undefined,
  }));

  return NextResponse.json(members);
}

export async function POST(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const body = await request.json();
  const { full_name, email, role, status, auth_user_id, claimed_tree_person_id } = body;

  const { data, error } = await supabaseAdmin
    .from('platform_members')
    .upsert(
      {
        full_name,
        email,
        role: role ?? 'guest',
        status: status ?? 'pending',
        auth_user_id: auth_user_id ?? null,
        claimed_tree_person_id: claimed_tree_person_id ?? null,
      },
      { onConflict: 'email' }
    )
    .select()
    .single();

  if (error) return serverError('Database error', error.message);
  return NextResponse.json(data, { status: 201 });
}
