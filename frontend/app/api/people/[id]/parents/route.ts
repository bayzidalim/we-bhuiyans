/**
 * GET /api/people/[id]/parents
 * Returns the parents of a family member.
 * Replaces: backend/src/routes/people.js → GET /:id/parents
 */

import { NextResponse } from 'next/server';
import { requireAuth, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { id } = await params;

  // Fetch the member's father_id and mother_id, then look up those rows
  const { data: member, error: memberError } = await supabaseAdmin
    .from('family_members')
    .select('father_id, mother_id')
    .eq('id', id)
    .single();

  if (memberError || !member) return NextResponse.json([]);

  const parentIds = [member.father_id, member.mother_id].filter(Boolean);
  if (parentIds.length === 0) return NextResponse.json([]);

  const { data, error } = await supabaseAdmin
    .from('family_members')
    .select('*')
    .in('id', parentIds);

  if (error) return NextResponse.json([], { status: 500 });
  return NextResponse.json(data ?? []);
}
