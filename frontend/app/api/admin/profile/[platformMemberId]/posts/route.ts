/**
 * POST /api/admin/profile/[platformMemberId]/posts
 * Create a new timeline post for a platform member.
 * Replaces: backend/src/routes/admin.js → POST /profile/:platformMemberId/posts
 */

import { NextResponse } from 'next/server';
import { requireAdmin, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ platformMemberId: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;
  const { user } = adminResult;

  const { platformMemberId } = await params;
  const body = await request.json();
  const { content, media_urls, post_type } = body;

  const { data, error } = await supabaseAdmin
    .from('member_posts')
    .insert({
      platform_member_id: platformMemberId,
      content: content ?? null,
      media_urls: media_urls ?? [],
      created_by: user.id,
      post_type: post_type ?? 'update',
    })
    .select()
    .single();

  if (error) return serverError('Database error', error.message);
  return NextResponse.json(data, { status: 201 });
}
