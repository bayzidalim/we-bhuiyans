/**
 * GET /api/profile/[memberId]
 * Returns a platform member's social profile with visibility enforcement.
 * Replaces: backend/src/routes/profiles.js → GET /:memberId
 */

import { NextResponse } from 'next/server';
import { getAuthUser, notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ memberId: string }> }
) {
  const { memberId } = await params;

  const { data, error } = await supabaseAdmin
    .from('platform_members')
    .select(`
      id, full_name, email, role, claimed_tree_person_id,
      family_members!claimed_tree_person_id ( full_name ),
      member_profiles ( bio, avatar_url, cover_url, visibility )
    `)
    .eq('id', memberId)
    .single();

  if (error || !data) return notFound('Member not found');

  const profile = data as any;
  const visibility = profile.member_profiles?.visibility ?? 'family';

  // Enforce visibility: family-only profiles require authentication
  if (visibility === 'family') {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Access denied. This profile is private to family members.' },
        { status: 403 }
      );
    }
  }

  return NextResponse.json({
    id: profile.id,
    full_name: profile.full_name,
    email: profile.email,
    role: profile.role,
    claimed_tree_person_id: profile.claimed_tree_person_id,
    tree_person_name: profile.family_members?.full_name ?? null,
    bio: profile.member_profiles?.bio ?? null,
    avatar_url: profile.member_profiles?.avatar_url ?? null,
    cover_url: profile.member_profiles?.cover_url ?? null,
    visibility,
  });
}
