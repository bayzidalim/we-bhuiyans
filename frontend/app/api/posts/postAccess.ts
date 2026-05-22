import { NextResponse } from 'next/server';
import { getAuthUser, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function requireVisiblePost(request: Request, postId: string) {
  const { data: post, error: postError } = await supabaseAdmin
    .from('member_posts')
    .select('id, platform_member_id')
    .eq('id', postId)
    .single();

  if (postError || !post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('member_profiles')
    .select('visibility')
    .eq('platform_member_id', post.platform_member_id)
    .maybeSingle();

  if (profileError) {
    return serverError('Internal server error', profileError.message);
  }

  const visibility = profile?.visibility ?? 'family';
  if (visibility === 'family') {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Access denied. This post is private to family members.' },
        { status: 403 }
      );
    }
  }

  return null;
}
