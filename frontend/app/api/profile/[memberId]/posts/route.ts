/**
 * GET /api/profile/[memberId]/posts
 * Returns timeline posts for a platform member with reaction counts.
 * Respects profile visibility — family-private profiles require auth.
 * Replaces: backend/src/routes/profiles.js → GET /:memberId/posts
 */

import { NextResponse } from 'next/server';
import { getAuthUser, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ memberId: string }> }
) {
  const { memberId } = await params;
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') ?? '20');
  const offset = parseInt(searchParams.get('offset') ?? '0');

  // Check profile visibility
  const { data: profileData } = await supabaseAdmin
    .from('member_profiles')
    .select('visibility')
    .eq('platform_member_id', memberId)
    .single();

  const visibility = profileData?.visibility ?? 'family';

  if (visibility === 'family') {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Access denied. This timeline is private.' },
        { status: 403 }
      );
    }
  }

  // Fetch posts — reaction counts via a Supabase RPC or inline aggregation
  const { data: posts, error } = await supabaseAdmin
    .from('member_posts')
    .select('*')
    .eq('platform_member_id', memberId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) return serverError('Internal server error', error.message);

  // Fetch reaction counts for each post
  const postIds = (posts ?? []).map((p: any) => p.id);
  const reactions: Record<string, { like: number; respect: number }> = {};

  if (postIds.length > 0) {
    const { data: reactionData } = await supabaseAdmin
      .from('post_reactions')
      .select('post_id, type')
      .in('post_id', postIds);

    (reactionData ?? []).forEach((r: any) => {
      if (!reactions[r.post_id]) reactions[r.post_id] = { like: 0, respect: 0 };
      if (r.type === 'like') reactions[r.post_id].like++;
      if (r.type === 'respect') reactions[r.post_id].respect++;
    });
  }

  const result = (posts ?? []).map((post: any) => ({
    ...post,
    reaction_like: reactions[post.id]?.like ?? 0,
    reaction_respect: reactions[post.id]?.respect ?? 0,
  }));

  return NextResponse.json(result);
}
