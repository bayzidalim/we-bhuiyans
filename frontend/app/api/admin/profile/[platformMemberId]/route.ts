/**
 * PUT /api/admin/profile/[platformMemberId]
 * Create or update a platform member's social profile.
 * Replaces: backend/src/routes/admin.js → PUT /profile/:platformMemberId
 */

import { NextResponse } from 'next/server';
import { requireAdmin, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ platformMemberId: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { platformMemberId } = await params;
  const body = await request.json();
  const { bio, avatar_url, cover_url, visibility } = body;

  const { data, error } = await supabaseAdmin
    .from('member_profiles')
    .upsert(
      {
        platform_member_id: platformMemberId,
        bio: bio ?? null,
        avatar_url: avatar_url ?? null,
        cover_url: cover_url ?? null,
        visibility: visibility ?? 'family',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'platform_member_id' }
    )
    .select()
    .single();

  if (error) return serverError('Database error', error.message);
  return NextResponse.json(data);
}
