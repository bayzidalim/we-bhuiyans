/**
 * GET /api/people/[id]
 * Returns a single family member by ID.
 * Replaces: backend/src/routes/people.js → GET /:id
 */

import { NextResponse } from 'next/server';
import { requireAuth, notFound, serverError } from '@/app/lib/authHelpers';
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
    .eq('id', id)
    .single();

  if (error || !data) return notFound('Person not found');
  return NextResponse.json(data);
}
