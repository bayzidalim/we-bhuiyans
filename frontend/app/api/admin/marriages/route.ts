/**
 * POST /api/admin/marriages  — create a marriage
 * Replaces: backend/src/routes/admin.js → POST /marriages
 */

import { NextResponse } from 'next/server';
import { requireAdmin, badRequest, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function POST(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;
  const { user } = adminResult;

  const body = await request.json();
  const { husband_id, wife_id, marriage_year } = body;

  if (!husband_id || !wife_id) {
    return badRequest('Both husband_id and wife_id are required');
  }
  if (husband_id === wife_id) {
    return badRequest('A member cannot be married to themselves');
  }

  const { data: existing } = await supabaseAdmin
    .from('marriages')
    .select('id')
    .or(`and(husband_id.eq.${husband_id},wife_id.eq.${wife_id}),and(husband_id.eq.${wife_id},wife_id.eq.${husband_id})`)
    .maybeSingle();

  if (existing) {
    return badRequest('This marriage already exists');
  }

  const { data, error } = await supabaseAdmin
    .from('marriages')
    .insert({ husband_id, wife_id, marriage_year: marriage_year ?? null, created_by: user.id })
    .select()
    .single();

  if (error) return serverError('Database error', error.message);
  return NextResponse.json(data, { status: 201 });
}
