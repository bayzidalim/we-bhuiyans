/**
 * GET /api/feed
 * Unified activity feed — requires authenticated platform member profile.
 * Replaces: backend/src/routes/feed.js
 *
 * Uses Supabase RPC `get_activity_feed(lim, off)` for the UNION CTE query.
 * See Phase 12 of the migration plan for the SQL function definition.
 */

import { NextResponse } from 'next/server';
import { requireProfile, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(request: Request) {
  const profileResult = await requireProfile(request);
  if (profileResult instanceof NextResponse) return profileResult;

  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') ?? '20');
  const offset = parseInt(searchParams.get('offset') ?? '0');

  const { data, error } = await supabaseAdmin.rpc('get_activity_feed', {
    lim: limit,
    off: offset,
  });

  if (error) {
    console.error('[feed] RPC error:', error.message);
    return serverError('Internal server error', error.message);
  }

  return NextResponse.json(data ?? []);
}
