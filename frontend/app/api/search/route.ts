/**
 * GET /api/search?q=term
 * Unified full-text search across family members, platform members, stories, photos.
 * Public — no authentication required.
 * Replaces: backend/src/routes/search.js
 *
 * Uses Supabase RPC `unified_search(query text)` for the multi-table FTS query.
 * See Phase 12 of the migration plan for the SQL function definition.
 */

import { NextResponse } from 'next/server';
import { serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { PUBLIC_LIST_CACHE } from '@/app/lib/httpCache';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim() ?? '';

  if (!q) {
    return NextResponse.json({ tree_people: [], social_members: [], stories: [], photos: [] });
  }

  const { data, error } = await supabaseAdmin.rpc('unified_search', { query: q });

  if (error) {
    console.error('[search] RPC error:', error.message);
    return serverError('Search error', error.message);
  }

  return NextResponse.json(data ?? { tree_people: [], social_members: [], stories: [], photos: [] }, {
    headers: { 'Cache-Control': PUBLIC_LIST_CACHE },
  });
}
