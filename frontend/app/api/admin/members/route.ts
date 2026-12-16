/**
 * GET  /api/admin/members   — list all family members (lightweight)
 * POST /api/admin/members   — create a new family member
 * Replaces: backend/src/routes/admin.js
 */

import { NextResponse } from 'next/server';
import { requireAdmin, badRequest, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { revalidateMembers } from '@/app/lib/revalidatePublic';

export async function GET(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { data, error } = await supabaseAdmin
    .from('family_members')
    .select('id, full_name, birth_year, death_year, created_at')
    .order('created_at', { ascending: true });

  if (error) return serverError('Database error', error.message);
  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;
  const { user } = adminResult;

  const body = await request.json();
  const { full_name, gender, birth_year, death_year, father_id, mother_id, user_id } = body;

  if (!full_name) return badRequest('full_name is required');

  const { data, error } = await supabaseAdmin
    .from('family_members')
    .insert({
      full_name,
      gender: gender ?? null,
      birth_year: birth_year ?? null,
      death_year: death_year ?? null,
      father_id: father_id ?? null,
      mother_id: mother_id ?? null,
      user_id: user_id ?? null,
      created_by: user.id,
    })
    .select()
    .single();

  if (error) return serverError('Database error', error.message);
  revalidateMembers();
  return NextResponse.json(data, { status: 201 });
}
