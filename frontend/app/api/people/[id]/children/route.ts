/**
 * GET /api/people/[id]/children
 * Returns all children of a family member.
 * Replaces: backend/src/routes/people.js → GET /:id/children
 */

import { NextResponse } from 'next/server';
import { requireAuth } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { id } = await params;

  const { data, error } = await supabaseAdmin
    .from('family_members')
    .select('*')
    .or(`father_id.eq.${id},mother_id.eq.${id}`);

  if (error) {
    console.error('[people/children]', error.message);
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}
