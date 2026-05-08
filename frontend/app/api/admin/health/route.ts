/**
 * GET /api/admin/health
 * Health check for the admin API.
 * Replaces: backend/src/server.js → GET /api/admin/health
 */

import { NextResponse } from 'next/server';
import { requireAdmin } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  // Quick DB ping — count family_members
  const { error } = await supabaseAdmin
    .from('family_members')
    .select('id', { count: 'exact', head: true });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
  }

  return NextResponse.json({ ok: true, message: 'Admin API alive' });
}
