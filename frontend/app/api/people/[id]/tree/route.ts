/**
 * GET /api/people/[id]/tree
 * Returns all descendants of a family member using a recursive Supabase RPC.
 * Replaces: backend/src/routes/people.js → GET /:id/tree
 *
 * Requires Postgres function `get_descendants(member_id uuid)` to be created
 * in Supabase (see Phase 12 of the migration plan).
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

  const { data, error } = await supabaseAdmin.rpc('get_descendants', {
    member_id: id,
  });

  if (error) {
    console.error('[people/tree] RPC error:', error.message);
    return NextResponse.json(
      { error: 'Failed to load family tree', details: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json(data ?? []);
}
