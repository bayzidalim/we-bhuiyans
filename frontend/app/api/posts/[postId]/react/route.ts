/**
 * POST /api/posts/[postId]/react
 * Add a like or respect reaction to a post (anonymous allowed).
 * Replaces: backend/src/routes/posts.js → POST /:postId/react
 */

import { NextResponse } from 'next/server';
import { badRequest, notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { requireVisiblePost } from '../../postAccess';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ postId: string }> }
) {
  const { postId } = await params;
  const accessError = await requireVisiblePost(request, postId);
  if (accessError) return accessError;

  const body = await request.json();
  const { type } = body;

  if (!['like', 'respect'].includes(type)) {
    return badRequest('Invalid reaction type. Must be "like" or "respect".');
  }

  // Verify post exists
  const { data: post } = await supabaseAdmin
    .from('member_posts')
    .select('id')
    .eq('id', postId)
    .single();

  if (!post) return notFound('Post not found');

  const { data, error } = await supabaseAdmin
    .from('post_reactions')
    .insert({ post_id: postId, type })
    .select('id')
    .single();

  if (error) return serverError('Internal server error', error.message);
  return NextResponse.json({ success: true, reactionId: data.id }, { status: 201 });
}
