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

  const checks = await Promise.all([
    supabaseAdmin.from('family_members').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('platform_members').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('photo_albums').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('stories').select('id', { count: 'exact', head: true }),
  ]);

  const failed = checks.find((check) => check.error);
  if (failed?.error) {
    return NextResponse.json({ ok: false, error: failed.error.message }, { status: 503 });
  }

  return NextResponse.json({
    ok: true,
    message: 'Admin API alive',
    checkedAt: new Date().toISOString(),
    admin: {
      id: adminResult.profile.id,
      email: adminResult.profile.email,
      role: adminResult.profile.role,
      is_admin: adminResult.profile.is_admin,
      status: adminResult.profile.status,
    },
    counts: {
      familyMembers: checks[0].count ?? 0,
      platformMembers: checks[1].count ?? 0,
      albums: checks[2].count ?? 0,
      stories: checks[3].count ?? 0,
    },
    configuration: {
      supabaseUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
      serviceRoleKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      anonKey: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      cloudinaryUrl: Boolean(process.env.CLOUDINARY_URL),
    },
  });
}
